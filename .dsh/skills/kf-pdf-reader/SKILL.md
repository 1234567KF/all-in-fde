---
name: kf-pdf-reader
description: >-
  读取并理解已有 PDF 的文字、表格、公式与图片（含扫描件）。当调研检索、网页/下载来源、
  本地文档分析、需求附件、验收材料、知识库摄入等场景出现需要阅读的 PDF 时自动加载并解析，
  无需用户显式点名本技能。用本地 MinerU 4.x（mineru-kit）把 PDF 解析为 Markdown、
  结构化 JSON 与独立图片，保留页码线索；默认完全本地处理，不上传文件；
  图片内容要交给能读图的模型或人来核对。
metadata:
  version: "1.0.1"
---

# kf-pdf-reader — PDF 图文解析

把已有 PDF 变成 agent 能读的 Markdown、结构化 JSON 和可单独查看的图片。默认用 **MinerU 4.x** 的 `mineru-kit parse`，本地运行，不把文档发到云端。

**自动触发（硬规则）**：在执行调研、搜索、读网页、分析本地文档、处理需求附件或摄入知识库时，只要遇到需要读的 `.pdf`（不管是你发现的路径、下载的文件还是用户给的），**先自动调用本技能解析，再继续阅读**；不要等用户说「请用 kf-pdf-reader」。用户不需要知道技能名字。只有用户明确禁止读取该文件，才不解析。

## 什么时候用

- 用户要读 / 总结 / 引用 / 核对一份或多份 PDF（论文、报告、合同、标准、标书、验收材料、扫描件）。
- 调研时遇到 PDF 一手来源（检索结果里的 PDF 链接、下载到本地的 PDF、附带的报告）：需要拿到正文、表格、公式、图与页码线索时，直接解析，不用问。
- 本地文档分析：目录扫描发现 `.pdf`、知识库 `raw/` 里有 PDF、需求/验收材料是 PDF 时，自动解析成文本与图片再分析。
- 其他技能（all-in-fde、kf-research-router、kf-kb-envoy、ai-flavor-guard）遇到 PDF 输入时自动调用；未装 CLI 时才停下来说明。
- 不做：生成 PDF（交给 `kf-markdown-to-docx`）。本技能只管把已有 PDF 解析出来。

## 前置：MinerU CLI

先确认 `mineru-kit` 可用：

```powershell
$env:PATH = "$HOME\.local\bin;$env:PATH"
mineru-kit version --json
```

未安装时（Python 3.11–3.14，推荐 3.12）：

```powershell
uv tool install --python 3.12 "mineru>=4.0,<5"
```

Windows 默认装到 `%USERPROFILE%\.local\bin\mineru-kit.exe`；不在 PATH 时设置环境变量 `MINERU_KIT` 指向它。首次解析、切换档位会下载所需模型（本地缓存）；这是正常耗时，不等于卡死。

## 解析一份 PDF

```powershell
python <技能目录>\scripts\pdf_parse.py "<文件.pdf>" --out "<工作区>\research\pdf-<slug>"
```

可选参数：

| 参数 | 作用 |
| --- | --- |
| `--tier flash` / `basic` / `standard` / `advanced` | 快速预览用 `flash`；需要更强版面/OCR 时用默认（MinerU 默认档）或更高档。耗时与资源随档位上升 |
| `--pages 1-5,8` | 只解析指定页；省略为全部页面 |
| `--ocr-mode auto|txt|ocr` | 扫描件或文字层缺失时用 `ocr` 或默认 `auto` |
| `--force` | 输出目录非空时允许覆盖同名文件 |
| `--keep-zip` | 保留 MinerU 原始 zip（默认解压后删除） |

输出目录（如 `research/pdf-<slug>/`）：

