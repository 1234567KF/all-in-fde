# 来源说明

## 基本信息

| 项 | 内容 |
| --- | --- |
| 技能名 | `kf-markdown-to-docx` |
| 版本 | 1.0.0 |
| 上游 | 本地自研（原 all-in-md 仓库技能目录） |
| 导入日期 | 2026-12-25 |
| 导入来源 | 本机全局技能目录（原 all-in-md 仓库技能目录） |

## 导入范围

- `SKILL.md`
- `scripts/convert_md_to_docx.py`
- `scripts/md2pdf.py`
- `scripts/postprocess_template_docx.py`
- `scripts/render_mermaid_blocks_for_docx.py`
- `scripts/setup.py`
- `scripts/validate_captions.py`
- `标准文档模板.docx`
- `标准文档模板-带编号标题.docx`
- `package.json`
- `package-lock.json`

## 与上游的差异

剔除 scripts/__pycache__ 运行残留；不带 .venv（首次运行按 SKILL.md 的安装说明建）。

## 许可证

MIT，版权 2026 1234567KF，全文见目录内 `LICENSE`。可随仓库公开分发，再分发时保留许可证与版权声明。
