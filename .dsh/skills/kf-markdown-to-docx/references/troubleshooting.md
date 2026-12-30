# 排障、自动修复与脚本内置处理（按需加载）

> 只在转换/导出失败、样式异常，或想确认脚本已处理哪些事项时加载。常规转换不用读。以下命令从技能根目录执行。

## 脚本已处理的事项

This script handles:
- code execution output
- Mermaid diagram rendering (local CLI primary, mermaid.ink API fallback)
- Template style application (Heading 1-4, etc.)
- Body Text style normalization (Pandoc maps body paragraphs to Body Text/FirstParagraph/NoSpacing/Compact/正文文本/首段 → all normalized to Normal/正文 via XML-level fix + font reset to match Normal)
- **LaTeX formula conversion** (uses Pandoc `+tex_math_single_backslash` extension to convert `\[...\]` and `\(...\)` formulas to Word native OMML math format; 28 display + 18 inline formulas verified)
- **SVG data URI → PNG pre-conversion** (uses Edge/Chrome headless --screenshot to render SVGs when rsvg-convert is unavailable on Windows)
- **表格按「表格文本」样式导出** (every table cell paragraph gets the template's `表格文本` style + full borders + zeroed direct indent)
- **图片居中导出** (every image paragraph is centered with its direct indent removed, and image width is capped to the template page's usable width so pictures never overflow the margins)
- **图片路径绝对化** (relative / backslash image paths are rewritten to absolute forward-slash paths; conversion runs from a temp dir, so relative paths would otherwise be dropped by Pandoc)
- Table border fixing
- Code block formatting
- List indentation fix (sets left/first-line indent to 0 for numbered/bullet lists)
- Horizontal rule removal (prevents `---` from becoming Word horizontal lines)

## 自动修复清单 (增强版)

脚本已内置以下自动修复, 无需手动干预:

| 修复项 | 说明 |
|--------|------|
| HTML 实体反转义 | `\begin{cases}` 中的 `&`, `\text{if } x < 0` 中的 `<` 等被 Python markdown 转义为 `&amp;`/`&lt;` → 自动反转义, KaTeX 正常渲染 |
| LaTeX 公式转换 | Pandoc 需 `+tex_math_single_backslash` 扩展才支持 `\[...\]`/`\(...\)` 定界符 → 自动启用, 转换为 Word OMML 原生公式 |
| SVG→PNG 预转换 | Windows 缺少 `rsvg-convert` 时 Pandoc 无法处理 SVG → 用 Edge 浏览器截图将 SVG data URI 渲染为 PNG 嵌入 |
| 超大 data URI 保护 | 内嵌 base64 图片 > 512KB → 自动提取为外部文件, 避免浏览器崩溃 |
| SVG font-size 重复声明 | Mermaid 生成的 SVG 中 `font-size` 多次声明 → 保留最后一个有效值 |
| 正文文本样式归一化 | Pandoc 映射的 Body Text / FirstParagraph / No Spacing 等 → 统一归一化为 Normal (正文) 并同步字体 |
| 表格文本样式应用 | 每个表格单元格段落套用模板「表格文本」样式 + 完整边框, 并清除直接缩进使样式缩进生效 |
| 图片居中 | 含图片的段落设为居中并清除直接缩进 (缩进+居中会导致图片偏移); 宽度上限自动取模板页面可用宽度 |
| 图片路径绝对化 | 相对路径与 Windows 反斜杠路径统一改写为绝对正斜杠路径 (含空格的路径用 `<>` 包裹), 避免 Pandoc 静默丢弃图片 |
| 模板缓存隔离 | 模板复制到临时目录时按内容哈希命名, 切换默认/编号模板不会误用另一份 |

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Template not found | 未传模板时脚本查找 `SKILL_ROOT/标准文档模板.docx`（`SKILL_ROOT` = `scripts/` 的上一级）；确认模板与 `scripts/` 同级，或用 `--template` 指定绝对路径 |
| Table text style not applied | 模板需定义「表格文本」样式（两个自带模板均含）；脚本按 `表格文本` / `Table Text` / 含"表格"+"文本" 匹配，无匹配时只保留边框 |
| 表格内容缩进异常 | 脚本会清除单元格段落的直接缩进；若仍异常请检查模板「表格文本」样式自身的缩进设置 |
| Images missing from DOCX | 转换在临时目录进行，脚本会把相对/反斜杠图片路径改写为绝对路径；若源文件用了 Windows 反斜杠路径且被 Markdown 转义，请改用正斜杠或相对路径 |
| 图片未居中 / 偏右 | 居中段落若残留首行缩进会视觉偏移；脚本会自动清除图片段落缩进。若使用了自定义模板，请检查模板 Normal 样式的缩进定义 |
| --numbered 后标题编号重复 | 编号模板已提供多级自动编号（`1.` / `1.1.` / `1.1.1.`），Markdown 源中应去掉手写的 "1." / "1.1" 编号 |
| Body text has wrong style (正文文本) | 脚本使用 XML 级归一化, 覆盖 Body Text / BodyText / FirstParagraph / NoSpacing / Compact / NormalIndent 及多语言变体(中/日/繁) + 字体重置; 如仍有异常请检查模板样式定义 |
| DOCX 中 LaTeX 公式丢失/显示为源码 | Pandoc 默认只识别 `$...$` 格式; 脚本已启用 `+tex_math_single_backslash` 扩展以支持 `\[...\]` 和 `\(...\)` 定界符, 转换为 Word OMML 原生公式 |
| SVG 图片在 DOCX 中缺失 | Windows 缺少 `rsvg-convert`; 脚本已内置 SVG data URI → PNG 预转换, 使用 Edge 浏览器截图渲染 |
| 公式中的 & 或 < 导致 KaTeX 渲染失败 | md2pdf.py 已内置 arithmatex 块 HTML 实体反转义, 支持 `&amp;` → `&`, `&lt;` → `<`, `&gt;` → `>`, 数字实体 `&#nnn;` 等 |
| 内嵌大图导致 PDF 导出缓慢或崩溃 | >512KB 的 data URI 自动提取为外部文件, 见日志 `[DataURI] Extracted N large embedded image(s)` |
| Mermaid CLI fails | Install Chrome; check PUPPETEER_EXECUTABLE_PATH |
| mermaid.ink fails | Check internet connection; script auto-fallbacks to CLI |
| npx not found | Install Node.js from https://nodejs.org/ |
| KaTeX 公式未渲染 | 确保 `--timeout` 足够大 (复杂文档建议 60s)；检查 CDN 是否可达 (国内用 bootcdn) |
| PDF 导出报 GBK 错 | 脚本已处理 subprocess 编码，确认 Python ≥ 3.8 |
| 浏览器未找到 | 安装 Edge 或 Chrome，或用 `--browser` 参数指定可执行文件路径 |
