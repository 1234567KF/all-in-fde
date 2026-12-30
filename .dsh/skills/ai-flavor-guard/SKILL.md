---
name: ai-flavor-guard
description: 按文体与语境控制中文 AI 味，并检查交付物与多输出面。生成/改写正式文档、对外文案、网页或对话时加载；用户说“太像 AI / 太官方 / 太模板 / 豆包体 / 去 AI 味 / 别用黑话”或要编写禁用词、文案审查清单也触发。先按档写，交付前跑 scan_flavor.py（md/txt）或 scan_surface.py（docx/HTML/字幕）；含黑话、对举排比、豆包体口癖（AF-17）与交付完整性检查，保留术语、数字和代码。
metadata:
  version: "0.5.2"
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

## 关键红线（完整 20 条见 [checklists.md](references/checklists.md)）

- 禁连续 ≥3 个四字格；禁抽象名词 + 抽象动词作谓语且后文无具体指代；禁结尾升华、口号、金句；禁无来源空引用（“数据显示 / 研究表明”须给来源或删）；禁正确但无信息的平衡句；不用排比代替论证。 <!-- nocheck -->
- 禁元话语与自我表演：规则汇报、自证清白（“没联网 / 没改别的文件”）、过程外显、原则说教、替用户定义需求、降维助手腔（“简单来说 / 说人话 / 希望有帮助”）、文档自述（“限于篇幅 / 本文不涉及”）。 <!-- nocheck -->
- 禁对举套路：`不是…而是…`、`更重要的是` 等；同一种句式全文 ≥3 次即判套路。正式档禁用语气词、感叹号、波浪号、称呼读者、网络口语；禁设问自答与假互动（FAQ 问句、引号内原话不算）。
- AF-14 禁止定铺垫（先否定读者没提出的说法再给正面判断）；AF-15 禁无据夸张与绝对化（绝不、百分之百、一步到位、万能、极致、史上最、遥遥领先、颠覆性）；AF-16 禁背景铺垫、破折号补白、同义重复。 <!-- nocheck -->
- **豆包体标志口癖（AF-17，硬规则）**：掰开揉碎、我太懂你了 / 太懂你这种感觉、极值排比（“最直白、最清晰、最不绕弯…”）、核心结论先放前面、主打一个、助手式收尾（“哪里没看懂随时说 / 我再直白简化一遍”）。专业档命中即 gate 级 ERROR，`personal`/`social`/`marketing`/`chat` 降 WARN，不按密度折算。G1/G2 另含“并非…而是…、不仅仅是…而是…、看似…实则…、表面上…实际上…、与其…不如…、这意味着…、上一秒…下一秒…”与极值排比模式（AF-11/AF-12）。 <!-- nocheck -->
- **对话回复（chat 档）**：先给结果或动作，需要时补一句理由；不寒暄、不假共情、不 emoji、不复述问题、不预告分点；问一件答一件，不确定只问一个具体问题；收尾停在结论或下一步，不写“希望有帮助 / 随时告诉我”。引号内原话、代码与报错原文不受语气规则约束。 <!-- nocheck -->
- **误伤保留**：引用原文、合同、法规、技术规范、医疗诊断、学术引文；品牌名、产品名、字段名；翻译任务源文术语；行业固定说法；FAQ 问句；规范语气“应 / 不应 / 宜”。数据、统计、指标、计量、财务、核算等“口径”是正规术语，保留且不按 A2 计数；`100% 通过率（58/58）`、`1.4%～4.1%`、最大值/最小值/平均值、代码、公式、日志保留；破折号、感叹号、省略号不单独当判据；不为过检改坏数字、单位、限定条件或责任主体。规则只检查写法，不作“AI 写的”法律或问责结论。

## 文档格式与批注

