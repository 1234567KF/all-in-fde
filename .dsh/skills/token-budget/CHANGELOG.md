# 变更记录

## [0.5.2] - 2027-01-02

### Changed

- `scripts/context-audit.mjs` 支持技能在 `META.json` 用 `contextBudget.skillChars` + `reason` 显式覆盖自身 SKILL.md 预算（上游整份迁入技能用），新增回归；`references/context-audit.md` 同步。
- `scripts/lib/common.mjs` 最近会话上下文压力按 `hostHomes()` 候选读取（QoderCN 与 DSH 双宿主）；`scripts/package.mjs` 安装说明改为双宿主路径。

## [0.5.1] - 2027-01-02

### Changed

- 双宿主适配（DSH / QoderCN）：新增 `scripts/lib/host.mjs`（按 `FDE_HOST` → `QODER_HOME`/`QODER_CONFIG_DIR` → 默认 DSH 判定）；`stat.mjs` 在 QoderCN 宿主默认输出 `<工作空间>/.fde-tmp/dsh-cost/dashboard.html`（新增 `--out`），DSH 保持 `.dsh/dsh-cost`；`lib/dsh-cost.mjs` 与 `scripts/install.mjs` 按宿主解析 `~/.qoder-cn` 与 `~/.dsh`；`present` 措辞补 QoderCN 的 `present_visualization` 或文件路径。

## [0.5.0] - 2026-12-30

### Added

- 并入上下文审计与规则存留能力（用户确认方案）：新增 `references/context-audit.md`，写明六条工作原则、盘点分类、代码化、A/B/C 盲法消融、预注册门槛与边界——硬门禁、安全、合规、权限、不可逆与操作护栏不参与删减或放权。
- 新增 `scripts/context-audit.mjs`：盘点常驻根指令、技能 description、SKILL.md、按需 references 与 docs；默认预算 description ≤400、SKILL.md ≤10,000、根指令 ≤6,000 字符；`--check` 违例退出 1，支持 `--json` / `--out`；只测量，不决定删留。
- 新增 `scripts/context-audit.test.mjs`：覆盖折叠 description 解析、预算/违规、CLI 退出码。

### Changed

- `SKILL.md`：动作表增 `audit`，新增「上下文审计 / 规则大扫除（按需）」章节与触发；description 增上下文审计/盲法消融触发；README 同步脚本表与目录。

## [0.4.3] - 2026-11-23

### Fixed

- **预算模式报「token-budget 未安装」**：全局技能目录 `~/.dsh/skills/` 缺 token-budget 联接（只有 all-in-fde 有），已补建 junction 指向仓库技能目录；doctor/plan 经全局路径实测退出 0。
- **fde-budget 预设路径写法**（随 `@local/dsh-fde-presets` v0.2.1）：persona 里 `node ~/.dsh/...` 改为 `node "$HOME/.dsh/..."`——PowerShell 不给原生命令展开字面 `~`，照抄必失败；`$HOME` 在 PowerShell/bash 都展开。新增回退链：全局路径 → 工作区 `.dsh/skills/token-budget` → 技能 Base directory。
- SKILL.md「脱离 all-in-fde 使用」路径注意事项同步更新。

## [0.4.2] - 2026-11-20

### Changed

- `pricing.json` 联网核实官方定价（2026-11-20）：DeepSeek、MiniMax M3/M3.1、GLM-5.2、Qwen 3.8/3.6 按官方页面校准；新增 `_sources` 记录来源 URL 与抓取日期。
- MiniMax-M2.7 / M2.7-highspeed：官方定价页已不列出该模型，改为按聚合站美元价折人民币，仍标 `_needVerify`。
- Qwen 套餐三个模型与 `glm-5.2` 改用官方原价（USD）作基准，套餐实收价仍需登录控制台核对；`_todo` 写明剩余项。

## [0.4.1] - 2026-11-20

### Fixed

