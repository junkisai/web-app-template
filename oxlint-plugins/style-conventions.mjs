import stylexPlugin from '@stylexjs/eslint-plugin'

const BASE_FONT_SIZE_PX = 16

const SPACING_PROPERTY =
  /^(?:margin|padding)(?:Top|Right|Bottom|Left|Inline|Block|InlineStart|InlineEnd|BlockStart|BlockEnd)?$|^(?:gap|rowGap|columnGap|gridGap|gridRowGap|gridColumnGap)$/

function toPx(token) {
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+))(px|rem)?$/.exec(token)
  if (!match) return null
  const [, amount, unit] = match
  if (unit === undefined && Number(amount) !== 0) return null
  return Number(amount) * (unit === 'rem' ? BASE_FONT_SIZE_PX : 1)
}

function isMultipleOf(px, step) {
  return Number.isInteger(Number((px / step).toFixed(6)))
}

function splitOutsideFunctions(text) {
  let flattened = text
  let previous
  do {
    previous = flattened
    flattened = flattened.replace(/[\w-]*\([^()]*\)/g, 'function')
  } while (flattened !== previous)
  return flattened.trim().split(/\s+/)
}

function getKeyName(property) {
  if (property.computed) return null
  return property.key.type === 'Identifier'
    ? property.key.name
    : String(property.key.value)
}

function unwrapType(node) {
  return ['TSAsExpression', 'TSSatisfiesExpression'].includes(node?.type)
    ? unwrapType(node.expression)
    : node
}

function createStylexTracker() {
  const namespaces = new Set()
  const named = new Map()

  return {
    ImportDeclaration(node) {
      if (node.source.value !== '@stylexjs/stylex') return
      for (const specifier of node.specifiers) {
        if (specifier.type === 'ImportSpecifier') {
          named.set(specifier.local.name, specifier.imported.name)
        } else {
          namespaces.add(specifier.local.name)
        }
      }
    },
    getCalledFunction(node) {
      if (node?.type !== 'CallExpression') return null
      const { callee } = node
      if (callee.type === 'Identifier') return named.get(callee.name) ?? null
      return callee.type === 'MemberExpression' &&
        !callee.computed &&
        namespaces.has(callee.object.name)
        ? callee.property.name
        : null
    },
  }
}

function findConstant(identifier, sourceCode) {
  let scope = sourceCode.getScope(identifier)
  while (scope) {
    const variable = scope.set.get(identifier.name)
    if (variable) {
      const definition = variable.defs[0]?.node
      return definition?.type === 'VariableDeclarator' &&
        definition.id.type === 'Identifier' &&
        definition.parent.kind === 'const'
        ? definition.init
        : null
    }
    scope = scope.upper
  }
  return null
}

const UNRESOLVED_ARITHMETIC = Symbol('unresolved arithmetic')

const ARITHMETIC = {
  '+': (left, right) => left + right,
  '-': (left, right) => left - right,
  '*': (left, right) => left * right,
  '/': (left, right) => left / right,
}

