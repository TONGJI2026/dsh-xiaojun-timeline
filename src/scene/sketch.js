// C · 工程手绘：铅笔线稿 + 水彩淡彩。
// 纯绘图模块：只接收 Canvas 2D context 和参数，不碰 DOM。人物不在这里画，是生成图立绘（见 figures.js）。
// 画风随年代演进：era 0 → 1 对应滑杆 0 → 100%（1991 → 2026）。

export const W = 320
export const H = 240

// ---------- 工具 ----------

function rng(seed) {
  let s = seed >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
}
const lerp = (a, b, t) => a + (b - a) * t
const clamp01 = t => Math.max(0, Math.min(1, t))
const ramp = (e, a, b) => clamp01((e - a) / (b - a))

function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16)
  const ch = sh => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t)
  return '#' + [16, 8, 0].map(sh => ch(sh).toString(16).padStart(2, '0')).join('')
}

export function smooth(pts, closed = true, steps = 8) {
  const out = [], n = pts.length
  const get = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2)
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t
      out.push([0, 1].map(d => 0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)))
    }
  }
  if (!closed) out.push(pts[n - 1])
  return out
}
export const ellipse = (cx, cy, rx, ry, n = 36) => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos(i / n * Math.PI * 2), cy + ry * Math.sin(i / n * Math.PI * 2)])
export function rrect(x, y, w, h, r = 0) {
  if (!r) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
  const pts = []
  const corner = (cx, cy, a0) => { for (let k = 0; k <= 4; k++) { const a = a0 + k / 4 * Math.PI / 2; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]) } }
  corner(x + w - r, y + r, -Math.PI / 2); corner(x + w - r, y + h - r, 0); corner(x + r, y + h - r, Math.PI / 2); corner(x + r, y + r, Math.PI)
  return pts
}

// ---------- 画风参数：随年代演进 ----------

/**
 * era 0（1991）：泛黄素描纸、石墨铅笔、排线阴影、没有颜色。
 * era 0.15–0.45：淡彩逐渐铺开，排线退掉，坐标纸格子出现。
 * era 0.45–0.75：淡彩饱满，线条收稳；“数字”元素（屏幕、数据线、线框）改用蓝色墨线。
 * era 0.75–1（2021–2026）：数字元素发光，线条变成深蓝黑墨线。
 */
export function eraStyle(e, dark = false) {
  const wash = lerp(0, 0.55, ramp(e, 0.12, 0.45))
  const glow = ramp(e, 0.75, 1)
  if (dark) {
    return {
      dark, e, paper: '#163453', grid: '#23476d', gridAlpha: ramp(e, 0.1, 0.35),
      ink: mix('#b9c9da', '#f2f7fc', ramp(e, 0, 0.6)), wobble: lerp(1.3, 0.55, ramp(e, 0, 0.7)), echo: lerp(0.55, 0.3, e),
      wash: wash * 0.25, hatch: 1 - ramp(e, 0.12, 0.4), glow,
      digital: mix(mix('#b9c9da', '#8fd0ff', ramp(e, 0.2, 0.4)), '#7ff3ff', glow), glowColor: '#5fe8ff',
    }
  }
  return {
    dark, e, paper: mix(mix('#ede3cc', '#f5f1e6', ramp(e, 0, 0.45)), '#f7f8f5', ramp(e, 0.75, 1)),
    grid: mix('#e2d8c2', '#d6e1ea', ramp(e, 0.6, 1)), gridAlpha: ramp(e, 0.1, 0.35),
    ink: mix(mix('#6a655d', '#35322d', ramp(e, 0, 0.5)), '#1f2a3a', ramp(e, 0.75, 1)),
    wobble: lerp(1.3, 0.5, ramp(e, 0, 0.7)), echo: lerp(0.55, 0.25, e),
    wash, hatch: 1 - ramp(e, 0.12, 0.4), glow,
    digital: mix(mix('#6a655d', '#2f6fd6', ramp(e, 0.2, 0.4)), '#0aa6d8', glow), glowColor: '#36c8ff',
  }
}

// ---------- 笔 ----------

function hashPts(pts) {
  let h = Math.imul(pts.length, 73856093) ^ Math.imul(Math.round(pts[0][0] * 2), 19349663) ^ Math.imul(Math.round(pts[0][1] * 2), 83492791)
  return h >>> 0
}

