// 段 6 · 数字孪生与数字底座（2021.3–2024.75，滑杆 6/11–7/11，档位 high）
// 纯绘图：drawSeg6(c, p, t, opts)。p 是全局进度（6/11–7/11 有效），t 是秒（待机动画；减少动态效果时传 0）。
import { W, eraStyle, makePen, paper, ellipse, rrect } from './sketch.js'
import { hills, city, TOWERS } from './seg0.js'
import { strata } from './seg1.js'
import { TUNNEL } from './seg2.js'
import { tunnelBody, sensorNodes, NODES } from './seg3.js'
import { rock } from './seg4.js'
import { R1, canyon, screenShell, is3Nodes, sciencePage, diagPage, loop, ruler, twin } from './seg5.js'

const P0 = 6 / 11, P1 = 7 / 11, Y0 = 2021.3, Y1 = 2024.75
const clamp01 = t => Math.max(0, Math.min(1, t))
const ramp = (x, a, b) => clamp01((x - a) / (b - a))
const ease = t => t * t * (3 - 2 * t)
const frac = x => x - Math.floor(x)
const lerp = (a, b, t) => a + (b - a) * t

export const SEG6 = { p0: P0, p1: P1, y0: Y0, y1: Y1, title: '数字孪生与数字底座', tier: 'high' }
export const yearAt6 = p => Y0 + (Y1 - Y0) * ramp(p, P0, P1)

const { TY, TR } = TUNNEL
// 大屏缩小到右上角、去掉支腿（悬浮的数字屏），把下面的城市让出来
export const R2 = [226, 10, 90, 64]
const TWIN_STEPS = ['接入物理模型', '连接感知数据', '接入专业属性', '定义孪生体'] // 孪生体搭建四步（③）
/** 胸牌（⑪）：2021.07 研究生院副院长；2023.12 土木信息技术教育部工程研究中心主任 */
const CARDS = [
  { from: -Infinity, text: '2018 · 同济大学科研管理部 · 副部长' },
  { from: 2021.55, text: '2021 · 同济大学研究生院 · 副院长' },
  { from: 2023.95, text: '2023 · 土木信息技术教育部工程研究中心 · 主任' },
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

/** 孪生城市：楼群按从左到右的顺序描成蓝色线框；cover 0–1 是覆盖进度 */
export function twinCity(pen, cover) {
  TOWERS.forEach(([x, w, h], i) => {
    const a = ease(ramp(cover, i / TOWERS.length, (i + 1) / TOWERS.length))
    if (a <= 0) return
    pen.alpha(a, () => {
      pen.poly(rrect(x, 138 - h, w, h), { lw: 1.1, digital: true, knockout: false, seed: 1000 + i })
      for (let y = 138 - h + 6; y < 134; y += 7) pen.line([[x + 2, y], [x + w - 2, y]], { lw: 0.5, digital: true, seed: 1010 + i * 20 + y })
      pen.line([[x + w / 2, 138 - h], [x + w / 2, 138]], { lw: 0.5, digital: true, seed: 1200 + i })
    })
  })
  pen.alpha(ease(ramp(cover, 0.55, 0.7)), () => {
    pen.line([[258, 138], [262, 76], [266, 138]], { lw: 1, digital: true, seed: 1210 })
    pen.poly(ellipse(262, 112, 8, 8, 24), { lw: 1, digital: true, knockout: false, seed: 1211 })
    pen.poly(ellipse(262, 86, 5.5, 5.5, 20), { lw: 1, digital: true, knockout: false, seed: 1212 })
  })
}

/** 数字底座：地面上一条发光的基线 + 刻度（2024 数字“城”底座） */
export function baseGrid(pen) {
  pen.line([[140, 139.5], [320, 139.5]], { lw: 1.4, digital: true, seed: 1220 })
  for (let x = 146; x < 320; x += 12) pen.line([[x, 138], [x - 4, 144]], { lw: 0.6, digital: true, seed: 1221 + x })
}

/** 地下的孪生隧道：四步依次加上去（s 是四步各自的进度） */
export function twinTunnel(pen, s, t) {
  pen.alpha(s[0], () => pen.poly(rrect(0, TY - TR, 322, 2 * TR), { fill: '#7fd3f0', stroke: null, knockout: false, wash: 0.22, seed: 1230 }))
  pen.alpha(s[1], () => pen.dots(Array.from({ length: 6 }, (_, k) => [frac(t * 0.08 + k / 6) * 322, TY, 1]), { size: 2.4, digital: true }))
  pen.alpha(s[2], () => [[66, '#4c9a5b'], [166, '#d9a520'], [262, '#5b9bd5']].forEach(([x, col], i) => {
    pen.line([[x, TY - TR], [x + 6, TY - TR - 8]], { lw: 0.6, digital: true, seed: 1240 + i })
    pen.poly(rrect(x + 6, TY - TR - 12, 10, 5, 1), { fill: col, lw: 0.8, wash: 0.6, seed: 1245 + i })
  }))
  pen.alpha(s[3], () => {
    pen.poly(rrect(0, TY - TR, 322, 2 * TR), { lw: 1.6, digital: true, knockout: false, seed: 1250 })
    pen.text('孪生隧道', 22, 186, { size: 7, weight: 700, digital: true })
  })
}

// ---------- 屏幕内容（R2 内：x 229–313，y 13–71） ----------

function twinPage(pen, s) {
  pen.text('数字孪生 · 四步', 232, 24, { size: 8, weight: 700, digital: true })
  TWIN_STEPS.forEach((txt, i) => {
    const y = 35 + i * 9.5
    pen.poly(ellipse(235, y - 2.3, 2, 2, 10), { fill: s[i] > 0.5 ? '#f2c94c' : null, stroke: s[i] > 0.5 ? '#d99a1c' : 'ink', lw: 0.8, knockout: false, digital: s[i] <= 0.5, seed: 1300 + i })
    pen.alpha(0.35 + 0.65 * s[i], () => pen.text(txt, 241, y, { size: 6.5 }))
  })
}

/** 隧道支护设计知识图谱（⑥）：节点一个个长出来 */
const KG = [[270, 46], [248, 36], [292, 34], [242, 58], [300, 58], [262, 64], [284, 26], [254, 24], [306, 46]]
const KG_EDGES = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 7], [2, 6], [2, 8], [4, 8], [3, 5], [1, 3]]
function graphPage(pen, n) {
  pen.text('隧道支护设计知识图谱', 232, 22, { size: 7.5, weight: 700, digital: true })
  for (const [a, b] of KG_EDGES) if (a < n && b < n) pen.line([KG[a], KG[b]], { lw: 0.6, digital: true, seed: 1310 + a * 10 + b })
  KG.slice(0, n).forEach(([x, y], i) => pen.poly(ellipse(x, y, i ? 2.4 : 3.6, i ? 2.4 : 3.6, 10), { fill: i ? '#cfe0ee' : '#f2c94c', lw: 0.9, digital: true, seed: 1330 + i }))
}

