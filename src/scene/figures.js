// 人物：ChatGPT 出的立绘（抠成透明底，源图在 src/assets/figures/）。这里管每张的摆放、段与段之间的淡入淡出，
// 以及立绘上要由代码补画的笔记本屏幕内容。场景跟着立绘改的地方写在各段里：段 1 抬高的桌子、
// 段 2 数据线终点（seg2.js 的 LAPTOP）、段 3 光束起点、段 4 抬高的黑板——换图或改这里的摆放要一起改。
// 纯绘图：不碰 DOM，也不解码图片；图片由调用方解码好，以 { 名字: CanvasImageSource } 传进来。
import { W, H, eraStyle } from './sketch.js'
import { TUNNEL } from './seg2.js'

const FX = TUNNEL.FX, FY = 141
/** 段 10 李老师的脚底 x（世界坐标）：站在队伍最前面（右边） */
const LEAD_X = 272
const clamp01 = v => Math.max(0, Math.min(1, v))
const ramp = (x, a, b) => clamp01((x - a) / (b - a))
const ease = t => t * t * (3 - 2 * t)

/**
 * 每张立绘（卡片坐标，320×240）：
 * aspect：宽 / 高；foot：对齐点（脚底中点、讲台底中点或椅子脚）在立绘里的位置（0–1）；
 * h：在卡片里的高度；at：对齐点放在卡片上的哪里（默认是代码站立人物的脚底 FX, 141）。
 * 高度定法：段 5 的 132 是试出来的（原版约 4.5 头身，比代码人物画高一些脸才不至于太小），
 * 其余站姿按“下巴到脚底”和段 5 一样换算，讲台两张按讲台底宽一样。
 * screen / tablet：空白的笔记本 / 平板屏幕的四角（左上 右上 右下 左下）；lens、dataEnd：扫描仪镜头和笔记本底座（只是记录，seg3 / seg2 里写的是按这里算好的卡片坐标）。
 */
export const FIGS = {
  'seg0-student-book': { aspect: 275 / 640, foot: [0.46, 0.99], h: 120, at: [152, 141] },
  'seg1-desk-seated': { aspect: 365 / 640, foot: [0.56, 1], h: 125, at: [128, 147] },
  'seg2-hardhat-laptop': { aspect: 332 / 640, foot: [0.35, 0.99], h: 132,
    screen: [[0.665, 0.2458], [0.9645, 0.2331], [0.9348, 0.353], [0.6327, 0.3523]], dataEnd: [0.75, 0.43] },
  'seg3-vest-scanner': { aspect: 245 / 640, foot: [0.417, 0.99], h: 129, lens: [0.958, 0.343] },
  'seg4-coat-chalk': { aspect: 241 / 640, foot: [0.371, 0.99], h: 123, at: [130, 141] },
  'seg5-shirt-mic': { aspect: 331 / 640, foot: [0.37, 0.975], h: 132 },
  'seg6-podium-point': { aspect: 392 / 640, foot: [0.455, 1], h: 114 },
  'seg7-station-model': { aspect: 261 / 640, foot: [0.317, 0.99], h: 128 },
  'seg8-tablet-agent': { aspect: 313 / 640, foot: [0.338, 0.99], h: 128,
    tablet: [[0.1097, 0.3611], [0.3348, 0.3456], [0.3766, 0.4304], [0.1515, 0.4466]] },
  'seg9-podium-raise': { aspect: 425 / 640, foot: [0.574, 1], h: 114 },
  'seg10-lead': { aspect: 446 / 640, foot: [0.411, 1], h: 66, at: [LEAD_X, FY] }, // 段 10 在镜头里画，和学生同一比例
}
/** 按段排好的立绘名：第 i 段用第 i 张 */
export const SEG_FIGURES = Object.keys(FIGS)

/**
 * 段 10 的 26 名学生（data/gen/cut-seg10.py 切出来的，抄它打印的表）。按入队顺序：
 * 2021–2023 级 5 人 → 2024 级 5 人 → 2025 级 8 人 → 2026 级 8 人（人数和男女按课题组名单，不对应任何具体的人）。
 * rel：在自己那张排列图里比同排中位身高高多少（保留高矮差别）。
 */
