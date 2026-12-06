// 把共用场景模块（src/scene/，ES module）拼进 DSH 外壳，生成 client.js；
// 另外生成 preview/scene.js，给双击打开的预览页用。
// 立绘图片先由 python plugin/make-figures.py 生成 src/assets/figures-data.js，这里一起打包。
// 用法：node plugin/build.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { bundle } from './bundle.mjs'

const here = p => fileURLToPath(new URL(p, import.meta.url))
const scene = bundle([here('src/scene/timeline.js'), here('src/scene/draw.js'), here('src/assets/decode.js')])
/** 外壳要用的名字 */
const API = `const { drawScene } = __m['draw.js']
const { SEGMENTS, TIERS, TIER_LABELS, ANCHORS, THROUGH_AT, ENTRY, EXIT, locate, yearAt, tierAt, snap } = __m['timeline.js']
const { makePen, eraStyle, paper } = __m['sketch.js']
const { FIGS } = __m['figures.js']
const { decodeFigures } = __m['decode.js']`

const shell = readFileSync(here('src/dsh/shell.js'), 'utf8')
if (!shell.includes('/*@@SCENE@@*/')) throw new Error('shell.js 缺少 /*@@SCENE@@*/ 占位')
const client = `// 由 build.mjs 生成，不要直接修改。源码在 src/。\n${shell.replace('/*@@SCENE@@*/', () => `const __m = {}\n${scene}\n${API}`)}`
writeFileSync(here('client.js'), client)
console.log(`client.js 已生成（${Math.round(client.length / 1024)} KB）`)

const preview = `// 由 build.mjs 生成，不要直接修改。源码在 src/scene/。\nwindow.XJTScene = (() => {\nconst __m = {}\n${scene}\n${API}\nreturn { drawScene, decodeFigures, SEGMENTS, TIERS, TIER_LABELS, ANCHORS, THROUGH_AT, ENTRY, EXIT, locate, yearAt, tierAt, snap, makePen, eraStyle, paper, FIGS }\n})()\n`
writeFileSync(here('preview/scene.js'), preview)
console.log(`preview/scene.js 已生成（${Math.round(preview.length / 1024)} KB）`)
