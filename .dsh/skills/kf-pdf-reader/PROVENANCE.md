# 来源说明

## 基本信息

| 项 | 内容 |
| --- | --- |
| 技能名 | `kf-pdf-reader` |
| 版本 | 1.0.0 |
| 作者 | 本仓库自研（封装层） |
| 运行时依赖 | MinerU 4.x（`mineru-kit` CLI），由 uv tool 隔离安装；不随仓库分发 |
| 创建日期 | 2026-12-25 |

## 文件

- `SKILL.md`：技能定义、读法、边界
- `references/tool-selection.md`：工具选型与来源
- `scripts/pdf_parse.py`：调用 `mineru-kit parse -f zip`、安全解压、生成 manifest
- `META.json` / `CHANGELOG.md` / `PROVENANCE.md` / `LICENSE`（MIT）

## 依赖与许可

- 本技能代码：MIT。
- MinerU：MinerU Open Source License（Apache 2.0 + 附加条款）；本项目只调用其 CLI，不把其代码或模型打包进仓库。用户需自行安装并遵守其许可。
- 备选 Docling（MIT）、PyMuPDF（AGPL-3.0 / 商业）未作为默认依赖安装。

## 调研依据

一手来源与证据账本见 `research/pdf-parsing-20261225/`；本机实测 MinerU 4.5.1：9 页公开论文，flash 档首次约 74 秒、二次 zip 约 36 秒；默认档 1 页约 88 秒。详见 `references/tool-selection.md`。
