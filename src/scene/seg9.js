// 段 9 · 工程互联网（2026–2026.95，滑杆 9/11–10/11，档位 max）
// 纯绘图：drawSeg9(c, p, t, opts)。p 是全局进度（9/11–10/11 有效），t 是秒（待机动画；减少动态效果时传 0）。
// 收尾：城市巨系统的网络把段 7 的站、段 8 的隧道智能体和全城连起来；大屏最后一页是工程互联网本科专业。
// “贯通”演出从 2026-12-05 起挪到段 10（尾声）；这里导出 megaCity 和贯通的画法给段 10 用。
import { W, H, eraStyle, makePen, paper, ellipse, rrect } from './sketch.js'
import { TOWERS } from './seg0.js'
import { tbm } from './seg1.js'
import { TUNNEL } from './seg2.js'
import { screenShell } from './seg5.js'
import { R2, network, NET } from './seg6.js'
import { stationCity, underground, shaftLink, hudText, STATION_NODE } from './seg7.js'
import { newLine, agent, chatPage, NEWLINE, AGENT } from './seg8.js'

const P0 = 9 / 11, P1 = 10 / 11, Y0 = 2026, Y1 = 2026.95
const clamp01 = t => Math.max(0, Math.min(1, t))
const ramp = (x, a, b) => clamp01((x - a) / (b - a))
const ease = t => t * t * (3 - 2 * t)
const frac = x => x - Math.floor(x)
const lerp = (a, b, t) => a + (b - a) * t

export const SEG9 = { p0: P0, p1: P1, y0: Y0, y1: Y1, title: '工程互联网', tier: 'max' }
export const yearAt9 = p => Y0 + (Y1 - Y0) * ramp(p, P0, P1)

const { TY, TR } = TUNNEL
export const GOLD = '#d99a1c'
const CARD = '2023 · 土木信息技术教育部工程研究中心 · 主任' // 胸牌不变（⑪）

// ---------- 地上：城市巨系统 ----------

/** 左边围着车站长出来的一片楼（只有孪生线框，画在站房后面，楼顶高出站房），让网络铺满整座城 */
export const WEST = [[10, 14, 44], [28, 16, 58], [48, 12, 52], [66, 16, 62], [88, 14, 46]]
const top = ([x, w, h]) => [x + w / 2, 138 - h]
/** 网络节点：左片楼顶 0–4、电视塔旁的高楼顶 5、段 6 的节点 6–14、落到隧道的两个接口 15–16、站房 17、“智”节点 18、新线 19 */
const MEGA = [...WEST.map(top), top(TOWERS[1]), ...NET, [21, TY - TR], [97, TY - TR], STATION_NODE, AGENT, [250, NEWLINE.NY - NEWLINE.NR]]
const O = 6 // NET 在 MEGA 里的起点
const MEGA_EDGES = [[0, 1], [1, 2], [2, 3], [3, 4], [1, 17], [3, 17], [17, 5], [1, 15], [4, 16], [5, O + 1], [5, O + 0], [15, 16], [16, 18], [18, O + 6], [18, 19], [19, O + 7]]

function westCity(pen, s) {
  WEST.forEach(([x, w, h], i) => {
    const a = ease(ramp(s, i / WEST.length, (i + 1) / WEST.length))
    if (a <= 0) return
    pen.alpha(a, () => {
      pen.poly(rrect(x, 138 - h, w, h), { fill: '#cfe0ee', lw: 1.1, digital: true, wash: 0.3, seed: 1500 + i })
      for (let y = 138 - h + 6; y < 134; y += 7) pen.line([[x + 2, y], [x + w - 2, y]], { lw: 0.5, digital: true, seed: 1510 + i * 20 + y })
    })
  })
}

/** 城市巨系统网络：新的连线逐条长出来，每条线上有数据包在走 */
function megaNet(pen, s, t) {
  MEGA_EDGES.forEach(([a, b], i) => {
    const g = ease(ramp(s, i / MEGA_EDGES.length * 0.8, i / MEGA_EDGES.length * 0.8 + 0.2))
    if (g <= 0) return
    const A = MEGA[a], B = MEGA[b], E = [lerp(A[0], B[0], g), lerp(A[1], B[1], g)]
    pen.line([A, E], { lw: 0.9, dash: [3, 2], digital: true, seed: 1600 + i })
    if (g >= 1) {
      const u = frac(t * 0.35 + i * 0.29)
      pen.dots([[lerp(A[0], B[0], u), lerp(A[1], B[1], u), 1]], { size: 2.6, digital: true })
    }
  })
  const lit = [0, 1, 2, 3, 4, 5].map(i => ease(ramp(s, i * 0.1, i * 0.1 + 0.2)))
  pen.dots(MEGA.slice(0, 6).map(([x, y], i) => [x, y, lit[i] * (0.5 + 0.5 * Math.abs(Math.sin(t * 2 + i * 1.7)))]), { size: 3, digital: true })
}

