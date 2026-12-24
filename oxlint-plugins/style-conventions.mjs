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

function collectLiterals(node, constants, seen = new Set()) {
  if (!node) return []
  const collect = (child) => collectLiterals(child, constants, seen)

  switch (node.type) {
    case 'Literal':
      return [{ node, value: node.value }]
    case 'UnaryExpression':
      return node.operator === '-' && typeof node.argument.value === 'number'
        ? [{ node, value: -node.argument.value }]
        : []
    case 'TemplateLiteral':
      return node.expressions.length === 0
        ? [{ node, value: node.quasis[0].value.cooked }]
        : []
    case 'ConditionalExpression':
      return [...collect(node.consequent), ...collect(node.alternate)]
    case 'LogicalExpression':
    case 'BinaryExpression':
      return [...collect(node.left), ...collect(node.right)]
    case 'ArrayExpression':
      return node.elements.flatMap(collect)
    case 'CallExpression':
      return node.arguments.flatMap(collect)
    case 'ObjectExpression':
      return node.properties.flatMap((property) => collect(property.value))
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
      return collect(node.expression)
    case 'Identifier': {
      if (seen.has(node.name) || !constants.has(node.name)) return []
      return collectLiterals(
        constants.get(node.name),
        constants,
        new Set([...seen, node.name]),
      ).map(({ value }) => ({ node, value }))
    }
    default:
      return []
  }
}

function createValueRule({ description, matchesProperty, findProblem }) {
  return {
    meta: { type: 'problem', docs: { description }, schema: [] },
    create(context) {
      const stylex = createStylexTracker()
      const constants = new Map()
      let styleDepth = 0

      const isStyleCall = (node) =>
        ['create', 'keyframes'].includes(stylex.getCalledFunction(node))
      const isStyleAttribute = (node) => node.name.name === 'style'

      return {
        ImportDeclaration: stylex.ImportDeclaration,
        Program(node) {
          for (const statement of node.body) {
            const declaration = statement.declaration ?? statement
            if (declaration.type !== 'VariableDeclaration') continue
            if (declaration.kind !== 'const') continue
            for (const { id, init } of declaration.declarations) {
              if (id.type === 'Identifier') constants.set(id.name, init)
            }
          }
        },
        CallExpression(node) {
          if (isStyleCall(node)) styleDepth++
        },
        'CallExpression:exit'(node) {
          if (isStyleCall(node)) styleDepth--
        },
        JSXAttribute(node) {
          if (isStyleAttribute(node)) styleDepth++
        },
        'JSXAttribute:exit'(node) {
          if (isStyleAttribute(node)) styleDepth--
        },
        Property(node) {
          if (styleDepth === 0) return
          const name = getKeyName(node)
          if (name === null || !matchesProperty(name)) return
          for (const literal of collectLiterals(node.value, constants)) {
            const message = findProblem(literal.value)
            if (message) context.report({ node: literal.node, message })
          }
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
      ? `余白は 4px の倍数にしてください（${value}）`
      : null,
})

const fontSizeScale = createValueRule({
  description: '文字サイズは偶数 px にする',
  matchesProperty: (name) => name === 'fontSize',
  findProblem: (value) =>
    getPxValues(value).some((px) => !isMultipleOf(px, 2))
      ? `文字サイズは 10・12・14・16・18・20・24px から選び、ほかが必要なときも偶数 px にしてください（${value}）`
      : null,
})

const zIndexToken = createValueRule({
  description: 'z-index は共通トークンを使う',
  matchesProperty: (name) => name === 'zIndex',
  findProblem: (value) =>
    typeof value === 'number' || /^\s*[+-]?\d+\s*$/.test(value)
      ? `z-index に数値を直接書かず、共通トークンを用途の名前で参照してください（${value}）`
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

    const getStyleNames = (statement) => {
      const declaration = statement.declaration ?? statement
      if (declaration.type !== 'VariableDeclaration') return []
      return declaration.declarations
        .filter(({ init }) => stylex.getCalledFunction(init) === 'create')
        .map(({ id }) => id.name)
    }

    return {
      ImportDeclaration: stylex.ImportDeclaration,
      'Program:exit'(program) {
        const styleNames = new Set(program.body.flatMap(getStyleNames))
        const isStyles = (statement) => getStyleNames(statement).length > 0

        program.body.forEach((statement, index) => {
          const exportsStyles =
            (statement.type === 'ExportNamedDeclaration' &&
              (isStyles(statement) ||
                statement.specifiers.some(({ local }) =>
                  styleNames.has(local.name),
                ))) ||
            (statement.type === 'ExportDefaultDeclaration' &&
              (styleNames.has(statement.declaration.name) ||
                stylex.getCalledFunction(statement.declaration) === 'create'))
          if (exportsStyles) {
            context.report({
              node: statement,
              message:
                'スタイルを export しないでください。使う部品と同じファイルに書き、共有したい見た目は部品にしてください',
            })
          }

          if (
            isStyles(statement) &&
            !program.body.slice(index).every(isStyles)
          ) {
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

export default {
  meta: { name: 'style' },
  rules: {
    'spacing-scale': spacingScale,
    'font-size-scale': fontSizeScale,
    'z-index-token': zIndexToken,
    'styles-at-bottom': stylesAtBottom,
  },
}
