// 段 2 · 数字隧道（2007–2012.1，滑杆 2/11–3/11，档位 low；low 锚点 25.5% = 2011.11 建养一体获奖）
// 纯绘图：drawSeg2(c, p, t, opts)。p 是全局进度（2/11–3/11 有效），t 是秒（待机动画；减少动态效果时传 0）。
import { W, eraStyle, makePen, paper, smooth, ellipse, rrect } from './sketch.js'
import { hills, city } from './seg0.js'
import { strata, expo, raisedDesk, shaft, tbm, AWARD_NOTE } from './seg1.js'

// Y1 取 2012.15，让 low 锚点落在 2011.11
const P0 = 2 / 11, P1 = 3 / 11, Y0 = 2007, Y1 = 2012.15
const clamp01 = t => Math.max(0, Math.min(1, t))
const ramp = (x, a, b) => clamp01((x - a) / (b - a))
const ease = t => t * t * (3 - 2 * t)
const frac = x => x - Math.floor(x)

export const SEG2 = { p0: P0, p1: P1, y0: Y0, y1: Y1, title: '数字隧道', tier: 'low' }
export const yearAt2 = p => Y0 + (Y1 - Y0) * ramp(p, P0, P1)

const FX = 148 // 站立人物立绘的脚底中点 x（figures.js 用它对齐）
const TY = 202, TR = 10 // 隧道中心线 y、半径
const X0 = 18, XT0 = 51, XT1 = 296 // 始发井内壁；盾构刀盘起点、终点
const GOLD_X = 200 // 获奖时描金的那一环（江底）
/** 隧道几何，给段 3 用 */
export const TUNNEL = { X0, TY, TR, XT1, FX }

/** 江：左岸到画面右边；水面有几道随时间漂移的波纹 */
export function river(pen, t) {
  pen.poly([[198, 137.5], [206, 146], [220, 153], [240, 157], [320, 157], [320, 137.5]], { fill: '#9cc3dc', lw: 1.3, seed: 500, wash: 0.5 })
  for (let i = 0; i < 6; i++) {
    const x = 214 + ((i * 19 + t * 5) % 110), y = 141.5 + (i % 3) * 4.5
    pen.line([[x, y], [x + 7, y]], { lw: 0.7, seed: 510 + i })
  }
}

/** 斜拉桥：两座塔、扇形拉索；hi = 养护数字化（桥面描成蓝色墨线，拉索上的传感器闪烁） */
export function bridge(pen, hi, t) {
  pen.poly([[192, 138], [206, 113], [210, 113], [198, 138]], { fill: '#d8d2c2', lw: 1.2, seed: 520 })
  for (const px of [234.5, 294.5]) {
    pen.poly(rrect(px - 2.5, 117.5, 5, 38), { fill: '#bdb6a6', lw: 1.3, hatch: 0.8 })
    pen.poly(rrect(px - 2, 80, 4, 34), { fill: '#d8d2c2', lw: 1.5 })
    for (const d of [-24, -16, -8, 8, 16, 24]) pen.line([[px, 83 + Math.abs(d) * 0.25], [px + d, 113]], { lw: 0.6 })
  }
  pen.poly(rrect(206, 113, 114, 4.5), { fill: '#d8d2c2', lw: 1.5 })
  pen.alpha(hi, () => {
    pen.line([[206, 113], [320, 113]], { lw: 1.2, digital: true, seed: 525 })
    pen.line([[206, 117.5], [320, 117.5]], { lw: 1.2, digital: true, seed: 526 })
    const pts = []
    for (const px of [234.5, 294.5]) for (const d of [-16, 16]) pts.push([px + d * 0.5, (83 + Math.abs(d) * 0.25 + 113) / 2, 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + px + d))])
    pen.dots(pts, { size: 2.2, digital: true })
  })
}

/** 线框隧道：从始发井到盾构机尾部。density 0–1：纵向线 3→7 条、环距 16→8；scanX 左边的部分已变成点云，不再画线框 */
export function wireTunnel(pen, tail, density, scanX) {
  if (tail - X0 < 2) return
  pen.poly(rrect(X0, TY - TR, tail - X0, 2 * TR), { fill: '#cfe0ee', stroke: null, seed: 530 })
  const from = Math.max(X0, scanX)
  const n = Math.round(3 + 4 * density)
  if (tail - from > 1) for (let i = 0; i < n; i++) {
    const y = TY - TR * Math.cos(Math.PI * i / (n - 1))
    const edge = i === 0 || i === n - 1
    pen.line([[from, y], [tail, y]], { lw: edge ? 1.2 : 0.6, digital: true, seed: 540 + i })
  }
  const gap = 16 - 8 * density
  for (let j = 0; X0 + gap * (j + 0.5) < tail - 1; j++) {
    const x = X0 + gap * (j + 0.5)
    if (x > from) pen.poly(ellipse(x, TY, 2.5, TR, 14), { lw: 0.7, digital: true, seed: 560 + j })
  }
}