function createResolver(sourceCode, stylex) {
  function follow(node, seen) {
    const target = unwrapType(node)
    if (target?.type !== 'Identifier') return target
    const constant = findConstant(target, sourceCode)
    if (!constant || seen.has(constant)) return null
    seen.add(constant)
    return follow(constant, seen)
  }

  function getBranches(node) {
    const target = follow(node, new Set())
    switch (target?.type) {
      case 'ConditionalExpression':
        return [target.consequent, target.alternate].flatMap(getBranches)
      case 'LogicalExpression':
        return [target.left, target.right].flatMap(getBranches)
      case undefined:
        return []
      default:
        return [target]
    }
  }

  function getSingleValue(node) {
    const values = getValues(node)
    return values.length === 1 && typeof values[0].value !== 'symbol'
      ? values[0].value
      : undefined
  }

  function getArithmeticValue({ operator, left, right }) {
    const operands = [getSingleValue(left), getSingleValue(right)]
    return ARITHMETIC[operator] && operands.every((value) => value != null)
      ? ARITHMETIC[operator](...operands)
      : UNRESOLVED_ARITHMETIC
  }

  function getTemplateValue({ quasis, expressions }) {
    const parts = expressions.map(getSingleValue)
    return parts.includes(undefined)
      ? undefined
      : quasis
          .map((quasi, index) => quasi.value.cooked + (parts[index] ?? ''))
          .join('')
  }

  function getValues(node) {
    return getBranches(node).flatMap((target) => {
      switch (target.type) {
        case 'Literal':
          return [{ node: target, value: target.value }]
        case 'UnaryExpression': {
          const value = getSingleValue(target.argument)
          return target.operator === '-' && typeof value === 'number'
            ? [{ node: target, value: -value }]
            : []
        }
        case 'BinaryExpression':
          return [{ node: target, value: getArithmeticValue(target) }]
        case 'TemplateLiteral': {
          const value = getTemplateValue(target)
          return value === undefined ? [] : [{ node: target, value }]
        }
        case 'ArrayExpression':
          return target.elements.flatMap(getValues)
        case 'CallExpression':
          return stylex.getCalledFunction(target) === 'firstThatWorks'
            ? target.arguments.flatMap(getValues)
            : []
        case 'ObjectExpression':
          return target.properties.flatMap((property) =>
            getValues(property.value ?? property.argument),
          )
        default:
          return []
      }
    })
  }

  function getStyleObjects(node) {
    return getBranches(node).flatMap((target) => {
      switch (target.type) {
        case 'ObjectExpression':
          return [target]
        case 'ArrowFunctionExpression':
          return target.body.type === 'BlockStatement'
            ? target.body.body
                .filter(({ type }) => type === 'ReturnStatement')
                .flatMap(({ argument }) => getStyleObjects(argument))
            : getStyleObjects(target.body)
        default:
          return []
      }
    })
  }

  return { getValues, getStyleObjects }
}

function createValueRule({ description, matchesProperty, findProblem }) {
  return {
    meta: { type: 'problem', docs: { description }, schema: [] },
    create(context) {
      const stylex = createStylexTracker()
      const { getValues, getStyleObjects } = createResolver(
        context.sourceCode,
        stylex,
      )
      const checked = new Set()

      function checkStyleObject(object) {
        if (checked.has(object)) return
        checked.add(object)

        for (const property of object.properties) {
          if (property.type === 'SpreadElement') {
            getStyleObjects(property.argument).forEach(checkStyleObject)
            continue
          }
          const name = getKeyName(property)
          if (name === null || !matchesProperty(name)) {
            getStyleObjects(property.value).forEach(checkStyleObject)
            continue
          }
          for (const { node, value } of getValues(property.value)) {
            const problem = findProblem(value)
            if (!problem || checked.has(node)) continue
            checked.add(node)
            context.report({
              node,
              message: `${problem}（${context.sourceCode.getText(node)}）`,
            })
          }
        }
      }

      return {
        ImportDeclaration: stylex.ImportDeclaration,
        CallExpression(node) {
          const calledFunction = stylex.getCalledFunction(node)
          if (!['create', 'keyframes'].includes(calledFunction)) return
          for (const styles of getStyleObjects(node.arguments[0])) {
            for (const style of styles.properties) {
              getStyleObjects(style.value ?? style.argument).forEach(
                checkStyleObject,
              )
            }
          }
        },
        JSXAttribute(node) {
          if (node.name.name !== 'style') return
          getStyleObjects(node.value?.expression).forEach(checkStyleObject)
        },
      }
    },
  }
}

function getPxValues(value) {
  if (typeof value === 'number') return [value]
  if (typeof value !== 'string') return []
  return splitOutsideFunctions(value)
    .map(toPx)
    .filter((px) => px !== null)
}

const spacingScale = createValueRule({
  description: '余白は 4px の倍数にする',
  matchesProperty: (name) => SPACING_PROPERTY.test(name),
  findProblem: (value) =>
    getPxValues(value).some((px) => !isMultipleOf(px, 4))
      ? '余白は 4px の倍数にしてください'
      : null,
})

