import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))

const SPACING = 'style(spacing-scale)'
const FONT_SIZE = 'style(font-size-scale)'
const Z_INDEX = 'style(z-index-token)'
const POSITION = 'style(styles-at-bottom)'

const withStyles = (styles, { top = '', bottom = '' } = {}) => `
import * as stylex from '@stylexjs/stylex'
import { zIndex } from '@/styles/tokens.stylex'
${top}
export function Sample() {
  return <p {...stylex.props(styles.a)}>{zIndex.base}</p>
}
const styles = stylex.create({ a: ${styles} })
${bottom}
`

const withoutComponent = (code) =>
  `import * as stylex from '@stylexjs/stylex'\n${code}`

const cases = [
  ['余白: 4 の倍数でない px', withStyles(`{ padding: '6px' }`), SPACING],
  ['余白: 4 の倍数でない rem', withStyles(`{ gap: '0.3rem' }`), SPACING],
  ['余白: 単位なしの数値', withStyles(`{ marginTop: 5 }`), SPACING],
  ['余白: 短縮指定の一部', withStyles(`{ padding: '4px 10px' }`), SPACING],
  ['余白: 負の値', withStyles(`{ marginTop: -3 }`), SPACING],
  [
    '余白: 条件の中',
    withStyles(`{ padding: { default: 4, ':hover': 7 } }`),
    SPACING,
  ],
  [
    '余白: 定数の経由',
    withStyles(`{ padding: SPACE }`, { top: `const SPACE = '7px'` }),
    SPACING,
  ],
  [
    '余白: 引数で受けるスタイル',
    withStyles(`(isWide) => ({ padding: isWide ? 8 : 9 })`),
    SPACING,
  ],
  [
    '余白: style 属性',
    `export const Sample = () => <p style={{ margin: 3 }} />`,
    SPACING,
  ],
  [
    '余白: 許す値',
    withStyles(
      `{ gap: 'calc(100% - 3px)', width: 7, marginBlock: '-0.5rem', marginInline: 'auto', paddingBlock: '0 4px' }`,
    ),
    null,
  ],
  ['文字サイズ: 奇数 px', withStyles(`{ fontSize: '13px' }`), FONT_SIZE],
  [
    '文字サイズ: 端数になる rem',
    withStyles(`{ fontSize: '0.9rem' }`),
    FONT_SIZE,
  ],
  [
    '文字サイズ: 許す値',
    withStyles(`{ fontSize: { default: '0.875rem', ':hover': 30 } }`),
    null,
  ],
  ['z-index: 数値', withStyles(`{ zIndex: 10 }`), Z_INDEX],
  ['z-index: 負の数値', withStyles(`{ zIndex: -1 }`), Z_INDEX],
  ['z-index: 文字列の数値', withStyles(`{ zIndex: '10' }`), Z_INDEX],
  [
    'z-index: トークンへの足し算',
    withStyles(`{ zIndex: zIndex.modal + 1 }`),
    Z_INDEX,
  ],
  [
    'z-index: 許す値',
    withStyles(`{ zIndex: { default: 'auto', ':hover': zIndex.modal } }`),
    null,
  ],
  [
    '位置: スタイルの後ろにコードがある',
    withStyles(`{ color: 'red' }`, { bottom: 'export const after = 1' }),
    POSITION,
  ],
  [
    '位置: スタイルの export',
    withoutComponent(
      `export const styles = stylex.create({ a: { color: 'red' } })`,
    ),
    POSITION,
  ],
  [
    '位置: 名前付き import の create',
    `import { create } from '@stylexjs/stylex'
const styles = create({ a: { color: 'red' } })
export { styles }`,
    POSITION,
  ],
  [
    '並び順',
    withStyles(`{ color: 'red', display: 'flex' }`),
    'stylex(sort-keys)',
  ],
  [
    '未使用',
    withStyles(`{ color: 'red' }, dead: { color: 'red' }`),
    'stylex(no-unused)',
  ],
  [
    'トークンの置き場所',
    withoutComponent(
      `export const colors = stylex.defineVars({ text: 'red' })`,
    ),
    'stylex(enforce-extension)',
  ],
  [
    '行数: 301 行',
    `${'// line\n'.repeat(300)}export const a = 1`,
    'eslint(max-lines)',
  ],
  ['行数: 300 行', `${'// line\n'.repeat(299)}export const a = 1`, null],
]

let directory
let diagnosticsByFile

before(() => {
  directory = mkdtempSync(path.join(tmpdir(), 'style-lint-'))
  const source = path.join(directory, 'src')
  mkdirSync(source)
  cases.forEach(([, code], index) =>
    writeFileSync(path.join(source, `case-${index}.tsx`), code),
  )

  const result = spawnSync(
    path.join(root, 'node_modules/.bin/oxlint'),
    ['-c', path.join(root, '.oxlintrc.json'), '--format', 'json', source],
    { cwd: directory, encoding: 'utf8' },
  )
  assert.ok(result.stdout.startsWith('{'), result.stdout + result.stderr)
  diagnosticsByFile = Map.groupBy(
    JSON.parse(result.stdout).diagnostics,
    ({ filename }) => path.basename(filename),
  )
})

after(() => rmSync(directory, { recursive: true }))

cases.forEach(([name, , expected], index) => {
  test(name, () => {
    const diagnostics = diagnosticsByFile.get(`case-${index}.tsx`) ?? []
    const codes = [...new Set(diagnostics.map(({ code }) => code))]
    if (expected === null) {
      assert.deepEqual(codes, [])
    } else {
      assert.ok(codes.includes(expected), `${expected} が出ない: ${codes}`)
    }
  })
})
