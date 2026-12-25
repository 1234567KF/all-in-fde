---
name: kf-markdown-to-docx
description: >-
  Convert Markdown files to high-quality DOCX documents using Pandoc with template-driven styling,
  or export to PDF with KaTeX formula rendering via headless browser. Supports Mermaid diagrams,
  tables, template style detection, Word template integration, and inline Word comments from
  `{{批注: ...}}` markers. Use when the user needs to export Markdown content to Word or PDF format,
  especially for papers, standards, and technical documentation with formulas, flowcharts, tables,
  or formal delivery requirements.
metadata:
  version: "1.0.1"
---

# kf-markdown-to-docx — Markdown 转 DOCX

## Auto Setup (First Time)

### 一键安装 (npx giget)

```bash
npx giget gh:1234567KF/all-in-fde/.dsh/skills/kf-markdown-to-docx docx-tool
```

只取到技能文件；依赖环境按下一节准备。

### 运行环境与安装

跨工作区共用的依赖环境只有一份，本文其余 `python …` 命令均指该解释器。
设了 `ALL_IN_MD_OFFICE_VENV` 时以它为准（指向 venv 目录本身，可位于任何路径）：

```
Windows  %ALL_IN_MD_OFFICE_VENV%\Scripts\python.exe
POSIX    $ALL_IN_MD_OFFICE_VENV/bin/python
```

未设该变量时回退到默认位置：

```
Windows  %USERPROFILE%\.qoder\skills\kf-markdown-to-docx\.venv\Scripts\python.exe
POSIX    ~/.qoder/skills/kf-markdown-to-docx/.venv/bin/python
```

已装：python-docx、pypandoc-binary（自带 pandoc 3.9，系统 PATH 不需要装 pandoc）、
requests、openpyxl、markdown、pymdown-extensions。缺包时自建 venv 并安装（Windows 示例）：

```powershell
python -m venv "$HOME\.qoder\skills\kf-markdown-to-docx\.venv"
& "$HOME\.qoder\skills\kf-markdown-to-docx\.venv\Scripts\pip.exe" install python-docx pypandoc-binary requests openpyxl markdown pymdown-extensions
```

若同时在 all-in-md 仓库里，也可跑它根目录的 `setup-office.ps1` / `setup-office.sh`（自建 venv、装包并自检，可重复执行）。

技能没装在 `~/.qoder/skills/` 时（例如只给了 Claude），用
`-SkillDir` / `--skill-dir` 指向实际的 `kf-markdown-to-docx` 目录，
上面那个解释器路径跟着换。`install.ps1` / `install.sh` 已经自动传这个参数。

想让环境彻底脱离技能目录（卸载某个宿主后仍可用），设 `ALL_IN_MD_OFFICE_VENV`
指向一个独立目录，引导脚本会在那里建环境，不再要求目录内有 `SKILL.md`。
优先级：显式 `-SkillDir` / `--skill-dir` > `ALL_IN_MD_OFFICE_VENV` > 默认位置。
下文手工补装示例写的是默认路径，设了变量时换成 `$ALL_IN_MD_OFFICE_VENV/Scripts/python.exe`。

手工补装等价于：

```bash
uv pip install --python "$HOME/.qoder/skills/kf-markdown-to-docx/.venv/Scripts/python.exe" \
  python-docx pypandoc-binary requests openpyxl markdown pymdown-extensions
```

Mermaid 渲染另需 Node 侧组件：在技能目录本地 `npm install @mermaid-js/mermaid-cli`
（跳过 Puppeteer 下载），并要有 Chrome。不含图表的转换不依赖它们。

三条禁忌：

- 不要对 `~/.local/bin/python3.12` 执行 pip：它由 uv 托管，PEP 668 拒绝写入。
- 不要用 `uv run --no-project python` 跑转换脚本：每次新建临时环境，读不到已装的包。
- 不要把本技能目录改成指向仓库的 junction：`.venv` 就在本目录内，一旦被链接替换，
  跨工作区环境随之消失。安装器已防这一手：`-Mode link` / `--mode link` 对本技能强制复制。

`scripts/setup.py` 只在普通（非 uv 托管）Python 下可用，它会往全局解释器装包，
且不含 openpyxl；优先用 `setup-office.ps1` / `setup-office.sh`。

## Quick Start

### DOCX 转换

**默认导出（不传模板，自动使用技能自带的 `标准文档模板.docx`）**：

```bash
python scripts/convert_md_to_docx.py input.md                 # 输出 input.docx
python scripts/convert_md_to_docx.py input.md output.docx     # 指定输出
```

**用户要求标题自动编号时（使用 `标准文档模板-带编号标题.docx`）**：

```bash
python scripts/convert_md_to_docx.py input.md --numbered              # 输出 input.docx
python scripts/convert_md_to_docx.py input.md --numbered output.docx
```

**用户提供自己的模板时**：

```bash
python scripts/convert_md_to_docx.py input.md --template my.docx output.docx
python scripts/convert_md_to_docx.py input.md my.docx output.docx   # 旧式位置参数, 兼容
```

**模板选择规则**：