- 无特殊说明按标准格式交付：用 `kf-markdown-to-docx` 默认模板 `标准文档模板.docx`，不自动编号（仅明确要求才 `--numbered`）；给定模板、版式、规范或样例优先。
- 反馈、提问、待确认项写成 Word 批注（Markdown `{{批注: 内容}}`，由 kf-markdown-to-docx 转原生批注），不混入正文。批注平实、具体、可执行，用真实审阅人身份（环境变量 `DOCX_COMMENT_AUTHOR`，默认“审阅人”），不写“作为 AI / 希望有帮助”等。 <!-- nocheck -->
- 正文只留确定内容：不出现黄色高亮、【待补】、待定、TODO、孤立 `/` 或未替换模板字段。占位三种处理：据实填写；经明确授权的常规内部值标注内部目标；缺证据或未发生的删除或如实写边界，不编造。

## 交付物完整性审查（delivery 档）

软件工程交付、验收、标准、申报等正式文档包，在语言扫描外**加载 [delivery-integrity.md](references/delivery-integrity.md)**；对话、社媒、营销不加载。语言层 AF 与交付缺陷 DG 分两栏，互不抵消：词汇零 ERROR 不能放过空章、断链、假截图。

- **证据等级 E0–E5**：E0 禁止编造（无来源、模型记忆、猜测）；E1 合同与授权文件；E2 原始证据（测试原始记录、日志、源码、DDL、制品）；E3 正式批准设计（只能支持“设计为、计划采用”）；E4 可研、投标承诺、厂商说明（只作背景线索）；E5 草稿、聊天、模型整理（不能进正式正文）。资质与状态声明须有同级证据（至少 E1/E2）；不把设计目标写成已完成，不加免责声明保留宣传。
- **十类检查（DG-01…DG-10）**：字面完整性；结构与引用；事实一致性；依据与口吻；证据真实性；控制与安全；文体与时态一致；状态、资质与环境声明；汇总文档与被汇总文档一致；人工假设登记与边界。严重度用 阻断 / 必须修 / 需确认 / 可选润色 / 误报保留，不沿用 AF 字母。
- **核心判据**：方案写要求与证据项；报告结果列不填设计目标、估算或待补。无证据要素（报告编号、签发机构、日期、原始版本、原始记录）的资质、环境、上线、验收、生产实测声明 → 需确认，不写正文。汇总稿不得比权威文件更“先进 / 完整 / 确定”，删声明要同步清目录、引用残留。内部目标只有用户明确授权才写，记入 `assumptions.json` 并标“内部处置目标，对外以合同为准”；姓名、电话、印章、测试数据、合同金额、报告编号不得用常规值代填。
- **确定性脚本**：
  - `python scripts/audit_deliverable.py <文件或目录> --report <报告.md> --json <报告.json>`：DG-01/02/04/06/07/08（.md/.txt/.docx，标准库解析）；`--allow-yellow` 仅草稿，把黄色高亮/【待补】降为需确认。退出码 0 无阻断或必须修、1 有、2 参数或文件错。
  - `python scripts/check_consistency.py <文件或目录> [--ledger facts.json] [--auto-discover] --report ... --json ...`：DG-03；默认只做明细求和，跨文档对账必须给 `facts.json`（键、别名、pattern、单位、范围、authority、确认版本/人），`--auto-discover` 仅输出候选；权威源不符或求和错 → 必须修。
