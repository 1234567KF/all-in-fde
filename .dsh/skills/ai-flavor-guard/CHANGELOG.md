# 变更记录

本文件只记录本仓库对该技能快照的改动，上游自身的变更不在此列。

## [0.5.3] - 2026-12-30

### Changed

- 二次上下文瘦身：`SKILL.md` 7,709→5,222 字符。关键红线去掉与 `checklists.md` / `lexicon.md` / 扫描器重复的长词例，保留硬规则入口与误伤边界；delivery 档压缩为加载指引与关键边界（细则在 `delivery-integrity.md`）；参考资源表改短列表。核心原则、四步工作流、命令/退出码、批注规则与全部按需参考未变。

## [0.5.2] - 2026-12-30

### Changed

- `SKILL.md` 增「规则维护」：新增/修改规则必须同时更新对应扫描器的正则/词表、正反例夹具与回归测试，只加长说明不收；语义项才留在自检清单。文字存留实验按 `token-budget` 的 `references/context-audit.md` 执行。

## [0.5.1] - 2026-12-30

### Changed

- 上下文优化：`SKILL.md` 从 17,243 字符降到 7,420 字符（约 −57%），改为路由卡：保留核心原则、四步工作流（命令与退出码）、关键红线、文档格式与批注、delivery 档摘要、参考资源加载表；完整 20 条硬性禁令、例外、改写方向、自检清单、与 all-in-md 的接口、与其他文风技能的关系下沉到 `references/checklists.md`（按需加载，约 5.0K 字符）。
- description 从 604 字符降到 219 字符，删去长词表与重复说明，保留“太像 AI / 太官方 / 太模板 / 豆包体 / 去 AI 味 / 别用黑话”等触发词；`META.json` description 同步缩短。
- 规则引用示例所在行加 `<!-- nocheck -->` 豁免；业务规则、脚本行为与回归夹具未变。
- `references/style.md`：规则/误伤示例段落补 `<!-- nocheck -->` 豁免；修复一处指向未随库分发的 all-in-md 资源的死链（改为说明文字，本技能不依赖外部文件）。

### Tests

- 无行为变化；delivery 37 PASS、surface 16 PASS 复跑通过；新 `SKILL.md` 与 `checklists.md` 扫描 PASS。

## [0.5.0] - 2026-12-28

**调研驱动：豆包体/中文 AI 口癖 + 多输出面去味**（依据 `research/doubao-style-20261228/`，16 来源 / 31 证据 / 8 论断，deep 核验通过）

### Added

- `references/doubao-style.md`：豆包体画像（极值排比“最直白、最清晰、最不绕弯…”；掰开揉碎/大白话；宝子我太懂你了；核心结论先放前面；主打一个；助手式收尾；对举/反衬、三段式、虚假范围、大词）；“口径”在统计/数据语境是正规术语；误伤清单与改写顺序。 <!-- nocheck -->
- `references/surfaces.md`：docx / HTML / 画面图像 / 视频 / 音频字幕 多输出面文本纪律与一致性的检查；各面写什么、不写什么、OCR/字幕/转写稿的边界。 <!-- nocheck -->
- `scripts/scan_surface.py`：从 docx（正文/表格/页眉页脚/脚注尾注，不读 comments.xml）、HTML（可见文本 + title/meta/alt/aria-label/placeholder/按钮 value，跳过 script/style/template/noscript/code/pre）、SRT/VTT/ASS 字幕提取可见文本并复用 scan_flavor；输出 surface/location、JSON/MD 报告、退出码 0/1/2。图像/视频画面先 OCR，音视频用字幕/转写稿（脚本不做 ASR/OCR）。 <!-- nocheck -->
- `tests/run_surface_regression.py` + `tests/fixtures/surface_case/`（sample.docx、page.html、clean.html、captions.srt、clean.vtt）：多面命中、页眉/属性命中、script/pre 不误报、统计口径/指标 100%/数值范围/代码不误伤。 <!-- nocheck -->

### Changed

