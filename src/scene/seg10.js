// 段 10 · 尾声：课题组（2026，滑杆 10/11–1，档位 max；max 锚点 100%）
// 纯绘图：drawSeg10(c, p, t, opts)。p 是全局进度（10/11–1 有效），t 是秒（待机动画；减少动态效果时传 0）。
// 背景是段 9 的最后一帧（城市巨系统）。李老师走在最前面、指向前方；他课题组的 26 名研究生按入学年份一届一届跟上。
// 镜头先推近到正在入队的那一届，一届一届往左摇，最后拉远成整支队伍（镜头和人物在 figures.js）。新线的尽头盾构机重新出现，前方虚线是还没挖的“下一程”。
// opts.through 0–1：拖到 100% 时由外面计时触发的“贯通”演出：老隧道和新线描金，盾构转起来往前推，
// 金光沿“下一程”扫出画面，留下“贯通”。
import { W, H, eraStyle, makePen, paper, ellipse, rrect } from './sketch.js'
import { tbm } from './seg1.js'
import { hudText } from './seg7.js'
import { NEWLINE } from './seg8.js'
import { megaCity, throughLabel, GOLD, CARD9 } from './seg9.js'
import { WAVES, camera10, applyCamera10, cohortCenter } from './figures.js'

const P0 = 10 / 11, P1 = 1, Y0 = 2026.95, Y1 = 2026.99
const clamp01 = t => Math.max(0, Math.min(1, t))
const ramp = (x, a, b) => clamp01((x - a) / (b - a))
const ease = t => t * t * (3 - 2 * t)

export const SEG10 = { p0: P0, p1: P1, y0: Y0, y1: Y1, title: '尾声 · 课题组', tier: 'max' }
export const yearAt10 = p => Y0 + (Y1 - Y0) * ramp(p, P0, P1)

const { NY, NR, XE } = NEWLINE
const END = XE - 30 // 段 9 新线修到的地方
const NEXT = [END, 330] // “下一程”：从新线尽头往右，伸出画面

/** “下一程”：还没挖的隧道，只有虚线轮廓和几道管环；go 0–1 是贯通时金光扫过的位置 */
function nextLeg(pen, a, go) {
  const [x0, x1] = NEXT
  pen.alpha(a, () => {
    pen.line([[x0, NY - NR], [x1, NY - NR]], { lw: 1, dash: [3, 3], digital: true, seed: 2500 })
    pen.line([[x0, NY + NR], [x1, NY + NR]], { lw: 1, dash: [3, 3], digital: true, seed: 2501 })
    for (let x = x0 + 12; x < x1; x += 12) pen.poly(ellipse(x, NY, 2, NR, 10), { lw: 0.5, dash: [1.5, 2], digital: true, seed: 2502 + x })
  })
  if (go > 0) {
    const fx = x0 + (x1 - x0) * go
    pen.poly(rrect(x0, NY - NR, fx - x0, 2 * NR), { fill: '#f2c94c', stroke: null, knockout: false, wash: 0.5, seed: 2510 })
    if (go < 1) pen.poly(ellipse(fx, NY, 3, NR + 2, 14), { fill: '#fff3c4', stroke: GOLD, lw: 1.8, knockout: false, wash: 0.9, seed: 2511 })
  }
}

export function drawSeg10(c, p, t = 0, { dark = false, hud = true, through: th = 0 } = {}) {
  const local = ramp(p, P0, P1)
  const year = yearAt10(p)
  const S = eraStyle(p, dark)
  const pen = makePen(c, S)

  // 镜头：推近到正在入队的那一届，最后拉远（人物在 figures.js 里用同一个镜头画）
  c.save()
  applyCamera10(c, local)
  paper(c, S)
  // 背景：段 9 的最后一帧；大屏淡出，给队伍让位
  megaCity(c, pen, S, 2026.95, t, { th, screenA: 1 - ease(ramp(local, 0, 0.12)) })
  // 背景压淡一层纸色，人物是主体；推近时压得更多
  const zoomed = ramp(camera10(local).s, 1, 1.6)
  c.save(); c.globalAlpha = (0.22 + 0.25 * zoomed) * ease(ramp(local, 0, 0.12)); c.fillStyle = S.paper; c.fillRect(0, 0, W, H); c.restore()

  // 新线尽头：盾构机重新出现，前方是“下一程”；贯通时刀盘转起来、往前推一点
  // 贯通时盾构一定在场（插件里贯通只在 100% 发生，此时 show 早已是 1；宣传片在段 10 开头就触发贯通，靠后一项）
  const show = Math.max(ease(ramp(local, 0.05, 0.2)), ease(ramp(th, 0, 0.1)))
  const go = ease(ramp(th, 0.15, 0.75))
  nextLeg(pen, show, go)
  pen.alpha(show, () => pen.shift(0, NY - 203, () => tbm(pen, END + 14 * go, t * 2 + th * 30)))
  if (th > 0 && go > 0 && go < 1) pen.dots([0, 1, 2].map(j => [END + 14 * go + 6 + j * 5, NY + (j % 2 ? 3 : -3), 1 - j * 0.3]), { size: 2, color: GOLD })
  if (th > 0) throughLabel(pen, th)
  c.restore()

  if (!hud) return
  // 拉远成全家福时，左上角的年份、段名淡出，给大标题让位
  pen.alpha(1 - ease(ramp(local, 0.86, 0.92)), () => hudText(pen, year, SEG10.title, CARD9))
}