/** 隧道表面上固定的一批点（伪随机，拖动时不跳）：x 在 from–to 之间，n 个，salt 换一批 */
export function cloudPts(from, to, n, salt = 0) {
  const pts = []
  for (let i = 0; i < n; i++) {
    const x = from + frac(Math.sin((i + salt) * 12.9898) * 43758.5453) * (to - from)
    const th = frac(Math.sin((i + salt) * 78.233) * 12345.678) * Math.PI * 2
    pts.push([x + 2.5 * Math.sin(th), TY - TR * Math.cos(th), Math.sin(th) > 0 ? 1 : 0.45, x])
  }
  return pts
}

/** 点云：只画 x < upTo 的部分 */
function pointCloud(pen, upTo) {
  pen.dots(cloudPts(X0, XT1 - 31, 420).filter(q => q[3] < upTo), { size: 1.2, digital: true })
}

/** 江底描金的一环（建养一体） */
export function goldRing(pen) {
  pen.poly(ellipse(GOLD_X, TY, 3.2, TR + 1, 18), { fill: '#f2c94c', stroke: '#d99a1c', lw: 2.4, knockout: false, wash: 0.4, seed: 570 })
  pen.text('建养一体', GOLD_X, 226, { size: 8, weight: 700, align: 'center' })
}

/** 平放的书（专著）；飞入时带旋转 */
export function book(pen, x, y, rot) {
  pen.shift(x, y, () => {
    pen.poly([[-13, -2], [13, -2], [16, -7], [-10, -7]], { fill: '#9a4b3c', lw: 1.3, seed: 600 })
    pen.poly(rrect(-13, -2, 26, 4), { fill: '#fbf6e8', lw: 1.2, seed: 601 })
    pen.line([[-12, 0], [12, 0]], { lw: 0.4, seed: 602 })
    pen.line([[-5, -4.5], [9, -4.5]], { stroke: '#f2c94c', lw: 0.9, seed: 603 })
  }, 1, 1, rot)
}

/** 访学明信片：钉在右上角。不画任何校徽、建筑或标志，只写地名和年份 */
export function postcard(pen, x, y, rot, place, yr, stamp, seed) {
  pen.shift(x, y, () => {
    pen.poly(rrect(-20, -11, 40, 22, 1.5), { fill: '#fbf6e8', lw: 1.2, seed })
    pen.poly(rrect(11, -8, 6, 7), { fill: stamp, lw: 0.8, seed: seed + 1 })
    pen.text(place, -16, -1, { size: 8, weight: 700 })
    pen.text(yr, -16, 7, { size: 6 })
    pen.line([[2, 4], [13, 4]], { lw: 0.5, seed: seed + 2 })
    pen.line([[2, 7.5], [11, 7.5]], { lw: 0.5, seed: seed + 3 })
    pen.poly(ellipse(0, -10, 2.2, 2.2, 10), { fill: '#d6342b', lw: 0.9, seed: seed + 4 })
  }, 1, 1, rot)
}

/** 人物立绘（段 2，托笔记本）里笔记本底座的位置，卡片坐标；由 figures.js 里那张立绘的摆放算出来，换图或改摆放要一起改 */
export const LAPTOP = [175.4, 67.1]
/** 盾构机到笔记本的数据线（虚线 + 往上走的数据包） */
export function dataLine(pen, xt, t, end = LAPTOP) {
  const sx = xt - 16, [ex, ey] = end
  const path = smooth([[sx, 193], [sx, 170], [(sx + ex) / 2, Math.min(152, (170 + ey) / 2)], [ex, ey]], false, 10)
  pen.line(path, { lw: 0.9, dash: [2, 3], digital: true, seed: 590 })
  const pk = []
  for (let k = 0; k < 3; k++) {
    const u = frac(t * 0.35 + k / 3), i = Math.min(path.length - 1, Math.floor(u * path.length))
    pk.push([path[i][0], path[i][1], Math.sin(Math.PI * u)])
  }
  pen.dots(pk, { size: 2.4, digital: true })
}

/** 两张明信片：出现年份、钉的位置、角度、地名、年份、邮票色、种子 */
/** 段 2 结尾留在画面上的标注（段 3 进场时淡出） */
export const AWARD2_NOTE = '建养一体获奖 · 2011'

export const POSTCARDS = [[2009.6, 238, 20, -6, '剑桥', '2009', '#9a4b3c', 610], [2010.67, 284, 22, 5, '密歇根', '2010–11', '#5d7a63', 620]]

