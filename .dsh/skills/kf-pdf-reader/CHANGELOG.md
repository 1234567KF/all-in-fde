# 变更记录

## [1.0.0] - 2026-12-25

### Added

- 新建技能 `kf-pdf-reader`：封装 MinerU 4.x `mineru-kit parse -f zip`，把 PDF 解析为 `markdown.md`、`middle_json.json`、`structured_content.json`、`images/` 与 `manifest.json`。
- `scripts/pdf_parse.py`：本地解析入口，支持 `--tier` / `--pages` / `--ocr-mode` / `--force` / `--keep-zip`；不传远程参数；输出目录非空默认拒绝覆盖。
- `references/tool-selection.md`：MinerU / Docling / PyMuPDF 对比、许可与边界、本机冒烟数据。
- SKILL.md：读法（先 Markdown，再看关键图片，引用带页码）、图片理解边界、本地隐私、与 all-in-fde 等技能的配合。

### Notes

- 本机已通过 `uv tool install --python 3.12 "mineru>=4.0,<5"` 安装 MinerU 4.5.1 并冒烟通过；不把模型与第三方代码放入本仓库。
- 调研报告与证据账本在仓库 `research/pdf-parsing-20261225/`。
