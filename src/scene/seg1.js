// 段 1 · 起步：数字地层（2001.12–2006，滑杆 1/11–2/11，档位 off；off 锚点 10.2% = 2002.5）
// 纯绘图：drawSeg1(c, p, t, opts)。p 是全局进度（1/11–2/11 有效），t 是秒（待机动画；减少动态效果时传 0）。
import { W, eraStyle, makePen, paper, smooth, ellipse, rrect } from './sketch.js'
import { hills, city, section } from './seg0.js'

const P0 = 1 / 11, P1 = 2 / 11, Y0 = 2001.9, Y1 = 2007
const clamp01 = t => Math.max(0, Math.min(1, t))
const ramp = (x, a, b) => clamp01((x - a) / (b - a))
const ease = t => t * t * (3 - 2 * t)

export const SEG1 = { p0: P0, p1: P1, y0: Y0, y1: Y1, title: '起步 · 数字地层', tier: 'off' }
export const yearAt1 = p => Y0 + (Y1 - Y0) * ramp(p, P0, P1)

// 地层：分界线（和段 0 的两条一致，再加两条），每层的淡彩和名称
const wave = (y, amp, ph) => Array.from({ length: 17 }, (_, i) => [i * 20, y + amp * Math.sin(i * 0.8 + ph)])
const LAYERS = [
  { name: '① 填土', color: '#c9a67e', top: null, labelY: 153.5 },
  { name: '② 粉质黏土', color: '#e0c07c', top: () => wave(156, 1.5, 1), isNew: true, labelY: 164 },
  { name: '③ 淤泥质黏土', color: '#a8b7a6', top: () => wave(168, 3, 0), labelY: 182 },
  { name: '④ 黏土', color: '#97a3b8', top: () => wave(192, 2.5, 3), isNew: true, labelY: 208 },
  { name: '⑤ 粉砂', color: '#d6c08e', top: () => wave(218, 2.5, 2), labelY: 230 },
]

/** 屏幕上的三维地层块：绕竖轴旋转，三层 */
function block(pen, cx, cy, a, s = 1, opt = {}) {
  const w = 9 * s, d = 9 * s, h = 11 * s
  const ca = Math.cos(a), sa = Math.sin(a)
  const P = (x, y, z) => [cx + x * ca - z * sa, cy - y + (x * sa + z * ca) * 0.45]
  const ys = [h / 2, h / 6, -h / 6, -h / 2]
  const cols = ['#e0c07c', '#a8b7a6', '#97a3b8']
  // 四个侧面：法线朝向观众（深度分量 > 0）的才画
  const faces = [[[w, -d], [w, d], [1, 0]], [[w, d], [-w, d], [0, 1]], [[-w, d], [-w, -d], [-1, 0]], [[-w, -d], [w, -d], [0, -1]]]
  for (const [[x1, z1], [x2, z2], [nx, nz]] of faces) {
    if (nx * sa + nz * ca <= 0) continue
    for (let k = 0; k < 3; k++) {
      pen.poly([P(x1, ys[k], z1), P(x2, ys[k], z2), P(x2, ys[k + 1], z2), P(x1, ys[k + 1], z1)], { fill: cols[k], lw: 0.9 * Math.sqrt(s), digital: true, seed: 300 + k, wash: opt.wash })
    }
  }
  pen.poly([P(-w, h / 2, -d), P(w, h / 2, -d), P(w, h / 2, d), P(-w, h / 2, d)], { fill: '#c9a67e', lw: 0.9 * Math.sqrt(s), digital: true, seed: 310, wash: opt.wash })
}