// ---------- 盖在人物上面的一层（draw.js 在画完立绘之后调用；不管 hud 开没开都画） ----------

/** 世界坐标 → 屏幕（卡片）坐标 */
const toScreen = (cam, x, y) => [(x - cam.cx) * cam.s + W / 2, (y - cam.cy) * cam.s + H / 2]
const label = cohort => `${cohort} 级`

/** 特写时挂在这一届头顶的年份牌：入队时从上面落下来，这一届入队完淡出 */
function yearSign(c, pen, cam, local) {
  for (const [cohort, a, b] of WAVES) {
    const v = ease(ramp(local, a - 0.03, a + 0.02)) * (1 - ease(ramp(local, b + 0.01, b + 0.05)))
    if (v <= 0) continue
    const { x, n } = cohortCenter(cohort)
    const sx = Math.max(62, Math.min(W - 62, toScreen(cam, x, 0)[0])), sy = 70 - (1 - v) * 12
    const big = 14
    c.save(); c.font = `800 ${big}px "KaiTi","STKaiti","楷体",serif`; const tw = c.measureText(label(cohort)).width
    c.font = '400 9px "KaiTi","STKaiti","楷体",serif'; const nw = c.measureText(`${n} 人`).width; c.restore()
    const w = tw + nw + 26
    pen.alpha(v, () => pen.shift(sx, sy, () => {
      pen.line([[-w / 2 + 10, -14], [-w / 2 + 16, -26]], { lw: 0.8, seed: 2600 }) // 挂绳
      pen.line([[w / 2 - 10, -14], [w / 2 - 16, -26]], { lw: 0.8, seed: 2601 })
      pen.poly(rrect(-w / 2, -14, w, 24, 6), { fill: '#fff6d8', stroke: GOLD, lw: 1.6, wash: 0.9, seed: 2602 })
      pen.text(label(cohort), -w / 2 + 8, 4, { size: big, weight: 800, color: GOLD })
      pen.text(`${n} 人`, w / 2 - 8, 3.5, { size: 9, align: 'right' })
    }, 1, 1, (1 - v) * -6))
  }
}

/** 全家福：每届头顶一个小年份牌（世界坐标里跟着人走） */
function groupTags(pen, cam, local) {
  const v = ease(ramp(local, 0.88, 0.95))
  if (v <= 0) return
  for (const [cohort] of WAVES) {
    const { x } = cohortCenter(cohort)
    const [sx, sy] = toScreen(cam, x, 74)
    const txt = cohort === '2021–2023' ? '2021–23 级' : label(cohort), w = txt.length * 5.6 + 8
    pen.alpha(v, () => {
      pen.poly(rrect(sx - w / 2, sy - 8, w, 11, 4), { fill: '#fff6d8', stroke: GOLD, lw: 1, wash: 0.9, seed: 2610 + sx })
      pen.text(txt, sx, sy + 0.5, { size: 7.5, weight: 700, color: GOLD, align: 'center' })
    })
  }
}

const TITLE = 'LiXiaojun&Group2026'
/** 星星（四角星），亮度 a */
function star(c, x, y, r, a) {
  if (a <= 0) return
  c.save(); c.globalAlpha *= a; c.beginPath()
  for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4, rr = i % 2 ? r * 0.28 : r; c.lineTo(x + rr * Math.cos(q), y + rr * Math.sin(q)) }
  c.closePath(); c.fill(); c.restore()
}

