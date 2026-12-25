# 选型说明：PDF 图文解析工具（2026-12-25）

> 完整调研报告与证据账本：仓库 `research/pdf-parsing-20261225/`。这里是给技能使用者的精简版。

## 结论

本技能默认用 **MinerU 4.x**（`mineru-kit parse`）做本地解析：复杂 PDF / 图片 / Office → Markdown + 结构化 JSON + 独立图片；覆盖文字、表格、公式、图与扫描件 OCR，支持 Windows 的本地 CPU 或 GPU（Intel/AMD/NVIDIA）。

- 已装环境：`uv tool install --python 3.12 "mineru>=4.0,<5"` → **MinerU 4.5.1 / Python 3.12.14**；CLI 在 `%USERPROFILE%\.local\bin\mineru-kit.exe`。
- 本机冒烟（9 页公开论文 arXiv:2408.09869）：
  - `--tier flash`：首次约 74 秒，第二次（zip）约 36 秒；GPU 日志显示 ONNX + DirectML/WebGPU 生效。
  - 默认档、仅第 1 页：约 88 秒（含模型下载/加载）。
  - zip 输出：`markdown.md`、`middle_json.json`、`structured_content.json`、`images/` 下 8 个 `.webp`（含 2 个 table 截图）。
- 上述耗时是本机单次观察，不是基准；不同页数、档位、硬件差异很大。

## 候选对比

| 工具 | 强项 | 许可 | 在本框架里的位置 |
| --- | --- | --- | --- |
| **MinerU 4.x** | 复杂 PDF 版面还原、表格、公式、图、扫描件 OCR；CLI 简单，输出 ZIP（Markdown+JSON+图片） | MinerU Open Source License（Apache 2.0 + 附加条款，非纯 Apache-2.0） | **默认主后端** |
| Docling | 版面、阅读顺序、表格、公式、图像分类、OCR、VLM；柱状图/饼图/折线图转表或描述；MIT 代码许可 | MIT（模型按其原始许可） | 备选：更看重图表理解或 MIT 许可时 |
| PyMuPDF | 快；文本/表格/图片提取、整页渲染、RapidOCR/Tesseract | AGPL-3.0 或商业许可 | 仅在可接受 AGPL 时作轻量快速回退；矢量图表要整页渲染才能看到 |

第三方 XERJ 对比（2026-12-11）的定位与本框架一致：MinerU 面向复杂 PDF→Markdown，Docling 面向准确的 PDF/表格解析，MarkItDown 更适合混合文档；该站也在推广自家产品，仅作旁证。

## 关键边界

- **解析 ≠ 读懂**：MinerU 把文字、表格、公式与图片切出来并按页组织；图里的趋势、数值、照片内容仍要由能读图的模型或人查看 `images/` 下的文件来判断。
- **未独立验证**：MinerU README 宣称的 OmniDocBench 分数未复现；扫描件、复杂表格、公式、真实图表的精度本次未做系统评测，遇到问题看原页图片或人工核对。
- **许可**：MinerU 附加条款未逐条读过；若要再分发其代码或商用，先读 `LICENSE.md`。PyMuPDF 是 AGPL，纳入公开 MIT 风格仓库前要评估。
- **隐私**：默认只用本地解析，`pdf_parse.py` 不传远程参数。不要把含商业秘密或个人信息的 PDF 发到 MinerU 的 `--remote` 或其它服务，除非用户明确同意。
- **首次模型下载**：`mineru-kit` 首次使用/切换档位会下载本地模型（默认经 HuggingFace，可在 MinerU 配置里切源）；这是网络行为，但不是上传用户文档。

## 一手来源

- MinerU README：<https://github.com/opendatalab/MinerU>
- MinerU 官方 Agent Skill：<https://github.com/opendatalab/MinerU/blob/master/skills/mineru/SKILL.md>
- Docling README：<https://github.com/docling-project/docling>
- PyMuPDF README：<https://github.com/pymupdf/PyMuPDF>
- 第三方对比：<https://xerj.org/compare/marker-alternatives-2026>