/** 绘图桌、CRT 显示器、图纸、鼠标（卡片坐标） */
// 人物立绘是侧身坐在椅子上、手伸到前方：桌子抬高到手的高度（DESK_DY），桌腿加长到地面，画在人物后面
export const DESK_DY = -32
export const DESK_DX = 24 // 同时右移，让人物的头让开左上角的段标题
function desk(pen, { a, year, win, floor = 146 }) {
  pen.poly([[98, 132], [238, 132], [232, 124], [104, 124]], { fill: '#d6c3a0', lw: 1.8 })
  pen.poly(rrect(98, 132, 140, 12), { fill: '#b89a74', lw: 1.8, hatch: 1 })
  pen.line([[102, 144], [102, floor]], { lw: 1.6 })
  pen.line([[234, 144], [234, floor]], { lw: 1.6 })
  // CRT：机身侧面 + 正面 + 底座
  pen.poly([[194, 126], [222, 126], [218, 122], [198, 122]], { fill: '#bdb6a6', lw: 1.4 })
  pen.poly([[228, 86], [238, 91], [238, 117], [228, 121]], { fill: '#a8a191', lw: 1.6, hatch: 1.2 })
  pen.poly(rrect(184, 84, 46, 38, 3), { fill: '#d8d2c2', lw: 1.9 })
  pen.poly(rrect(189, 88.5, 36, 27, 2), { fill: '#33403b', lw: 1.5 })
  pen.poly(ellipse(220, 119, 1.2, 1.2, 8), { fill: '#7fd36b', stroke: null, solid: true })
  // 屏幕内容：旋转的三维地层块；2002 年起弹出“同济曙光”窗口
  block(pen, 207, 103, a)
  if (win > 0.02) {
    const s = win
    pen.shift(207, 101, () => {
      pen.poly(rrect(-15, -10, 30, 20, 1.5), { fill: '#e8eef4', lw: 1, digital: true, seed: 330 })
      pen.poly(rrect(-15, -10, 30, 4.5, 1), { fill: '#2f6fd6', stroke: null, knockout: false, seed: 331 })
      pen.line([[-12, -1], [-2, -1]], { lw: 0.6, digital: true, seed: 332 })
      pen.line([[-12, 2.5], [6, 2.5]], { lw: 0.6, digital: true, seed: 333 })
      pen.poly(smooth([[2, 7], [6, 1], [10, 4], [12, -2]], false, 4), { closed: false, lw: 0.8, digital: true, seed: 334 })
    }, s, s)
  }
  // 图纸（画着地层线）和铅笔下的草图
  pen.poly([[112, 130.5], [148, 130.5], [145, 125.5], [116, 125.5]], { fill: '#fbf6e8', lw: 1 })
  pen.line([[118, 128.6], [128, 127.8], [138, 128.4], [144, 127.6]], { lw: 0.6 })
  pen.line([[117, 129.8], [130, 129.2], [146, 129.6]], { lw: 0.6 })
}

// ---------- 和段 2 共用的画面部件 ----------

/** 五层地层。color：上色进度 0–1；newA：段 1 新加的两条分界线的透明度；labels：层名透明度；gold：第 ③ 层描金 */
export function strata(pen, S, { color = 1, newA = 1, labels = 1, gold = 0 } = {}) {
  LAYERS.forEach((L, i) => {
    const amt = ease(ramp(color, i / LAYERS.length, (i + 1) / LAYERS.length))
    const pts = L.top ? [...L.top(), [320, 240], [0, 240]] : rrect(0, 145, W, 95)
    const draw = () => pen.poly(pts, { fill: L.color, lw: L.top ? 1 : 0, stroke: L.top ? 'ink' : null, wash: lerpWash(S, amt), hatch: (1 - amt) * (0.4 + i * 0.15), seed: 200 + i })
    L.isNew ? pen.alpha(newA, draw) : draw()
    pen.alpha(amt * labels, () => pen.text(L.name, 300, L.labelY, { size: 8, align: 'right' }))
  })
  // 第 ③ 层里的透镜体
  pen.poly(ellipse(84, 180, 26, 4.5, 30), { fill: '#c2c9b0', lw: 0.9, wash: lerpWash(S, ease(ramp(color, 0.4, 0.6))), seed: 220 })
  pen.alpha(gold, () => {
    pen.line(wave(168, 3, 0), { stroke: '#d99a1c', lw: 2.2, seed: 230 })
    pen.line(wave(192, 2.5, 3), { stroke: '#d99a1c', lw: 2.2, seed: 231 })
    pen.poly([...wave(168, 3, 0), ...wave(192, 2.5, 3).reverse()], { fill: '#f2c94c', stroke: null, knockout: false, wash: 0.35, seed: 232 })
  })
}

/** 2005：江边的大型地下空间工地（塔吊 + 基坑），不出现任何标志 */
export function expo(pen) {
  pen.line([[290, 138], [290, 66]], { lw: 1.6 })
  pen.line([[287, 138], [287, 66]], { lw: 1 })
  for (let y = 72; y < 136; y += 8) pen.line([[287, y], [290, y + 8]], { lw: 0.6 })
  pen.line([[262, 66], [318, 66]], { lw: 1.6 })
  pen.line([[262, 66], [290, 58], [306, 66]], { lw: 1 })
  pen.line([[270, 66], [270, 92]], { lw: 0.7 })
  pen.poly(rrect(267, 92, 6, 4), { fill: '#d9a520', lw: 1 })
  pen.poly([[246, 137], [318, 137], [314, 133], [250, 133]], { fill: '#8d8378', lw: 1.2, hatch: 1.4 })
}

/** 绘图桌（抬高、右移后的位置；人物立绘坐在它左端）。a：屏幕里地层块的角度；win：同济曙光窗口的显现程度。段 2 进场时也用它淡出 */
export function raisedDesk(pen, { a, year, win = 0 }) {
  pen.shift(DESK_DX, DESK_DY, () => desk(pen, { a, year, win, floor: 147 - DESK_DY }))
}

/** 始发井（左侧竖井 + 标签） */
export function shaft(pen) {
  pen.poly([[6, 145], [18, 145], [18, 214], [6, 214]], { fill: '#efe6d2', lw: 1.6, seed: 240 })
  pen.text('始发井', 21, 157, { size: 8 })
}

