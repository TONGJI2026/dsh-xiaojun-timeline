// 段 3 · 快速感知（2012.15–2016.42，滑杆 3/11–4/11，档位 low）
// 纯绘图：drawSeg3(c, p, t, opts)。p 是全局进度（3/11–4/11 有效），t 是秒（待机动画；减少动态效果时传 0）。
import { W, eraStyle, makePen, paper, ellipse, rrect } from './sketch.js'
import { hills, city, TOWERS } from './seg0.js'
import { strata, shaft, tbm } from './seg1.js'
import { TUNNEL, river, bridge, wireTunnel, cloudPts, goldRing, book, postcard, dataLine, POSTCARDS, AWARD2_NOTE } from './seg2.js'

// 2016.42 ≈ 2016 年 6 月，段 4（援藏）从这里开始
const P0 = 3 / 11, P1 = 4 / 11, Y0 = 2012.15, Y1 = 2016.42
const clamp01 = t => Math.max(0, Math.min(1, t))
const ramp = (x, a, b) => clamp01((x - a) / (b - a))
const ease = t => t * t * (3 - 2 * t)
const frac = x => x - Math.floor(x)

export const SEG3 = { p0: P0, p1: P1, y0: Y0, y1: Y1, title: '快速感知', tier: 'low' }
export const yearAt3 = p => Y0 + (Y1 - Y0) * ramp(p, P0, P1)

const { X0, TY, TR, XT1 } = TUNNEL
const XE = 322 // 隧道在这一段延伸到画面外
const RED = '#e0533d'
// 巡检车扫到的病害（位置、在拱顶还是底部、类别）
const DEFECTS = [
  { x: 62, top: true, kind: '裂缝' }, { x: 108, top: false, kind: '渗漏' }, { x: 166, top: true, kind: '剥落' },
  { x: 222, top: false, kind: '裂缝' }, { x: 272, top: true, kind: '渗漏' },
]
const AGING_X = 194 // 服役性能退化、修复的那一环
export const NODES = [40, 90, 140, 190, 240, 290] // 段尾点云收拢成的监测点（交给段 4 的传感器）
const STARS = [[128, 10], [152, 30], [176, 8], [205, 22], [232, 6], [258, 30], [272, 12], [316, 30], [118, 70], [104, 88]]

/** 夜空：浅色主题铺一层深蓝淡彩（蓝图主题本来就是深色，只画月亮和星星） */
function night(pen, S, t) {
  if (!S.dark) pen.poly(rrect(0, 0, W, 138), { fill: '#1d2b47', stroke: null, knockout: false, wash: 0.45, seed: 700 })
  pen.poly(ellipse(298, 22, 8, 8, 24), { fill: '#f3e6b5', lw: 1.2, wash: 0.8, seed: 701 })
  pen.dots(STARS.map(([x, y], i) => [x, y, 0.45 + 0.55 * Math.abs(Math.sin(t * 0.9 + i * 2.1))]), { size: 1.5, color: '#f6e9b8' })
}

/** 楼里亮着的窗户（固定的一批，少数几扇慢慢开关） */
function windows(pen, t) {
  const pts = []
  for (const [x, w, h] of TOWERS) for (let y = 138 - h + 9.5; y < 134; y += 7) for (let cx = x + 4; cx < x + w - 2; cx += 5) {
    const r = frac(Math.sin(x * 13.1 + y * 7.7 + cx * 3.3) * 4375.5)
    const on = r < 0.06 ? Math.floor(t / 2.5 + r * 100) % 2 === 0 : r < 0.42
    if (on) pts.push([cx, y])
  }
  pen.dots(pts, { size: 2.2, color: '#f6d36b' })
}

/** 隧道里的巡检车：车身、轮子、车头的扫描环（待机时脉动） */
function inspector(pen, vx, t) {
  pen.poly(rrect(vx - 11, 203, 17, 7, 2), { fill: '#e8eef2', lw: 1.2, seed: 720 })
  pen.poly(ellipse(vx - 7, 210.5, 1.6, 1.6, 8), { fill: '#4a4f55', lw: 0.8, seed: 721 })
  pen.poly(ellipse(vx + 2, 210.5, 1.6, 1.6, 8), { fill: '#4a4f55', lw: 0.8, seed: 722 })
  pen.poly(ellipse(vx + 8, TY, 3, TR + 1.5, 18), { lw: 1.6, digital: true, seed: 723 })
  pen.alpha(0.3 + 0.3 * Math.sin(t * 4), () => pen.poly(ellipse(vx + 8, TY, 4.5, TR + 4, 18), { lw: 0.8, digital: true, seed: 724 }))
}

