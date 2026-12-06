// 段 5 · iS3 与远程诊断（2018–2021.3，滑杆 5/11–6/11，档位 high；high 锚点 52.4% = 2020.5 大峡谷隧道远程诊断）
// 纯绘图：drawSeg5(c, p, t, opts)。p 是全局进度（5/11–6/11 有效），t 是秒（待机动画；减少动态效果时传 0）。
// 这是全片“画得最体面”的一段：白衬衫、胸牌、话筒，指着讲解大屏。
import { W, eraStyle, makePen, paper, smooth, ellipse, rrect } from './sketch.js'
import { hills, city } from './seg0.js'
import { strata } from './seg1.js'
import { TUNNEL } from './seg2.js'
import { tunnelBody, sensorNodes, NODES } from './seg3.js'
import { sky, snowRange, portal, rock, station, bus, BOARD_RAISED } from './seg4.js'

// Y1 取 2021.3，让 72% 落在 2020.5
const P0 = 5 / 11, P1 = 6 / 11, Y0 = 2018, Y1 = 2021.3
const clamp01 = t => Math.max(0, Math.min(1, t))
const ramp = (x, a, b) => clamp01((x - a) / (b - a))
const ease = t => t * t * (3 - 2 * t)
const frac = x => x - Math.floor(x)
const lerp = (a, b, t) => a + (b - a) * t

export const SEG5 = { p0: P0, p1: P1, y0: Y0, y1: Y1, title: 'iS3 与远程诊断', tier: 'high' }
export const yearAt5 = p => Y0 + (Y1 - Y0) * ramp(p, P0, P1)

const { TY, TR } = TUNNEL
const STEPS = ['采集', '传输', '处理', '表达', '分析', '决策'] // iS3 信息流六步（② ③）
const GOLD = '#d99a1c'
// 大屏：从段 4 的黑板位置放大到右上方
const R0 = [180, 64, 66, 48]
export const R1 = [196, 24, 118, 86]
/** 胸牌：2018.02 起科研管理部副部长（⑪） */
const CARDS = [
  { from: -Infinity, text: '2001 · 同济大学土木工程学院' },
  { from: 2018.12, text: '2018 · 同济大学科研管理部 · 副部长' },
]

function card(year) {
  let cur = CARDS[0], flip = 1
  for (const c of CARDS) if (year >= c.from) cur = c
  const d = year - CARDS[1].from
  if (Math.abs(d) < 0.06) flip = Math.abs(Math.cos(Math.PI * (d + 0.06) / 0.12))
  return { ...cur, flip }
}

/** 峡谷：远山 + 两侧陡壁（和画风定稿页的 2020 场景同一套轮廓） */
export function canyon(pen) {
  pen.poly([[0, 112], [30, 80], [55, 96], [85, 62], [118, 98], [150, 72], [175, 94], [205, 60], [240, 92], [270, 68], [300, 94], [320, 82], [320, 140], [0, 140]], { fill: '#a9bfb3', lw: 1.1, seed: 900 })
  pen.poly([[0, 140], [0, 98], [38, 106], [66, 120], [92, 134], [118, 140]], { fill: '#8faa9c', lw: 1.4, hatch: 1, seed: 901 })
  pen.poly([[320, 140], [320, 92], [282, 102], [244, 122], [214, 140]], { fill: '#8faa9c', lw: 1.4, hatch: 1, seed: 902 })
}

/** 大屏外壳：R = [x, y, w, h]；支腿落到地面 */
export function screenShell(pen, [x, y, w, h], legs = 1) {
  pen.alpha(legs, () => {
    pen.line([[x + 8, y + h], [x + 4, 138]], { lw: 1.6, seed: 829 })
    pen.line([[x + w - 8, y + h], [x + w - 4, 138]], { lw: 1.6, seed: 828 })
  })
  pen.poly(rrect(x, y, w, h, 3), { fill: '#d8d2c2', lw: 1.8, seed: 832 })
  pen.poly(rrect(x + 3, y + 3, w - 6, h - 6, 1.5), { fill: '#cfe0ee', lw: 1.2, digital: true, seed: 833 })
}

/** 一个 iS3 节点：lit 0–1 是点亮程度 */
/** 地下六个点亮的 iS3 节点 + 金色连线 + 步骤名 */
export function is3Nodes(pen, lit) {
  NODES.forEach((x, i) => {
    if (lit[i] <= 0) return
    pen.alpha(lit[i], () => {
      if (i) pen.line([[NODES[i - 1] + 5, TY - TR], [x - 5, TY - TR]], { stroke: GOLD, lw: 1.4, seed: 980 + i })
      step(pen, x, TY - TR, 4.5, 1, 986 + i)
      pen.text(STEPS[i], x, 184, { size: 7, weight: 700, align: 'center' })
    })
  })
}