/** 高铁隧道“采集-设计-施工”一体化智能建造（2020–2023，⑭） */
function railPage(pen) {
  pen.text('高铁隧道一体化智能建造', 232, 24, { size: 7, weight: 700, digital: true })
  ;['采集', '设计', '施工'].forEach((s, i) => {
    const x = 236 + i * 26
    pen.poly(rrect(x, 38, 20, 12, 2), { fill: '#e8eef2', lw: 0.9, digital: true, seed: 1340 + i })
    pen.text(s, x + 10, 47, { size: 6.5, align: 'center' })
    if (i) pen.line([[x - 5.5, 44], [x - 0.5, 44]], { lw: 0.8, digital: true, seed: 1345 + i })
  })
  pen.text('2020–2023', 232, 64, { size: 6 })
}

/** iS3 数字“城”底座（WAIC 2024，②）：菱形底板上几栋线框楼 */
export function basePage(pen) {
  pen.text('iS3 数字“城”底座', 232, 24, { size: 8, weight: 700, digital: true })
  pen.text('WAIC 2024', 232, 34, { size: 6 })
  pen.poly([[272, 52], [300, 60], [272, 68], [244, 60]], { fill: '#cfe0ee', lw: 0.9, digital: true, seed: 1350 })
  for (const [x, y, h] of [[260, 58, 12], [272, 55, 18], [284, 59, 10], [270, 63, 7]]) {
    pen.poly([[x - 3, y], [x + 3, y], [x + 3, y - h], [x - 3, y - h]], { lw: 0.8, digital: true, knockout: false, seed: 1355 + x })
  }
}

