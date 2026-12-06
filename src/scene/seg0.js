// 段 0 · 序章：从矿院到同济（1991–2001.11，滑杆 0/11–1/11，档位 off）
// 纯绘图：drawSeg0(c, p, t, opts)。p 是全局进度（0–1/11 有效），t 是秒（待机动画用；减少动态效果时传 0）。
import { W, eraStyle, makePen, paper, smooth, ellipse, rrect } from './sketch.js'

const P0 = 0 / 11, P1 = 1 / 11, Y0 = 1991, Y1 = 2001.9
const clamp01 = t => Math.max(0, Math.min(1, t))
const ramp = (x, a, b) => clamp01((x - a) / (b - a))
const ease = t => t * t * (3 - 2 * t)

/** 学生证：按入学年份切换（TIMELINE ⑪ ⑫） */
const CARDS = [
  { from: 1991, text: '淮南矿业学院 · 矿山建设工程' },
  { from: 1995, text: '淮南矿业学院 · 岩土工程 硕士' },
  { from: 1998, text: '同济大学 · 博士生' },
]

export const SEG0 = { p0: P0, p1: P1, y0: Y0, y1: Y1, title: '序章 · 从矿院到同济', tier: 'off' }
export const yearAt0 = p => Y0 + (Y1 - Y0) * ramp(p, P0, P1)

/** 胸牌：当前文字和翻转量（换证前后 0.25 年内翻一圈，往回拖会倒放） */
function card(year) {
  let cur = CARDS[0], flip = 1
  for (const c of CARDS) if (year >= c.from) cur = c
  for (const c of CARDS.slice(1)) {
    const d = year - c.from
    if (Math.abs(d) < 0.25) flip = Math.abs(Math.cos(Math.PI * (d + 0.25) / 0.5))
  }
  return { ...cur, flip }
}

/** 巷道（梯形棚）和圆形隧道断面，按同一组射线取点，方便形变 */
function sectionPts(cx, cy, m, n = 48) {
  const trap = [[-32, 22], [32, 22], [22, -24], [-22, -24]] // 底宽 64、顶宽 44、高 46
  const R = 24
  const out = []
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a)
    // 射线与梯形各边求交
    let best = Infinity
    for (let k = 0; k < 4; k++) {
      const [x1, y1] = trap[k], [x2, y2] = trap[(k + 1) % 4]
      const ex = x2 - x1, ey = y2 - y1, den = dx * ey - dy * ex
      if (Math.abs(den) < 1e-9) continue
      const t = (x1 * ey - y1 * ex) / den, u = (x1 * dy - y1 * dx) / den
      if (t > 0 && u >= 0 && u <= 1) best = Math.min(best, t)
    }
    const r = best * (1 - m) + R * m
    out.push([cx + dx * r, cy + dy * r])
  }
  return out
}

// ---------- 和相邻段共用的画面部件 ----------

/** 远处丘陵 */
export function hills(pen) {
  pen.poly([[0, 118], [40, 110], [80, 116], [130, 104], [180, 112], [230, 100], [280, 110], [320, 104], [320, 138], [0, 138]], { fill: '#b8c2a8', lw: 1, hatch: 0.6 })
}

/** 上海城市线稿：楼群 + 电视塔剪影 */
/** 城市楼群：[左边 x, 宽, 高]，地面在 y = 138（段 3 的夜景按它点亮窗户） */
export const TOWERS = [[150, 22, 40], [174, 18, 62], [194, 26, 34], [222, 16, 78], [284, 20, 52], [306, 16, 40]]

export function city(pen) {
    for (const [x, w, h] of TOWERS) {
      pen.poly(rrect(x, 138 - h, w, h), { fill: '#c9ccc4', lw: 1.3 })
      for (let y = 138 - h + 6; y < 134; y += 7) pen.line([[x + 3, y], [x + w - 3, y]], { lw: 0.5 })
    }
    pen.line([[258, 138], [262, 76], [266, 138]], { lw: 1.4 })
    pen.poly(ellipse(262, 112, 8, 8, 24), { fill: '#d8c6c0', lw: 1.5 })
    pen.poly(ellipse(262, 86, 5.5, 5.5, 20), { fill: '#d8c6c0', lw: 1.4 })
    pen.line([[262, 80], [262, 50]], { lw: 1.2 })
}

