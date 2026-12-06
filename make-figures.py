# 把 src/assets/figures/ 里抠好的人物立绘（透明 PNG，640 高）转成 WebP，写进 plugin/src/assets/figures-data.js，
# 供 build.mjs 打包进 client.js 和 preview/scene.js（嵌进脚本，不依赖文件路径和 CSP 的 img-src）。
# 用法：python plugin/make-figures.py && node plugin/build.mjs
# 换了 src/assets/figures/ 里的图、或改了尺寸 / 质量之后都要重跑。
import base64, io, pathlib, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent  # 插件根目录（plugin/），不读插件外的文件
SRC = ROOT / 'src' / 'assets' / 'figures'
OUT = ROOT / 'src' / 'assets' / 'figures-data.js'
HEIGHT = int(sys.argv[1]) if len(sys.argv) > 1 else 640  # 卡片里人物约 130 CSS 像素；首页背景放大时也够用
QUALITY = int(sys.argv[2]) if len(sys.argv) > 2 else 80

lines = ['// 由 plugin/make-figures.py 生成，不要直接修改。源图在 src/assets/figures/（透明 PNG）。',
         '// 每张是 WebP 的 base64；名字和 src/scene/figures.js 里的 FIGS 对应。',
         'export const FIGURE_DATA = {']
total = 0
for f in sorted(SRC.glob('*.png')):
    im = Image.open(f).convert('RGBA')
    # 段 10 的学生画得小（卡片里约 85–110 像素高），保持切图时的高度（约 400），不放大
    if im.height != HEIGHT and not f.stem.startswith('seg10-s'):
        im = im.resize((round(im.width * HEIGHT / im.height), HEIGHT), Image.LANCZOS)
    buf = io.BytesIO(); im.save(buf, 'WEBP', quality=QUALITY, method=6)
    b = base64.b64encode(buf.getvalue()).decode()
    total += len(b)
    lines.append(f"  '{f.stem}': '{b}',")
    print(f'{f.stem}: {im.width}x{im.height}, {len(buf.getvalue()) // 1024} KB')
lines.append('}')
OUT.write_text('\n'.join(lines) + '\n', encoding='utf8')
print(f'已生成 {OUT.relative_to(ROOT)}（{total // 1024} KB base64）')