- `scripts/install.mjs`：技能已经位于 `.dsh/skills` 时（`giget` 下载即用的形态），dry-run 会把联接目标算成嵌套的 `.dsh/.dsh/skills/token-budget`。改为识别「已就位」，dry-run 直接打印技能位置，`--remove` 也不会误删运行时目录。

## [0.4.0] - 2026-11-20

### Added

- **`fde-budget` 预设**（随 `@local/dsh-fde-presets` v0.2.0 安装）：脱离 all-in-fde 的通用会话也能触发省流纪律——非平凡任务开工跑 plan、派子代理先出 brief、长日志先 squeeze、问计费直接出 stat。选「FDE 预算」预设即可。
- SKILL.md 新增「脱离 all-in-fde 使用」一节，说明两种独立用法与路径注意事项。

### Changed

- pricing.json 补全 qwen-token-plan-individual（qwen3.8-flash/max、glm-5.2、qwen3.6-flash、deepseek-v4-pro-0813）与 minimax-cn M2.7/highspeed；unknown 从 27.7% 降到 0%。占位单价标 `_needVerify` 待核实。
- classifyTask：「做/建 + 系统/平台/模块」判为 code，修复 IT 需求误判 doc。
- plan 输出新增 `suggestDefer` 字段（高峰时提示可推迟，不自动建定时任务）。

## [0.3.0] - 2026-11-19

### Added

- `scripts/stat.mjs`：按当前工作空间生成 `.dsh/dsh-cost/dashboard.html`；其他工作空间默认统计该空间全部历史，当前空间若有计费起点则按起点。
- `stat` 动作：用户只说“统计 / 看计费 / 看板”时直接出当前工作空间看板，不需要每次让模型写 Markdown。
- `vendor/dsh-cost` 同步到带 `dashboard`、`turns`、`scope` 的版本。

### Changed

- 技能描述加入“统计 / 看计费 / 看板”触发词。
- 与已存在的 `all-in-fde` 入口对接：开工 `plan`，收尾/统计 `stat`。

## [0.2.0] - 2026-11-18

### Added

- `dsh-cost` 依赖绑定：`scripts/lib/dsh-cost.mjs` 按 `DSH_COST_HOME` → `~/.dsh/dsh-cost` → `vendor/dsh-cost` → `tools/dsh-cost` 解析。
- `scripts/install.mjs`：安装 dsh-cost 到用户目录、迁移账本/报表、挂载技能；支持 `--home`、`--dry-run`、`--remove`。
- `scripts/package.mjs`：生成包含 `vendor/dsh-cost` 的免克隆安装包。
- `vendor/dsh-cost/`：技能自带 dsh-cost 代码副本，`sync-vendor.mjs` 从 `tools/dsh-cost` 同步。
- `scripts/doctor.mjs`：检查依赖路径、账本、epoch、summary。
- `plan`/`verify`/`squeeze` 改用统一的依赖解析，不再写死 `tools/dsh-cost`。

### Changed

- `dsh-cost` 默认数据仍在代码目录旁；安装到 `~/.dsh/dsh-cost` 后自动使用该目录下的 `data/`、`reports/`。
- 版本 0.2.0。

## [0.1.0] - 2026-11-18

### Added

- 新增 `token-budget` 技能：`plan`、`brief`、`squeeze`、`verify` 四个动作。
- 新增决策表与压缩矩阵：`references/policy.md`。
- 新增四类 playbook：长文、代码、PPT、调研。
- 新增无依赖 Node 脚本与自检 `scripts/selftest.mjs`。
- 压缩只允许日志/JSON，原文落盘可 `retrieve`；拒绝代码/文档/交付物。
- A/B 验证复用 `tools/dsh-cost`，不重复实现计费。

### Notes

- 初始版本不接入 DSH 插件，不做自动 hook；通过技能触发和脚本显式调用。
- 峰谷判断依赖 `tools/dsh-cost/pricing.json`；缺失时降级为“未知”。
- `all-in-fde` 入口尚不存在；以后有时，在入口第一步加载本技能并执行 `plan`。
