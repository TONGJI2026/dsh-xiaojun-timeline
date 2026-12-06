// 场景绘制入口：给定进度 p，在 Canvas 上画出那一刻的画面。
// 纯函数，不依赖 DSH 和 React；插件按滑杆传 p，视频按时间传 p。
// 每段的画面在 seg0.js … seg10.js 里，都按 320×240 的卡片坐标画；这里负责选段、缩放和居中。
import { W, H, eraStyle, paper } from './sketch.js'
import { drawSeg0 } from './seg0.js'
import { drawSeg1 } from './seg1.js'
import { drawSeg2 } from './seg2.js'
import { drawSeg3 } from './seg3.js'
import { drawSeg4 } from './seg4.js'
import { drawSeg5 } from './seg5.js'
import { drawSeg6 } from './seg6.js'
import { drawSeg7 } from './seg7.js'
import { drawSeg8 } from './seg8.js'
import { drawSeg9 } from './seg9.js'
import { drawSeg10, drawSeg10Over } from './seg10.js'
import { locate } from './timeline.js'
import { figuresReady, drawFigures } from './figures.js'

const DRAW = [drawSeg0, drawSeg1, drawSeg2, drawSeg3, drawSeg4, drawSeg5, drawSeg6, drawSeg7, drawSeg8, drawSeg9, drawSeg10]

/**
 * 画出进度 p 那一刻的画面。
 * @param c - CanvasRenderingContext2D（已按设备像素比缩放，坐标单位是 CSS 像素）
 * @param w, h - 画布的 CSS 尺寸。画面按 4:3 完整放进去、居中；多出来的两边铺同样的纸和网格
 * @param opts.p - 进度 0–1
 * @param opts.t - 秒；只驱动待机小动作（减少动态效果时传 0）
 * @param opts.dark - 深色主题（蓝图）
 * @param opts.through - “贯通”演出进度 0–1（由外层计时；只在拖到终点时非 0）
 * @param opts.hud - 是否画年份、段名、档位和胸牌文字
 * @param opts.figures - 解码好的人物立绘 { 名字: CanvasImageSource }（见 figures.js 的 FIGURE_NAMES）。
 *   没传或还没解码完时只画场景，不画人物
 */
export function drawScene(c, w, h, { p, t = 0, dark = false, through = 0, hud = true, figures } = {}) {
  const { index } = locate(p)
  const k = Math.min(w / W, h / H)
  const ox = (w - W * k) / 2, oy = (h - H * k) / 2
  c.save()
  c.translate(ox, oy)
  c.scale(k, k)
  if (ox > 0.5 || oy > 0.5) {
    // 两边的纸：网格和画面里的对齐（原点挪整数个 50 格）
    const gx = Math.ceil(ox / k / 50) * 50, gy = Math.ceil(oy / k / 50) * 50
    c.save(); c.translate(-gx, -gy); paper(c, eraStyle(p, dark), W + 2 * gx, H + 2 * gy); c.restore()
  }
  c.beginPath(); c.rect(0, 0, W, H); c.clip()
  DRAW[index](c, p, t, index === DRAW.length - 1 ? { dark, hud, through } : { dark, hud })
  if (figuresReady(figures)) drawFigures(c, index, p, t, figures, dark)
  if (index === DRAW.length - 1) drawSeg10Over(c, p, t, { dark, through }) // 尾声：年份牌和大标题盖在人物上面
  c.restore()
}