| 场景 | 命令 | 使用模板 | 标题编号 |
|------|------|----------|----------|
| 默认（用户未指定） | `input.md [output.docx]` | `标准文档模板.docx` | 手动编号（无自动编号） |
| 用户明确要求自动标题编号 | `input.md --numbered [output.docx]` | `标准文档模板-带编号标题.docx` | 多级自动编号 `1.` / `1.1.` / `1.1.1.` |
| 用户提供了模板文件 | `input.md --template T.docx [output.docx]` | 用户模板 | 取决于模板 |

> 不确定时一律使用默认模板；仅当用户明确要求「自动编号 / 标题自动编号」时才加 `--numbered`。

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

### 文档批注（审阅反馈不混进正文）

需要给读者留反馈、提问、提示待确认项时，写成批注，不写进正文。Markdown 里用：

```text
{{批注: 请确认这个日期口径是发货日还是申请日}}
```

转换后变成 Word 原生批注，挂在所在段落旁边；正文里的标记自动移除。同一段落可写多条。
目前只认 `{{批注: ...}}` 这一种写法（`[[...]]` 不会转换）。

批注作者默认「审阅人」，用环境变量指定真实审阅者：

```powershell
$env:DOCX_COMMENT_AUTHOR = "张三"; $env:DOCX_COMMENT_INITIALS = "张"
python scripts/convert_md_to_docx.py input.md output.docx
```

批注文字像同事在稿子上的旁注：一句话说清问题或建议，平实具体。不写「作为 AI」「本段由 AI 生成」这类暴露身份的话，不写免责声明。

### PDF 导出 (KaTeX 公式渲染)

```bash
python scripts/md2pdf.py input.md                           # 输出 input.pdf (academic 预设)
python scripts/md2pdf.py input.md -o output.pdf              # 指定输出路径
python scripts/md2pdf.py input.md --preset standard          # 标准文档 CSS (国标/团标/技术规范)
python scripts/md2pdf.py input.md --preset academic          # 学术论文 CSS (默认, 作者居中+页脚页码)
python scripts/md2pdf.py input.md --cdn jsdelivr             # 切换 KaTeX 国际 CDN
python scripts/md2pdf.py input.md --browser chrome           # 指定浏览器 (默认自动检测 Edge)
python scripts/md2pdf.py input.md --timeout 60               # 延长渲染等待 (复杂文档)
python scripts/md2pdf.py input.md --keep-html                # 保留中间 HTML 调试
```

**技术路线**: Python markdown + pymdownx.arithmatex (generic 保留 LaTeX 分隔符) → KaTeX auto-render (浏览器端, 含 HTML 实体反转义修复 `&amp;`/`&lt;` 等) → Edge/Chrome headless --print-to-pdf

**CSS 预设**:
| 预设 | 适用场景 | 特点 |
|------|---------|------|
| `academic` | 学术论文、期刊投稿 | A4, 宋体12pt, 黑体标题, 作者居中, 页脚页码 |
| `standard` | 国标/团标/技术规范 | A4, 宋体10.5pt, 紧凑排版, 适合正文+附录结构 |

**依赖**: `pip install markdown pymdown-extensions`

**自动检测浏览器**: Edge → Chrome → Chromium 顺序查找，也可通过 `--browser` 指定路径。

## 质量检查清单

转换前后逐项过下面的检查表。若仓库里同时装了 `all-in-md`，可一并参考它的 `assets/技术规范文档编制常见错误与防范清单.md`（可选，不在本技能目录内）。

| 检查项 | 说明 |
|--------|------|
| 模板选择 | 未指定时使用 `标准文档模板.docx`；用户要求自动编号时使用 `标准文档模板-带编号标题.docx`（标题自动编号，正文不再出现手写编号） |
| 表格样式 | 所有表格单元格使用模板「表格文本」样式，边框完整 |
| 图片居中 | 所有图片段落居中对齐、无首行/左缩进，宽度不超过页面可用宽度 |
| DOCX 文档保护 | `documentProtection` 已移除（Pandoc `--reference-doc` 会继承模板保护标记） |
| 正文样式一致 | `Body Text` / `正文文本` 已归一化为 `Normal` / `正文`（Pandoc 会将后续正文段落映射到模板 Body Text 样式） |
| 列表缩进 | 编号/项目符列表的 `left` 和 `first-line` 缩进已归零 |
| 分割线残留 | `---` 已从输出中移除，不会渲染为 Word 水平分隔线 |
| 批注转换 | `{{批注: 内容}}` 转成 Word 原生批注，正文不留标记；作者用 `DOCX_COMMENT_AUTHOR` 指定（默认「审阅人」） |
| 代码块格式 | 无灰色背景残留，字体与正文一致 |
| 编号规范 | 转换后 DOCX 章节编号体系与 Markdown 源一致，无"第X章"格式残余 |
| 交叉引用 | 所有 Markdown 引用在转换后仍可追溯，映射描述使用「映射」非「统一」 |

## Full Pipeline

```bash
# 默认模板
python scripts/convert_md_to_docx.py input.md output.docx
# 自动标题编号模板
python scripts/convert_md_to_docx.py input.md --numbered output.docx
```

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

## Cross-Environment Deployment

To deploy this skill to another environment:

1. Copy the entire kf-markdown-to-docx/ folder — it must include both bundled templates: `标准文档模板.docx` and `标准文档模板-带编号标题.docx` (they live next to `scripts/`, i.e. at the skill root)
2. Run python scripts/setup.py
3. Done!

The setup script auto-detects missing dependencies and installs them.