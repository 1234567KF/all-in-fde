# 变更记录

## [1.0.0] - 2026-12-25

### Added

- 纳入 all-in-fde 仓库维护（随 giget 分发；全局技能目录改为指向本仓库的 junction）。
- 补齐本仓库旁注文件：META.json、PROVENANCE.md、CHANGELOG.md、LICENSE（MIT）。

### Changed

- 仅保留清爽框架（SKILL.md / AGENTS.md / README.md），不含本机具体知识库数据；实际知识库数据放在使用项目自己的 `kb/` 目录，不入仓库。
- SKILL.md 补 `metadata.version` 并注明 all-in-md 未安装时跳过 Phase 4 联动、独立完成。