/** 盾构机：刀盘中心在 (x, 203)，机身在它左边 31；spin 是刀盘转角（刀盘侧看是窄椭圆，辐条上下移动） */
export function tbm(pen, x, spin = 0) {
  pen.poly(rrect(x - 31, 194, 30, 18, 3), { fill: '#e8a93a', lw: 1.8, seed: 241, wash: 0.55 })
  pen.line([[x - 24, 194], [x - 24, 212]], { lw: 0.8, seed: 243 })
  pen.poly(ellipse(x, 203, 3.5, 9.5, 18), { fill: '#9a6b1c', lw: 1.5, seed: 242, hatch: 1.4 })
  for (let k = 0; k < 3; k++) {
    const s = Math.sin(spin + k * 2.094), co = Math.cos(spin + k * 2.094)
    if (co < 0) continue // 背面的辐条看不见
    pen.line([[x, 203], [x + 3.2 * co * 0.6, 203 + 9 * s]], { lw: 1, seed: 244 + k })
  }
}

export function drawSeg1(c, p, t = 0, { dark = false, hud = true } = {}) {
  const local = ramp(p, P0, P1)
  const year = yearAt1(p)
  const S = eraStyle(p, dark)
  paper(c, S)
  const pen = makePen(c, S)
  const enter = ease(ramp(local, 0, 0.1)) // 进场：从段 0 的学生换成坐在桌前的讲师
  const colorP = ramp(local, 0.12, 0.8) // 地层上色进度
  const sink = ramp(local, 0.85, 1) // 段尾：屏幕里的模型沉进地下

  hills(pen)
  city(pen)
  const expoA = ease(clamp01((year - 2005) / 0.5))
  pen.alpha(expoA, () => expo(pen))

  // 地面、地层（一层一层从铅笔线稿上色）；2006 第 ③ 层亮起（三维地层系统获奖）
  pen.poly(rrect(0, 138, W, 7), { fill: '#c6ae8c', lw: 1.3 })
  const award = ease(clamp01((year - 2006) / 0.3))
  strata(pen, S, { color: colorP, newA: enter, gold: award })

  // 进场时段 0 的隧道断面淡出
  pen.alpha(1 - enter, () => section(pen, 1, 1))

  // 段尾：屏幕里的地层模型放大、下沉，变成真实地层；始发井和盾构机出现
  pen.alpha(ease(ramp(local, 0.9, 1)), () => { shaft(pen); tbm(pen, 51) })

  // 绘图桌（人物立绘由 figures.js 贴在它前面）
  const a = 0.6 + local * 3 + t * 0.5
  const win = ease(clamp01((year - 2002) / 0.25)) * (1 - ease(clamp01((year - 2004) / 0.3)))
  pen.alpha(enter, () => raisedDesk(pen, { a, year, win }))

  // 屏幕在抬高的桌子上：下沉的模型和标注跟着移
  const dx = DESK_DX, dy = DESK_DY
  // 下沉的模型画在人物和桌子前面
  if (sink > 0 && sink < 1) {
    const k = ease(sink)
    pen.alpha(Math.sin(Math.PI * sink) * 0.85, () => block(pen, 207 + dx + (160 - 207 - dx) * k, 103 + dy + (192 - 103 - dy) * k, 0.6 + local * 3, 1 + 6 * k, { wash: 0.2 }))
  }

  // 事件的手写标注（同一位置，前后不重叠）
  const note = (txt, k) => pen.alpha(k, () => {
    const ny = -30 // 抬高的 CRT 会压住原来的标注位置，标注上移
    pen.line([[226 + dx, 88 + dy], [234 + dx, 75 + ny], [316, 75 + ny]], { lw: 0.8, seed: 250 })
    pen.text(txt, 316, 72 + ny, { size: 9, align: 'right' })
  })
  note('同济曙光软件 · 2002', win)
  const ey = 24
  pen.alpha(expoA * (1 - award), () => pen.text('世博园区地下空间 · 2005', 316, ey, { size: 9, align: 'right' }))
  pen.alpha(award, () => pen.text(AWARD_NOTE, 316, ey, { size: 9, align: 'right' }))

  if (!hud) return
  pen.text(String(Math.floor(year)), 12, 29, { size: 24, weight: 800 })
  pen.text(SEG1.title, 12, 45, { size: 11 })
  pen.poly(rrect(12, 52, 28, 16, 8), { fill: '#9aa0a8', lw: 1.2 })
  pen.text('关', 26, 64.5, { size: 11, weight: 700, align: 'center' })
  pen.text('2001 · 同济大学土木工程学院 · 讲师', 12, 234, { size: 10 })
}

/** 段 1 结尾留在画面上的标注（段 2 进场时淡出） */
export const AWARD_NOTE = '三维地层系统获奖 · 2006'

/** 地层上色：浅色主题最多 0.5，跟随本层的上色进度 */
function lerpWash(S, amt) { return Math.max(S.wash, 0.5 * amt) }
