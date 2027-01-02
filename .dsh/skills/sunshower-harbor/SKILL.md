---
name: sunshower-harbor
description: 晴雨渔港 · 太阳雨微缩手作绘本风（候选风格，v0.1.0）。从 SunshowerHarbor 提取的 217 个设计 token、原创 Canvas 渔港插画、96 秒天气循环与 PptxGenJS 模块。用于用户点名「晴雨渔港 / Sunshower Harbor / 太阳雨渔港 / 红白灯塔 / 绣球花渔港 / 微缩手作绘本风」，或为 Hypit 视频、/hypit-minimax、PPTX、网页选择明亮青绿 + 朱红 + 奶油纸感的治愈风格时。默认不替换澄光。
---

# 晴雨渔港 · Sunshower Harbor

> **状态：候选风格（candidate）v0.1.0。** 前缀 `--sh-*`。默认风格仍是 `luminous-clean-tech`；本风格只在用户点名或题材明显契合时启用。

## 先读哪一份

| 你要做什么 | 先读 |
|---|---|
| 查具体数值、色板、字号、PPTX 映射 | [`references/design-tokens.md`](references/design-tokens.md) + [`assets/sunshower-tokens.json`](assets/sunshower-tokens.json) |
| 判断像不像、怎么画新场景 | [`references/visual-system.md`](references/visual-system.md) |
| 做网页 / Hypit / MiniMax / PPTX、验收 | [`references/production.md`](references/production.md) |
| 来源、授权、哪些是实测哪些是转译 | [`references/provenance.md`](references/provenance.md) |
| 看成品长什么样 | [`examples/specimen.png`](examples/specimen.png)（1920×1080）、[`examples/starter.png`](examples/starter.png)（1280×720） |

## 文件地图

- `assets/sunshower-tokens.json` — 机器权威 token（color / light / type / space / radius / shadow / motion / pptx / hypit）。
- `assets/tokens.css` — 由 `scripts/build_tokens.py` 生成的 217 个 `--sh-*` 变量。
- `assets/sunshower.css` — 语义组件：场景、天空/海/雨/彩虹、标题/正文/眉题、招牌、胶囊、卡片、面板、画框、按钮、链接、灯、色板、波浪、入场动效。
- `assets/sh-assets.js` — 原创 Canvas 2D 渔港明信片；`SHAssets.drawPostcard(canvas,{t,dpr})`、`SHAssets.weatherAt(t)`。
- `assets/sh-motion.js` — `SHMotion.mountPostcard(canvas,opts)`，96 秒循环，尊重 `prefers-reduced-motion`。
- `examples/specimen.html` / `starter.html` — 可直接打开的风格样本与起手页。
- `scripts/render.py` — 用本机 Edge 无头渲染 HTML 为 PNG。
- `scripts/validate.py`、`scripts/selftest.cjs` — token/CSS/JS/示例自检。

## 核心规则（必须守住）

1. **青绿是空气，朱红是心跳。** 大面积用天青/浅海/深海/奶油纸底；朱红 `#E93923` 只做灯塔、灯、旗、关键数字、主按钮等小面积焦点。
2. **墨线用深青 `#0B2838`，不用纯黑。** 外轮廓 2.5–3.6px，内部线 1.5–2.4px，圆头圆角。
3. **三阶手绘光。** 左上暖阳 `(-0.53,0.87,0.43)`；受光偏暖奶油，暗部偏青蓝并抬亮；高光只用小面积暖白。
4. **纸感与圆角。** 卡片底 `#FFFCF3` / `#FAF9F1`，圆角 20–28px，阴影带青/暖色相；禁止纯黑阴影、玻璃拟态、霓虹发光边框。
5. **字体。** 标题 Noto Serif SC 600（字距 .04–.09em）；正文 Noto Sans SC 400；英文眉题 Segoe UI 600 全大写 + .19em；时间码/技术读数 Consolas。
6. **天气是时钟。** 96 秒循环；默认静帧 `t=24.5s`（太阳雨 + 彩虹）；`t=0` 雨幕；`t=34` 灯塔闪光。动效必须尊重 reduced-motion。
7. **不生成可读文字。** 插画/生图里的招牌只用短划或图形；文字由 HTML/PPTX/字幕层负责。
8. **授权边界。** 上游未发现 LICENSE；只分发原创代码、原创插画与数值 token，不打包上游图片/模型/代码。保留来源标注。

## 默认制作顺序

1. **判题**：用户是否点名本风格，或题材是否明显适合（夏日、海边、治愈、手作、绘本、轻科普、生活方式）？否则回到澄光或既有 A–F 风格。
2. **选时刻**：雨幕 / 转晴 / 太阳雨彩虹 / 灯塔闪光；确定主色比例（青绿 60% / 中青绿与木色 25% / 奶油 10% / 朱红与花 5%）。
3. **搭骨架**：网页用 `tokens.css` + `sunshower.css`；Hypit 用 1920×1080、安全区 96px；PPTX 用 10×5.625in、边距 0.58in。
4. **放锚点**：竖向地标（灯塔/桅杆/树）+ 水平载体（船/栈桥/桌面）+ 前景花叶；加一个叙事小道具（橘猫/浮球/招牌/茶杯）。
5. **上天气**：雨丝、涟漪、暖光晕、淡彩虹；不要过饱和。
6. **排文字**：宋体大标题 + 黑体正文 + 英文眉题 + 等宽读数；每页最多一个朱红焦点。
7. **验收**：按 `references/production.md` 的清单逐项检查；渲染 PNG 亲眼看；PPTX 用 PowerPoint 导出并重新打开检查。

## 跨技能入口

- `/hypit`：在 `hypit/SKILL.md` 的 DSH-local visual default 之后有「候选风格」段；用户点名时加载本技能，按 `references/production.md` 第 3 节做视频。
- `/hypit-minimax`：在 `hypit-minimax/SKILL.md` 有候选风格段；需要辅助生图时用 `assets/sunshower-tokens.json → hypit` 的提示词交给它内置的独立客户端，默认零张、先问用户、不生成文字/logo/水印。
- `/pptx-crimson-formal`：Style G = Sunshower Harbor；模块 `assets/sunshower-pptx.cjs`，示例 `examples/sunshower-demo.cjs`，说明 `references/sunshower-harbor.md`。

## 最小可用代码

```js
// 静帧
SHAssets.drawPostcard(canvas, { t: 24.5, dpr: 2 });
// 动效
const ctl = SHMotion.mountPostcard(canvas, { t: 24.5, speed: 1 });
ctl.pause(); ctl.setTime(34); ctl.play();
```

```python
# 重新生成 CSS 变量
python scripts/build_tokens.py
# 自检
python scripts/validate.py
node scripts/selftest.cjs
```
