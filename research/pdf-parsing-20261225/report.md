# PDF 图文解析能力调研与选型（2026-12-25）

> 调研问题：为本技能框架补一个能解析 PDF 文字、表格、公式与图片（含扫描件）的能力，选哪个方案、怎样装进当前框架。产出目录：`research/pdf-parsing-20261225/`。

## 结论

**主后端选 MinerU 4.x，已本机装配并跑通。** 它能将复杂 PDF、图片、Office 文档转成 Markdown 与结构化 JSON，覆盖文字、表格、公式、图的提取和 OCR；支持原生 Windows 的本地 CPU 或 GPU 推理，不需要把文件上传到云 [S1][S2][S5]。

- 本机实测：`uv tool install --python 3.12 "mineru>=4.0,<5"` 装到 **MinerU 4.5.1**；用一篇 9 页公开论文（Docling Technical Report，arXiv:2408.09869）跑 `mineru-kit parse --tier flash`，约 74 秒完成（GPU 生效），重跑约 36 秒；ZIP 输出含 `markdown.md`、`middle_json.json`、`structured_content.json` 与 8 张 `.webp` 图片（含表格截图）。本次实测属于本机冒烟，不计入外部证据账本。
- 备份方案：
  - **Docling**（MIT，代码许可更宽松）：版面、阅读顺序、表格、公式、图像分类都有；还带柱状图/饼图/折线图转表格或代码并加描述的图表理解 [S3]。如果以后要重点理解图表、或要避开 MinerU 的附加许可条款，可选它。Windows 支持 [S3]。
  - **PyMuPDF**：速度优先，文本/表格/图片和整页渲染都强；但开源许可是 **AGPL-3.0**，闭源分发要商业许可 [S4]；矢量图表需要整页栅格化才能看到 [S4]。不作为本框架默认依赖。
- 已新增技能 `kf-pdf-reader`：包装 MinerU 的 `mineru-kit parse -f zip`，输出 `markdown.md` + JSON + `images/` + manifest，并给出在 agent 里的阅读顺序、图片查看与引用页码规则。

## 方法与覆盖

- 检索：AnySearch `batch_search` 五组查询（2026-12-25），主题覆盖 PDF parsing library comparison、开源 PDF 解析对比、MinerU 与 OmniDocBench、Docling 图表理解、PaddleOCR-VL / olmOCR。返回结果按相关度选读。
- 精读的一手来源：MinerU GitHub README（4.5 版内容）、MinerU 官方 Agent Skill、Docling GitHub README、PyMuPDF GitHub README；另读第三方 XERJ 的 Marker alternatives 对比 [S5]（该站也在推自家产品，仅作旁证）。
- 未做：未独立复现 OmniDocBench 等厂商基准；未用真实扫描件/复杂表格做精度对比；未测试 PaddleOCR-VL / olmOCR 等其他候选。原因是机器上只有 CPU/Intel GPU 与有限时间，先把可安装、可调用、可验证的默认路径跑通。
- 停止依据：主选型问题已由官方说明与本地实测回答，继续检索的边际收益低。

## 分节发现

### 1. 三个候选的定位

- MinerU：把复杂 PDF、图片和 Office 文档转成 AI-ready Markdown 和结构化数据，提取文字、表格、公式、图并支持扫描件 OCR [S1][S2]；第三方对比也把它定位为「复杂 PDF → LLM-ready Markdown」的命令行工具 [S5]。
- Docling：多格式文档转换，强调版面、阅读顺序、表格结构、公式、图像分类，MIT 代码许可，支持 Windows [S3][S5]。
- PyMuPDF：基于 MuPDF 的布局感知文档引擎，文本、表格、渲染与 OCR（推荐 RapidOCR）齐备 [S4]。

### 2. 本机能否本地跑

- MinerU 4.x：基础包包含 ONNX Runtime 与 llama.cpp，支持本地 CPU 推理；兼容的 Intel、AMD、NVIDIA 显卡在 Windows 与 Linux 上可加速；Python 需 ≥3.11,<3.15 [S1]。默认本地处理，远程解析需用户同意 [S2]。
- Docling：支持 macOS、Linux、Windows 备版本地运行；提供 OCR 与多个视觉语言模型支持 [S3]。
- PyMuPDF：无需 GPU，本地即可提取/渲染 [S4]。

### 3. 许可差异

- MinerU：MinerU Open Source License，基于 Apache 2.0 并附带额外条款 [S1][S5]，不是纯 Apache-2.0。若要再分发其代码或商用，需要先读附加条款。
- Docling：代码 MIT [S3]；它引用的各个模型按其原始包许可为准。
- PyMuPDF：GNU AGPL v3 或商业许可 [S4]。把它作为本地工具调用可以，但纳入 MIT 风格的公开仓库依赖前要评估。

### 4. 图文理解要做到哪一层

- MinerU 的强项是「把版面还原出来」：图、表、公式从 PDF 里被切出并按页组织，输出 Markdown/JSON/ZIP；图片在 ZIP 中独立为 `images/`，可在 agent 里逐张查看 [S1][S2]。
- Docling 额外把部分图表类型转成表格或代码并给描述 [S3]（仅官方文档单源，本次未实测）。
- 真正要「理解」图里的趋势、数值、照片内容，仍要把切出的图片交给能读图的模型或人来判断；解析库本身只负责提取。这一点在技能规则里写明，不混称「解析」等于「读懂」。

### 5. 第三方旁证

XERJ 的 2026 对比把 MarkItDown 放「混合文档转 Markdown」、MinerU 放「复杂 PDF 转 Markdown」、Docling 放「准确 PDF/表格解析」、olmOCR 放「大规模 PDF→文本」 [S5]。这是厂商内容站的比较，可信度中等；仅用于确认定位与生态，不作为性能结论。

## 冲突与未决

- **厂商基准未独立核实**：MinerU README 宣称 MinerU 4.5 在某些 OmniDocBench 分数上超过 PaddleOCR-VL-1.8 等 [S1]。这属于厂商自报，未纳入结论依据，也未在本机复现。
- **未实测扫描件/复杂表格/图表**：本次冒烟用的是数字原生 PDF。扫描件 OCR、跨页表格、公式、图表理解的实际精度仍待用真实样例验证。
- **MinerU 附加许可条款**：我们只读到「Apache 2.0 + additional conditions」的说明，没有逐条读法律文本；对外分发代码或商用前要核。
- **本地模型/依赖体积**：本次 `uv tool install` 拉取的依赖含 ONNX Runtime 等，首次解析会下载模型文件；体积未逐一统计。

## 来源清单

- [S1] [opendatalab/MinerU — README](https://github.com/opendatalab/MinerU)（opendatalab，访问 2026-12-25）
- [S2] [MinerU 官方 Agent Skill](https://github.com/opendatalab/MinerU/blob/master/skills/mineru/SKILL.md)（opendatalab，访问 2026-12-25）
- [S3] [docling-project/docling — README](https://github.com/docling-project/docling)（docling-project，访问 2026-12-25）
- [S4] [pymupdf/PyMuPDF — README](https://github.com/pymupdf/PyMuPDF)（Artifex / PyMuPDF，访问 2026-12-25）
- [S5] [Best Marker alternatives in 2026 — XERJ](https://xerj.org/compare/marker-alternatives-2026)（2026-12-11，第三方厂商内容）
