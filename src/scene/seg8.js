// 段 8 · 隧道智能体（2025.4–2026，滑杆 8/11–9/11，档位 max）
// 纯绘图：drawSeg8(c, p, t, opts)。p 是全局进度（8/11–9/11 有效），t 是秒（待机动画；减少动态效果时传 0）。
// 隧道智能体管隧道的全过程：勘察（多源地质预报）→ 设计（支护参数自己调）→ 建造（盾构按指令掘进、自己纠偏），
// 再把建造中的数据回到勘察，形成闭环。画面：地上接段 7 的站和城；地下一条新线从竖井出发，
// 上方一个“智”节点带着三步闭环；大屏是智能体的对话记录。具体数字只是示意，不对应某个工程。
import { eraStyle, makePen, paper, ellipse, rrect } from './sketch.js'
import { tbm } from './seg1.js'
import { screenShell } from './seg5.js'
import { R2, network } from './seg6.js'
import { stationCity, underground, shaftLink, sectionPage, hudText } from './seg7.js'

const P0 = 8 / 11, P1 = 9 / 11, Y0 = 2025.4, Y1 = 2026
const clamp01 = t => Math.max(0, Math.min(1, t))
const ramp = (x, a, b) => clamp01((x - a) / (b - a))
const ease = t => t * t * (3 - 2 * t)
const frac = x => x - Math.floor(x)
const lerp = (a, b, t) => a + (b - a) * t

export const SEG8 = { p0: P0, p1: P1, y0: Y0, y1: Y1, title: '隧道智能体', tier: 'max' }
export const yearAt8 = p => Y0 + (Y1 - Y0) * ramp(p, P0, P1)

const GOLD = '#d99a1c'
const CARD = '2023 · 土木信息技术教育部工程研究中心 · 主任'

/** 新线：竖井在 x 190–198，隧道中心 y = NY，半径 NR；盾构从 XS 掘进到 XE；前方 x 250–266 有一条破碎带 */
export const NEWLINE = { NY: 168, NR: 9, XS: 206, XE: 300 }
const { NY, NR, XS, XE } = NEWLINE
/** “智”节点（段 9 的网络节点） */
export const AGENT = [152, 166]
const STEPS = ['勘察', '设计', '建造']
const STEP_AT = [2025.45, 2025.62, 2025.78] // 三步各自开始的年份
const BUILD = [2025.78, 2025.97] // 盾构从 XS 掘进到 XE

/** 盾构刀盘位置 */
export const faceAt = year => lerp(XS, XE, ease(ramp(year, BUILD[0], BUILD[1])))

/** 竖井 + 已建成的新线（x 198 到 built） */
export function newLine(pen, built, { gold = 0 } = {}) {
  pen.poly(rrect(190, 138, 8, NY + NR - 138), { fill: '#e8e2d2', lw: 1.2, seed: 2300 })
  if (built > 198) {
    pen.poly(rrect(198, NY - NR, built - 198, 2 * NR), { fill: '#cfe0ee', lw: 1.3, seed: 2301 })
    for (let x = 204; x < built - 2; x += 7) pen.poly(ellipse(x, NY, 2, NR, 10), { lw: 0.5, digital: true, seed: 2302 + x })
  }
  if (gold > 0) pen.alpha(gold, () => pen.poly(rrect(198, NY - NR, built - 198, 2 * NR), { stroke: GOLD, lw: 1.6, knockout: false, seed: 2303 }))
}

/** 破碎带：一条斜的软弱带；found 0–1 是被预报出来的程度（红色虚线框 + 标签） */
function fault(pen, found) {
  pen.poly([[250, 146], [258, 146], [268, 192], [260, 192]], { fill: '#a98a6c', lw: 0.8, hatch: 1.4, seed: 2310 })
  if (found > 0) pen.alpha(found, () => {
    pen.poly([[246, 144], [262, 144], [272, 194], [256, 194]], { stroke: '#d64545', lw: 1, dash: [3, 2], knockout: false, seed: 2311 })
    pen.text('破碎带', 274, 160, { size: 6.5, color: '#d64545' })
  })
}

/** 多源地质预报：从刀盘向前发出的三种信号（地震波的弧、电磁的折线、超前钻探的直线） */
function forecast(pen, xf, a, t) {
  if (a <= 0) return
  pen.alpha(a, () => {
    for (let i = 0; i < 3; i++) {
      const r = 8 + frac(t * 0.5 + i / 3) * 40
      pen.alpha(1 - r / 48, () => pen.line(Array.from({ length: 9 }, (_, j) => { const q = (j / 8 - 0.5) * 1.1; return [xf + r * Math.cos(q), NY + r * Math.sin(q)] }), { lw: 0.8, digital: true, seed: 2320 + i }))
    }
    pen.line(Array.from({ length: 9 }, (_, j) => [xf + 4 + j * 5, NY - 6 + (j % 2 ? -2.5 : 2.5)]), { lw: 0.6, digital: true, seed: 2325 })
    pen.line([[xf + 4, NY + 2], [xf + 46, NY + 2]], { lw: 0.8, dash: [2, 1.5], digital: true, seed: 2326 })
    pen.text('多源地质预报', xf + 2, NY + NR + 9, { size: 6, digital: true })
  })
}

