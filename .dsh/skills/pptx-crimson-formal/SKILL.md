---
name: pptx-crimson-formal
description: >-
  Seven PptxGenJS PPTX styles: A Crimson Formal(红色/正式汇报/crimson), B Liquid Glass(玻璃/深色科技/liquid glass),
  C Tech Blue(科技蓝), D Swiss Minimal(瑞士极简/swiss style), E Warm Coral(暖橙),
  F Luminous Clean Tech(澄光/清透软白/按朋友美化版), G Sunshower Harbor(晴雨渔港/太阳雨/红白灯塔/绣球花/微缩手作绘本).
  F default Mandarin voice zh-CN-YunyangNeural +3% when narrated. Use for these styles or reusable precise PPTX design.
metadata:
  version: "1.4.0"
---

# Token-Driven PPTX Styles

Seven complete, token-based design systems for PptxGenJS decks. Pick **one** style per deck, read its reference file, then generate.

**Why tokens:** every visual decision (color / font / size / radius / spacing) is a constant, not a judgement call. Changing style = swapping the token object. That is what makes output reproducible across runs.

## Pick the style — ask one question if ambiguous

| Style | Use when | Signature |
| --- | --- | --- |
| **A · Crimson Formal**（默认） | 党政 / 国企 / 年度总结 / 正式汇报；中式企业语境 | 红 `C00000` + 微软雅黑 + 红上下装饰条 + 红框内容盒 |
| **B · Liquid Glass** | 科技产品 / 技术方案 / 数据看板 / 现代企业内部汇报 | 近黑 `0E0E11` + 磨砂玻璃卡片 + 翡翠绿 `22C55E` |
| **C · Tech Blue** | 技术方案 / 架构评审 / 产品技术汇报 | 深空蓝 `0A2540` 渐变 + 青色 `22D3EE` 数据光 + 弱网格 |
| **D · Swiss Minimal** | 高端咨询 / 设计提案 / 需要克制感的评审 | 纯白 + 巨型无衬线 + 一点红 `E00000` + 极大留白 |
| **E · Warm Coral** | 营销方案 / 创意提案 / 内部动员 / 增长汇报 | 奶油 `FFF7EF` + 珊瑚橙 `E8590C` 色块 + 大圆角 |
| **F · Luminous Clean Tech（澄光）** | 科技讲解 / 产品与数据故事 / 培训课件 / 与澄光风格视频配套的汇报 | 暖白微光 `FCFBFE` + 纯白大圆角软影卡 + 近黑 Noto Sans SC 重标题 + 克制的蓝 `126BCB` / 绿 `0F7E3D` / 红语义色；附纯矢量 PptxGenJS 模块；需要科技科普普通话旁白时默认云扬 `zh-CN-YunyangNeural`、`+3%` |
| **G · Sunshower Harbor（晴雨渔港，候选）** | 夏日海边 / 旅行与生活方式 / 治愈手作 / 绘本式轻科普 / 与晴雨渔港视频配套的汇报 | 天青 `B4F1FC` + 浅海 `61CBCA` + 深海 `0F7E9E` + 奶油纸底 `FAF9F1` / `FFFBDF` + 小面积朱红 `E93923` + 陶土 `C07449` + 绣球蓝紫 `5875E4` / `7F58DC`；宋体 Noto Serif SC 标题 + 黑体 Noto Sans SC 正文 + 深青墨线 `0B2838`；附纯矢量 PptxGenJS 模块 |

**判别顺序**（一次问一个，别连环问）：

1. 中式正式、要给领导汇报 → **A**
2. 纯白克制、像设计公司提案 → **D**
3. 深色 + 技术感 → 再问一句「蓝调还是玻璃感」：蓝调选 **C**，玻璃选 **B**
4. 明亮温暖、偏营销创意 → **E**
5. 要清透近白、像科技编辑讲解那样轻而明亮，或要与澄光视频配套 → **F**；用户点名“澄光 / 清透软白 / 朋友那套风格”时直接选 F，不再逐条追问。
6. 要夏日海边、太阳雨、红白灯塔、绣球花、微缩手作绘本感，或要与晴雨渔港视频配套 → **G**；用户点名“晴雨渔港 / Sunshower Harbor / 太阳雨 / 红白灯塔 / 绣球花 / 微缩手作绘本风”时直接选 G，不再逐条追问。G 是候选风格，不替换 F 的默认地位。

一个 deck 只用一种风格，不混用。用户只说"做得好看点"时，保持上述判断：技术内容 → C，汇报 → A，提案 → D，营销 → E；只有明确要明亮近白的科技编辑风才选 F，只有明确要晴雨渔港/太阳雨绘本感才选 G。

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
| [references/sunshower-harbor.md](references/sunshower-harbor.md) | **G** 规范：token、安装、8 种页型、原生矢量图元、QA |
| [assets/sunshower-pptx.cjs](assets/sunshower-pptx.cjs) | **G** 可复用纯矢量模块：`createSunshower(PptxGenJS)`、八种页型及图元 |
| [examples/sunshower-demo.cjs](examples/sunshower-demo.cjs) | **G** 可运行 8 页演示生成器 |

