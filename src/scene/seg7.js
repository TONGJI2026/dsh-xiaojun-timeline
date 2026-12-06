// 段 7 · 高铁站城融合（2024.75–2025.4，滑杆 7/11–8/11，档位 max）
// 纯绘图：drawSeg7(c, p, t, opts)。p 是全局进度（7/11–8/11 有效），t 是秒（待机动画；减少动态效果时传 0）。
// 2024.10 起任高铁及站城融合研究院副院长（⑪）。画面：高架高铁线伸进城市，拱顶站房立在城里，
// 站房用孪生线连到周围的楼和地下的隧道（站城一体）；一列高铁每隔几秒进站、停靠、开走。
import { W, eraStyle, makePen, paper, ellipse, rrect, smooth } from './sketch.js'
import { hills, city, TOWERS } from './seg0.js'
import { strata } from './seg1.js'
import { TUNNEL } from './seg2.js'
import { tunnelBody, sensorNodes } from './seg3.js'
import { twin, screenShell } from './seg5.js'
import { R2, twinCity, baseGrid, twinTunnel, basePage, network } from './seg6.js'

const P0 = 7 / 11, P1 = 8 / 11, Y0 = 2024.75, Y1 = 2025.4
const clamp01 = t => Math.max(0, Math.min(1, t))
const ramp = (x, a, b) => clamp01((x - a) / (b - a))
const ease = t => t * t * (3 - 2 * t)
const frac = x => x - Math.floor(x)

export const SEG7 = { p0: P0, p1: P1, y0: Y0, y1: Y1, title: '高铁站城融合', tier: 'max' }
export const yearAt7 = p => Y0 + (Y1 - Y0) * ramp(p, P0, P1)

const { TY, TR } = TUNNEL
const GOLD = '#d99a1c'
const CARD = '2024 · 高铁及站城融合研究院 · 副院长' // ⑪

// ---------- 高架线、站房、列车 ----------

/** 高架桥面顶在 y = DECK；站房在左边空地（x 18–102），城市楼群在右边 */
const DECK = 121
const ST = { x0: 18, x1: 102, top: 92, cx: 60 }
/** 站房屋顶中点（段 9 的网络节点） */
export const STATION_NODE = [ST.cx, ST.top]

/** 高架桥：grow 0–1 是从左往右架设的进度 */
export function viaduct(pen, grow = 1) {
  if (grow <= 0) return
  const x1 = 322 * grow
  pen.poly(rrect(-2, DECK, x1 + 2, 3.5), { fill: '#d8d2c2', lw: 1.2, seed: 2000 })
  for (let x = 6; x < x1; x += 34) {
    if (x > ST.x0 - 4 && x < ST.x1 + 4) continue // 站房里不画桥墩
    pen.poly(rrect(x - 2, DECK + 3.5, 4, 138 - DECK - 3.5), { fill: '#c9c2b2', lw: 1, seed: 2001 + x })
  }
}

/** 站房后墙（画在列车后面） */
function stationBack(pen) {
  pen.poly(rrect(ST.x0, 104, ST.x1 - ST.x0, 34), { fill: '#e6e8e4', lw: 1.3, seed: 2050 })
  for (let x = ST.x0 + 8; x < ST.x1; x += 8) pen.line([[x, 104], [x, 120]], { lw: 0.5, seed: 2051 + x })
  pen.line([[ST.x0, 112], [ST.x1, 112]], { lw: 0.5, seed: 2049 })
  pen.poly(rrect(ST.x0 + 30, 126, 24, 12), { fill: '#cfe0ee', lw: 1, digital: true, seed: 2048 }) // 进站口
}

/** 站房拱顶和前排立柱（画在列车前面） */
function stationFront(pen) {
  const arc = smooth([[ST.x0 - 5, 106], [ST.x0 + 8, 96], [ST.cx, ST.top], [ST.x1 - 8, 96], [ST.x1 + 5, 106]], false, 8)
  pen.poly([...arc, [ST.x1 + 5, 108], [ST.x0 - 5, 108]], { fill: '#dfe3e6', lw: 1.6, seed: 2060, knockout: false, wash: 0.6 })
  for (let x = ST.x0 + 10; x < ST.x1 - 4; x += 12) pen.line([[x, 99], [x, 106]], { lw: 0.5, seed: 2061 + x })
  for (const x of [ST.x0 + 2, ST.x0 + 28, ST.x1 - 28, ST.x1 - 2]) pen.line([[x, 108], [x, 138]], { lw: 1.4, seed: 2070 + x })
}