const fontSizeScale = createValueRule({
  description: '文字サイズは偶数 px にする',
  matchesProperty: (name) => name === 'fontSize',
  findProblem: (value) =>
    getPxValues(value).some((px) => !isMultipleOf(px, 2))
      ? '文字サイズは 10・12・14・16・18・20・24px から選び、ほかが必要なときも偶数 px にしてください'
      : null,
})

const zIndexToken = createValueRule({
  description: 'z-index は共通トークンを使う',
  matchesProperty: (name) => name === 'zIndex',
  findProblem: (value) =>
    value === UNRESOLVED_ARITHMETIC ||
    typeof value === 'number' ||
    /^\s*[+-]?\d+\s*$/.test(value)
      ? 'z-index に数値を直接書かず、共通トークンを用途の名前で参照してください'
      : null,
})

const stylesAtBottom = {
  meta: {
    type: 'suggestion',
    docs: { description: 'スタイルは使う部品と同じファイルの一番下に書く' },
    schema: [],
  },
  create(context) {
    const stylex = createStylexTracker()
    const createCalls = []

    const isCreateCall = (node) =>
      stylex.getCalledFunction(unwrapType(node)) === 'create'

    const getStyleDeclarators = (statement) =>
      statement.type === 'VariableDeclaration'
        ? statement.declarations.filter(({ init }) => isCreateCall(init))
        : []

    return {
      ImportDeclaration: stylex.ImportDeclaration,
      CallExpression(node) {
        if (isCreateCall(node)) createCalls.push(node)
      },
      'Program:exit'({ body }) {
        const isStyles = (statement) =>
          getStyleDeclarators(statement).length > 0
        const declarators = body.flatMap(getStyleDeclarators)
        const styleNames = new Set(declarators.map(({ id }) => id.name))
        const topLevelCalls = new Set(
          declarators.map(({ init }) => unwrapType(init)),
        )

        for (const node of createCalls) {
          if (topLevelCalls.has(node)) continue
          context.report({
            node,
            message:
              'スタイルは、使う部品と同じファイルの一番下に、export しない const で書いてください。共有したい見た目は部品にしてください',
          })
        }

        body.forEach((statement, index) => {
          const exported =
            statement.type === 'ExportNamedDeclaration'
              ? statement.specifiers.map(({ local }) => local.name)
              : statement.type === 'ExportDefaultDeclaration'
                ? [unwrapType(statement.declaration).name]
                : []
          if (exported.some((name) => styleNames.has(name))) {
            context.report({
              node: statement,
              message:
                'スタイルを export しないでください。共有したい見た目は部品にしてください',
            })
          }

          if (isStyles(statement) && !body.slice(index).every(isStyles)) {
            context.report({
              node: statement,
              message: 'スタイルはファイルの一番下に書いてください',
            })
          }
        })
      },
    }
  },
}

const pluginNoUnused = stylexPlugin.rules['no-unused']

const noUnused = {
  meta: pluginNoUnused.meta,
  create(context) {
    const unused = []
    const wholeReferences = new Set()
    const visitor = pluginNoUnused.create({
      options: context.options,
      sourceCode: context.sourceCode,
      report: (problem) => unused.push(problem),
    })

    return {
      ...visitor,
      Identifier(node) {
        const { parent } = node
        const isStaticAccess =
          parent.type === 'MemberExpression' &&
          (parent.object === node || !parent.computed)
        const isDeclaration =
          parent.type === 'VariableDeclarator' && parent.id === node
        if (!isStaticAccess && !isDeclaration) wholeReferences.add(node.name)
      },
      'Program:exit'(node) {
        visitor['Program:exit'](node)
        for (const problem of unused) {
          const createCall = problem.node.parent.parent
          if (!wholeReferences.has(createCall.parent.id.name)) {
            context.report(problem)
          }
        }
      },
    }
  },
}

export default {
  meta: { name: 'style' },
  rules: {
    'no-unused': noUnused,
    'spacing-scale': spacingScale,
    'font-size-scale': fontSizeScale,
    'z-index-token': zIndexToken,
    'styles-at-bottom': stylesAtBottom,
  },
}