Read only the file for the chosen style. Style F and G additionally load their local modules; other styles remain self-contained in their references. For F narration, if the `luminous-clean-tech` skill is installed locally, read its voice-audio reference; its machine default is `zh-CN-YunyangNeural`, `rate=+3%`, `pitch=+0Hz`, `volume=+0%`. Style G is a candidate visual preset; it does not replace F as the default.

## Shared rules (all styles)

1. `layout = "LAYOUT_16x9"`, units in inches, font sizes in points, colors **without** `#`.
2. **Shape API differs by PptxGenJS version** — 4.x uses `pres.shapes.ROUNDED_RECTANGLE` / `OVAL` / `RECTANGLE`; 3.x uses `pres.ShapeType.roundRect` / `oval` / `rect`. Wrong one throws `Missing/Invalid shape parameter!`. Use the compat layer in each style file (`const SHAPE = {…}`) and write `slide.addShape(SHAPE.rounded, {…})`. Verified on pptxgenjs 4.0.1.
3. Slide sequence: Cover → TOC → [Section Divider → Content slides]… → Thank You.
4. Chinese quotation marks inside JS strings as `\u201C` / `\u201D`.
5. Shadow / glow objects come from a **factory function**, never a shared object reference (PptxGenJS mutates them).
6. Text arrays use `breakLine: true` between segments; bullets use `bullet: true`, never a literal `•`.
7. Side margins ≥ 0.5"; no content within 0.35" of the bottom edge.
8. Re-open the saved `.pptx` with python-pptx 核对页数、文字、字号、颜色（宿主若提供 `office_pptx`/`office_render` 也可用）；PPTX 无法自行测量排版，需要视觉确认时用可用渲染工具（`office_render`、本机 PowerPoint 或 LibreOffice）渲染一页。
9. **深色风格（B / C）交付前确认投影环境**；纯白风格（D）最通用；打印前把深底/大色块另出浅色版。
10. **F 的音频默认。** 制作简体中文科技科普旁白（例如带讲解的演示视频、录屏词或嵌入式音频）时，若用户没有明确指定其他音色、语言、性别或角色，默认使用 `zh-CN-YunyangNeural`（云扬），`edge-tts` 从 `rate="+3%"`、`pitch="+0Hz"`、`volume="+0%"` 起步。本机装有 `luminous-clean-tech` 技能时读取其 `assets/voice-default.json` 与 `references/voice-audio.md`（DSH 在 `~/.dsh/skills/luminous-clean-tech`，QoderCN 在 `~/.qoder-cn/skills/luminous-clean-tech`）；未装时按上述参数直接调用 `edge-tts` 并记录实际值。云扬是成熟稳健、吐字清晰的成人男声，不克隆真人。静态 `.pptx` 默认不加音轨；只有实际制作旁白时调用合成，并保存逐段音频、实际参数和时间戳。用户指定其他声音或非科普体裁时从其要求。
11. **G 的候选边界。** G 是候选风格，不替换 F 的默认地位；只有用户点名或题材明确契合时才选。G 的 token 来自 `sunshower-harbor` 技能（v0.1.0）；上游仓库未发现 LICENSE，不把上游截图/模型/代码放进 PPTX，只用原创矢量图元与数值 token。G 的标题用 Noto Serif SC、正文用 Noto Sans SC、等宽用 Consolas；若目标机器缺字体，回退到 Source Han Serif SC / SimSun 与 Microsoft YaHei，并在交付说明中注明。

## Deliver

Write the generator to the workspace (e.g. `build_deck.mjs`), run it, then deliver the resulting `.pptx` to the user: on DSH use `present`; on QoderCN give the file path (or show a summary card with `present_visualization`). Keep the generator script so the deck can be regenerated after a token change.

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
- [ ] F 如有科技科普旁白：未获用户指定时实际音色为 `zh-CN-YunyangNeural`，从 `+3%` 起步，记录实际参数；没有把静态 PPTX 说成已带旁白，也没有把合成男声说成真人
- [ ] G：青绿/奶油纸底占大面积，朱红只做小面积焦点（每页 ≤ 2 处）；标题 Noto Serif SC、正文 Noto Sans SC；墨线/深色用 `0B2838` / `173F48`，无纯黑阴影；无上游图片/模型/代码；字体缺失时已回退并注明

Style-specific checks live in each reference file. F and G use their versioned local modules for real tokens, layout and rendering QA; do not substitute a guessed colour or shadow object.