/**
 * 全家福的大标题“LiXiaojun&Group2026”：拉远时字母一个个从上面弹下来（跟滑杆走，往回拖会倒放），
 * 金色渐变上有一道高光来回扫，四周星星闪；“贯通”时星星往外炸开。手写体（Windows 的 Segoe Print，Mac 退到 Chalkboard）。
 */
function bigTitle(c, S, local, t, th) {
  const r = ramp(local, 0.88, 0.98)
  if (r <= 0) return
  const size = 24, cy = 40
  c.save()
  c.font = `700 ${size}px "Segoe Print","Ink Free","Chalkboard SE","Marker Felt","KaiTi",cursive`
  c.textBaseline = 'alphabetic'
  const ws = [...TITLE].map(ch => c.measureText(ch).width), total = ws.reduce((a, b) => a + b, 0)
  const k = Math.min(1, (W - 28) / total) // 字体不同时宽度不同：放不下就整体缩小
  c.translate(W / 2, cy); c.scale(k, k); c.translate(-total / 2, 0)
  const ink = S.dark ? '#081a2c' : '#2b2418'
  // 金色渐变 + 一道来回扫的高光
  const sweep = ((t * 0.35) % 1.6) - 0.3
  const g = c.createLinearGradient(0, -size, total, 0)
  g.addColorStop(0, '#f2c94c'); g.addColorStop(Math.max(0, Math.min(1, sweep - 0.08)), '#d99a1c')
  g.addColorStop(Math.max(0, Math.min(1, sweep)), '#fff6cf'); g.addColorStop(Math.max(0, Math.min(1, sweep + 0.08)), '#d99a1c')
  g.addColorStop(1, '#f2c94c')
  let x = 0
  ;[...TITLE].forEach((ch, i) => {
    const li = ease(ramp(r, i / TITLE.length * 0.55, i / TITLE.length * 0.55 + 0.45))
    if (li > 0) {
      const drop = (1 - li) * -22, bounce = Math.sin(li * Math.PI) * 3, float = Math.sin(t * 2 + i * 0.6) * 0.8 * li
      const sc = 1 + (1 - li) * 0.6
      c.save()
      c.globalAlpha = li
      c.translate(x + ws[i] / 2, drop - bounce + float); c.scale(sc, sc); c.rotate((1 - li) * (i % 2 ? 0.4 : -0.4))
      c.lineJoin = 'round'; c.strokeStyle = ink; c.lineWidth = 4.5; c.strokeText(ch, -ws[i] / 2, 0) // 描边
      c.shadowColor = S.dark ? 'rgba(127,211,240,.8)' : 'rgba(242,201,76,.7)'; c.shadowBlur = 6
      c.fillStyle = ch === '&' ? (S.dark ? '#7fd3f0' : '#2f6fd6') : g
      c.fillText(ch, -ws[i] / 2, 0)
      c.restore()
    }
    x += ws[i]
  })
  // 下划线：手绘的一笔，从左往右画出来
  const u = ease(ramp(r, 0.6, 1))
  if (u > 0) {
    c.strokeStyle = GOLD; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath()
    for (let j = 0; j <= 20 * u; j++) { const xx = total * j / 20; c[j ? 'lineTo' : 'moveTo'](xx, 7 + Math.sin(j * 1.3) * 0.8) }
    c.stroke()
  }
  // 星星：围着标题闪；贯通时往外炸开
  c.fillStyle = S.dark ? '#bff0ff' : '#f2c94c'
  const burst = th > 0 ? ease(ramp(th, 0.45, 1)) : 0
  for (let i = 0; i < 12; i++) {
    const bx = (i + 0.5) / 12 * total, by = i % 2 ? -size - 2 : 10
    const ang = Math.atan2(by + size / 2, bx - total / 2)
    const px = bx + Math.cos(ang) * 30 * burst, py = by + Math.sin(ang) * 18 * burst
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.9)
    star(c, px, py, 2.2 + 1.5 * tw + 2 * burst * (1 - burst) * 2, ease(ramp(r, 0.5, 1)) * (0.35 + 0.65 * tw) * (1 - burst * 0.7))
  }
  c.restore()
}

/** 段 10 盖在人物上面的一层：特写时的年份牌、全家福的小年份牌和大标题 */
export function drawSeg10Over(c, p, t = 0, { dark = false, through: th = 0 } = {}) {
  const local = ramp(p, P0, P1)
  const S = eraStyle(p, dark)
  const pen = makePen(c, S)
  const cam = camera10(local)
  yearSign(c, pen, cam, local)
  groupTags(pen, cam, local)
  bigTitle(c, S, local, t, th)
}