export const STUDENTS = [
  ['2021–2023', 235 / 390, 0.436, 0.974], ['2021–2023', 234 / 412, 0.416, 1.029], ['2021–2023', 229 / 400, 0.45, 1],
  ['2021–2023', 205 / 387, 0.46, 0.968], ['2021–2023', 245 / 420, 0.461, 1.051],
  ['2024', 186 / 400, 0.515, 1], ['2024', 185 / 400, 0.528, 1], ['2024', 221 / 402, 0.548, 1.004],
  ['2024', 218 / 406, 0.461, 1.014], ['2024', 191 / 377, 0.519, 0.941],
  ['2025', 206 / 410, 0.46, 1.025], ['2025', 185 / 384, 0.545, 0.961], ['2025', 202 / 412, 0.489, 1.03],
  ['2025', 170 / 390, 0.59, 0.975], ['2025', 192 / 401, 0.486, 1.003], ['2025', 208 / 403, 0.494, 1.008],
  ['2025', 180 / 382, 0.521, 0.956], ['2025', 198 / 399, 0.457, 0.997],
  ['2026', 185 / 388, 0.516, 0.969], ['2026', 190 / 410, 0.549, 1.026], ['2026', 190 / 408, 0.573, 1.021],
  ['2026', 176 / 392, 0.548, 0.979], ['2026', 205 / 400, 0.566, 1.001], ['2026', 192 / 398, 0.5, 0.994],
  ['2026', 179 / 400, 0.517, 0.999], ['2026', 171 / 404, 0.562, 1.009],
].map(([cohort, aspect, fu, rel], i) => ({ name: `seg10-s${String(i + 1).padStart(2, '0')}`, cohort, aspect, foot: [fu, 1], rel }))

/** 要解码的全部立绘：每段一张 + 段 10 的学生 */
export const FIGURE_NAMES = [...SEG_FIGURES, ...STUDENTS.map(s => s.name)]

/** 立绘里某个 0–1 点在卡片上的位置（改了摆放后，用它重算 seg2 的 LAPTOP、seg3 的镜头位置） */
export const figurePoint = (name, key) => point(name, FIGS[name][key])

/** 所有立绘都已解码好 */
export const figuresReady = imgs => !!imgs && FIGURE_NAMES.every(n => imgs[n])

/** 立绘在卡片上的位置和大小 */
function box(name) {
  const f = FIGS[name], h = f.h, w = h * f.aspect
  const [ax, ay] = f.at || [FX, FY]
  return { x: ax - w * f.foot[0], y: ay - h * f.foot[1], w, h }
}
/** 立绘里某个 0–1 点在卡片上的位置 */
function point(name, [u, v]) {
  const b = box(name)
  return [b.x + u * b.w, b.y + v * b.h]
}

/**
 * 这一帧要贴的立绘和各自的不透明度：每段进场（段内前 10%）上一段的立绘淡出、这一段的淡入。
 * @returns {[string, number][]}
 */
export function figureFrames(index, p) {
  if (index === 0) return [[SEG_FIGURES[0], 1]]
  const n = SEG_FIGURES.length
  const k = ease(ramp(ramp(p, index / n, (index + 1) / n), 0, 0.1))
  return [[SEG_FIGURES[index - 1], 1 - k], [SEG_FIGURES[index], k]]
}

/** 画这一帧的立绘（在场景之后画，盖在场景上） */
export function drawFigures(c, index, p, t, imgs, dark = false) {
  const last = index === SEG_FIGURES.length - 1
  c.save()
  if (last) {
    const local = ramp(p, index / SEG_FIGURES.length, 1)
    applyCamera10(c, local)
    queue(c, local, t, imgs, eraStyle(p, dark).paper)
  }
  for (const [name, a] of figureFrames(index, p)) {
    if (a <= 0.001) continue
    const img = imgs[name], b = box(name), f = FIGS[name]
    c.save()
    c.globalAlpha *= a
    c.drawImage(img, b.x, b.y, b.w, b.h)
    if (f.screen) screen(c, f.screen.map(q => point(name, q)), t)
    if (f.tablet) tablet(c, f.tablet.map(q => point(name, q)), t)
    c.restore()
  }
  c.restore()
}

// ---------- 段 10：学生队伍和镜头 ----------
// 队伍在“世界”里的站位是固定的：李老师在最右，26 名学生按入队顺序往左排成两排交错的长队（全家福）。
// 镜头（camera10）先推近到正在入队的那一届，一届一届往左摇，最后拉远到整支队伍。场景和人物都在同一个镜头里画。

/** 四届按顺序入队，各自在段内的时间窗（段内 0–1），每届入队时镜头停在这一届上 */
// （用数组不用对象：对象里像 '2024' 这样的键会被 JS 排到 '2021–2023' 前面）
export const WAVES = [['2021–2023', 0.14, 0.29], ['2024', 0.33, 0.47], ['2025', 0.51, 0.65], ['2026', 0.69, 0.82]]
/** 镜头推近的倍数 */
const ZOOM = 2.1
/** 镜头对准的高度：人物身体中间偏上，推近时脸在画面中部，不压左上角文字 */
const FOCUS_Y = FY - 41

