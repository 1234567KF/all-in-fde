# 晴雨渔港 · 生产与调用指南

## 1. 何时选它

- 用户明确说「晴雨渔港 / Sunshower Harbor / 太阳雨渔港 / 红白灯塔 / 绣球花渔港 / 微缩手作绘本风」。
- 内容适合：夏日、海边、旅行、治愈、手作、绘本、轻科普、生活方式、品牌温度、儿童友好但不想太低幼的题材。
- 不适合：严肃金融合规、暗黑悬疑、赛博朋克、极简冷淡、正式红头公文。此时回到 `luminous-clean-tech` 或 `pptx-crimson-formal` 的 A–F 既有风格。

**默认不替换澄光。** 在 `/hypit` 与 `/hypit-minimax` 中，澄光仍是默认；晴雨渔港是候选风格，只有用户点名或题材明显契合时才切换。

## 2. HTML / Canvas

```html
<link rel="stylesheet" href="assets/tokens.css">
<link rel="stylesheet" href="assets/sunshower.css">
<canvas id="postcard" width="1120" height="760"></canvas>
<script src="assets/sh-assets.js"></script>
<script src="assets/sh-motion.js"></script>
<script>
  // 静帧：t=0 雨幕 / 24.5 太阳雨彩虹 / 34 灯塔闪光
  SHAssets.drawPostcard(document.getElementById("postcard"), { t: 24.5, dpr: 2 });
  // 动效：96 秒循环，自动尊重 prefers-reduced-motion
  // SHMotion.mountPostcard(canvas, { t: 24.5, speed: 1 });
</script>
```

- `SHAssets.drawPostcard(canvas, {t, dpr, width, height})`：设置 backing store 并绘制；`width/height` 是 CSS 像素，默认取 `clientWidth`。
- `SHAssets.weatherAt(t)`：返回 `{gust, cloud, light, rain, rainbow, flash}`，可用于仪表、字幕、测试。
- `SHMotion.mountPostcard(canvas, opts)`：返回 `{play, pause, setTime, getTime, render, destroy}`。
- 示例：[`examples/specimen.html`](../examples/specimen.html)（1920×1080 风格样本）、[`examples/starter.html`](../examples/starter.html)（1280×720 起手页）。
- 重新渲染预览：`python scripts/render.py examples/specimen.html examples/specimen.png --size 1920x1080`。

## 3. Hypit 视频

1. 先读 `hypit` 主技能与 `luminous-clean-tech` 的默认制作流程；本风格只替换视觉与旁白气质，不改变 Hypit 的工程约束。
2. 场景 `1920×1080`，安全区 `96px`；标题/字幕避开灯塔顶部、船身与花丛。
3. 推荐叙事节拍：雨幕（0–15s）→ 转晴（15–20s）→ 太阳雨彩虹（21–28.5s）→ 灯塔闪光（33–35.5s）→ 回到雨幕。可压缩成 30–60 秒短片，不必跑满 96 秒。
4. 画面优先用 `sh-assets.js` 的原创 Canvas 场景或 `sunshower.css` 的 HTML 组件；需要额外插画时再走 MiniMax（见下）。
5. 旁白：澄光默认的 `zh-CN-YunyangNeural`（云扬，+3%）仍可用；晴雨渔港的气质更轻、更暖，语速可降到 +0%～+3%，句间留 0.3–0.5s 给雨声/海浪。若没有音频授权，不要擅自换音色。
6. 配乐/音效建议：轻木吉他/钢琴、海浪、细雨、远处船笛；音量低于人声 18–22 LUFS 以下，不要盖过旁白。

## 4. Hypit × MiniMax 生图

- 仅在需要「非证据性辅助场景图」时生成；默认零张，先问用户是否要生图，并确认额度。优先用 `hypit-minimax` 自带的独立客户端 `node <all-in-fde 仓库>/.dsh/skills/hypit-minimax/scripts/minimax-image.mjs --prompt-file prompt.txt --aspect-ratio 16:9 --area 2K --n 1 --env-file .env`（默认 `MiniMax-H3-Image`，不依赖 DSH 插件）；不要假定模型是 `image-01`。无密钥或余额不足就跳过生图，保留纯代码场景。
- 生图只做氛围插画/背景/转场，不生成文字、数字、logo、证书、二维码、图表数据。
- 提示词模板（来自 `sunshower-tokens.json → hypit`）：