/** 列车：车头朝左，x 是车头尖的位置 */
function train(pen, x) {
  const L = 92, y0 = DECK - 9
  pen.poly([[x, DECK], [x + 4, y0 + 3], [x + 12, y0], [x + L, y0], [x + L, DECK]], { fill: '#f4f6f8', lw: 1.3, seed: 2080 })
  pen.line([[x + 3, DECK - 3.2], [x + L, DECK - 3.2]], { stroke: '#2f6fd6', lw: 1.3, seed: 2081 })
  pen.line([[x + 6, y0 + 2.6], [x + 12, y0 + 1.2]], { lw: 1, seed: 2082 }) // 驾驶室窗
  for (let k = 0; k < 9; k++) pen.line([[x + 18 + k * 8, y0 + 3], [x + 22 + k * 8, y0 + 3]], { lw: 1.1, seed: 2083 + k })
  for (const d of [30, 60]) pen.line([[x + d, y0], [x + d, DECK]], { lw: 0.5, seed: 2090 + d })
}

/** 列车位置：10 秒一轮，从右边驶入 → 停靠 → 向左开走。t = 0（减少动态效果）时停在站里 */
function trainX(t) {
  const u = frac(t / 10 + 0.5), STOP = ST.x0 + 4
  if (u < 0.35) return STOP + (330 - STOP) * Math.pow(1 - u / 0.35, 2)
  if (u < 0.65) return STOP
  return STOP - (STOP + 120) * Math.pow((u - 0.65) / 0.35, 2)
}

/** 站城一体（地上）：站房屋顶连到周围楼顶 */
export function stationLinks(pen, a, t) {
  if (a <= 0) return
  pen.alpha(a, () => {
    const tops = [TOWERS[0], TOWERS[1]].map(([x, w, h]) => [x + w / 2, 138 - h])
    tops.forEach((q, i) => pen.line([STATION_NODE, q], { lw: 0.9, dash: [3, 2], digital: true, seed: 2100 + i }))
    pen.dots([STATION_NODE.concat(0.6 + 0.4 * Math.sin(t * 2))], { size: 2.6, digital: true })
    pen.text('站城融合', ST.cx, ST.top - 4, { size: 7, weight: 700, digital: true, align: 'center' })
  })
}

/** 站和城（back：画在站房后面的回调）：高架线 + 站房 + 列车 + 城市（孪生线框、底座） + 站城连线。段 8、9 接着用 */
export function stationCity(pen, t, { grow = 1, links = 1, back } = {}) {
  hills(pen)
  if (back) back() // 站房后面的东西（段 9 围着站长出来的楼）
  viaduct(pen, grow)
  pen.alpha(ease(ramp(grow, 0.15, 0.45)), () => {
    stationBack(pen)
    if (grow >= 1) train(pen, trainX(t))
    stationFront(pen)
  })
  city(pen)
  twinCity(pen, 1)
  baseGrid(pen)
  stationLinks(pen, links, t)
}

/** 站城一体（地下）：进站口一条通道连到地下的隧道，数据点沿通道往下走（画在地层之后） */
export function shaftLink(pen, a, t) {
  if (a <= 0) return
  const x = ST.cx - 18
  pen.alpha(a, () => {
    pen.line([[x, 145], [x, TY - TR]], { lw: 1, dash: [3, 2], digital: true, seed: 2105 })
    pen.dots([[x, 145 + frac(t * 0.3) * (TY - TR - 145), 1]], { size: 2.6, digital: true })
  })
}

/** 地下：段 6 的真实隧道 + 监测点 + 孪生隧道（四步都在） */
export function underground(pen, S, t) {
  pen.poly(rrect(0, 138, W, 7), { fill: '#c6ae8c', lw: 1.3 })
  strata(pen, S, { labels: 0, gold: 0 })
  tunnelBody(pen, 1)
  pen.poly(rrect(0, TY - TR, 322, 2 * TR), { fill: '#cfe0ee', stroke: null, seed: 532 })
  sensorNodes(pen, t)
  twin(pen, 1)
  twinTunnel(pen, [1, 1, 1, 1], t)
}