- **正文与批注边界**：正文只留确定内容；拿不准的写批注（`{{批注: ...}}`）。`audit_deliverable.py` 只读正文 `word/document.xml`，不读 comments.xml；占位按“据实填 / 授权内部值 / 删除或写边界”处理，不编造，不用补签或合成截图“消除待补”。
- **红线与分诊**：不把“像 AI 写的”当事实结论；`python-docx` 元数据只是线索，不清洗冒充人工；不补签名、印章、截图，不代填生产参数或“已完成”，不编造缺失事实。真值未定只报需确认，由单一来源责任人按事实账本裁决；带 `authority` 的与权威源不符 → 必须修。合法 `${...}`、`@Wps`、`～`、`if (!...)`、有对象与来源的实测通过率（100%）、领域短语、容器路径、外部可研引用 → 误报保留，不改内容。安全类发现只报位置并遮蔽值，不回显口令或令牌；扫描报告不当整改表批量改写。整改表按 [evidence-triage.md](references/evidence-triage.md) 分诊 **A 字面可直改 / B 需核实或人工办理 / C 不按 AI 味改写**。遇到需审查的 `.pdf` 先自动用 `kf-pdf-reader` 解析（本地 MinerU），不等待点名；解析结果不等于原件，版式、页码、签章与渲染指纹仍看原件。
- **流程与报告**：① 定体裁范围（合同名、项目名、交付范围分开）→ ② 建事实账本与声明清单（无证据的资质、状态不写）→ ③ 先查再改（语言、结构、对账并行，A/B/C 分诊）→ ④ 拟改并标注依赖（B 类写“需谁提供什么”，授权内部值入 assumptions）→ ⑤ 语义复核（不删限定条件，不把未交报告改成已完成）→ ⑥ 渲染、对齐、归档（用实际 Word/LibreOffice 更新目录页码；散件与压缩包同版并记 SHA-256）。报告顶部四块看板分开：语言层 AF、字面结构 DG、事实一致 DG、证据与资质；不给总分，结论用“可提交 / 有阻断裂项 / 事实待确认”；每条发现附证据等级 E1–E5、责任归属与状态。完整判据在 delivery-integrity.md；作者向清单见 [author-guide.md](references/author-guide.md)；回归 `python tests/run_delivery_regression.py`。

## 规则维护

新增或修改规则时，必须同时更新对应扫描器的正则/词表、正反例夹具与回归测试（`tests/run_delivery_regression.py` 或 `tests/run_surface_regression.py`），并复跑 `scan_flavor.py` 自检；只加长说明不收。规则文字必须有明确执行载体（脚本/测试）；无法机械化的语义项才留在自检清单，交给审阅者逐项判断。上下文预算与文字存留实验按 `token-budget` 的 `references/context-audit.md` 执行；硬禁令、事实/数字边界与合规要求不参与删减实验。

## 参考资源（按需加载，不要全读）

| 需要什么 | 加载 |
|---|---|
| 档位判定、密度预算、折算规则 | [contexts.md](references/contexts.md)（预算唯一真相源；§3/3b/4；§6 含 all-in-md 档位映射） |
| 完整词库、A1/A2 与 B–G 分级、替换对照、误伤 | [lexicon.md](references/lexicon.md) |
| 口吻、句式、语义判定、豆包体画像、改写对照 | [style.md](references/style.md) |
| 正反例、过度矫正、元话语泄漏 | [examples.md](references/examples.md) |
| 豆包体口癖与“口径”分语境（2026-12 调研） | [doubao-style.md](references/doubao-style.md)（16 来源 / 31 证据；核心论断 ≥3 独立来源） |
| 多输出面（docx/HTML/画面图像/视频/音频字幕）写法与边界 | [surfaces.md](references/surfaces.md) |
| 完整硬性禁令 20 条、例外、改写方向、自检清单、all-in-md 接口、其他文风技能关系 | [checklists.md](references/checklists.md) |
| 交付物完整性审查细则、整改分诊、作者清单与提示词 | [delivery-integrity.md](references/delivery-integrity.md)、[evidence-triage.md](references/evidence-triage.md)、[author-guide.md](references/author-guide.md) |
| 扫描与回归 | [scan_flavor.py](scripts/scan_flavor.py)、[scan_surface.py](scripts/scan_surface.py)、[run_delivery_regression.py](tests/run_delivery_regression.py)、[run_surface_regression.py](tests/run_surface_regression.py) |
| 可整份粘贴为系统提示的派生快照 | [AI味词汇规避规则.md](AI味词汇规避规则.md)（数值以 contexts.md 为准） |
