# 变更记录

## [1.1.0] - 2027-01-02

### Added

- 内置 **AnySearch v4.0.0** 客户端（`vendor/anysearch/`，Node 零依赖，Apache-2.0，许可证与 SHA-256 随包保留）；不再依赖独立安装的 AnySearch 技能或 Python requests。`scripts/as.mjs` 作为唯一入口：读取本地密钥文件/环境变量（不打印密钥）、`--which` 自检、拦截会覆盖技能目录的 `update`（退出 2）。
- `references/anysearch.md`：v4 的 `--tag/--params/--zone/--language`、`batch_search` 每条独立成败与 `zone/language` 传法、`extract` 50,000 字符上限（JSON/Markdown 截断无提示）、17 域 39 tag 速查、匿名/免费/Pro 配额与 400/401/402/403/415/422/429/502 处理、安全与密钥纪律。
- `scripts/as.test.mjs`：14 项离线回归（哈希、离线 doc、禁 update、密钥不回显/匿名状态）+ 4 项 `ANYSEARCH_LIVE=1` 真实检索（能力目录、带 tag/zone/language 的搜索、混合 batch、extract）；实测 18 项通过，另手工验证 `finance.quote` 的 `--params type=stock,market=US,symbol=AAPL` 返回 AAPL 快照。

### Changed

- `SKILL.md`、`references/routing.md`、`references/backends.md`：命令统一改为内置 `scripts/as.mjs`，示例改用 `--tag/--params`（保留旧 `--domain/--sub_domain/--sdp` 兼容说明）；补 batch 传参规则、17 域清单、抽取上限、402/429 与降级条件，自检改为 `--which`。
- 根 `scripts/install.mjs`、`INSTALL.md`、`README.md`、`SKILLS.md`、`docs/所有技能实况台账表.md`：AnySearch 从可选外部依赖改为随技能内置，仅需 Node。

### Fixed

- 调研检索不再需要外部安装路径与环境变量手工注入；旧 v3 路径与技能目录 `update` 自覆盖风险移除。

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
