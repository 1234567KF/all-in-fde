---
name: ai-flavor-guard
description: 按文体与语境控制中文 AI 味，并检查交付物与多输出面。生成/改写正式文档、对外文案、网页或对话时加载；用户说“太像 AI / 太官方 / 太模板 / 豆包体 / 去 AI 味 / 别用黑话”或要编写禁用词、文案审查清单也触发。先按档写，交付前跑 scan_flavor.py（md/txt）或 scan_surface.py（docx/HTML/字幕）；含黑话、对举排比、豆包体口癖（AF-17）与交付完整性检查，保留术语、数字和代码。
metadata:
  version: "0.5.3"
---

# AI Flavor Guard

## 核心原则

1. **先判语境再选档**：先答清谁在说、对谁说、什么体裁、什么平台与公开度（[contexts.md](references/contexts.md) 第 1、3 节）；答不全按最严合理档并注明假设，不默认“技术文档”放行。
2. **查剂量与结构，不查杀单词**：单个词在正确语境中正常；看密度、分布、搭配与句式重复。A1 纯黑话、A2 语境词、B 工程术语、C 公文套话、D 空转形容词、E 连接词、F 元话语、G 口吻句式分栏处理；词库见 [lexicon.md](references/lexicon.md)。
3. **保真第一**：不删事实、数字、引用、来源、限定条件和风险提示，不改原意；技术、法律、医疗术语不为去味牺牲准确性。
4. **不过度矫正**：不把正式文本口语化，不把专业文本改成大白话，不用口号或碎碎念代替论证。
5. **四层同管**：词汇、口吻（G1）、句式（G2/G3）、表达（冗余自述）一起控；只换词不改口气，读起来仍然像 AI。
6. **说 A 是 A，平实直叙**：从事实、动作、数字或判断写起；不先否定没人提出的说法，不靠反衬抬高，不用无数字支撑的程度词；一句只说一遍。
7. **只交付结果**：正文不汇报规则遵守、不罗列没做什么、不解释写作理由；用户没问就不展示分析过程、评分或自检结果。

## 工作流（四步）

1. **定档**：从预算表选档 ID：`personal`/`social`/`chat`/`marketing`/`report`/`bid`/`application`/`patent`/`standard`/`kb`/`tech`/`compliance`/`academic`/`official`/`translation`。对话回复选 `chat`，对话中谈稿件按稿件体裁；预算数值只在 [contexts.md](references/contexts.md) 第 3、3b 节维护。
2. **按预算写/改**：初稿就按预算写。正式文档先定陈述句口吻，不铺垫背景，不总结升华，不加助手腔；连接词能删就删；同一种对举/强调句式不重复；结尾收在动作、事实或朴素判断。完整禁令、例外与改写方向见 [checklists.md](references/checklists.md)。
3. **确定性扫描 + 语义自检**（可判定项必须跑脚本，不靠目测）：

   ```bash
   python <skill-dir>/scripts/scan_flavor.py <文本.md> --profile <档ID> --gate error \
     --report <报告.md> --json <findings.json>
   ```

   覆盖 AF-01…AF-17：分级千字密度、单段堆叠、连续四字格、空引用、结尾升华、元话语、连接词、口吻句式、重复套路、范围自辩、否定铺垫、夸张绝对化、铺垫补白、豆包体口癖。退出码 0 无 ERROR、1 有 ERROR、2 参数或文件错误；代码围栏内跳过，行内 `<!-- nocheck -->` 豁免全部规则（仅合法引用反例时用，并向用户说明）。

   - **非 Markdown 输出面**：用 `python scripts/scan_surface.py <文件或目录...> --profile <档ID> --gate error --report <报告.md> --json <结果.json>`。支持 `.docx`（正文、表格、页眉页脚、脚注尾注；**不读 comments.xml 批注**）、`.html/.htm`（可见文本 + title/meta description/og + alt/aria-label/placeholder/title + 按钮 value；跳过 script/style/template/noscript/code/pre）、`.srt/.vtt/.ass` 字幕与 `.md/.txt`。图像/画面文字先 OCR 为 `.txt`，音视频用字幕或转写稿再扫；脚本不做 OCR/ASR，不能把“没检查”写成通过。详见 [surfaces.md](references/surfaces.md)。
   - **正式交付文档包**（软件工程交付、验收、标准、申报）另加 delivery 档：`audit_deliverable.py` + `check_consistency.py`；语言层 AF 与交付缺陷 DG 分栏，不互相抵消。
   - 解释器：扫描器只用标准库；Windows 的 `python` 可能是应用商店占位程序（静默退出 49），改用 `python3.12` 或 `%USERPROFILE%\.qoder\skills\kf-markdown-to-docx\.venv\Scripts\python.exe`（或 `ALL_IN_MD_OFFICE_VENV` 指向的环境）。
4. **交付**：只给最终文本。用户要求诊断或评分时才展示检查摘要。超预算或触碰硬禁令，改产物本身，不靠说明解释。

## 关键红线