```text
markdown.md              正文、标题、表格（Markdown）、公式（LaTeX 文本）、图片相对链接
middle_json.json         按页/块组织的中间结构
structured_content.json  页面级结构化内容（读取长文可从这里按页取）
images/                  解析出的图片与表格截图（如 page_2_image_0.webp、page_4_table_2.webp）
manifest.json            源文件 sha256、MinerU 版本、档位、页范围、图片清单（不含本机绝对路径）
```

## 读法（必须按这个顺序）

1. **先读 `markdown.md`**：用 read 工具读，别在终端直接 cat 超长 base64（本封装输出的是独立图片文件，不会是 data-uri）。长文档按页分批读；`structured_content.json` 的 `pages` 数组可以用来按页取内容。
2. **再看重要图片**：对含数值、趋势、拓扑、照片、流程或表格示意的页，读 `images/` 下对应文件，用 `read_image` 或当前可用的能读图模型确认内容。**图片里的数、趋势、标签以看图结果为准，不要从 OCR 文本猜。**
3. **图表与表格要回看原始页**：表格数字/公式/脚注/单位有疑问时，对照 `images/page_<N>_table_*.webp` 或该页图；不能确认就写「未能确认」，并给出页码与图片路径。
4. **引用要带位置**：引用的句子写明源文件名与页码（`page_<N>_...` 的 N 是 0 起步页索引，人工页码 = N+1），必要时附图片相对路径；不要编造页码或把 Mermaid/OCR 猜测写成原文。

## 图片与「理解」的边界

解析库负责把版面还原为文本/表格/图片文件：**提取**不等于**读懂**。图里的趋势、数值、视觉关系，需要能读图的模型或人查看切出的图片。若当前模型读不了图片，直接说明，并把图片路径交给用户或换成支持视觉的模型；不要凭标题猜图内容。

## 本地与隐私

- 默认只本地处理（`pdf_parse.py` 不调用任何远程解析参数）。
- 文档涉及商业秘密、个人信息时，不要改成 MinerU 的 `--remote` 或上传到其它服务，除非用户明确同意并确认边界。
- 输出目录放在调用方工作区（如 `research/`）；不要把输出目录里的 manifest 当作正式证据前先核对源文件 sha256。

## 与其他技能的配合

- `all-in-fde`：需求附件、验收材料、交付文档里遇到 PDF 时加载本技能；解析后把正文/图片就地在当前项目工作区使用。
- `kf-research-router`：一手来源是 PDF 论文/报告时，先解析，再引用页码；报告里的引用仍走证据账本。
- `kf-kb-envoy`：可把解析产物放进项目的 `kb/raw/` 或作为对 wiki 的补充来源。
- `ai-flavor-guard`：审文档质量时若对象是 PDF，可先用本技能提取文字与页面图片，再由人核版式；本技能不判断质量或真伪。

## 故障排除

| 现象 | 处理 |
| --- | --- |
| `ERROR 未找到 mineru-kit` | 按上面安装；确认 `%USERPROFILE%\.local\bin` 在 PATH 或设 `MINERU_KIT` |
| 输出目录非空被拒 | 换输出目录，或加 `--force`（会覆盖同名文件） |
| 首次解析很久 | 正在下载模型；等一次完成，后续同档位更快 |
| 扫描件文字乱/为空 | 用 `--ocr-mode ocr` 或更高档；看图核对难以识别的字 |
| 表格/公式识别不准 | 回看该页对应图片；重要数字标注为需人工确认 |
| 想离线/不上传 | 不要使用 `--remote`；本封装默认不传；MinerU 首次模型下载除外 |

## 参考资源

- [references/tool-selection.md](references/tool-selection.md)：选型结论、对比（MinerU / Docling / PyMuPDF）、许可与未决项；一手来源链接。
- [scripts/pdf_parse.py](scripts/pdf_parse.py)：本技能唯一执行入口（依赖外部 `mineru-kit`，不把模型或第三方代码放进仓库）。
- 完整调研账本：仓库 `research/pdf-parsing-20261225/`（report.md + 证据账本）。
