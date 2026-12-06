// 把几个 ES module 拼成一段普通脚本（不需要打包工具）。plugin/build.mjs 和 design/build.mjs 共用。
// 只支持这几种写法：单行的 `import { a, b } from './x.js'`（相对路径），
// 以及 `export const / let / function / class 名字`。每个模块包进自己的函数作用域，互不冲突，
// 结果挂在 __m['文件名'] 上（文件名不能重复）。
import { readFileSync } from 'node:fs'
import { dirname, resolve, basename } from 'node:path'

const IMPORT = /^import\s*\{([^}]*)\}\s*from\s*'(\.{1,2}\/[^']+)'\s*;?\s*$/
const EXPORT = /^export\s+(?:async\s+)?(?:function\s*\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/

/**
 * 把一段模块代码改写成普通脚本：import 变成从 __m 里取，export 去掉关键字。
 * @param code 源码；@param dir 它所在的目录（解析相对路径用）
 * @returns {{ body: string, names: string[], deps: string[] }} deps 是依赖的绝对路径
 */
export function rewrite(code, dir) {
  const names = [], deps = []
  const lines = code.split('\n').map(line => {
    const im = line.match(IMPORT)
    if (im) {
      const file = resolve(dir, im[2])
      deps.push(file)
      return `const {${im[1]}} = __m['${basename(file)}']`
    }
    const ex = line.match(EXPORT)
    if (ex) { names.push(ex[1]); return line.replace(/^export\s+/, '') }
    if (/^\s*(import|export)\s/.test(line)) throw new Error(`不支持的写法：${line}`)
    return line
  })
  return { body: lines.join('\n'), names, deps }
}

/** 按依赖顺序收集模块（entries 是绝对路径），返回定义 __m 各项的脚本（不含 `const __m = {}`） */
export function bundle(entries) {
  const done = new Set(), seen = new Map(), out = []
  const visit = file => {
    if (done.has(file)) return
    done.add(file)
    const key = basename(file)
    if (seen.has(key)) throw new Error(`文件名重复：${seen.get(key)} 和 ${file}`)
    seen.set(key, file)
    const { body, names, deps } = rewrite(readFileSync(file, 'utf8'), dirname(file))
    deps.forEach(visit)
    out.push(`// ---- ${key} ----\n__m['${key}'] = (() => {\n${body}\nreturn { ${names.join(', ')} }\n})()`)
  }
  entries.forEach(visit)
  return out.join('\n\n')
}
