# 变更记录

## [1.0.6] - 2027-01-02

### Changed

- 双宿主适配（DSH / QoderCN）：全局技能目录与子代理/发布写法补 QoderCN（`~/.qoder-cn/skills/anysearch/...`、`Agent`、`present_visualization` 或文件路径）；检索与核验流程未变。

## [1.0.5] - 2026-12-30

### Changed

- `SKILL.md` 的 SCOPE 增「先对齐」：1–3 行复述研究问题/目标、已知约束、歧义或矛盾；列 5–10 个领域术语（用户原词、来源术语、同义词），术语拿不准先查一手来源或问内行；含糊且会改变结论时才按 §2 最多问 2 问。检索与核验流程未变。

## [1.0.4] - 2026-12-30

### Fixed

- 修复 `SKILL.md` frontmatter：description 改为 `>-` 折叠块，避免 `Triggers: ...` 中的英文冒号加空格被 YAML 当成映射分隔符，导致 frontmatter 解析失败、DSH 技能目录不再发现本技能。技能流程与参考资料未变。

## [1.0.3] - 2026-12-30

### Changed

- 上下文优化：description 从 422 字符降到 311 字符，保留调研、查新、事实核查、证据账本、AnySearch 纵向域与后端升级路径等关键信息；`META.json` 描述同步。正文与脚本未变。

## [1.0.2] - 2026-12-25

### Changed

- 把「PDF 来源自动解析」升为硬规则并写进三处：§3 路由表后的提示、§4 RETRIEVE（关键来源是 PDF 时下载并自动调 `kf-pdf-reader`，再按页引用）、§6 访问与合规（遇到 PDF 自动读，不用等用户点名；未装 CLI 才停下来说明）。强调解析 ≠ 读懂，重要图表看 `images/`。

## [1.0.1] - 2026-12-25

### Changed

- §6 访问与合规增一条：一手来源是 PDF 时先调 `kf-pdf-reader`（本地 MinerU）解析为 Markdown + 结构化 JSON + 图片，引用带页码；解析不等于读懂，图片内容交能读图的模型或人核对。

## [1.0.0] - 2026-12-25

### Added

- 纳入 all-in-fde 仓库维护（随 giget 分发；全局技能目录改为指向本仓库的 junction）。
- 补齐本仓库旁注文件：META.json、PROVENANCE.md、CHANGELOG.md、LICENSE（MIT）。

### Changed

- 3 处本机绝对路径改为 $HOME 相对写法（backends.md 2 处、routing.md 1 处），使其跨机器可用。
