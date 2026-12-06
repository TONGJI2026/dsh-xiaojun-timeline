// 段 4 · 援藏（2016.42–2018，滑杆 4/11–5/11，档位 high）
// 纯绘图：drawSeg4(c, p, t, opts)。p 是全局进度（4/11–5/11 有效），t 是秒（待机动画；减少动态效果时传 0）。
// 画面约定：雪山和高原草甸，不画任何宗教建筑、经幡或具体地标。
import { W, eraStyle, makePen, paper, ellipse, rrect } from './sketch.js'
import { hills, city } from './seg0.js'
import { strata, shaft } from './seg1.js'
import { TUNNEL } from './seg2.js'
import { tunnelBody, cloud, sensorNodes, fixedRing, NODES } from './seg3.js'

const P0 = 4 / 11, P1 = 5 / 11, Y0 = 2016.42, Y1 = 2018
const clamp01 = t => Math.max(0, Math.min(1, t))
const ramp = (x, a, b) => clamp01((x - a) / (b - a))
const ease = t => t * t * (3 - 2 * t)
const frac = x => x - Math.floor(x)

export const SEG4 = { p0: P0, p1: P1, y0: Y0, y1: Y1, title: '援藏', tier: 'high' }
export const yearAt4 = p => Y0 + (Y1 - Y0) * ramp(p, P0, P1)

const { TY, TR } = TUNNEL
const CHALK = '#f4f1e6'
const PEAKS = [[70, 78], [124, 74], [176, 70], [232, 66], [290, 72]]
/** 胸牌：援藏期间换成西藏大学（⑪ ⑫ ⑮），2017.12 回同济 */
const CARDS = [
  { from: -Infinity, text: '2001 · 同济大学土木工程学院' },
  { from: 2016.5, text: '2016 · 西藏大学工学院 · 教授、学科带头人' },
  { from: 2017.92, text: '2001 · 同济大学土木工程学院' },
]

function card(year) {
  let cur = CARDS[0], flip = 1
  for (const c of CARDS) if (year >= c.from) cur = c
  for (const c of CARDS.slice(1)) {
    const d = year - c.from
    if (Math.abs(d) < 0.06) flip = Math.abs(Math.cos(Math.PI * (d + 0.06) / 0.12))
  }
  return { ...cur, flip }
}

/** 高原的天：浅色主题铺一层天蓝（蓝图主题不铺） */
export function sky(pen, S) {
  if (!S.dark) pen.poly(rrect(0, 0, W, 138), { fill: '#7fb2e5', stroke: null, knockout: false, wash: 0.22, seed: 800 })
}

/** 雪山：一排山峰 + 雪顶 */
export function snowRange(pen) {
  pen.poly([[0, 138], [0, 104], [22, 92], [44, 100], ...PEAKS.flatMap(([x, y], i) => [[x, y], [x + 26, [96, 90, 92, 88, 86][i]]]), [320, 86], [320, 138]], { fill: '#a9b7c6', lw: 1.3, seed: 810 })
  PEAKS.forEach(([x, y], i) => pen.poly([[x - 10, y + 9], [x, y], [x + 9, y + 8], [x + 5, y + 6], [x + 2, y + 10], [x - 3, y + 6.5]], { fill: '#ffffff', lw: 1, seed: 811 + i }))
}

/** 右侧山坡上的隧道洞口（拱形洞门） */
export function portal(pen) {
  pen.poly([[246, 138], [258, 118], [276, 104], [300, 98], [320, 96], [320, 138]], { fill: '#a99f8f', lw: 1.5, hatch: 0.6, seed: 820 })
  const arch = (r, x0, x1) => [[x0, 138], ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI + i / 12 * Math.PI; return [286 + r * Math.cos(a), 124 + r * Math.sin(a)] }), [x1, 138]]
  pen.poly(arch(16, 270, 302), { fill: '#d8d2c2', lw: 1.6, seed: 821 })
  pen.poly(arch(11.5, 274.5, 297.5), { fill: '#3d4249', lw: 1.2, wash: 0.7, seed: 822 })
  pen.text('高原隧道', 286, 94, { size: 7, align: 'center' })
}