/** 屏幕底部的 Science 一行 */
export function sciencePage(pen) {
  const star = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2 : 4.5; return [207 + r * Math.cos(a), 100 + r * Math.sin(a)] })
  pen.poly(star, { fill: '#f2c94c', stroke: GOLD, lw: 0.9, seed: 990 })
  pen.text('Science 中国高校十大科研突破', 214, 103, { size: 6.5 })
}

function step(pen, x, y, r, lit, seed) {
  pen.poly(ellipse(x, y, r, r, 14), { fill: lit > 0.5 ? '#f2c94c' : null, stroke: lit > 0.5 ? GOLD : 'ink', lw: 0.9 + lit, digital: lit <= 0.5, knockout: false, wash: 0.5, seed })
}

/** 屏幕内容 A：快速采集获技术发明一等奖（2017.11，①⑬） */
function awardPage(pen) {
  pen.poly(ellipse(222, 64, 10, 10, 20), { fill: '#f2c94c', stroke: GOLD, lw: 1.6, wash: 0.6, seed: 910 })
  pen.line([[216, 72], [212, 86], [218, 82], [222, 88], [222, 74]], { stroke: '#c0392b', lw: 1.2, seed: 911 })
  pen.text('1', 222, 68, { size: 11, weight: 800, align: 'center', color: '#8a5a0c' })
  pen.text('技术发明一等奖', 238, 58, { size: 9, weight: 700 })
  pen.text('安全状态快速采集', 238, 71, { size: 8 })
  pen.text('千余座隧道 · 2017', 238, 83, { size: 7 })
}

/** 屏幕内容 B：iS3 信息流六步（①⑥；② ③） */
function is3Page(pen, lit) {
  pen.text('iS3 基础设施智慧服务', 204, 40, { size: 9, weight: 700, digital: true })
  pen.text('首个开源的智慧基础设施平台', 204, 52, { size: 7 })
  STEPS.forEach((s, i) => {
    const x = 212 + i * 18
    if (i) pen.line([[x - 13.5, 74], [x - 4.5, 74]], { lw: 0.8, digital: true, seed: 920 + i })
    step(pen, x, 74, 4, lit[i], 925 + i)
    pen.text(s, x, 90, { size: 6, align: 'center' })
  })
}

/** 屏幕内容 C：川藏线隧道智能化建造（2019–2022，⑭） */
function routePage(pen) {
  pen.text('川藏线隧道智能建造', 204, 40, { size: 9, weight: 700, digital: true })
  pen.text('2019–2022', 204, 52, { size: 7 })
  pen.line([[204, 96], [222, 70], [236, 86], [256, 62], [274, 84], [292, 68], [306, 96]], { lw: 1, digital: true, seed: 930 })
  pen.line(smooth([[204, 92], [232, 90], [256, 84], [284, 88], [306, 86]], false, 6), { lw: 1.1, dash: [3, 2], stroke: '#c0392b', seed: 931 })
}

/** 屏幕内容 D：大峡谷隧道远程诊断（2020，① ④）：断面 + “10 分钟”闭环 */
export function diagPage(pen, t) {
  pen.text('远程诊断 · 大峡谷隧道', 204, 40, { size: 9, weight: 700, digital: true })
  pen.poly(ellipse(226, 72, 13, 13, 28), { lw: 1.3, digital: true, seed: 940 })
  pen.line([[215, 76], [237, 76]], { lw: 0.9, digital: true, seed: 941 })
  pen.line([[221, 63], [224, 66], [222, 68], [226, 71]], { stroke: '#c0392b', lw: 1, seed: 942 })
  pen.poly(rrect(217, 60, 13, 13, 1), { stroke: '#c0392b', lw: 0.8, dash: [2, 1.5], knockout: false, seed: 943 })
  pen.text('10 分钟', 278, 76, { size: 15, weight: 800, align: 'center', digital: true })
  pen.text('工地信息→设计反馈', 278, 90, { size: 6.5, align: 'center' })
  // 闭环箭头：绕“10 分钟”转
  const a0 = t * 0.8
  pen.line(Array.from({ length: 16 }, (_, i) => { const a = a0 + i / 15 * Math.PI * 1.6; return [278 + 27 * Math.cos(a), 71 + 15 * Math.sin(a)] }), { lw: 0.8, digital: true, seed: 944 })
}

/** 隧道和大屏之间的闭环数据线：右边往上送、左边往下回，数据包循环 */
export function loop(pen, t) {
  const up = [[270, TY - TR - 1], [270, 110]], down = [[232, 110], [232, TY - TR - 1]]
  pen.line(up, { lw: 0.9, dash: [2, 3], digital: true, seed: 950 })
  pen.line(down, { lw: 0.9, dash: [2, 3], digital: true, seed: 951 })
  const L = TY - TR - 1 - 110
  pen.dots([0, 1, 2].flatMap(k => {
    const u = frac(t * 0.3 + k / 3)
    return [[270, TY - TR - 1 - u * L, Math.sin(Math.PI * u)], [232, 110 + u * L, Math.sin(Math.PI * u)]]
  }), { size: 2.4, digital: true })
}