/** 第 k 个学生（入队顺序）的站位：长队，前排（偶数）和后排（奇数）交错 */
export function slot(k) {
  const back = k % 2 === 1
  const gap = WAVES.findIndex(w => w[0] === STUDENTS[k].cohort) // 届与届之间多空一点，拉远时看得出四拨人
  return { x: LEAD_X - 24 - k * 8 - gap * 7, y: back ? FY - 4 : FY, h: (back ? 52 : 56) * STUDENTS[k].rel, back }
}

/** 第 k 个学生入队的进度 0–1（同一届里一个跟一个） */
export function joined(k, local) {
  const s = STUDENTS[k], [, a, b] = WAVES.find(w => w[0] === s.cohort)
  const mates = STUDENTS.filter(o => o.cohort === s.cohort), j = mates.indexOf(s)
  const start = a + (b - a) * 0.6 * j / mates.length
  return ramp(local, start, start + (b - a) * 0.4)
}

/** 这一届站位的中间 x（世界坐标）和人数；段 10 的年份牌挂在这里 */
export function cohortCenter(cohort) {
  const xs = STUDENTS.map((s, k) => s.cohort === cohort ? slot(k).x : null).filter(x => x != null)
  return { x: xs.reduce((a, b) => a + b, 0) / xs.length, n: xs.length }
}

/** 每届镜头对准的 x：这一届站位的中间（第一届把李老师也框进来） */
function waveFocus(cohort) {
  const { x, n } = cohortCenter(cohort)
  return cohort === '2021–2023' ? (x * n + LEAD_X) / (n + 1) : x
}

/** 镜头关键帧：[段内位置, 倍数, 对准 x, 对准 y]。进场时是原画面（和段 9 接上），最后拉远回原画面 */
const KEYS = (() => {
  const full = [1, W / 2, H / 2], keys = [[0.08, ...full]]
  WAVES.forEach(([cohort, a, b]) => {
    const f = [ZOOM, waveFocus(cohort), FOCUS_Y]
    keys.push([a + 0.02, ...f], [b, ...f])
  })
  keys[1][0] = 0.16
  keys.push([0.94, ...full])
  return keys
})()

/** 段 10 的镜头：段内位置 local → { s 倍数, cx, cy 对准的世界坐标 }（保证画面不出世界边界） */
export function camera10(local) {
  let i = KEYS.findIndex(k => local < k[0])
  let s, cx, cy
  if (i === 0) [, s, cx, cy] = KEYS[0]
  else if (i < 0) [, s, cx, cy] = KEYS[KEYS.length - 1]
  else {
    const A = KEYS[i - 1], B = KEYS[i], e = ease(ramp(local, A[0], B[0]))
    s = A[1] + (B[1] - A[1]) * e; cx = A[2] + (B[2] - A[2]) * e; cy = A[3] + (B[3] - A[3]) * e
  }
  const hw = W / 2 / s, hh = H / 2 / s
  return { s, cx: Math.max(hw, Math.min(W - hw, cx)), cy: Math.max(hh, Math.min(H - hh, cy)) }
}

/** 把段 10 的镜头套到画布上（之后按世界坐标画） */
export function applyCamera10(c, local) {
  const { s, cx, cy } = camera10(local)
  c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-cx, -cy)
}

/** 镜头推近时正在入队的那一届（其他届淡下去，突出这一届）；不在任何一届的时间窗里时返回 null */
function focusCohort(local) {
  const w = WAVES.find(([, a, b]) => local >= a - 0.03 && local <= b + 0.03)
  return w ? w[0] : null
}

/**
 * 画学生队伍：后排先画，同一排从左往右画（走在前面的盖住后面的）。入队时从自己位置左后方几步走上来、淡入。
 * 镜头推近时先画别的届、盖一层纸色把它们压淡（不透明，不会像半透明的影子），再画正在入队的这一届。
 */