/** 岩层：代替段 1–3 的软土地层 */
export function rock(pen) {
  const wave = (y, amp, ph, f) => Array.from({ length: 17 }, (_, i) => [i * 20, y + amp * Math.sin(i * f + ph)])
  pen.poly(rrect(0, 145, W, 95), { fill: '#b9ad9c', stroke: null, seed: 870 })
  pen.poly([...wave(170, 3, 1, 0.9), [320, 240], [0, 240]], { fill: '#a3a6a8', lw: 1, seed: 871 })
  pen.poly([...wave(222, 2.5, 2, 0.7), [320, 240], [0, 240]], { fill: '#8f929c', lw: 1, seed: 872 })
  for (let i = 0; i < 16; i++) {
    const x = 10 + frac(Math.sin(i * 91.7) * 999.1) * 300, y = 150 + frac(Math.sin(i * 37.3) * 777.7) * 84
    pen.line([[x, y], [x + 7, y - 5]], { lw: 0.6, seed: 875 + i })
  }
}

/** 黑板（段尾变成大屏）：hours 授课学时，ticks 毕设人数，write 当前这一行写到哪，scr 变成屏幕的程度 */
// 人物立绘举粉笔的手比较高：黑板抬高、左移（人物站在黑板左边，粉笔尖落在正在写的那一行），支腿加长到地面
export const BOARD_RAISED = { dx: -26, dy: -30 }
function board(pen, { hours, ticks, write, scr, t, legTo = 138 }) {
  pen.line([[188, 112], [184, legTo]], { lw: 1.6, seed: 829 })
  pen.line([[238, 112], [242, legTo]], { lw: 1.6, seed: 828 })
  pen.alpha(1 - scr, () => pen.poly(rrect(180, 64, 66, 48, 2), { fill: '#8d6e4f', lw: 1.8, seed: 830 }))
  pen.alpha(scr, () => pen.poly(rrect(180, 64, 66, 48, 3), { fill: '#d8d2c2', lw: 1.8, seed: 832 }))
  pen.alpha(1 - scr, () => pen.poly(rrect(183, 67, 60, 42, 1), { fill: '#2f4a3a', lw: 1.1, wash: 0.75, seed: 831 }))
  pen.alpha(scr, () => {
    pen.poly(rrect(183, 67, 60, 42, 1.5), { fill: '#cfe0ee', lw: 1.2, digital: true, seed: 833 })
    if ((t % 1) < 0.6) pen.line([[188, 72], [188, 77]], { lw: 0.9, digital: true, seed: 834 })
  })
  pen.alpha(1 - scr, () => {
    const scrib = (x0, x1, y, ph) => {
      const n = Math.max(2, Math.round((x1 - x0) / 2))
      pen.line(Array.from({ length: n }, (_, i) => { const x = x0 + (x1 - x0) * i / (n - 1); return [x, y + 0.8 * Math.sin(x * 1.3 + ph)] }), { stroke: CHALK, lw: 0.7, seed: 835 + ph })
    }
    // 正在写的一行（跟着粉笔尖）和已经写好的两行
    scrib(184.5, 187.5 + 5 * write, 78.5, 0)
    scrib(210, 238, 86, 1)
    scrib(210, 231, 92, 2)
    // 隧道断面小草图：圆 + 四个传感器点
    pen.poly(ellipse(199, 91, 7, 7, 20), { stroke: CHALK, lw: 0.9, knockout: false, seed: 840 })
    pen.dots([[199, 84], [206, 91], [199, 98], [192, 91]], { size: 1.8, color: CHALK })
    pen.text(`授课 ${hours} 学时`, 241, 75, { size: 7, color: CHALK, align: 'right' })
    if (ticks > 0) {
      pen.text('毕设', 186, 107, { size: 6, color: CHALK })
      for (let i = 0; i < ticks; i++) pen.line([[199 + i * 2.6, 101.5], [199 + i * 2.6, 106.5]], { stroke: CHALK, lw: 0.8, seed: 845 + i })
    }
  })
}

