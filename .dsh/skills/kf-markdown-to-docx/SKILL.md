---
name: kf-markdown-to-docx
description: >-
  Convert Markdown to high-quality DOCX with Pandoc templates, Word template integration,
  Mermaid diagrams, tables, and inline Word comments (`{{批注: ...}}`), or export to PDF via
  KaTeX + headless browser. Use when the user needs to export Markdown to Word or PDF—especially
  papers, standards, and technical documentation with formulas, flowcharts, tables, or formal
  delivery requirements.
metadata:
  version: "1.0.3"
---

# kf-markdown-to-docx — Markdown 转 DOCX / PDF

## 运行环境

所有 `python ...` 命令用共享解释器：设了 `ALL_IN_MD_OFFICE_VENV` 就用它（Windows `%ALL_IN_MD_OFFICE_VENV%\Scripts\python.exe`；POSIX `$ALL_IN_MD_OFFICE_VENV/bin/python`）；否则用 `%USERPROFILE%\.qoder\skills\kf-markdown-to-docx\.venv\Scripts\python.exe`（POSIX `~/.qoder/skills/kf-markdown-to-docx/.venv/bin/python`）。已装 python-docx、pypandoc-binary（自带 Pandoc 3.9，系统 PATH 不需要另装）、requests、openpyxl、markdown、pymdown-extensions。首次安装、补装依赖、Mermaid CLI/Chrome、跨环境部署见 [references/setup.md](references/setup.md)。

## DOCX 转换

**默认导出**（不传模板时自动用技能自带的 `标准文档模板.docx`，无自动编号）：

```bash
python scripts/convert_md_to_docx.py input.md                 # 输出 input.docx
python scripts/convert_md_to_docx.py input.md output.docx     # 指定输出
```

**仅当用户明确要求标题自动编号时**加 `--numbered`（用 `标准文档模板-带编号标题.docx`）：

```bash
python scripts/convert_md_to_docx.py input.md --numbered output.docx
```

**用户提供模板时**：

```bash
python scripts/convert_md_to_docx.py input.md --template my.docx output.docx
python scripts/convert_md_to_docx.py input.md my.docx output.docx   # 旧式位置参数，兼容
```

| 场景 | 命令 | 使用模板 | 标题编号 |
|---|---|---|---|
| 默认（用户未指定） | `input.md [output.docx]` | `标准文档模板.docx` | 手动编号（无自动编号） |
| 用户明确要求自动编号 | `input.md --numbered [output.docx]` | `标准文档模板-带编号标题.docx` | 多级自动编号 `1.` / `1.1.` / `1.1.1.` |
| 用户提供模板文件 | `input.md --template T.docx [output.docx]` | 用户模板 | 取决于模板 |

不确定时一律用默认模板；仅当用户明确要求“自动编号 / 标题自动编号”时才加 `--numbered`。

脚本已处理模板样式、正文样式归一化、表格样式与边框、图片居中与路径绝对化、列表缩进、分割线移除、代码块格式、LaTeX → Word 原生 OMML、SVG → PNG 预转换、Mermaid 渲染（本地 CLI 为主，mermaid.ink 兜底）与文档保护移除。转换失败、样式核对或想确认脚本已自动修复哪些事项，加载 [references/troubleshooting.md](references/troubleshooting.md)；常规转换不用读。

### 文档批注（审阅反馈不混进正文）

需要给读者留反馈、提问或待确认项时，写成批注，不写进正文。Markdown 里用：

```text
{{批注: 请确认这个日期口径是发货日还是申请日}}
```

转换后变成 Word 原生批注，挂在所在段落旁，正文标记自动移除；同一段落可写多条。只认 `{{批注: ...}}` 这一种写法（`[[...]]` 不转换）。

批注作者默认“审阅人”，可用环境变量 `DOCX_COMMENT_AUTHOR` / `DOCX_COMMENT_INITIALS` 指定真实审阅者。批注像同事的旁注：一句话说清问题或建议，平实具体；不写“作为 AI”“本段由 AI 生成”或免责声明。

### PDF 导出（KaTeX 公式渲染）

```bash
python scripts/md2pdf.py input.md                                # 输出 input.pdf，默认 academic
python scripts/md2pdf.py input.md -o output.pdf --preset standard
# 可选：--cdn jsdelivr  --browser chrome  --timeout 60  --keep-html
```

- `academic` 预设：学术论文、期刊投稿（A4、宋体 12pt、黑体标题、作者居中、页脚页码）。
- `standard` 预设：国标、团标、技术规范（A4、宋体 10.5pt、紧凑排版）。
- 技术路线：Python markdown + pymdownx.arithmatex → KaTeX auto-render → Edge/Chrome headless 输出 PDF。
- 依赖 `markdown`、`pymdown-extensions`；浏览器按 Edge → Chrome → Chromium 自动检测，也可用 `--browser` 指定路径。

## 质量检查清单（交付前逐项过）

- 模板选择：未指定时用 `标准文档模板.docx`；用户明确要求自动编号时用 `--numbered`；用户模板优先。
- 表格单元格套用模板“表格文本”样式且边框完整；图片居中、无缩进、宽度不超页面可用宽度；列表缩进归零；分割线不残留；代码块无灰底。
- DOCX 已移除 `documentProtection`；`Body Text` / `正文文本` 等正文样式归一化为 `Normal` / `正文`；章节编号与 Markdown 源一致；交叉引用可追溯（映射描述用“映射”非“统一”）。
- 批注：`{{批注: 内容}}` 已转为 Word 原生批注，正文无标记；需要时用 `DOCX_COMMENT_AUTHOR` 指定作者。
- 实证：保留转换/导出命令的退出码与输出日志；实际打开成品核对版式（或保存渲染截图）；交付说明附这些检查结果，不只写“已完成”。

转换脚本与模板的完整说明见 [references/setup.md](references/setup.md) 与 [references/troubleshooting.md](references/troubleshooting.md)。
