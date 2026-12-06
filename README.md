# 🚇 土木信息化之路 · 李晓军教授思考强度插件

**开发者：LiXiaojun&Group#26德智体美劳**

一个 DeepSeek Harness（DSH）桌面版插件：把输入框旁的"模型 / 思考强度"按钮，换成一条 **1991 → 2026 的生涯滑杆**。拖到哪一年，模型就想多深。

## 🎬 宣传片

https://github.com/user-attachments/assets/340170cf-6e64-403b-bfac-98c24a038667

*88 秒 · 画测连想，土木信息化。想看高清？→ [1080p 高清版](https://github.com/TONGJI2026/The-Road-of-Civil-Engineering-Information/blob/main/promo/promo-1080p.mp4)*

---

## ✨ 怎么玩

- **点年份按钮**：输入框右下角的按钮显示"年份 + 模型 · 档位"，点开就是一张会动的工程手绘卡片。
- **点阶段牌**：小李老师自己走过去，左上角"啪"地盖一个章：「思考强度 · 高」。
- **拖着小李老师走**：沿时间轴往前或往后拖，松手才切换档位；停在两段之间，会自动走到最近的完整画面。
- **点 ▶ 看全程**：约 25 秒，从矿院学子一路走到工程互联网。
- **拖到最右边**：走到 2026 终点，整座城市"贯通"，一道金光从头扫到尾。
- **打开新对话**：空白首页铺一幅城市剖面背景，在当前档位里慢慢往前走，不会改你的设置。

## 🏗️ 四个档位，四个土木信息化时代

四个推理档位不只是"关 / 低 / 高 / 最大"，每一档都是李老师从图纸走向工程互联网的一个阶段。画风也跟着年代一起长大：**铅笔 → 水彩 → 发光蓝图**。

| 档位 | 年份 | 阶段 | 画面里有什么 |
|---|---|---|---|
| 💤 **关闭** | 1991–2007 | **从图纸到数字** | 矿院学子走进同济，当上青年讲师，画出第一版三维数字地层。*模型还没开始思考，隧道也还没有。* |
| 🔦 **低** | 2007–2016 | **数字化** | 数字隧道、快速感知，激光扫描仪扫过一环环管片。*想得不多，扫得很勤。* |
| 🏔️ **高** | 2016–2024 | **平台化 · 孪生** | 先上一趟高原援藏，再有 iS3、大峡谷隧道远程诊断、数字孪生。*回答之前，先造一个孪生体。* |
| ⚡ **最大** | 2024–2026 | **智能化 · 互联** | 高铁站城融合、隧道智能体、工程互联网。*一路拖到底，看整座城市贯通。* |

## 📦 安装

**方法一：填包名（推荐）**

1. 打开 DeepSeek Harness 桌面版，进入 **插件 → 添加插件**。
2. 填入包名，点 **安装**，装好后点 **立即启用**：
   ```
   dsh-xiaojun-timeline
   ```
3. 回到对话框，输入框右下角的按钮变成了年份，就装好了。

> 插件发布在 npm 上；官方源连不上时，DSH 会自动改用国内镜像 npmmirror，国内也能直接装。

**方法二：填 GitHub 地址**

在 **插件 → 添加插件** 里填仓库地址（需要本机能直接访问 GitHub）：

```
https://github.com/TONGJI2026/The-Road-of-Civil-Engineering-Information
```

**方法三：离线安装**

1. 打开 [GitHub 仓库页](https://github.com/TONGJI2026/The-Road-of-Civil-Engineering-Information)，点 **Code → Download ZIP**，下载后解压。
2. 在 **插件 → 添加插件** 里填解压后文件夹的完整路径（里面有 `package.json` 的那一层），例如 `D:\The-Road-of-Civil-Engineering-Information-main`。

> 💡 不用装 Node：`client.js` 已经构建好，直接就能用。
> **更新**：用包名装的，在 **插件 → 已安装** 里打开本插件，「版本」一栏有新版本时点 **更新**；用另外两种方法装的，先卸载再重新装一次。
> 装过旧版（包名 `@local/dsh-xiaojun-timeline`）的，请先卸载旧版再装；装完重启一次 DSH。
> 需要 DeepSeek Harness 桌面版 0.2.2-rc.5 或更新版本。

## 🧱 已知的小脾气

- 插件接管了官方的模型按钮，**换模型请用 `/model`**。
- 和 thinking-slider、model-selector 这类插件抢同一个位置，不要同时启用。
- 首页背景会和官方的鲸鱼动画叠在一起。
- 滑杆位置保存在本机，不跟着会话走。

## 🛠️ 想改代码？

```
src/scene/     十段场景、画风和时间轴，只吃进度 p 和 Canvas，不依赖 DSH
src/dsh/       DSH 外壳：按钮、面板、首页背景
src/assets/    人物立绘（figures/ 是源图，figures-data.js 是打包后的数据）
preview/       本地预览页，双击就能打开
```

- 改了 `src/` 之后：`node build.mjs`，重新生成 `client.js` 和 `preview/scene.js`。
- 换了 `src/assets/figures/` 里的图之后：先 `python make-figures.py`（需要 Pillow），再 `node build.mjs`。
- 不进 DSH 也能看效果：双击 `preview/index.html`（按时间播放或拖动），或 `preview/dsh-mock.html`（在模拟的 DSH 界面里加载真正的 `client.js`）。

## 📜 声明与许可

- 这是学生自制作品，**非同济大学官方作品**。
- **代码**以 [MIT 许可证](https://github.com/TONGJI2026/The-Road-of-Civil-Engineering-Information/blob/main/LICENSE)开源。
- **图像素材不授权他人复用**：人物立绘（`src/assets/figures/`、`src/assets/figures-data.js`，以及打包进 `client.js`、`preview/scene.js` 的图像数据）和其中的人物形象，保留所有权利，不得单独提取、修改或用于其他项目。
- `preview/vendor/` 里的 React 遵循其自身的 MIT 许可证，只给本地预览页使用。