/** 研讨会横幅（红底白字），从上方垂下来 */
function banner(pen, drop) {
  pen.shift(0, -26 * (1 - drop), () => {
    pen.line([[182, -2], [186, 10]], { lw: 0.8, seed: 855 })
    pen.line([[312, -2], [308, 10]], { lw: 0.8, seed: 856 })
    pen.poly(rrect(180, 9, 134, 15, 1.5), { fill: '#c0392b', lw: 1.3, wash: 0.7, seed: 857 })
    pen.text('首届高原土木研讨会 · 2017', 247, 20.3, { size: 8, weight: 700, color: '#fff7ea', align: 'center' })
  })
}

/** “双一流”方案文稿 */
function doc(pen, x, y, rot) {
  pen.shift(x, y, () => {
    pen.poly(rrect(-16, -16, 32, 32, 1), { fill: '#fbf6e8', lw: 1.2, seed: 860 })
    pen.text('“双一流”', 0, -7, { size: 6, weight: 700, align: 'center' })
    pen.text('建设方案', 0, 0, { size: 6, align: 'center' })
    for (const yy of [5, 8.5, 12]) pen.line([[-11, yy], [11, yy]], { lw: 0.5, seed: 861 + yy })
  }, 1, 1, rot)
}

/** 实时监测中心：小机房 + 天线 + 太阳能板；信号弧会一闪一闪 */
export function station(pen, t) {
  pen.poly(rrect(20, 124, 22, 14, 1.5), { fill: '#d8d2c2', lw: 1.4, seed: 865 })
  pen.poly(rrect(24, 127.5, 9, 5.5, 0.8), { fill: '#2f3a44', lw: 0.9, seed: 866 })
  pen.line([[25.5, 131], [28, 129.5], [30, 130.5], [32, 129]], { lw: 0.6, digital: true, seed: 867 })
  pen.line([[36, 124], [36, 107]], { lw: 1.1, seed: 868 })
  pen.poly(ellipse(36, 106, 1.6, 1.6, 8), { fill: '#d6342b', lw: 0.8, seed: 869 })
  for (const r of [4, 7]) pen.alpha(0.4 + 0.6 * Math.abs(Math.sin(t * 2 - r)), () => {
    pen.line(Array.from({ length: 7 }, (_, i) => { const a = -Math.PI * 0.8 + i / 6 * Math.PI * 0.6; return [36 + r * Math.cos(a), 106 + r * Math.sin(a)] }), { lw: 0.7, digital: true, seed: 880 + r })
  })
  pen.poly([[44, 127], [56, 123], [58, 129], [46, 133]], { fill: '#4a6fa5', lw: 1, seed: 886 })
  pen.line([[51, 131], [51, 138]], { lw: 1, seed: 887 })
  pen.text('监测中心', 40, 117, { size: 7 })
}

/** 监测点 → 数据总线 → 监测中心，数据包往上走 */
export function bus(pen, t) {
  pen.line([[NODES[NODES.length - 1], 186], [31, 186], [31, 138]], { lw: 0.8, dash: [3, 2], digital: true, seed: 890 })
  NODES.forEach((x, i) => pen.line([[x, TY - TR - 2], [x, 186]], { lw: 0.6, digital: true, seed: 891 + i }))
  const L1 = NODES[NODES.length - 1] - 31, L = L1 + 48
  pen.dots(Array.from({ length: 4 }, (_, k) => {
    const d = frac(t * 0.12 + k / 4) * L
    return d < L1 ? [NODES[NODES.length - 1] - d, 186, 1] : [31, 186 - (d - L1), 1]
  }), { size: 2.4, digital: true })
}

