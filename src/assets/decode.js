// 把嵌在脚本里的立绘（figures-data.js，WebP base64）解码成可以 drawImage 的位图。
// 只在有浏览器的地方用（插件外壳、预览页）；场景模块本身不解码图片。
// 用 createImageBitmap 解码，不经过 <img> 和 data: 地址，不受页面 CSP 的 img-src 限制。
import { FIGURE_DATA } from './figures-data.js'

/** @returns {Promise<Record<string, ImageBitmap>>} 解码失败的会缺席（drawScene 会退回代码人物） */
export async function decodeFigures() {
  const out = {}
  await Promise.all(Object.entries(FIGURE_DATA).map(async ([name, b64]) => {
    try {
      const bin = atob(b64), bytes = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
      out[name] = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }))
    } catch (e) {
      console.warn('[xiaojun-timeline] 立绘解码失败：', name, e)
    }
  }))
  return out
}