/** 一处病害：标记 + 红色虚线识别框 + 类别 */
function defect(pen, d, i) {
  const y = d.top ? 195.5 : 208.5, s = 750 + i * 5
  if (d.kind === '裂缝') pen.line([[d.x - 3, y - 1.5], [d.x - 1, y + 1], [d.x + 1, y - 1], [d.x + 3, y + 1.5]], { stroke: '#7a3b2e', lw: 0.9, seed: s })
  if (d.kind === '渗漏') pen.poly(ellipse(d.x, y, 2.2, 1.6, 10), { fill: '#5b9bd5', lw: 0.7, wash: 0.6, seed: s })
  if (d.kind === '剥落') pen.poly([[d.x - 2.5, y - 1], [d.x, y - 2], [d.x + 2.6, y - 0.5], [d.x + 1.5, y + 1.8], [d.x - 1.8, y + 1.4]], { fill: '#a8a191', lw: 0.8, seed: s })
  pen.poly(rrect(d.x - 6, y - 4, 12, 8, 1), { stroke: RED, lw: 1, dash: [2, 1.6], knockout: false, seed: s + 1 })
  pen.text(d.kind, d.x, d.top ? 188.5 : 221.5, { size: 7, color: RED, align: 'center' })
}

/** 围岩模型的上下包络线：随年份连续变形（拖动时就像在一次次更新） */
function envelope(pen, ver) {
  const curve = (y0, amp, f, ph) => Array.from({ length: 31 }, (_, i) => { const x = 22 + i * 10; return [x, y0 + amp * Math.sin(x * f + ph)] })
  pen.line(curve(184, 2.5, 0.045, ver), { lw: 0.9, dash: [3, 2], digital: true, seed: 740 })
  pen.line(curve(221, 2, 0.05, -ver * 0.8), { lw: 0.9, dash: [3, 2], digital: true, seed: 741 })
  pen.text('围岩模型', 316, 179, { size: 7, align: 'right', digital: true })
}

// ---------- 和段 4 共用的画面部件 ----------

/** 建成的隧道（淡蓝底）：段 2 掘进的部分 + 延伸到画面外的部分（ext 是延伸部分的透明度） */
export function tunnelBody(pen, ext = 1) {
  wireTunnel(pen, XT1 - 31, 1, Infinity)
  pen.alpha(ext, () => pen.poly(rrect(XT1 - 31, TY - TR, XE - XT1 + 31, 2 * TR), { fill: '#cfe0ee', stroke: null, seed: 531 }))
}

/** 隧道点云；conv 0–1 是向最近监测点收拢的程度 */
export function cloud(pen, ext = 1, conv = 0) {
  const pts = [...cloudPts(X0, XT1 - 31, 420), ...cloudPts(XT1 - 31, XE, 100, 1000).map(q => [q[0], q[1], q[2] * ext, q[3]])]
  pen.dots(pts.map(([x, y, a, x0]) => {
    const nx = NODES.reduce((b, n) => Math.abs(n - x0) < Math.abs(b - x0) ? n : b), ny = y < TY ? TY - TR : TY + TR
    return [x + (nx - x) * conv, y + (ny - y) * conv, a * (1 - 0.85 * conv)]
  }), { size: 1.2, digital: true })
}

/** 拱顶和底部的一排监测点（发光，待机时明暗交替） */
export function sensorNodes(pen, t) {
  pen.dots(NODES.flatMap((x, i) => [[x, TY - TR, 0.6 + 0.4 * Math.sin(t * 2 + i)], [x, TY + TR, 0.6 + 0.4 * Math.cos(t * 2 + i)]]), { size: 3.2, digital: true })
  NODES.forEach((x, i) => { pen.poly(ellipse(x, TY - TR, 3, 3, 10), { lw: 0.7, digital: true, seed: 790 + i }); pen.poly(ellipse(x, TY + TR, 3, 3, 10), { lw: 0.7, digital: true, seed: 796 + i }) })
}

/** 修复后的那一环（绿） */
export function fixedRing(pen) {
  pen.poly(ellipse(AGING_X, TY, 3.2, TR + 1, 18), { fill: '#bfe0c4', stroke: '#4c9a5b', lw: 2.4, knockout: false, wash: 0.5, seed: 771 })
}