function queue(c, local, t, imgs, paperColor) {
  const focus = focusCohort(local), zoomed = ramp(camera10(local).s, 1.2, ZOOM)
  const order = STUDENTS.map((_, k) => k).sort((i, j) => (slot(j).back - slot(i).back) || slot(i).x - slot(j).x)
  const split = focus && zoomed > 0
  if (split) {
    walkers(c, order.filter(k => STUDENTS[k].cohort !== focus), local, t, imgs)
    // 纸色只盖画面 y 72–226 这一条（换算成镜头里的世界坐标），不盖左上角年份、段名和底部胸牌字
    const cam = camera10(local), wy = sy => cam.cy + (sy - H / 2) / cam.s
    c.save(); c.globalAlpha = 0.6 * zoomed; c.fillStyle = paperColor; c.fillRect(0, wy(72), W, wy(226) - wy(72)); c.restore()
    walkers(c, order.filter(k => STUDENTS[k].cohort === focus), local, t, imgs)
  } else walkers(c, order, local, t, imgs)
}

function walkers(c, order, local, t, imgs) {
  for (const k of order) {
    const g = joined(k, local), img = imgs[STUDENTS[k].name]
    if (g <= 0 || !img) continue
    const s = STUDENTS[k], st = slot(k)
    const x = st.x - 14 * (1 - ease(g))
    const bob = g < 1 ? Math.abs(Math.sin(t * 9 + k)) * 0.9 : Math.abs(Math.sin(t * 2.2 + k * 0.7)) * 0.3
    const w = st.h * s.aspect
    c.save()
    c.globalAlpha *= Math.min(1, g * 2.5)
    c.drawImage(img, x - w * s.foot[0], st.y - st.h - bob, w, st.h)
    c.restore()
  }
}

/** 0–1 屏幕坐标 → 屏幕四边形（双线性） */
function quadMap([a, b, d, e]) {
  return (u, v) => [a[0] + (b[0] - a[0]) * u + (e[0] - a[0]) * v + (a[0] - b[0] + d[0] - e[0]) * u * v,
    a[1] + (b[1] - a[1]) * u + (e[1] - a[1]) * v + (a[1] - b[1] + d[1] - e[1]) * u * v]
}

/** 平板屏幕（段 8）：隧道智能体的三步闭环——三个点围成三角，光点依次走过，中间一个“智”点 */
function tablet(c, q, t) {
  const at = quadMap(q)
  c.fillStyle = '#e9f4fa'
  c.beginPath(); [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], i) => c[i ? 'lineTo' : 'moveTo'](...at(u, v))); c.fill()
  const P = [[0.5, 0.22], [0.8, 0.75], [0.2, 0.75]].map(([u, v]) => at(u, v))
  c.strokeStyle = '#2f6fd6'; c.lineWidth = 0.5
  c.beginPath(); P.forEach((pt, i) => c[i ? 'lineTo' : 'moveTo'](...pt)); c.closePath(); c.stroke()
  const cur = Math.floor(t * 0.8) % 3
  P.forEach((pt, i) => { c.fillStyle = i === cur ? '#d99a1c' : '#2f6fd6'; c.beginPath(); c.arc(pt[0], pt[1], i === cur ? 1.5 : 1, 0, Math.PI * 2); c.fill() })
  const m = at(0.5, 0.57); c.fillStyle = '#29a8d6'; c.beginPath(); c.arc(m[0], m[1], 1.6, 0, Math.PI * 2); c.fill()
}

/** 笔记本屏幕：把 0–1 的屏幕坐标双线性映射到屏幕四边形上，画蓝色墨线的隧道线框（向左滚动）、数据曲线和光标（同 sketch.js 的 drawLaptop） */
function screen(c, q, t) {
  const at = quadMap(q)
  const line = pts => { c.beginPath(); pts.forEach(([u, v], i) => c[i ? 'lineTo' : 'moveTo'](...at(u, v))); c.stroke() }
  c.strokeStyle = '#2f6fd6'; c.lineWidth = 0.6; c.lineCap = 'round'; c.lineJoin = 'round'
  line([[0.08, 0.28], [0.92, 0.28]]); line([[0.08, 0.6], [0.92, 0.6]])
  const off = ((t * 0.25) % 1) * 0.2
  for (let i = 0; i < 6; i++) {
    const u = 0.12 + i * 0.2 - off
    if (u < 0.07 || u > 0.93) continue
    const ring = []
    for (let j = 0; j <= 12; j++) { const q = j / 12 * Math.PI * 2; ring.push([u + 0.035 * Math.cos(q), 0.44 + 0.16 * Math.sin(q)]) }
    line(ring)
  }
  line([[0.08, 0.86], [0.25, 0.76], [0.42, 0.82], [0.58, 0.7], [0.75, 0.78], [0.92, 0.72]])
  if (t % 1 < 0.6) { c.lineWidth = 0.8; line([[0.86, 0.12], [0.86, 0.32]]) }
}