/** 地下断面：m = 0 巷道（梯形棚 + 木支架）→ 1 圆形隧道；joints 是管片接缝的显现程度 */
export function section(pen, m, joints) {
  const cx = 236, cy = 192
  pen.poly(sectionPts(cx, cy, m), { fill: '#f6efe0', lw: 2, seed: 101, hatch: 0 })
  pen.alpha(Math.pow(1 - m, 1.5), () => {
    pen.line([[cx - 27, cy + 22], [cx - 19, cy - 20]], { lw: 2.2, seed: 102 })
    pen.line([[cx + 27, cy + 22], [cx + 19, cy - 20]], { lw: 2.2, seed: 103 })
    pen.line([[cx - 23, cy - 20], [cx + 23, cy - 20]], { lw: 2.4, seed: 104 })
    pen.line([[cx - 14, cy + 20], [cx - 14, cy + 22]], { lw: 1, seed: 105 })
    pen.line([[cx - 20, cy + 19], [cx + 20, cy + 19]], { lw: 1, seed: 106 })
  })
  pen.alpha(joints, () => {
    pen.poly(ellipse(cx, cy, 19.5, 19.5, 40), { lw: 1, seed: 107, digital: true })
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 3
      pen.line([[cx + 19.5 * Math.cos(a), cy + 19.5 * Math.sin(a)], [cx + 24 * Math.cos(a), cy + 24 * Math.sin(a)]], { lw: 1, seed: 110 + k, digital: true })
    }
  })
  // 图纸式标注：引线 + 手写标签
  pen.line([[cx + 18, cy - 18], [cx + 34, cy - 30], [cx + 66, cy - 30]], { lw: 0.8, seed: 120 })
  pen.alpha(1 - ramp(m, 0.4, 0.6), () => pen.text('巷道断面', cx + 36, cy - 33, { size: 10 }))
  pen.alpha(ramp(m, 0.4, 0.6), () => pen.text('隧道断面', cx + 36, cy - 33, { size: 10 }))

}

export function drawSeg0(c, p, t = 0, { dark = false, hud = true } = {}) {
  const local = ramp(p, P0, P1)
  const year = yearAt0(p)
  const S = eraStyle(p, dark)
  paper(c, S)
  const pen = makePen(c, S)
  const mineA = 1 - ease(ramp(local, 0.55, 0.9)), cityA = ease(ramp(local, 0.5, 0.9))

  hills(pen)

  // 矿区：井架、绞车房、煤堆、铁轨和矿车
  pen.alpha(mineA, () => {
    pen.line([[232, 138], [250, 74], [268, 138]], { lw: 1.8 })
    pen.line([[250, 74], [294, 138]], { lw: 1.5 })
    pen.line([[238, 116], [262, 116]], { lw: 1.2 })
    pen.line([[243, 96], [257, 96]], { lw: 1.2 })
    pen.line([[238, 116], [257, 96]], { lw: 0.9 })
    pen.line([[262, 116], [243, 96]], { lw: 0.9 })
    pen.poly(ellipse(250, 71, 8, 8, 24), { lw: 1.6 })
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; pen.line([[250 - 7 * Math.cos(a), 71 - 7 * Math.sin(a)], [250 + 7 * Math.cos(a), 71 + 7 * Math.sin(a)]], { lw: 0.8 }) }
    pen.line([[257, 72], [298, 113]], { lw: 0.9 })
    pen.poly(rrect(288, 113, 28, 25), { fill: '#b5aa98', lw: 1.6, hatch: 1 })
    pen.poly([[285, 114], [302, 103], [319, 114]], { fill: '#8d8378', lw: 1.5 })
    pen.poly(smooth([[150, 138], [163, 126], [178, 119], [196, 124], [210, 138]], true, 6), { fill: '#7d7468', lw: 1.4, hatch: 1.6 })
    pen.line([[0, 136.5], [232, 136.5]], { lw: 1 })
    for (let x = 4; x < 232; x += 8) pen.line([[x, 135], [x + 3, 138]], { lw: 0.8 })
    pen.poly([[186, 124], [211, 124], [208, 134], [189, 134]], { fill: '#8d8378', lw: 1.5, hatch: 1.2 })
    pen.poly(ellipse(193, 135, 2.6, 2.6, 12), { lw: 1.2 })
    pen.poly(ellipse(204, 135, 2.6, 2.6, 12), { lw: 1.2 })
  })

  // 上海线稿：楼群 + 电视塔剪影
  pen.alpha(cityA, () => city(pen))

  // 地面、地层
  pen.poly(rrect(0, 138, W, 7), { fill: '#c6ae8c', lw: 1.3 })
  pen.poly(rrect(0, 145, W, 95), { fill: '#d9c3a0', stroke: null })
  const wave = (y, amp, ph) => Array.from({ length: 17 }, (_, i) => [i * 20, y + amp * Math.sin(i * 0.8 + ph)])
  pen.poly([...wave(168, 3, 0), [320, 240], [0, 240]], { fill: '#c9ad86', lw: 0.9, hatch: 0.5 })
  pen.poly([...wave(218, 2.5, 2), [320, 240], [0, 240]], { fill: '#b89a74', lw: 0.9, hatch: 0.9 })

  // 断面：矿山巷道（梯形棚 + 木支架）慢慢变圆，成为隧道断面
  const m = ease(ramp(local, 0.12, 0.88))
  section(pen, m, ease(ramp(local, 0.6, 0.95)))

  // 人物（学生装、捧书、好奇）是生成图立绘，由 figures.js 贴在场景上
  const cd = card(year)

  if (!hud) return
  pen.text(String(Math.floor(year)), 12, 29, { size: 24, weight: 800 })
  pen.text(SEG0.title, 12, 45, { size: 11 })
  pen.poly(rrect(12, 52, 28, 16, 8), { fill: '#9aa0a8', lw: 1.2 })
  pen.text('关', 26, 64.5, { size: 11, weight: 700, align: 'center' })
  pen.text(`${cd.from} · ${cd.text}`, 12, 234, { size: 10 })
}
