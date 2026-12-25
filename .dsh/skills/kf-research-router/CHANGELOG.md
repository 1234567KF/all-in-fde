# 变更记录

## [1.0.1] - 2026-12-25

### Changed

- §6 访问与合规增一条：一手来源是 PDF 时先调 `kf-pdf-reader`（本地 MinerU）解析为 Markdown + 结构化 JSON + 图片，引用带页码；解析不等于读懂，图片内容交能读图的模型或人核对。

## [1.0.0] - 2026-12-25

### Added

- 纳入 all-in-fde 仓库维护（随 giget 分发；全局技能目录改为指向本仓库的 junction）。
- 补齐本仓库旁注文件：META.json、PROVENANCE.md、CHANGELOG.md、LICENSE（MIT）。

### Changed

- 3 处本机绝对路径改为 $HOME 相对写法（backends.md 2 处、routing.md 1 处），使其跨机器可用。