// ---------- 地下：隧道醒来 + 六字环绕 ----------

/** 隧道“醒来”：整条亮起，一道光沿隧道跑 */
function wake(pen, w, t) {
  pen.alpha(w, () => {
    pen.poly(rrect(0, TY - TR, 322, 2 * TR), { fill: '#7fd3f0', stroke: null, knockout: false, wash: 0.3, seed: 1700 })
    pen.poly(rrect(0, TY - TR, 322, 2 * TR), { lw: 2, digital: true, knockout: false, seed: 1701 })
    const x = frac(t * 0.15) * 340 - 10
    pen.poly(ellipse(x, TY, 3, TR - 1, 14), { lw: 1.6, digital: true, knockout: false, seed: 1702 })
  })
}

/** 工程互联网的六个核心字（力 电 算 信 感 控）绕隧道转；前面的大、后面的小而淡 */
const CORE = ['力', '电', '算', '信', '感', '控']
function orbit(pen, show, t, front) {
  CORE.forEach((ch, i) => {
    if (show[i] <= 0) return
    const th = i * Math.PI * 2 / 6 + t * 0.25 + 0.5
    const sn = Math.sin(th)
    if ((sn >= 0) !== front) return
    const x = 160 + 138 * Math.cos(th), y = TY - 1 + 17 * sn, r = 6 + 1.5 * sn
    pen.alpha(show[i] * (0.55 + 0.45 * (sn + 1) / 2), () => {
      pen.poly(ellipse(x, y, r, r, 16), { fill: '#eaf6fb', lw: 1, digital: true, wash: 0.9, seed: 1720 + i })
      pen.text(ch, x, y + r * 0.45, { size: r * 1.3, weight: 700, digital: true, align: 'center' })
    })
  })
}

// ---------- 屏幕内容（R2 内：x 229–313，y 13–71） ----------

function megaPage(pen) {
  pen.text('城市巨系统', 232, 24, { size: 8, weight: 700, digital: true })
  pen.dots([[244, 34, 1], [258, 31, 1], [272, 36, 1], [286, 32, 1], [300, 35, 1]], { size: 2.4, digital: true })
  pen.line([[244, 34], [258, 31], [272, 36], [286, 32], [300, 35]], { lw: 0.6, dash: [2, 1.5], digital: true, seed: 1800 })
  pen.text('大信息技术场景化', 232, 52, { size: 6.5 })
  pen.text('大工程系统智能化', 232, 63, { size: 6.5 })
}

function corePage(pen, show) {
  pen.text('工程互联网 · 核心', 232, 23, { size: 7.5, weight: 700, digital: true })
  const cx = 271, cy = 47
  pen.poly(ellipse(cx, cy, 4, 4, 12), { fill: '#f2c94c', stroke: GOLD, lw: 0.9, knockout: false, seed: 1810 })
  CORE.forEach((ch, i) => {
    if (show[i] <= 0) return
    const a = i * Math.PI / 3 - Math.PI / 2
    const x = cx + 30 * Math.cos(a), y = cy + 15 * Math.sin(a)
    pen.alpha(show[i], () => {
      pen.line([[cx, cy], [lerp(cx, x, 0.7), lerp(cy, y, 0.7)]], { lw: 0.5, digital: true, seed: 1811 + i })
      pen.text(ch, x, y + 2.5, { size: 7, weight: 700, digital: true, align: 'center' })
    })
  })
}

function majorPage(pen) {
  pen.text('工程互联网', 232, 24, { size: 8, weight: 700, digital: true })
  pen.text('本科专业 · 2026 首年招生', 232, 37, { size: 6.2 })
  pen.line([[232, 43], [310, 43]], { lw: 0.5, digital: true, seed: 1820 })
  pen.text('推动基础设施', 232, 54, { size: 6.5 })
  pen.text('向智能体演进', 232, 64, { size: 6.5 })
}

// ---------- 贯通 ----------