export function drawSeg4(c, p, t = 0, { dark = false, hud = true } = {}) {
  const local = ramp(p, P0, P1)
  const year = yearAt4(p)
  const S = eraStyle(p, dark)
  paper(c, S)
  const pen = makePen(c, S)
  const k = ease(ramp(local, 0, 0.1)) // 进场：上海淡出，雪山高原淡入；软土换成岩层
  const scr = ease(ramp(local, 0.88, 1)) // 段尾：黑板变成大屏，交给段 5
  const win = (a, b, f = 0.12) => ease(ramp(year, a, a + f)) * (1 - ease(ramp(year, b - f, b)))

  // 地上：天、雪山、草甸、（淡出的）城市、洞口
  pen.alpha(k, () => { sky(pen, S); snowRange(pen) })
  hills(pen)
  pen.alpha(1 - k, () => city(pen))
  pen.alpha(k, () => portal(pen))

  // 地面、地层（软土淡出，岩层淡入）
  pen.poly(rrect(0, 138, W, 7), { fill: '#c6ae8c', lw: 1.3 })
  strata(pen, S, { labels: 0, gold: 0 })
  pen.alpha(k, () => rock(pen))

  // 地下：隧道 + 监测点（接段 3）；始发井、点云残影、绿环淡出
  pen.alpha(1 - k, () => shaft(pen))
  tunnelBody(pen, 1)
  pen.alpha(k, () => pen.poly(rrect(0, TY - TR, 322, 2 * TR), { fill: '#cfe0ee', stroke: null, seed: 532 })) // 进场后整条一块底色，没有拼缝
  pen.alpha(1 - k, () => { cloud(pen, 1, 1); fixedRing(pen) })
  sensorNodes(pen, t)

  // 2017：提出高原基础设施实时监测中心——监测点连成总线，数据送到地面的监测中心
  const mon = ease(ramp(year, 2017.55, 2017.7))
  pen.alpha(mon, () => { bus(pen, t); station(pen, t) })

  // 黑板：授课学时一路累加到 288，毕设 9 人记成 9 道
  const hours = Math.round(288 * ramp(year, 2016.6, 2017.75))
  const ticks = Math.floor(9 * ramp(year, 2016.95, 2017.25) + 1e-6)
  // 人物立绘不会动，正在写的那一行停在写了一半
  const { dx, dy } = BOARD_RAISED
  pen.alpha(k, () => pen.shift(dx, dy, () => board(pen, { hours, ticks, write: 0.6, scr, t, legTo: 138 - dy })))

  // “双一流”方案文稿飞到左侧；研讨会横幅垂下
  const fly = ease(ramp(year, 2017.3, 2017.42))
  if (fly > 0) pen.alpha(Math.min(1, fly * 2) * (1 - scr), () => doc(pen, 88 - 70 * (1 - fly), 102 - 60 * (1 - fly), -6 - 30 * (1 - fly)))
  const drop = ease(ramp(year, 2017.42, 2017.52))
  if (drop > 0) pen.alpha(1 - scr, () => banner(pen, drop))

  const cd = card(year)

  // 事件的手写标注（同一位置，前后接替）
  // 黑板抬高后会压住右上角，标注挪到黑板下方
  const ny = 100
  const note = (txt, a) => pen.alpha(a, () => pen.text(txt, 316, ny, { size: 9, align: 'right' }))
  note('援藏 · 西藏大学工学院 · 2016', win(2016.55, 2016.95))
  note('指导 9 名毕业设计', win(2016.95, 2017.3))
  note('执笔“双一流”建设方案', win(2017.3, 2017.55))
  note('提出高原基础设施实时监测中心', win(2017.55, 2017.85))

  if (!hud) return
  pen.text(String(Math.floor(year)), 12, 29, { size: 24, weight: 800 })
  pen.text(SEG4.title, 12, 45, { size: 11 })
  pen.poly(rrect(12, 52, 28, 16, 8), { fill: '#2f6fd6', lw: 1.2 })
  pen.text('高', 26, 64.5, { size: 11, weight: 700, color: '#ffffff', align: 'center' })
  pen.text(cd.text, 12, 234, { size: 10 })
}