/** 埋深标尺：右侧竖尺 + 读数（0 → 1944 米，① ④） */
export function ruler(pen, depth) {
  pen.line([[306, 148], [306, 226]], { lw: 1.1, seed: 960 })
  for (let y = 150; y <= 226; y += 12) pen.line([[302, y], [306, y]], { lw: 0.9, seed: 961 + y })
  pen.text('最大埋深', 302, 160, { size: 7, align: 'right' })
  pen.text(`${depth} m`, 316, 237, { size: 10, weight: 700, align: 'right' })
}

/** 段尾：一条蓝色线框的“孪生隧道”从上方落下，叠在真实隧道上（交给段 6） */
export function twin(pen, k) {
  pen.shift(0, -16 * (1 - k), () => {
    pen.poly(rrect(0, TY - TR, 322, 2 * TR), { lw: 1.2, dash: [4, 2], digital: true, knockout: false, seed: 970 })
    for (let j = 0; j < 20; j++) pen.poly(ellipse(8 + j * 16, TY, 2.5, TR, 12), { lw: 0.6, digital: true, seed: 971 + j })
  })
}

export function drawSeg5(c, p, t = 0, { dark = false, hud = true } = {}) {
  const local = ramp(p, P0, P1)
  const year = yearAt5(p)
  const S = eraStyle(p, dark)
  paper(c, S)
  const pen = makePen(c, S)
  const k = ease(ramp(local, 0, 0.1)) // 进场：高原退场，回到上海；黑板放大成讲解大屏
  const tw = ease(ramp(local, 0.86, 1)) // 段尾：孪生隧道落下
  const win = (a, b, f = 0.1) => ease(ramp(year, a, a + f)) * (1 - ease(ramp(year, b - f, b)))
  const gorge = ease(ramp(year, 2019.35, 2019.75)) // 上海 → 峡谷（川藏线、大峡谷隧道）

  // 地上
  pen.alpha(1 - k, () => { sky(pen, S); snowRange(pen) })
  hills(pen)
  pen.alpha(k * (1 - gorge), () => city(pen))
  pen.alpha(gorge, () => canyon(pen))
  pen.alpha(1 - k, () => portal(pen))

  // 地面、地层：上海段是软土，峡谷段是岩层
  pen.poly(rrect(0, 138, W, 7), { fill: '#c6ae8c', lw: 1.3 })
  strata(pen, S, { labels: 0, gold: 0 })
  pen.alpha(Math.max(1 - k, gorge), () => rock(pen))

  // 地下：隧道（接段 4）+ 监测点；2018 起六个监测点依次点亮成 iS3 六步
  tunnelBody(pen, 1)
  pen.poly(rrect(0, TY - TR, 322, 2 * TR), { fill: '#cfe0ee', stroke: null, seed: 532 })
  sensorNodes(pen, t)
  const lit = STEPS.map((_, i) => ease(ramp(year, 2018.8 + i * 0.09, 2018.85 + i * 0.09)))
  is3Nodes(pen, lit)
  pen.alpha(1 - k, () => { bus(pen, t); station(pen, t) })
  pen.alpha(gorge, () => ruler(pen, Math.round(1944 * ease(ramp(year, 2019.85, 2020.35)))))
  if (tw > 0) pen.alpha(tw, () => twin(pen, tw))

  // 大屏：从黑板的位置放大；内容按年份换页
  // 黑板是抬高、左移过的（见 seg4 的 BOARD_RAISED），从那里开始放大
  const r0 = [R0[0] + BOARD_RAISED.dx, R0[1] + BOARD_RAISED.dy, R0[2], R0[3]]
  const R = r0.map((v, i) => lerp(v, R1[i], k))
  screenShell(pen, R)
  pen.alpha((1 - k) * ((t % 1) < 0.6 ? 1 : 0), () => pen.line([[R[0] + 8, R[1] + 8], [R[0] + 8, R[1] + 13]], { lw: 0.9, digital: true, seed: 834 }))
  pen.alpha(win(2018.3, 2018.78), () => awardPage(pen))
  pen.alpha(win(2018.72, 2019.4), () => is3Page(pen, lit))
  pen.alpha(win(2019.4, 2019.9), () => routePage(pen))
  const diag = ease(ramp(year, 2019.9, 2020.0))
  pen.alpha(diag, () => { diagPage(pen, t); loop(pen, t) })
  // 2020：入选 Science 中国高校十大科研突破性成果（①）
  pen.alpha(ease(ramp(year, 2020.3, 2020.4)), () => {
    sciencePage(pen)
  })

  const cd = card(year)

  if (!hud) return
  pen.text(String(Math.floor(year)), 12, 29, { size: 24, weight: 800 })
  pen.text(SEG5.title, 12, 45, { size: 11 })
  pen.poly(rrect(12, 52, 28, 16, 8), { fill: '#2f6fd6', lw: 1.2 })
  pen.text('高', 26, 64.5, { size: 11, weight: 700, color: '#ffffff', align: 'center' })
  pen.text(cd.text, 12, 234, { size: 10 })
}