export function drawSeg2(c, p, t = 0, { dark = false, hud = true } = {}) {
  const local = ramp(p, P0, P1)
  const year = yearAt2(p)
  const S = eraStyle(p, dark)
  paper(c, S)
  const pen = makePen(c, S)
  const k = ease(ramp(local, 0, 0.1)) // 进场：段 1 的城市、工地、桌子淡出，江和桥淡入
  const win = (a, b, f = 0.15) => ease(ramp(year, a, a + f)) * (1 - ease(ramp(year, b - f, b)))
  const tr = ramp(local, 0.86, 1) // 段尾：激光扫描环扫过，线框变成点云

  // 地上：远山、（淡出的）城市和世博工地、（淡入的）斜拉桥
  hills(pen)
  pen.alpha(1 - k, () => { city(pen); expo(pen) })
  const bridgeHi = ease(ramp(year, 2007.95, 2008.2))
  pen.alpha(k, () => bridge(pen, bridgeHi, t))

  // 地面、地层（全部上色；层名和第 ③ 层的金色随进场淡出）、江
  pen.poly(rrect(0, 138, W, 7), { fill: '#c6ae8c', lw: 1.3 })
  strata(pen, S, { labels: 1 - k, gold: 1 - k })
  pen.alpha(k, () => river(pen, t))

  // 地下：始发井、线框隧道、盾构机掘进（位置跟着滑杆）
  shaft(pen)
  const xt = XT0 + (XT1 - XT0) * ease(ramp(local, 0.08, 0.78))
  const tail = xt - 31
  const density = ease(ramp(local, 0.1, 0.75))
  const scanX = tr > 0 ? X0 + (tail + 6 - X0) * ease(tr) : X0
  wireTunnel(pen, tail, density, scanX)
  if (tr > 0) pointCloud(pen, Math.min(scanX, tail))
  // 2011.11：江底的一环描金（建养一体获奖）
  const award = ease(ramp(year, 2010.99, 2011.09))
  pen.alpha(award * clamp01((tail - GOLD_X) / 4), () => {
    goldRing(pen)
  })
  tbm(pen, xt, t * 1.5)
  // 2009 起：盾构机上的传感器和回传数据
  const sensors = ease(ramp(year, 2009.6, 2009.8))
  pen.alpha(sensors, () => {
    pen.dots([[xt - 27, 197], [xt - 17, 197], [xt - 8, 197]].map(([x, y], i) => [x, y, 0.5 + 0.5 * Math.abs(Math.sin(t * 2.5 + i))]), { size: 2, digital: true })
    dataLine(pen, xt, t)
  })
  // 扫描环
  if (tr > 0 && tr < 1) pen.alpha(Math.sin(Math.PI * tr), () => {
    pen.poly(ellipse(scanX, TY, 3.5, TR + 3, 18), { lw: 1.8, digital: true, seed: 580 })
    pen.line([[scanX, TY - TR - 6], [scanX, TY + TR + 6]], { lw: 0.6, digital: true, seed: 581 })
  })

  // 2007：专著飞进来，落在人物脚边
  const fly = ease(ramp(year, 2007.4, 2007.7))
  if (fly > 0) pen.alpha(Math.min(1, fly * 3), () => book(pen, 104 + (60 - 104) * (1 - fly), 137 + (-20 - 137) * (1 - fly), -40 * (1 - fly)))

  // 明信片插曲：2009.08 剑桥、2010.09 密歇根
  const card = (y0, x, y, rot, place, yr, stamp, seed) => {
    const f = ease(ramp(year, y0, y0 + 0.25))
    if (f > 0) pen.alpha(Math.min(1, f * 2), () => postcard(pen, x + 70 * (1 - f), y - 40 * (1 - f), rot + 30 * (1 - f), place, yr, stamp, seed))
  }
  card(...POSTCARDS[0]); card(...POSTCARDS[1])

  // 段 1 的绘图桌淡出（人物立绘的淡入淡出在 figures.js）
  pen.alpha(1 - k, () => raisedDesk(pen, { a: 3.6 + t * 0.5, year }))

  // 事件的手写标注（同一位置，前后接替）
  const note = (txt, a) => pen.alpha(a, () => pen.text(txt, 316, 52, { size: 9, align: 'right' }))
  note(AWARD_NOTE, 1 - k)
  // 标注右对齐到 316，左边不能越过 x≈185（安全帽），所以文字尽量短；书名写在书旁边
  const bookN = win(2007.45, 2008)
  note('专著出版 · 2007', bookN)
  pen.alpha(bookN, () => pen.text('《数字地下空间与工程》', 18, 124, { size: 8 }))
  note('长江隧桥养护数字化 · 2008', win(2008, 2009.6))
  note('盾构隧道数字控制 · 2009', win(2009.6, 2010.99))
  note(AWARD2_NOTE, award)

  if (!hud) return
  pen.text(String(Math.floor(year)), 12, 29, { size: 24, weight: 800 })
  pen.text(SEG2.title, 12, 45, { size: 11 })
  pen.poly(rrect(12, 52, 28, 16, 8), { fill: '#5b9bd5', lw: 1.2 })
  pen.text('低', 26, 64.5, { size: 11, weight: 700, align: 'center' })
  pen.text('2001 · 同济大学土木工程学院', 12, 234, { size: 10 })
}