export function makePen(c, S) {
  let A = 1 // 整体透明度（远景交叉淡化用）
  const trace = (pts, closed) => {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1])
    if (closed) c.closePath()
  }
  const densify = (pts, closed) => {
    const out = [], n = closed ? pts.length : pts.length - 1
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length]
      const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4))
      for (let j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k])
    }
    if (!closed) out.push(pts[pts.length - 1])
    return out
  }
  const length = pts => { let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return l }
  const wobble = (pts, amp, R) => {
    const ph = R() * 6.28, ph2 = R() * 6.28, f = 0.22 + R() * 0.25
    return pts.map((p, i) => [p[0] + amp * Math.sin(i * f + ph), p[1] + amp * Math.cos(i * f * 1.3 + ph2)])
  }
  const colorOf = (col, digital) => digital ? S.digital : col === 'ink' ? S.ink : col

  function hatchIn(pts, dens, R) {
    if (S.hatch <= 0.02) return
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }
    c.save(); trace(pts, true); c.clip()
    c.strokeStyle = S.ink; c.globalAlpha = A * 0.45 * S.hatch; c.lineWidth = 0.6
    const step = 3.2 / dens
    for (let d = x0 - (y1 - y0); d < x1; d += step) {
      c.beginPath(); c.moveTo(d + R() * 0.8, y1); c.lineTo(d + (y1 - y0) + R() * 0.8, y0); c.stroke()
    }
    c.restore()
  }

  return {
    S,
    poly(pts, { fill, stroke = 'ink', lw = 1.6, closed = true, dash, knockout = true, digital = false, hatch = 0, solid = false, seed, wash } = {}) {
      if (A <= 0.01 || !pts.length) return
      const R = rng(seed ?? hashPts(pts))
      c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.globalAlpha = A
      if (solid) { trace(pts, true); c.fillStyle = S.dark ? S.ink : fill; c.fill() } else if (fill && closed) {
        if (knockout) { trace(pts, true); c.fillStyle = S.paper; c.fill() }
        const wa = wash ?? S.wash
        if (wa > 0) {
          c.globalAlpha = A * (S.dark ? Math.min(wa, 0.3) : wa); c.fillStyle = S.dark ? mix(fill, '#ffffff', 0.5) : fill // 蓝图上用提亮的淡彩，避免发脏
          trace(wobble(densify(pts, true).map(p => [p[0] + 1.2, p[1] + 0.9]), 1, R), true); c.fill()
          c.globalAlpha = A
        }
      }
      if (hatch && closed) hatchIn(pts, hatch, R)
      if (stroke) {
        const col = colorOf(stroke, digital)
        const d = densify(pts, closed)
        const amp = S.wobble * Math.min(1, length(pts) / 50)
        if (digital && S.glow > 0) { c.shadowColor = S.glowColor; c.shadowBlur = 7 * S.glow }
        if (dash) c.setLineDash(dash)
        c.strokeStyle = col
        c.globalAlpha = A * 0.92; c.lineWidth = lw
        trace(wobble(d, amp * 0.7, R), closed); c.stroke()
        c.shadowBlur = 0
        c.globalAlpha = A * S.echo; c.lineWidth = lw * 0.55
        trace(wobble(d, amp * 1.2, R), closed); c.stroke()
      }
      c.restore()
    },
    line(pts, opt) { this.poly(pts, { ...opt, closed: false }) },
    /** 一组小方点（点云、数据包）。pts 里每个点可带第三个数作为该点透明度 */
    dots(pts, { size = 1.2, color = 'ink', digital = false } = {}) {
      if (A <= 0.01 || !pts.length) return
      c.save(); c.fillStyle = colorOf(color, digital)
      if (digital && S.glow > 0) { c.shadowColor = S.glowColor; c.shadowBlur = 4 * S.glow }
      for (const [x, y, a = 1] of pts) { c.globalAlpha = A * a; c.fillRect(x - size / 2, y - size / 2, size, size) }
      c.restore()
    },
    /** 平移（可选缩放、旋转角度）后执行 fn */
    shift(dx, dy, fn, sx = 1, sy = sx, rot = 0) { c.save(); c.translate(dx, dy); if (rot) c.rotate(rot * Math.PI / 180); c.scale(sx, sy); fn(); c.restore() },
    /** 在整体透明度 a 下执行 fn */
    alpha(a, fn) { const prev = A; A *= a; fn(); A = prev },
    text(str, x, y, { size = 12, weight = 400, color = 'ink', align = 'left', digital = false } = {}) {
      c.save()
      c.font = `${weight} ${size}px "KaiTi","STKaiti","楷体",serif`
      c.fillStyle = colorOf(color, digital); c.textAlign = align; c.globalAlpha = A
      if (digital && S.glow > 0) { c.shadowColor = S.glowColor; c.shadowBlur = 8 * S.glow }
      c.fillText(str, x, y); c.restore()
    },
  }
}

export function paper(c, S, w = W, h = H) {
  c.fillStyle = S.paper; c.fillRect(0, 0, w, h)
  if (S.gridAlpha > 0) {
    c.save(); c.strokeStyle = S.grid; c.globalAlpha = S.gridAlpha
    c.lineWidth = 0.5
    for (let x = 0; x <= w; x += 10) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke() }
    for (let y = 0; y <= h; y += 10) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() }
    c.lineWidth = 0.9
    for (let x = 0; x <= w; x += 50) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke() }
    for (let y = 0; y <= h; y += 50) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() }
    c.restore()
  }
}
