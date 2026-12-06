// 生涯时间轴：段、档位、锚点、松手吸附。纯数据和纯函数，不依赖 DSH、React 或浏览器，
// 插件（滑杆驱动）和视频（时间驱动）共用。每段的年份范围和档位写在各段自己的模块里（SEG0 … SEG10）。
import { SEG0 } from './seg0.js'
import { SEG1 } from './seg1.js'
import { SEG2 } from './seg2.js'
import { SEG3 } from './seg3.js'
import { SEG4 } from './seg4.js'
import { SEG5 } from './seg5.js'
import { SEG6 } from './seg6.js'
import { SEG7 } from './seg7.js'
import { SEG8 } from './seg8.js'
import { SEG9 } from './seg9.js'
import { SEG10 } from './seg10.js'

/** 11 段等宽（每段 1/11）。档位：关 2 段、低 2 段、高 3 段、最大 4 段（他现在的三个方向 + 尾声课题组）：p0–p1 是滑杆范围，y0–y1 是年份范围，tier 是这一段对应的推理档位 */
export const SEGMENTS = [SEG0, SEG1, SEG2, SEG3, SEG4, SEG5, SEG6, SEG7, SEG8, SEG9, SEG10]

export const TIERS = ['off', 'low', 'high', 'max']
export const TIER_LABELS = { off: '关闭', low: '低', high: '高', max: '最大' }
/** 点档位名时滑杆跳到的位置（都落在稳定区内，写成“段号 + 段内位置”再除以段数）：
 * 关 2002.5、低 2011.11 建养一体、高 2020.5 大峡谷隧道、最大 = 终点（尾声，26 名学生到齐、“贯通”） */
export const ANCHORS = { off: (1 + 0.12) / 11, low: (2 + 0.8) / 11, high: (5 + 0.76) / 11, max: 1 }
/** 拖到这里算到了终点，演“贯通” */
export const THROUGH_AT = 0.999
/** 每段开头的进场区、结尾的过渡区，占段长的比例（和各段画面里的进场淡入、段尾过渡一致） */
export const ENTRY = 0.10
export const EXIT = 0.14

const clamp01 = v => Math.max(0, Math.min(1, v))

/** @returns {{ index: number, local: number, seg: object }} 进度所在的段和段内位置（0–1） */
export function locate(p) {
  const q = clamp01(p)
  let index = SEGMENTS.findIndex(s => q < s.p1)
  if (index < 0) index = SEGMENTS.length - 1
  const seg = SEGMENTS[index]
  return { index, local: (q - seg.p0) / (seg.p1 - seg.p0), seg }
}

export function yearAt(p) {
  const { seg, local } = locate(p)
  return seg.y0 + (seg.y1 - seg.y0) * local
}

export function tierAt(p) {
  return locate(p).seg.tier
}

/** 稳定区：去掉进场区和过渡区。第一段没有进场区，最后一段没有过渡区 */
function stableRange(i) {
  const s = SEGMENTS[i], len = s.p1 - s.p0, last = SEGMENTS.length - 1
  return [s.p0 + (i === 0 ? 0 : ENTRY * len), i === last ? s.p1 : s.p1 - EXIT * len]
}

/** 松手吸附：落在进场区或过渡区时，返回最近的稳定位置 */
export function snap(p) {
  const q = clamp01(p)
  let best = q
  let dist = Infinity
  for (let i = 0; i < SEGMENTS.length; i++) {
    const [a, b] = stableRange(i)
    if (q >= a && q <= b) return q
    for (const edge of [a, b]) {
      const d = Math.abs(edge - q)
      if (d < dist) { dist = d; best = edge }
    }
  }
  return best
}
