# 变更记录

本文件只记录本仓库对该技能快照的改动，上游自身的变更不在此列。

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

- 新增 `references/style.md`（12.6 KB）：管词汇之外的三层——口吻（语气与语法）、句式（对举、设问、三段式）、表达（冗余自述），判定顺序口吻 → 句式 → 表达。
- SKILL.md 新增 `## 对话回复（chat 档）` 整节：对话怎么说话（先给结果不铺垫、不复述问题、问一件答一件、不评价自己更自然、收尾不写"希望有帮助"）。
- 新增预算档 `chat`：对话回复按此档判，不再借用文档档。
- 词表新增 **AF-G 级「口吻与句式」**：句尾语气词、感叹号与波浪号、称呼读者、口语强化、对举、强调句、设问、"总结一下"。
- 核心原则从 5 条扩到 8 条，新增「四层同管」「说 A 是 A」「平实直叙」。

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