/** 段尾：楼、电视塔、屏幕、隧道之间连起发光的虚线网络（交给段 7–9） */
export const NET = [[207, 104], [230, 80], [262, 86], [294, 90], [314, 100], [271, 74], [190, TY - TR], [240, TY - TR], [290, TY - TR]]
export const NET_EDGES = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [1, 5], [3, 5], [0, 6], [2, 7], [4, 8]]
export function network(pen, t) {
  for (const [a, b] of NET_EDGES) pen.line([NET[a], NET[b]], { lw: 0.9, dash: [3, 2], digital: true, seed: 1400 + a * 10 + b })
  pen.dots(NET.map(([x, y], i) => [x, y, 0.5 + 0.5 * Math.abs(Math.sin(t * 2 + i))]), { size: 3, digital: true })
}

export function drawSeg6(c, p, t = 0, { dark = false, hud = true } = {}) {
  const local = ramp(p, P0, P1)
  const year = yearAt6(p)
  const S = eraStyle(p, dark)
  paper(c, S)
  const pen = makePen(c, S)
  const k = ease(ramp(local, 0, 0.1)) // 进场：峡谷退场，回到上海；讲台代替站姿
  const kc = ease(ramp(local, 0, 0.04)) // 段 5 的屏幕内容先淡掉
  const km = ease(ramp(local, 0.03, 0.1)) // 再把屏幕缩到右上角
  const net = ease(ramp(local, 0.86, 1)) // 段尾：城市网络
  const win = (a, b, f = 0.08) => ease(ramp(year, a, a + f)) * (1 - ease(ramp(year, b - f, b)))

  // 地上：峡谷淡出、城市淡入；城市一栋栋变成孪生线框；2024 数字底座
  hills(pen)
  pen.alpha(1 - k, () => canyon(pen))
  pen.alpha(k, () => city(pen))
  twinCity(pen, ramp(year, 2021.8, 2024.0))
  pen.alpha(ease(ramp(year, 2024.0, 2024.15)), () => baseGrid(pen))

  // 地面、地层（岩层淡出，回到软土）
  pen.poly(rrect(0, 138, W, 7), { fill: '#c6ae8c', lw: 1.3 })
  strata(pen, S, { labels: 0, gold: 0 })
  pen.alpha(1 - k, () => rock(pen))

  // 地下：真实隧道 + 监测点；段 5 的 iS3 六步、埋深标尺淡出；孪生隧道四步
  tunnelBody(pen, 1)
  pen.poly(rrect(0, TY - TR, 322, 2 * TR), { fill: '#cfe0ee', stroke: null, seed: 532 })
  sensorNodes(pen, t)
  pen.alpha(1 - k, () => { is3Nodes(pen, [1, 1, 1, 1, 1, 1]); ruler(pen, 1944) })
  twin(pen, 1)
  const s = TWIN_STEPS.map((_, i) => ease(ramp(year, 2021.75 + i * 0.18, 2021.82 + i * 0.18)))
  twinTunnel(pen, s, t)

  // 大屏：段 5 的远程诊断页淡出，屏幕缩到右上角并收起支腿；之后按年份换页
  const R = R1.map((v, i) => lerp(v, R2[i], km))
  pen.alpha(1 - kc, () => loop(pen, t))
  screenShell(pen, R, 1 - km)
  pen.alpha(1 - kc, () => { diagPage(pen, t); sciencePage(pen) })
  pen.alpha(win(2021.62, 2022.55), () => twinPage(pen, s))
  pen.alpha(win(2022.55, 2023.25), () => graphPage(pen, Math.min(KG.length, Math.floor(1 + (year - 2022.6) / 0.06))))
  pen.alpha(win(2023.25, 2024.0), () => railPage(pen))
  pen.alpha(ease(ramp(year, 2024.0, 2024.1)), () => basePage(pen))

  if (net > 0) pen.alpha(net, () => network(pen, t))

  const cd = card(year)

  if (!hud) return
  pen.text(String(Math.floor(year)), 12, 29, { size: 24, weight: 800 })
  pen.text(SEG6.title, 12, 45, { size: 11 })
  pen.poly(rrect(12, 52, 28, 16, 8), { fill: '#2f6fd6', lw: 1.2 })
  pen.text('高', 26, 64.5, { size: 11, weight: 700, color: '#ffffff', align: 'center' })
  pen.text(cd.text, 12, 234, { size: 10 })
}