> **Subject**: a miniature Japanese seaside harbor diorama in gentle summer sunshower, red-and-ivory lighthouse, small white fishing boats with teal trim, terracotta-roof boathouse, hydrangea bushes, wet stone quay, tiny orange cat.
> **Style**: bright airy hand-painted cel-shaded miniature diorama, soft rounded forms, clean dark-teal ink outlines, three-step painted shadows, high-key pastel palette, delicate handcrafted detail, editorial picture-book warmth.
> **Light**: warm low afternoon sun from upper left, cool aqua bounce light in shadows, luminous turquoise water, thin sunlit rain streaks, faint pastel rainbow, soft mist.
> **Palette**: sky #B4F1FC to #F6FFFD, sea #067D94 to #70E8E0, vermilion #E93923, ivory #FFFBDF, brass #E8B965, teal #196963, foliage #34734F, hydrangea #5875E4 #B356A9 #7F58DC.
> **Negative**: text, letters, numbers, logo, watermark, UI, photorealistic, dark moody, neon cyberpunk, heavy black outlines, gritty texture, oversaturated orange teal grading, low-poly faceted look.

- 生成图落地后检查：无文字/水印、无多余肢体、灯塔条纹是否红白、海水是否青绿、红色面积是否克制。不合格就重生成或退回纯代码场景。
- 生图是静态素材；把文件路径交给 Hypit 作为图片层，不要声称它是实时 3D 或上游原图。

## 5. PPTX（PptxGenJS）

- 模块：`pptx-crimson-formal/assets/sunshower-pptx.cjs`，用法与 `luminous-pptx.cjs` 一致：`const { createSunshower, THEME } = require(path); const S = createSunshower(PptxGenJS);`。
- 版式：16:9 `10 × 5.625 in`；左右边距 `0.58 in`；页脚基线 `5.243 in`。
- 字体：标题 `Noto Serif SC`，正文 `Noto Sans SC`，等宽 `Consolas`。若目标机器没有 Noto Serif SC，回退 `Source Han Serif SC` / `SimSun`；正文回退 `Microsoft YaHei`。
- 页面类型：`cover`（封面）、`toc`（目录）、`divider`（章节）、`cards`（三卡）、`metrics`（指标）、`bars`（条形）、`quote`（引文）、`closing`（结尾）。每页最多一个朱红焦点；背景用 `paper`/`canvas`，卡片用 `ivory`/`aquaSoft`/`skySoft`。
- 可运行示例：`pptx-crimson-formal/examples/sunshower-demo.cjs`；输出 8 页演示，含封面、目录、章节、三卡、指标、条形、引文、结尾。
- 导出与验收：PowerPoint COM 导出 PDF/PNG；`python-pptx` 重新打开检查页数、尺寸、字体、颜色、文本边界；Pillow 拼 4×2 总览图。不要只凭生成成功就交付。

## 6. 质量检查清单

- [ ] 画面第一眼是青绿 + 奶油，不是黑/霓虹/橙青重调色。
- [ ] 朱红面积小但明确；灯塔红白条纹清楚。
- [ ] 墨线是深青 `#0B2838`，圆头，粗细有层次。
- [ ] 标题宋体、正文黑体、英文眉题大写字距；没有字体回退成默认 Arial。
- [ ] 卡片/按钮圆角、阴影带青/暖色相；没有纯黑阴影。
- [ ] 静帧默认 `t=24.5s`；雨幕 `t=0`、闪光 `t=34` 可复现。
- [ ] `prefers-reduced-motion` 下不自动播放。
- [ ] 没有上游图片/代码被重新分发；来源与「原创代码绘制」标注保留。
- [ ] PPTX 文本不溢出、不重叠页脚；中文字体在目标机器可读。
- [ ] Hypit 生图无文字/水印/logo；未超预算；失败可回退纯代码。