- `scan_flavor.py`：新增 **AF-17 豆包体标志口癖**（掰开揉碎、我太懂你了、极值排比、核心结论先放前面、主打一个、助手式收尾…）——专业档命中即 gate 级 ERROR，personal/social/marketing/chat 降 WARN；G1/G2 扩充对举/反衬与极值排比模式（并非…而是、不仅仅是…而是、看似…实则、表面上…实际上、与其…不如、这意味着、上一秒…下一秒、最X最Y…）。 <!-- nocheck -->
- `scan_flavor.py`：A2 白名单保留“数据/统计/指标/计量/财务/核算等口径”；单段堆叠检查同样应用 A1/A2/D 白名单（修正常见误伤）；保留 100% 指标、数值区间波浪号、行内代码豁免。 <!-- nocheck -->
- SKILL.md：增「多输出面与豆包体口癖（2026-12 调研）」章节、硬性禁令第 20 条、工作流第 3 步多输出面入口与 AF-17 说明；description/metadata.version 0.5.0。 <!-- nocheck -->
- lexicon/style/contexts：补 AF-17 与口径边界、豆包体口癖、误伤清单。 <!-- nocheck -->
- 调研账本与报告在 `research/doubao-style-20261228/`（随库留档）。 <!-- nocheck -->

## [0.4.0] - 2026-12-25

依据《ai-flavor-guard 技能优化方案（基于兰花溯源复盘）》与《给刚开始用 AI 写文档的人：兰花溯源项目复盘与避坑手册》进一步优化。

### Added

- `references/delivery-integrity.md`：新增事实依据优先级 E0–E5、“资格与状态声明必须有同级证据”、DG-07 文体与时态一致、DG-08 状态/资质/环境声明、DG-09 汇总文档一致性、DG-10 人工假设登记（`assumptions.json`）；正文/批注边界硬规则；六步工作流；四块看板报告与证据等级/责任归属字段。 <!-- nocheck -->
- `references/author-guide.md`：作者向写前/写中/交付前检查清单、四种常见错位、占位/高亮处理方法、整改表只是线索、给 AI 的“事实编辑”提示词模板。 <!-- nocheck -->
- `scripts/audit_deliverable.py`：DG-01-08 黄色高亮与【待补】正文占位（Word 原生批注豁免，只读正文不读 comments.xml；`--allow-yellow` 仅草稿降需确认）；DG-06-01 容器/部署上下文中 `/home/...` 误报保留、`/Users/` 与 Windows 盘符仍报；DG-06-02 内网 IP 按文档聚合不回显值；Markdown 反引号仅报包住中文正文的成对/不成对，保留 `${...}`、`@Wps`、路径与参数默认值；§/第 X 节引用区分本文内部与可研/标准等外部依据（外部未核原文只记 notes）；DG-07 方案/报告时态候选用例；DG-08 资质/状态声明缺证据候选用例。 <!-- nocheck -->
- `scripts/check_consistency.py`：默认只做求和算术，不给 `--ledger` 不跨文档比较通用表头；`facts.json` 支持对象键（name/aliases/pattern/unit/range/authority/confirmed_version/confirmed_by）；与 `authority` 权威源不符 → 必须修，无 authority 的冲突仍为需确认；`--auto-discover` 仅输出“候选键，非结论”。 <!-- nocheck -->
- `scripts/scan_flavor.py`：领域短语白名单（系统名、持续 N 分钟、有效期、现行有效、全面移交等）与 A1 安全术语（缓存穿透/内网穿透）不按空转词计数；指标对象（通过率/准确率/覆盖率…）的 100% 不判绝对化；行内代码与数值区间的 ！～ 不判口吻；报告/JSON 输出 `<!-- nocheck -->` 豁免行数。
- 回归夹具与断言扩至新规则：高亮/【待补】与批注豁免、方案/报告时态、资质声明、容器路径与外部 §、指标 100%/区间/代码、默认无账本不比较、auto-discover 候选、authority 权威源等。 <!-- nocheck -->

### Changed

- SKILL.md delivery 档由六类扩为十类；证据等级、正文/批注硬规则、六步工作流与报告看板写入规则。
- 拿不稳的内容不再允许留在正文：正文禁止黄色高亮与【待补】；要问人的问题、待核实项写成 Word 批注（`{{批注: ...}}` → 原生批注），无证据不编造，删除或如实写边界。

## [0.3.1] - 2026-12-25

### Changed

- SKILL.md delivery 档红线增「遇到 PDF 先自动读（硬规则）」：交付包或本地资料里的 `.pdf`，先自动调用 `kf-pdf-reader` 解析成 Markdown + 结构化 JSON + 图片再读，无需用户点名；`audit_deliverable.py` 不直接解析 PDF，可对解析出的 `markdown.md` 跑 DG-01/02；版式、页码、签章与指纹仍人工看原件。
- `references/delivery-integrity.md` §5 同步该规则。

## [0.3.0] - 2026-12-25

**新增 delivery 档（交付物完整性审查），依据兰花项目 AI 痕迹整改复盘**：

### Added

