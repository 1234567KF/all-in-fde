# 晴雨渔港 · 来源与取证记录

## 1. 上游

- 仓库：[loaff123/SunshowerHarbor](https://github.com/loaff123/SunshowerHarbor)
- 视频：[BV11KUazuEmB](https://www.bilibili.com/video/BV11KUazuEmB/)
- 克隆 commit：`33729ef7067fcb479de89f5b4f53afc6061d8a6c`（2026-12-20）
- 提取日期：2026-12-31
- 上游内容：Three.js 实时微缩渔港；模型、贴图、动画由代码生成；`shots/` 含 28 张 4K 截图与预览；`shots/index.html` 是画廊页。

## 2. 授权状态（重要）

克隆到的仓库中**未发现 LICENSE 文件**，README 也未给出明确的开源许可或再分发授权。因此：

- 本技能**不打包**上游的 `shots/*.png`、`shots/previews/*.jpg`、`src/*.js`、模型、贴图或任何上游二进制。
- 本技能只保留：从源码读取的数值型设计参数（颜色、光、字体、间距、动效时序）、从 28 张预览帧统计得到的聚合色板数据，以及为 2D/PPTX/Hypit 重新编写的原创代码与原创 Canvas 插画。
- 上游名称与链接仅用于署名和溯源，不表示上游作者对本技能的认可或授权。
- 若未来上游补充许可证，以其为准；若需商业再分发，请先自行核对上游条款。

## 3. 证据分级

| 级别 | 含义 | 例子 |
|---|---|---|
| S | 上游源码直接读取 | `src/light.js` 的太阳向量、三阶阈值、补光/暖染/高光/墨线强度；`src/lighthouse.js` 的灯塔色板与 0.64 rad/s；`src/flowers.js` 的绣球/叶/雏菊色板；`shots/index.html` 的 CSS 变量与字号 |
| M | 对 28 张官方预览帧做 OKLab 统计/聚类 | 平均明度 0.7092、平均彩度 0.0636、明度分布、色相占比、k=14 主色与占比 |
| T | 本技能为跨媒介使用做的转译 | 2D 墨线宽度、PPTX 字号/圆角/边距、Hypit 提示词、`--sh-*` 命名、Canvas 场景构图 |

## 4. 读取过的上游文件

- `README.md`、`README.zh-CN.md`：故事背景（7 月 21 日、16:27、末班船 17:00、铜管乐队包、乐器箱、船下橘猫）、功能与截图说明。
- `src/light.js`：渲染器、清屏色、太阳方向、三阶 cel 阈值、冷补光、半球光、暖染、暗部抬亮、高光、墨线/折痕/AO、彩虹参数、96 秒循环。
- `src/lighthouse.js`：灯塔各部件色板、灯芯渐变、透镜转速、闪光窗口。
- `src/flowers.js`：绣球、雏菊、叶片、陶土、竹色板。
- `src/main.js`、`src/model.js`：渲染管线、sRGB 转换、dpr 超采样（仅用于确认技术背景，未复制代码）。
- `shots/index.html`：画廊 CSS 变量、字体栈、字号、间距、网格、悬停、焦点、查看器样式。
- `shots/previews/*.jpg`：28 张预览用于统计与视觉观察；未复制进技能包。

## 5. 本技能原创部分

- `assets/sh-assets.js`：全部 Canvas 2D 绘制代码与场景构图（天空、云、彩虹、远山、海、石岸、船屋、灯塔、栈桥、橘猫、两艘渔船、绣球花、雨丝、涟漪、颗粒）。为原创手绘矢量风格，不是上游 Three.js 模型的逐像素复刻。
- `assets/sh-motion.js`：极简 `requestAnimationFrame` 运行时与 reduced-motion 处理。
- `assets/sunshower.css`、`assets/tokens.css`（生成）、`scripts/build_tokens.py`。
- `examples/specimen.html`、`examples/starter.html` 及对应 PNG。
- `references/*.md`、`SKILL.md`、`scripts/validate.py`、`scripts/selftest.cjs`、`scripts/render.py`。
- `pptx-crimson-formal/assets/sunshower-pptx.cjs`、`examples/sunshower-demo.cjs`、`references/sunshower-harbor.md`：原创 PptxGenJS 模块与示例。

## 6. 可复现测量

测量脚本保留在工作区 `research/sunshower-harbor-20261231/analyze_palette.py`，输入为上游 `shots/previews/*.jpg`，输出为 `palette-measured.json`。核心步骤：sRGB → 线性 → OKLab；统计 L/C 分布与色相；对像素做 k-means（k=14）并按占比排序。测量结果只保留聚合数值，不包含任何上游像素。