export function drawSeg3(c, p, t = 0, { dark = false, hud = true } = {}) {
  const local = ramp(p, P0, P1)
  const year = yearAt3(p)
  const S = eraStyle(p, dark)
  paper(c, S)
  const pen = makePen(c, S)
  const k = ease(ramp(local, 0, 0.1)) // 进场：江、桥、明信片、盾构机退场，夜晚的城市出现
  const out = ease(ramp(local, 0.86, 1)) // 段尾：天亮，点云收拢成监测点
  const win = (a, b, f = 0.15) => ease(ramp(year, a, a + f)) * (1 - ease(ramp(year, b - f, b)))
  const nightA = k * (1 - out)

  // 地上：远山、城市（夜里亮灯）、淡出的桥
  hills(pen)
  pen.alpha(k, () => city(pen))
  pen.alpha(1 - k, () => bridge(pen, 1, t))
  pen.alpha(nightA, () => { night(pen, S, t); windows(pen, t) })

  // 地面、地层、淡出的江
  pen.poly(rrect(0, 138, W, 7), { fill: '#c6ae8c', lw: 1.3 })
  strata(pen, S, { labels: 0, gold: 0 })
  pen.alpha(1 - k, () => river(pen, t))

  // 地下：始发井；隧道建成（段 2 的部分 + 延伸到画面外）
  shaft(pen)
  tunnelBody(pen, k)
  // 点云：段 2 留下的 + 延伸段的；段尾向最近的监测点收拢
  const conv = ease(ramp(local, 0.86, 0.98))
  cloud(pen, k, conv)
  pen.alpha(conv, () => sensorNodes(pen, t))

  // 2013–2015：围岩建模与动态更新
  const envA = win(2013.3, 2015.0, 0.2)
  if (envA > 0) pen.alpha(envA * (0.75 + 0.25 * Math.sin(t * 2)), () => envelope(pen, (year - 2013.3) * 2.2))

  // 巡检车跑一遍隧道，经过的地方标出病害
  const vx = 28 + (304 - 28) * ease(ramp(local, 0.1, 0.6))
  pen.alpha(1 - out, () => DEFECTS.forEach((d, i) => { const a = ease(ramp(vx - d.x, 2, 14)); if (a > 0) pen.alpha(a, () => defect(pen, d, i)) }))
  // 2015：一环管片服役性能退化（红），随后修复（绿）
  const aging = ease(ramp(year, 2015.0, 2015.25)), fixed = ease(ramp(year, 2015.45, 2015.7))
  pen.alpha(aging * (1 - fixed), () => {
    pen.poly(ellipse(AGING_X, TY, 3.2, TR + 1, 18), { fill: '#f3b7a8', stroke: RED, lw: 2.4, knockout: false, wash: 0.5, seed: 770 })
    pen.alpha(1 - out, () => pen.text('性能退化', AGING_X, 226, { size: 8, weight: 700, color: RED, align: 'center' }))
  })
  pen.alpha(fixed, () => {
    fixedRing(pen)
    pen.alpha(1 - out, () => pen.text('修复', AGING_X, 226, { size: 8, weight: 700, color: '#4c9a5b', align: 'center' }))
  })
  pen.alpha(ease(ramp(local, 0.06, 0.12)) * (1 - out), () => inspector(pen, vx, t))

  // 段 2 留下的：金环、盾构机（开出画面）、传感器和数据线
  pen.alpha(1 - k, () => goldRing(pen))
  const xt = XT1 + 64 * k
  tbm(pen, xt, t * 1.5)
  pen.alpha(1 - k, () => {
    pen.dots([[xt - 27, 197], [xt - 17, 197], [xt - 8, 197]].map(([x, y], i) => [x, y, 0.5 + 0.5 * Math.abs(Math.sin(t * 2.5 + i))]), { size: 2, digital: true })
    dataLine(pen, xt, t)
    book(pen, 104, 137, 0)
    for (const [, x, y, rot, place, yr, stamp, seed] of POSTCARDS) postcard(pen, x, y, rot, place, yr, stamp, seed)
  })

  // 手持扫描仪的光束：从镜头扇形打到地面，待机时左右扫动
  // 镜头位置：人物立绘（段 3）里扫描仪镜头，卡片坐标；由 figures.js 里那张立绘的摆放算出来，换图或改摆放要一起改
  const lx = 174.7, ly = 57.5, gx = 226 + 12 * Math.sin(t * 0.9)
  pen.alpha(k * (1 - out), () => {
    pen.poly([[lx, ly], [gx - 12, 138], [gx + 12, 138]], { fill: '#7fd3f0', stroke: null, knockout: false, wash: 0.25, seed: 730 })
    pen.line([[lx, ly], [gx - 12, 138]], { lw: 0.7, dash: [2, 2], digital: true, seed: 731 })
    pen.line([[lx, ly], [gx + 12, 138]], { lw: 0.7, dash: [2, 2], digital: true, seed: 732 })
    pen.line([[gx - 12, 138], [gx + 12, 138]], { lw: 1.6, digital: true, seed: 733 })
  })

  // 事件的手写标注（同一位置，前后接替）
  const note = (txt, a) => pen.alpha(a, () => pen.text(txt, 316, 52, { size: 9, align: 'right' }))
  note(AWARD2_NOTE, 1 - k)
  note('地下工程数字化安全监控', win(2012.55, 2013.35)) // 不带年份，避免压到安全帽
  note('隧道围岩建模与动态更新', win(2013.35, 2014.95))
  note('盾构隧道服役性能 · 2015', win(2014.95, 2016.0))

  if (!hud) return
  pen.text(String(Math.floor(year)), 12, 29, { size: 24, weight: 800 })
  pen.text(SEG3.title, 12, 45, { size: 11 })
  pen.poly(rrect(12, 52, 28, 16, 8), { fill: '#5b9bd5', lw: 1.2 })
  pen.text('低', 26, 64.5, { size: 11, weight: 700, align: 'center' })
  pen.text('2001 · 同济大学土木工程学院', 12, 234, { size: 10 })
}