- `references/delivery-integrity.md`：六类检查 DG-01 字面完整性 / DG-02 结构与引用 / DG-03 事实一致性 / DG-04 依据与口吻 / DG-05 证据真实性 / DG-06 控制与安全；严重度 阻断/必须修/需确认/可选润色/误报保留；判定边界、Stage0–5 改造、红线、报告要求。
- `references/evidence-triage.md`：整改分诊——A 字面可直改、B 需核实/人工不能代填、C 不应按 AI 味改写，附输出模板与常见误判。
- `scripts/audit_deliverable.py`：DG-01/02/04/06 确定性检查（md/txt/docx，标准库）；凭据类只报位置并遮蔽值。
- `scripts/check_consistency.py`：DG-03 跨文档事实对账（表格键值、账本键、明细求和）；区分「冲突待确认」与「已证实错误」。
- `tests/run_delivery_regression.py` + 脱敏 fixtures：正例命中、反例零误报、冲突待确认、求和错误必须修。
- SKILL.md 增「交付物完整性审查（delivery 档）」章节、工作流第 3 步补充、参考资源与 metadata.version。

### Changed

- 只查黑话/语气词不再被当作交付质量合格；语言层 AF-* 与交付缺陷 DG-* 分栏出结果，不互相抵消。
- 不擦除生成工具指纹、不伪造截图/签章、不代填生产参数与已完成结论；事实冲突只报需确认，不猜基准。

## [0.2.1] - 2026-12-25

### Added

- SKILL.md 增「文档格式与批注」一节：默认用标准文档格式（`kf-markdown-to-docx` 的 `标准文档模板.docx`，不自动编号）；用户给定模板、版式、规范或样例时严格遵循，不套默认模板。
- 给人类的反馈、提问、待确认项写成文档批注（Markdown 用 `{{批注: 内容}}`，由 `kf-markdown-to-docx` 转成 Word 原生批注）；批注写法像人写的旁注，不暴露 AI 身份，不写客套话和免责声明。
- 平实直叙要求写进该节：从事实、动作、数字、判断写起，不铺垫、不绕弯。

## [0.2.0] - 2026-12-11

同步自本机技能源目录（`all-in-md` 仓库，2026-12-10 版本），技能能力扩容，不是文件重排。

### Added

- 新增 `references/style.md`（12.6 KB）：管词汇之外的三层——口吻（语气与语法）、句式（对举、设问、三段式）、表达（冗余自述），判定顺序口吻 → 句式 → 表达。 <!-- nocheck -->
- SKILL.md 新增 `## 对话回复（chat 档）` 整节：对话怎么说话（先给结果不铺垫、不复述问题、问一件答一件、不评价自己更自然、收尾不写"希望有帮助"）。 <!-- nocheck -->
- 新增预算档 `chat`：对话回复按此档判，不再借用文档档。 <!-- nocheck -->
- 词表新增 **AF-G 级「口吻与句式」**：句尾语气词、感叹号与波浪号、称呼读者、口语强化、对举、强调句、设问、"总结一下"。 <!-- nocheck -->
- 核心原则从 5 条扩到 8 条，新增「四层同管」「说 A 是 A」「平实直叙」。 <!-- nocheck -->

### Changed

- `scripts/scan_flavor.py` 19.5 KB → 32.0 KB：扫描范围从词汇剂量扩到口吻语气、套路句式与冗余自述。
- `references/contexts.md` 6.0 → 9.3 KB：预算表增加 `chat` 档，补充口吻与句式的折算规则。
- `references/lexicon.md` 14.3 → 19.0 KB：补 AF-G 词库与替换对照。
- `references/examples.md` 10.1 → 15.1 KB：补口吻与句式的正反例。
- `SKILL.md` 14.4 → 21.7 KB、`AI味词汇规避规则.md` 12.3 → 18.9 KB。
- `META.json` 的 description 改为覆盖口吻与句式的新版表述，并记录同步时间与来源。

### 说明

- 旁注文件（`META.json` / `CHANGELOG.md` / `LICENSE` / `PROVENANCE.md`）为本仓库所有，同步时未覆盖。
- 0.1.1 的旧快照已备份，需要回退时取 `CHANGELOG` 记录的时间点提交。

## [0.1.1] - 2026-11-19

### Added

- 补 `LICENSE`（MIT，Copyright 2026 1234567KF），`META.json` 改为 `license: MIT`、`redistributable: true`。

## [0.1.0] - 2026-11-18

### Added

- 首次归档：从本机 ai-flavor-guard 技能目录（目录联接，指向原工作区的技能源目录）导入 6 个文件。
- 新增本仓库旁注文件 `META.json`、`PROVENANCE.md`、`CHANGELOG.md`。
