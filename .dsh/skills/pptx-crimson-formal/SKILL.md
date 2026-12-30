---
name: pptx-crimson-formal
description: >-
  Six token-driven PptxGenJS PPTX styles: A Crimson Formal (红色风格/正式汇报/crimson),
  B Liquid Glass (液态玻璃/玻璃拟态/深色科技风/liquid glass), C Tech Blue (科技蓝/技术方案),
  D Swiss Minimal (瑞士风/swiss style/极简黑边/高端咨询), E Warm Coral (暖橙/活力/营销创意),
  F Luminous Clean Tech (澄光/清透软白/科技编辑风/按朋友美化版的风格做PPT).
  Use when mentioning these styles or asking for a reusable PPTX style with precise colors, fonts and spacing.
metadata:
  version: "1.3.0"
---

# Token-Driven PPTX Styles

Six complete, token-based design systems for PptxGenJS decks. Pick **one** style per deck, read its reference file, then generate.

**Why tokens:** every visual decision (color / font / size / radius / spacing) is a constant, not a judgement call. Changing style = swapping the token object. That is what makes output reproducible across runs.

## Pick the style — ask one question if ambiguous

| Style | Use when | Signature |
| --- | --- | --- |
| **A · Crimson Formal**（默认） | 党政 / 国企 / 年度总结 / 正式汇报；中式企业语境 | 红 `C00000` + 微软雅黑 + 红上下装饰条 + 红框内容盒 |
| **B · Liquid Glass** | 科技产品 / 技术方案 / 数据看板 / 现代企业内部汇报 | 近黑 `0E0E11` + 磨砂玻璃卡片 + 翡翠绿 `22C55E` |
| **C · Tech Blue** | 技术方案 / 架构评审 / 产品技术汇报 | 深空蓝 `0A2540` 渐变 + 青色 `22D3EE` 数据光 + 弱网格 |
| **D · Swiss Minimal** | 高端咨询 / 设计提案 / 需要克制感的评审 | 纯白 + 巨型无衬线 + 一点红 `E00000` + 极大留白 |
| **E · Warm Coral** | 营销方案 / 创意提案 / 内部动员 / 增长汇报 | 奶油 `FFF7EF` + 珊瑚橙 `E8590C` 色块 + 大圆角 |
| **F · Luminous Clean Tech（澄光）** | 科技讲解 / 产品与数据故事 / 培训课件 / 与澄光风格视频配套的汇报 | 暖白微光 `FCFBFE` + 纯白大圆角软影卡 + 近黑 Noto Sans SC 重标题 + 克制的蓝 `126BCB` / 绿 `0F7E3D` / 红语义色；附纯矢量 PptxGenJS 模块 |

**判别顺序**（一次问一个，别连环问）：

1. 中式正式、要给领导汇报 → **A**
2. 纯白克制、像设计公司提案 → **D**
3. 深色 + 技术感 → 再问一句「蓝调还是玻璃感」：蓝调选 **C**，玻璃选 **B**
4. 明亮温暖、偏营销创意 → **E**
5. 要清透近白、像科技编辑讲解那样轻而明亮，或要与澄光视频配套 → **F**；用户点名“澄光 / 清透软白 / 朋友那套风格”时直接选 F，不再逐条追问。

一个 deck 只用一种风格，不混用。用户只说"做得好看点"时，保持上述判断：技术内容 → C，汇报 → A，提案 → D，营销 → E；只有明确要明亮近白的科技编辑风才选 F。

## Files

| File | Contents |
| --- | --- |
| [references/crimson-formal.md](references/crimson-formal.md) | **A** 规范：tokens、间距规则、7 种页型、QA |
| [templates.md](templates.md) | **A** 完整 PptxGenJS 代码 |
| [references/liquid-glass.md](references/liquid-glass.md) | **B** 规范 + 代码：玻璃四层模拟法、6 页型、字体投影 |
| [references/tech-blue.md](references/tech-blue.md) | **C** 规范 + 代码：网格画布、数据光点、面板、6 页型 |
| [references/swiss-minimal.md](references/swiss-minimal.md) | **D** 规范 + 代码：白底红线、分栏、大数字、排版纪律 |
| [references/warm-coral.md](references/warm-coral.md) | **E** 规范 + 代码：色块、气泡、大圆角卡片、编号气泡 |
| [references/luminous-clean-tech.md](references/luminous-clean-tech.md) | **F** 规范：token、安装、8 种页型、原生矢量图元、QA |
| [assets/luminous-pptx.cjs](assets/luminous-pptx.cjs) | **F** 可复用纯矢量模块：`createLuminous(PptxGenJS)`、八种页型及图元 |

Read only the file for the chosen style. Style F additionally loads its local module; other styles remain self-contained in their references.

## Shared rules (all styles)

1. `layout = "LAYOUT_16x9"`, units in inches, font sizes in points, colors **without** `#`.
2. **Shape API differs by PptxGenJS version** — 4.x uses `pres.shapes.ROUNDED_RECTANGLE` / `OVAL` / `RECTANGLE`; 3.x uses `pres.ShapeType.roundRect` / `oval` / `rect`. Wrong one throws `Missing/Invalid shape parameter!`. Use the compat layer in each style file (`const SHAPE = {…}`) and write `slide.addShape(SHAPE.rounded, {…})`. Verified on pptxgenjs 4.0.1.
3. Slide sequence: Cover → TOC → [Section Divider → Content slides]… → Thank You.
4. Chinese quotation marks inside JS strings as `\u201C` / `\u201D`.
5. Shadow / glow objects come from a **factory function**, never a shared object reference (PptxGenJS mutates them).
6. Text arrays use `breakLine: true` between segments; bullets use `bullet: true`, never a literal `•`.
7. Side margins ≥ 0.5"; no content within 0.35" of the bottom edge.
8. Re-open the saved `.pptx` with python-pptx（或 `office_pptx` 的读取路径）核对页数、文字、字号、颜色；PPTX 无法自行测量排版，需要视觉确认时调用 `office_render` 渲染一次。
9. **深色风格（B / C）交付前确认投影环境**；纯白风格（D）最通用；打印前把深底/大色块另出浅色版。

## Deliver

Write the generator to the workspace (e.g. `build_deck.mjs`), run it, then `present` the resulting `.pptx`. Keep the generator script so the deck can be regenerated after a token change.

## QA checklist

- [ ] 只使用一种风格，未混用
- [ ] 所有颜色为无 `#` 的 6 位十六进制
- [ ] 阴影/发光来自工厂函数
- [ ] 中文引号为 unicode 转义
- [ ] 页边距 ≥ 0.5"，内容距底边 ≥ 0.35"
- [ ] 重新打开文件核对文字与字号
- [ ] A：红色上下装饰条齐全（y=0 / y=5.565，h=0.06）
- [ ] B：玻璃卡片透明度一致，正文对比度足够
- [ ] C：网格透明度 55–60，青色每页 ≤ 4 处
- [ ] D：全片只有黑白灰 + 红，红每页 ≤ 2 处，无圆角无圆形
- [ ] E：奶油底非纯白，大橙块每页 ≤ 2 处，圆角统一
- [ ] F：暖白微光底托纯白大圆角软影卡，近黑重标题；蓝只作结构与读数，绿只作成立、红只作风险；无硬边、深色重描边或高饱和满版色

Style-specific checks live in each reference file. F uses the versioned local module for its real tokens, layout and rendering QA; do not substitute a guessed colour or shadow object.