/** 设计：前方规划好的管环（虚线）；破碎带附近加密、描金（加强支护） */
function plan(pen, from, a) {
  if (a <= 0) return
  pen.alpha(a, () => {
    for (let x = from + 4; x < XE + 4; x += 7) {
      const near = x > 244 && x < 276
      pen.poly(ellipse(x, NY, 2, NR, 10), { stroke: near ? GOLD : 'ink', lw: near ? 1 : 0.5, dash: [1.5, 1.5], digital: !near, knockout: false, seed: 2330 + x })
      if (near) pen.poly(ellipse(x + 3.5, NY, 2, NR, 10), { stroke: GOLD, lw: 0.8, dash: [1.5, 1.5], knockout: false, seed: 2370 + x })
    }
    pen.text('加强支护', 244, NY - NR - 4, { size: 6, color: GOLD })
  })
}

/** “智”节点和三步闭环：当前这一步描金，一个光点沿环转 */
export function agent(pen, stage, a, t, { links = [] } = {}) {
  if (a <= 0) return
  const [cx, cy] = AGENT, R = 13
  pen.alpha(a, () => {
    for (const q of links) pen.line([[cx, cy], q], { lw: 0.8, dash: [2, 1.5], digital: true, seed: 2400 + Math.round(q[0]) })
    pen.poly(ellipse(cx, cy, R, R, 30), { lw: 0.8, digital: true, knockout: false, seed: 2410 })
    const ang = i => -Math.PI / 2 + i * Math.PI * 2 / 3
    STEPS.forEach((s, i) => {
      const x = cx + R * Math.cos(ang(i)), y = cy + R * Math.sin(ang(i)), on = stage[i]
      pen.poly(ellipse(x, y, 2.6, 2.6, 10), { fill: on > 0.5 ? '#f2c94c' : '#eaf6fb', stroke: on > 0.5 ? GOLD : 'ink', lw: 0.8, digital: on <= 0.5, seed: 2420 + i })
      const lx = x + (i === 0 ? 0 : i === 1 ? 4.5 : -4.5), ly = y + (i === 0 ? -4 : 2.2)
      pen.alpha(0.45 + 0.55 * on, () => pen.text(s, lx, ly, { size: 6, weight: 700, color: on > 0.5 ? GOLD : 'ink', align: i === 0 ? 'center' : i === 1 ? 'left' : 'right' }))
    })
    const u = -Math.PI / 2 + t * 1.2
    pen.dots([[cx + R * Math.cos(u), cy + R * Math.sin(u), 1]], { size: 2.4, digital: true })
    pen.poly(ellipse(cx, cy, 6.5, 6.5, 18), { fill: '#7fd3f0', lw: 1.2, digital: true, wash: 0.8, seed: 2430 })
    pen.text('智', cx, cy + 3, { size: 7.5, weight: 800, digital: true, align: 'center' })
  })
}

// ---------- 屏幕：智能体的对话记录（R2 内：x 229–313，y 13–71） ----------

const LOG = [
  ['勘察', '前方 26 m 疑似破碎带'],
  ['设计', '支护参数已加强'],
  ['建造', '推力 −8% · 姿态纠偏'],
]
export function chatPage(pen, shown, cur, t) {
  pen.text('隧道智能体', 232, 23, { size: 8, weight: 700, digital: true })
  LOG.forEach(([tag, msg], i) => {
    if (shown[i] <= 0) return
    const y = 29 + i * 13.5
    pen.alpha(shown[i], () => {
      pen.poly(rrect(231, y, 80, 11, 3), { fill: i === cur ? '#fff3c4' : '#eaf6fb', stroke: i === cur ? GOLD : 'ink', lw: 0.7, digital: i !== cur, knockout: false, seed: 2500 + i })
      pen.text(tag, 234, y + 7.8, { size: 5.8, weight: 700, color: GOLD })
      pen.text(msg, 247, y + 7.8, { size: 5.6 })
      if (i === cur && t % 1 < 0.6) pen.line([[309, y + 2.5], [309, y + 8.5]], { lw: 0.7, digital: true, seed: 2510 })
    })
  })
}

export function drawSeg8(c, p, t = 0, { dark = false, hud = true } = {}) {
  const local = ramp(p, P0, P1)
  const year = yearAt8(p)
  const S = eraStyle(p, dark)
  paper(c, S)
  const pen = makePen(c, S)
  const k = ease(ramp(local, 0, 0.1)) // 进场：段 7 的剖面页淡出；竖井、新线起点、“智”节点淡入
  const stage = STEP_AT.map(a => ease(ramp(year, a, a + 0.04)))
  const cur = year < STEP_AT[1] ? 0 : year < STEP_AT[2] ? 1 : 2
  const xf = faceAt(year)
  const found = ease(ramp(year, 2025.55, 2025.6))

  stationCity(pen, t)
  underground(pen, S, t)
  shaftLink(pen, 1, t)

  // 新线：竖井和隧道；破碎带；预报、规划的管环；盾构
  pen.alpha(k, () => {
    fault(pen, found)
    newLine(pen, xf - 30)
    plan(pen, xf, stage[1] * (1 - ease(ramp(year, BUILD[1] - 0.02, BUILD[1]))))
    pen.shift(0, NY - 203, () => tbm(pen, xf, t * 3))
    forecast(pen, xf, stage[0] * (1 - stage[2] * 0.6), t)
  })
  agent(pen, stage, k, t, { links: [[xf - 14, NY - NR], [152, 192]] })

  screenShell(pen, R2, 0)
  pen.alpha(1 - k, () => sectionPage(pen))
  pen.alpha(k, () => chatPage(pen, stage, cur, t))

  network(pen, t)

  if (!hud) return
  hudText(pen, year, SEG8.title, CARD)
}