- 禁连续 ≥3 个四字格、无来源空引用（无出处则删）、结尾升华/口号、正确但无信息的平衡句、排比代替论证、抽象名词 + 抽象动词无具体指代。
- 禁元话语与自证清白：过程外显、规则汇报、罗列没做什么、降维助手腔、文档自述；只交结果，不解释写作理由。对话回复按 chat 档：先给结果，不寒暄、不假共情、不 emoji、不复述问题、不助手收尾。
- 正式档禁语气词、感叹号、波浪号、称呼读者、网络口语；禁设问自答与假互动（FAQ/引号内原话不算）；禁对举/强调套路，同一种全文 ≥3 次即超标。
- AF-14 否定铺垫、AF-15 无据夸张/绝对化、AF-16 背景铺垫/补白/同义重复、AF-17 豆包体标志口癖均为硬规则；专业档命中 gate ERROR（AF-17 在 personal/social/marketing/chat 降 WARN）。完整 20 条、例外与判定见 [checklists.md](references/checklists.md)、[lexicon.md](references/lexicon.md)。
- 误伤保留：引用原文、合同法规、规范、行业术语、品牌字段名、FAQ 问句、规范语气；数据/统计/指标等“口径”是正规术语；有对象与来源的实测指标值、数值区间、代码/公式/日志保留；破折号/感叹号不单独当判据；不为过检改数字、单位、限定条件；只查写法，不作作者身份或法律结论。

## 文档格式与批注

- 无特殊说明按标准格式交付：用 `kf-markdown-to-docx` 默认模板 `标准文档模板.docx`，不自动编号（仅明确要求才 `--numbered`）；给定模板、版式、规范或样例优先。
- 反馈、提问、待确认项写成 Word 批注（Markdown `{{批注: 内容}}`，由 kf-markdown-to-docx 转原生批注），不混入正文。批注平实、具体、可执行，用真实审阅人身份（环境变量 `DOCX_COMMENT_AUTHOR`，默认“审阅人”），不写暴露 AI 身份或助手客套话。
- 正文只留确定内容：不出现黄色高亮、【待补】、待定、TODO、孤立 `/` 或未替换模板字段。占位三种处理：据实填写；经明确授权的常规内部值标注内部目标；缺证据或未发生的删除或如实写边界，不编造。

## 交付物完整性审查（delivery 档）

软件工程交付、验收、标准、申报等正式文档包：语言扫描之外**先加载 [delivery-integrity.md](references/delivery-integrity.md)**，按其中的 E0–E5 证据等级、DG-01…DG-10 检查、六步流程与报告字段执行；对话、社媒、营销不加载。语言层 AF 与交付缺陷 DG 分栏，互不抵消。

- 正文只留确定内容：无黄色高亮、【待补】、待定、TODO、孤立 `/` 或未替换字段；拿不准的写批注 `{{批注: ...}}`（`audit_deliverable.py` 只读正文，不读 comments.xml）。
- E0 禁止编造；资质、状态、环境与“已完成”声明须至少有 E1/E2 同级证据；不把设计目标写成已完成，不加免责声明保留宣传；不改写权威数字。
- 不伪造签名/印章/截图/报告编号，不代填生产参数或缺失事实，不清洗元数据；合法实测指标值、代码/公式、专业术语、容器路径与外部引用按误报保留；安全发现遮蔽值。不把“像 AI 写的”当事实结论。
- 遇到需审查的 `.pdf` 先自动用 `kf-pdf-reader` 解析（本地 MinerU）；解析结果不等于原件，版式/页码/签章仍看原件。命令、严重度与报告格式以 delivery-integrity.md 为准；作者清单见 [author-guide.md](references/author-guide.md)；回归 `python tests/run_delivery_regression.py`。

## 规则维护

新增或修改规则时，必须同时更新对应扫描器的正则/词表、正反例夹具与回归测试（`tests/run_delivery_regression.py` 或 `tests/run_surface_regression.py`），并复跑 `scan_flavor.py`；只加长说明不收。语义项才留给审阅者。上下文预算与文字存留实验按 `token-budget` 的 `references/context-audit.md` 执行。

## 参考资源（按需加载，不要全读）

- 档位/密度/折算：[contexts.md](references/contexts.md)（唯一真相源）
- 词库与替换/误伤：[lexicon.md](references/lexicon.md)；口吻/句式/改写：[style.md](references/style.md)；正反例：[examples.md](references/examples.md)
- 豆包体与多输出面：[doubao-style.md](references/doubao-style.md)、[surfaces.md](references/surfaces.md)
- 完整 20 条禁令/例外/改写方向/自检/all-in-md 接口：[checklists.md](references/checklists.md)
- delivery 档：[delivery-integrity.md](references/delivery-integrity.md)、[evidence-triage.md](references/evidence-triage.md)、[author-guide.md](references/author-guide.md)
- 脚本/回归：[scan_flavor.py](scripts/scan_flavor.py)、[scan_surface.py](scripts/scan_surface.py)、[run_delivery_regression.py](tests/run_delivery_regression.py)、[run_surface_regression.py](tests/run_surface_regression.py)
- 可粘贴快照：[AI味词汇规避规则.md](AI味词汇规避规则.md)（数值以 contexts.md 为准）