// ---------- 屏幕内容（R2 内：x 229–313，y 13–71） ----------

function instPage(pen) {
  pen.text('高铁及站城融合研究院', 232, 23, { size: 7, weight: 700, digital: true })
  pen.text('2024.10 · 副院长', 232, 33, { size: 6 })
  // 小站房 + 高架线
  pen.line([[234, 60], [310, 60]], { lw: 0.9, digital: true, seed: 2200 })
  pen.line(smooth([[252, 52], [260, 44], [271, 42], [282, 44], [290, 52]], false, 6), { lw: 1, digital: true, seed: 2201 })
  pen.poly(rrect(254, 52, 34, 8), { fill: '#e8eef2', lw: 0.8, digital: true, seed: 2202 })
  pen.poly([[238, 60], [241, 56.5], [246, 56], [262, 56], [262, 60]], { fill: '#f4f6f8', lw: 0.7, seed: 2203 })
}

/** 站城一体剖面：地上楼群、地面层的站房和高铁、地下换乘连到隧道 */
export function sectionPage(pen) {
  pen.text('站城一体 · 剖面', 232, 23, { size: 7.5, weight: 700, digital: true })
  const g = 52
  for (const [x, h] of [[236, 14], [246, 20], [292, 18], [302, 12]]) pen.poly(rrect(x, g - h, 7, h), { lw: 0.7, digital: true, seed: 2210 + x })
  pen.line(smooth([[258, g], [264, 38], [271, 36], [278, 38], [284, g]], false, 6), { lw: 0.9, digital: true, seed: 2220 })
  pen.line([[232, g], [312, g]], { lw: 0.9, seed: 2221 })
  pen.line([[256, g - 4], [286, g - 4]], { stroke: '#2f6fd6', lw: 1.2, seed: 2222 })
  pen.poly(rrect(262, g + 3, 18, 7), { lw: 0.7, digital: true, seed: 2223 })
  pen.line([[271, g + 10], [271, g + 14]], { lw: 0.7, dash: [1.5, 1], digital: true, seed: 2224 })
  pen.poly(ellipse(271, g + 16.5, 3, 2.5, 10), { lw: 0.7, digital: true, seed: 2225 })
  pen.text('城', 240, 34, { size: 6 })
  pen.text('站', 286, 34, { size: 6 })
}

export function drawSeg7(c, p, t = 0, { dark = false, hud = true } = {}) {
  const local = ramp(p, P0, P1)
  const year = yearAt7(p)
  const S = eraStyle(p, dark)
  paper(c, S)
  const pen = makePen(c, S)
  const k = ease(ramp(local, 0, 0.1)) // 进场：段 6 的底座页淡出
  const grow = ramp(local, 0.04, 0.4) // 高架线从左往右架起来，站房跟着立起来
  const links = ease(ramp(local, 0.4, 0.55))

  stationCity(pen, t, { grow, links })
  underground(pen, S, t)
  shaftLink(pen, links, t)

  screenShell(pen, R2, 0)
  pen.alpha(1 - k, () => basePage(pen))
  pen.alpha(ease(ramp(year, 2024.8, 2024.86)) * (1 - ease(ramp(year, 2025.04, 2025.1))), () => instPage(pen))
  pen.alpha(ease(ramp(year, 2025.08, 2025.14)), () => sectionPage(pen))

  network(pen, t)

  if (!hud) return
  hudText(pen, year, SEG7.title, CARD)
}

/** 年份、段名、“最大”档位、胸牌文字（段 7、8、9 共用） */
export function hudText(pen, year, title, card) {
  pen.text(String(Math.floor(year)), 12, 29, { size: 24, weight: 800 })
  pen.text(title, 12, 45, { size: 11 })
  pen.poly(rrect(12, 52, 36, 16, 8), { fill: GOLD, lw: 1.2 })
  pen.text('最大', 30, 64.5, { size: 11, weight: 700, color: '#ffffff', align: 'center' })
  pen.text(card, 12, 234, { size: 10 })
}