/** 拖到 100% 后的演出：一道光从左到右扫过隧道 → 一闪 → “贯通”两个大字留下 */
function through(c, pen, th) {
  const f = ease(ramp(th, 0, 0.5))
  const fx = f * 322
  if (f > 0) {
    pen.poly(rrect(0, TY - TR, fx, 2 * TR), { fill: '#f2c94c', stroke: null, knockout: false, wash: 0.55, seed: 1900 })
    if (f < 1) {
      pen.poly(ellipse(fx, TY, 3.5, TR + 3, 14), { fill: '#fff3c4', stroke: GOLD, lw: 2.2, knockout: false, wash: 0.9, seed: 1901 })
      pen.line([[fx + 5, TY - TR - 5], [fx + 5, TY + TR + 5]], { lw: 1.2, digital: true, seed: 1903 })
      pen.dots([0, 1, 2, 3, 4].map(j => [fx - 3 - j * 5, TY + (j % 2 ? 4 : -4), 1 - j * 0.18]), { size: 2.2, color: GOLD })
    } else pen.poly(rrect(0, TY - TR, 322, 2 * TR), { stroke: GOLD, lw: 1.8, knockout: false, seed: 1902 })
  }
  const flash = ramp(th, 0.48, 0.53) * (1 - ramp(th, 0.53, 0.7))
  if (flash > 0) {
    c.save(); c.globalAlpha = 0.55 * flash; c.fillStyle = pen.S.dark ? '#bfefff' : '#ffffff'; c.fillRect(0, 0, W, H); c.restore()
  }
}

/** “贯通”两个大字（画在最上层，地层里人物脚下） */
export function throughLabel(pen, th) {
  const g = ease(ramp(th, 0.5, 0.72))
  if (g > 0) pen.alpha(g, () => pen.shift(160, 164, () => {
    pen.poly(rrect(-44, -16, 88, 32, 10), { fill: '#fff6d8', stroke: GOLD, lw: 1.8, wash: 0.9, seed: 1910 })
    pen.text('贯通', 0, 10, { size: 28, weight: 800, color: GOLD, align: 'center' })
  }, lerp(1.5, 1, g)))
}

export function drawSeg9(c, p, t = 0, { dark = false, hud = true } = {}) {
  const local = ramp(p, P0, P1)
  const year = yearAt9(p)
  const S = eraStyle(p, dark)
  paper(c, S)
  const pen = makePen(c, S)
  megaCity(c, pen, S, year, t, { k: ease(ramp(local, 0, 0.1)) })
  if (!hud) return
  hudText(pen, year, SEG9.title, CARD)
}

/**
 * 段 9 的整幅画面（不含纸和年份文字），段 10 拿它的最后一帧当背景。
 * @param k - 进场 0–1：段 8 的对话页、盾构淡出
 * @param th - “贯通”演出 0–1（只有段 10 传）
 * @param screenA - 大屏的不透明度（段 10 把它淡掉，给人物让位）
 */
export function megaCity(c, pen, S, year, t, { k = 1, th = 0, screenA = 1 } = {}) {
  const win = (a, b, f = 0.04) => ease(ramp(year, a, a + f)) * (1 - ease(ramp(year, b - f, b)))
  const grow = ramp(year, 2026.03, 2026.3) // 城市巨系统
  const w = ease(ramp(year, 2026.25, 2026.35)) // 隧道醒来
  const show = CORE.map((_, i) => ease(ramp(year, 2026.32 + i * 0.03, 2026.36 + i * 0.03)))

  // 地上：站和城（接段 8）+ 围着车站长出来的一片线框楼
  stationCity(pen, t, { back: () => westCity(pen, grow) })

  // 地下：段 6 的孪生隧道、段 8 建好的新线和“智”节点 → 醒来；六字绕隧道
  underground(pen, S, t)
  shaftLink(pen, 1, t)
  newLine(pen, NEWLINE.XE - 30, { gold: th > 0 ? ease(ramp(th, 0.45, 0.6)) : 0 })
  pen.alpha(1 - k, () => pen.shift(0, NEWLINE.NY - 203, () => tbm(pen, NEWLINE.XE, t * 3)))
  agent(pen, [1, 1, 1], 1, t, { links: [[152, TY - TR]] })
  orbit(pen, show, t, false)
  wake(pen, w, t)
  if (th > 0) through(c, pen, th)
  orbit(pen, show, t, true)

  // 大屏：对话页淡出，之后按年份换页
  if (screenA > 0) pen.alpha(screenA, () => {
    screenShell(pen, R2, 0)
    pen.alpha(1 - k, () => chatPage(pen, [1, 1, 1], 2, t))
    pen.alpha(win(2026.06, 2026.32), () => megaPage(pen))
    pen.alpha(win(2026.32, 2026.56), () => corePage(pen, show))
    pen.alpha(ease(ramp(year, 2026.56, 2026.6)), () => majorPage(pen))
  })

  // 网络：段 6 的网络保持，往全城铺开，连上站房和“智”节点
  network(pen, t)
  megaNet(pen, grow, t)
}

export const CARD9 = CARD
