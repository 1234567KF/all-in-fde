# 变更记录

本文件只记录本仓库对该技能快照的改动，上游自身的变更不在此列。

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
