# 变更记录

本文件记录技能库本身的变更：目录规范、脚本、归档动作。单个技能的变更记录在 `skills/<name>/CHANGELOG.md`。

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循语义化版本。

## [Unreleased]

### Fixed

- `all-in-fde` **0.15.2**：`scripts/e7-fresh-copy.mjs` 改为逐项递归复制，修 Node 26 Windows 下带 `filter` 的 `fs.cpSync` 直接崩溃退出 127；跳过规则与符号链接处理不变。
- `scripts/install.mjs` 技能数按 `.dsh/skills` 动态统计（不再写死 9）；QoderCN 宿主自动运行 `qoder-cn-link.mjs` 与 `qoder-cn-agents.mjs`（`--check` 只读核验）。`scripts/qoder-cn-link.mjs` 新增 `--host auto`。
- `scripts/check-public-artifacts.mjs` 敏感词表按当前宿主与另一宿主候选读取（`~/.qoder-cn` / `~/.dsh` 下的 `all-in-fde/sensitive-patterns.json`）。
- 脱敏仓库内本机绝对路径（`ai-flavor-guard/PROVENANCE.md`、`sunshower-harbor/references/production.md`、`research/poteto-prompt-20261230/report.md`）。
- `hypit` 在 `META.json` 声明 `contextBudget.skillChars` 覆盖单技能 SKILL.md 预算，修复 `check-context-budget` 因上游英文原版 SKILL.md 超限失败。

### Added

- `hypit-minimax` **0.2.0**：去掉对 DSH `@local/minimax-image` 插件与 `generate_image` 工具的硬依赖，随技能打包零 npm 依赖的 Node 18.3+ 单文件客户端 `scripts/minimax-image.mjs`，直接调用 MiniMax 图像 API（默认 `MiniMax-H3-Image`）；带本地 mock 回归 `scripts/minimax-image.test.mjs`。`hypit`、`hypit-minimax`、`sunshower-harbor` 已迁入仓库 `.dsh/skills/` 并在全局 DSH 目录建立 Junction，工作区旧副本已移除；仓库现有 12 个随包技能。
- `pptx-crimson-formal` **1.3.0**：用户原创技能从 all-in-md 技能目录迁入本仓库（源目录未改）。导入 1.3.0 全量 10 个文件（含 Style F Luminous Clean Tech、`assets/luminous-pptx.cjs`、`examples/luminous-demo.cjs`），并补齐 `META.json`、`PROVENANCE.md`、`CHANGELOG.md`、`LICENSE`（MIT）；全局 junction 改指本仓库副本。为符合本仓库 `description ≤400` 预算，仅将 frontmatter `description` 从 1,284 字符压缩到 382 字符，六套风格名与主要触发词保留；正文与其余文件未改。SKILLS.md、README、NOTICE、台账表同步为 9 个随仓库技能。
- `token-budget` **0.5.0**：并入上下文审计与规则存留能力——`scripts/context-audit.mjs`（常驻根指令/description/SKILL.md/references/docs 盘点，默认预算 description ≤400、SKILL.md ≤10,000、AGENTS/CLAUDE ≤6,000；`--check` 违例退出 1）、`references/context-audit.md`（六条工作原则、逐项分类、代码化、A/B/C 盲法消融、预注册门槛与不可删边界）、`scripts/context-audit.test.mjs`；根入口 `scripts/check-context-budget.mjs`。
- `kf-kb-envoy` **1.2.0**：9 项 lint 中 6 项可机械判定的检查落成 `scripts/lint_kb.mjs`（死链、孤立页、缺失来源、缺失概念、index 同步、格式；冲突/过期/低置信度仍为人工提醒）；带 `scripts/lint_kb.test.mjs`。
- `scripts/check-skills.mjs`：frontmatter 严格校验新增「顶层 plain scalar 含英文冒号+空格」拦截，复现 2026-12-30 `kf-research-router` 因 `Triggers: ...` 被 YAML 拒绝加载的事故。
- **AI 安装分发**：根 `INSTALL.md` 重写为给 AI 执行的安装手册（前置工具、克隆、安装器、预设注册、验证、可选能力、更新/卸载、故障排查）；新增根 `scripts/install.mjs`（检查 Node/Bun/Python/Git，跑 `scripts/bootstrap.mjs`、安装 dsh-cost、跑 doctor/check-skills/check-links/check-context-budget；支持 `--check`、`--force`、`--no-dsh-cost`、`--help`）。README、AGENTS.md、`docs/all-in-fde-使用流程.md` 改为引导 AI 先读 INSTALL.md；`npx giget` 不再作为主分发方式。
- `kf-research-router` **1.1.0**：AnySearch 客户端 **v4.0.0** 直接内置在技能的 `vendor/anysearch/`（Node 零依赖，Apache-2.0，上游归档与 CLI SHA-256 记入 `VENDOR.json` 并随包保留许可），不再依赖独立 AnySearch 技能、全局安装或 Python requests。入口 `scripts/as.mjs` 负责本地密钥读取（不打印值）并禁用会覆盖技能目录的 `update`。新增 `references/anysearch.md`（17 域 39 个纵向 tag、`--tag/--params/--zone/--language`、batch 每项独立成败、extract 50,000 字符上限、匿名 20 次/天与免费 key 1000 次/天、400/401/402/403/415/422/429/502 处理）；`routing.md`、`backends.md`、`SKILL.md` 同步。`scripts/as.test.mjs` 14 项离线 + 4 项 live 全过（`ANYSEARCH_LIVE=1`），另手工验证 `finance.quote` 参数检索；密钥文件 `.local/anysearch.env` 仅本地、不入库。安装器改为报告内置版本并将内置客户端列为仓库完整性检查项；README、INSTALL、SKILLS、台账同步。

- `docs/all-in-fde-使用流程.md`：给人看的全流程使用说明（需求 → 设计评审 → 分工 → 执行 → 测试 → 人工核验 → 反馈修改）。含三个阶段动作（拍板 / 走查 / 封卡）、用 `.fde/` 文件判断停在哪、六道门里哪几关要人签字、反馈的三条通道（实现 bug / 对齐性回写 / 决策变更）、全程对照表与时间预算。
- README 与 AGENTS.md 各加一条指向该文档：人问流程怎么走，AI 指过去而不是凭印象复述。
- 明确 `ai-flavor-guard` 的触发时机：不在开工时加载，在文档成形、准备定稿时触发。README 新增「文档定稿与去味」一节，AGENTS.md 补同名小节，写清三种算定稿的情形、`scan_flavor.py --profile tech` 的跑法与「退出 0 才交付」。

### Removed

- `.dsh/skills/ai-flavor-guard.rar` 移出仓库：技能本体已在 `.dsh/skills/ai-flavor-guard/`，归档与目录逐文件相同，留在版本库里是第二份真相。`.gitignore` 同时加一条兜底，`.dsh/skills/` 下的 `.rar`/`.zip`/`.7z` 一律不入库，避免同类归档再被手滑加进来。

### Changed

- `INSTALL.md` 重写为唯一 AI 安装入口：先判宿主（QoderCN / DSH）再分支安装，QoderCN 自动链接 12 个技能并写入三个 FDE 自定义 Agent，DSH 注册预设包；技能数、验证期望与目录说明同步为 12 个。README、AGENTS.md、`docs/qoder-cn-使用流程.md` 同步。
- `token-budget` **0.5.2**：`context-audit.mjs` 支持技能 `META.json` 的 `contextBudget.skillChars` 覆盖单技能预算并带回归；`common.mjs` 会话压力按双宿主候选读取；`package.mjs` 安装说明改为双宿主路径。`scripts/lib/host.mjs` 双宿主判定（`FDE_HOST` 优先，其次 `QODER_HOME` / `QODER_CONFIG_DIR` / `QODER_PRODUCT_ID=qoder-cn`），技能链接默认 QoderCN、可 `--host auto|dsh|both`，并支持 QoderCN 自定义 Agent。
- **核心工作原则并入框架**（用户确认）：AGENTS.md 写入六条原则与底线；`all-in-fde` **0.15.0** 加入对齐卡（目标/问题/约束/歧义 + 每轮 3–5 条带推荐答案的决策问题）、领域术语核对、结果约束工单（目标/约束/验收证据/交付路径，不写死实现步骤）、brief 与术语表要求；硬门禁、契约、权限、安全、合规、不可逆与证据规则保持固定。
- 配套技能同步：`kf-research-router` **1.0.5**（SCOPE 复述问题/约束/歧义与 5–10 个领域术语）、`ai-flavor-guard` **0.5.3**（新增规则须带扫描器规则/正反例/回归；SKILL 二次瘦身 7,709→5,222 字符）、`kf-markdown-to-docx` **1.0.3**（交付前保留退出码/日志与实际成品检查）；README、`docs/all-in-fde-使用流程.md`（v0.15.0）、SKILLS.md、skills.json 已对齐。
- `docs/所有技能实况台账表.md` 更新为 2026-12-30 现状：8 个技能、当前版本/文件数、all-in-fde 真实加载关系、安装观测与维护检查命令；旧 2026-11-18 快照中“all-in-fde 不存在/0 绑定”等过期结论已移除。
- `AGENTS.md` 压缩重复的省流/去味/PDF 细节并入工作方式与预算纪律；保留既有未提交的文档指向与移除 graphify 例外改动。
- `docs/all-in-fde-使用流程.md` 按 all-in-fde **v0.14.1** 重写。新增第 0 节分清 DSH 运行壳与项目验收 harness；新增第 2 节 DSH 侧准备（预设注册、起项目必须选 FDE 主控、会话内不能换预设）；新增第 10 节独立验收 harness（lane、`--seal` 冻结、`harness-check` 只是静态检查、旁路隔离、交付后维护、旧项目补装）；同步 E2.6 能力矩阵、S16 反向操作、壳/体分层、E6-11 串跑、场景注册表硬契约、detached 验收服务、配套技能自动加载。七道门、46 项检查。
- README 与 AGENTS.md 的指向改为新章节号（全程表第 14 节、七道门第 15 节、harness 第 10 节）。

## [0.9.1] - 2026-11-23

### Changed

- `all-in-fde` 0.7.2：提案卡的「预估工作量」改为报价参考口径（1 人天 ≈ 10 个简单 CRUD 模块或 3 个复杂模块，向上取整到 0.5 天），明确 AI 实现不按人天估时排期；修复 `understand.md` 指向不存在的 `gen-proposal-card.mjs` 的悬空引用。
- `token-budget` 0.4.3：修预算模式报「未安装」——全局 `~/.dsh/skills` 缺 token-budget 联接；`fde-budget` 预设（presets 0.2.1）把 `node ~/.dsh/...` 改为 `node "$HOME/.dsh/..."`（PowerShell 不展开字面 `~`），并加全局 → 工作区 → 技能目录的回退链。
- README 技能表版本对齐。

## [0.9.0] - 2026-11-21

### Added

- `all-in-fde` 0.7.1：E2.5 封版门纳入脚本执法（识别 `E2.5-*.json` 与 5 个 item，PASS 必须带封版人签名，脚本不许自封）；「人的三处」改写为「人的三类触点」，与 12 步流水线对齐；新增 `assets/prd-template.md` PRD 结构模板（519 行，含单文件与分卷两种落点）。
- `docs/dsh-minimax-motionharness-安装教程.md`：DSH + MiniMax 图像插件 + MotionHarness 的安装教程（人操作版 + AI 代理版）。

### Changed

- checklist 标题「四道阻断门」改为「五道阻断门」，检查项 31 → 36。

### Removed

- 删掉 `.fde/prd-template.md`：与技能资产里的同名文件重复，且是旧版（少一处章节映射修正）。`.fde/` 是项目正式产物目录，不该在技能库里留副本。
- 6 张 `images/minimax-*.jpg` 是生成测试图、没有任何文档引用，移到 `.tmp/generated-images/`（不进版本库）。

## [0.8.2] - 2026-11-20

### Changed

- `token-budget` 0.4.2：`pricing.json` 联网核实（DeepSeek / MiniMax M3 / GLM-5.2 / Qwen 3.8·3.6 官方页），新增 `_sources` 记录来源 URL 与抓取日期；Qwen 套餐与 `glm-5.2` 改用官方原价（USD）基准；MiniMax-M2.7 官方页已下架，改按聚合站折算并保留 `_needVerify`。

## [0.8.1] - 2026-11-20

### Fixed

- `token-budget` 0.4.1：`scripts/install.mjs` 在技能已位于 `.dsh/skills` 时，dry-run 会算出嵌套的 `.dsh/.dsh/skills/...` 联接路径。改为识别「已就位」，dry-run 只打印技能位置，`--remove` 不误删运行时目录。

## [0.8.0] - 2026-11-20

### Added

- `all-in-fde` 0.7.0：PRD 分卷模式规范化（7 个横切卷 + 端×域纵切卷、SSOT 声明、HOLD 编号），spec 阶段 C 固定三份专题 `data-model.md` / `api-map.md` / `glossary.md`，新增 `assets/prd-split-manifest.md` 模板。
- `token-budget` 0.4.0：新增 `fde-budget` 预设（`@local/dsh-fde-presets` 0.2.0），脱离 all-in-fde 的会话也能用省流纪律；pricing 补全 qwen 与 minimax 单价，unknown 占比从 27.7% 降到 0%。
- `AGENTS.md` 新增「省流与计费」一节：开工 plan、派子代理先 brief、长日志先 squeeze、统计直接出看板，跨工作区生效。

### Changed

- `verify-evidence.mjs` 等门禁脚本随流程调整；`vendor/dsh-cost` 同步到最新（含 dashboard、turns、scope）。

## [0.7.0] - 2026-11-20

### Added

- `.dsh/starter/liquid-glass-starter` 入库：Bun + Hono + Drizzle + React 的本地脚手架底座，411 个文件，内网依赖已净化（公开镜像、占位符、目录改名），起项目不 clone、不联网。
- `AGENTS.md`：工作区说明——先 `node scripts/bootstrap.mjs` 装依赖并跑 `bun run check`，绿了再开工；三个预设与改动边界也写在这里。
- `all-in-fde` 0.6.0：12 步流水线 + 六个人审触点，新增 `references/understand.md`（理解卡 / 提案卡两阶段）与 `scripts/gen-understand-card.mjs`，spec 重写为 A/B/C/D 四阶段。
- `token-budget` 0.3.0：新增 `stat` 动作与 `scripts/stat.mjs`，按当前工作空间出 `.dsh/dsh-cost/dashboard.html`。

### Changed

- `scripts/check-public-artifacts.mjs` 与相关脚本脱敏：门禁脚本不再带内部地址与本地路径。
- `scripts/project-scaffolder` 挪到 `tools/scaffolder`，避免与 `.dsh/skills` 概念嵌套。
- README 补「起一个项目」一节与脚手架目录；技能清单版本更新到 all-in-fde 0.6.0、token-budget 0.3.0。

### Notes

- `.gitignore` 增加 `/.fde-tmp/`：技能在任意工作区会用它，这里也兜一层。

## [0.6.1] - 2026-11-19

### Removed

- `dashi-ppt` 从全部 git 历史中删除（`git filter-repo --invert-paths`）。它没有许可证，不应继续存在于公开仓库的任何版本里。

### Notes

- 历史重写导致**所有提交哈希与标签改写**。已有 clone 必须重新 clone，不能 `git pull`。
- 本机仓库从 57.5 MiB 降到 36.3 MiB；`dashi-ppt` 仍留档在 `archive/skills/`，不进版本库。
- GitHub 的缓存与已有 fork 可能仍留有旧对象，彻底清除需联系 GitHub Support。

## [0.6.0] - 2026-11-19

### Added

- `ai-flavor-guard` 补 MIT 许可证（0.1.1），`META.json` 改为 `license: MIT`、`redistributable: true`。5 个随包技能现在都有明确许可证，公开分发不再有阻塞项。

### Changed

- `NOTICE.md` 移除「需要处理的一项」，随包技能表补齐许可证与版本。
- 归档 `all-in-fde` 0.2.1：新增 `scripts/ensure-tmp.mjs`（`.fde-tmp/` 写入本机 exclude）、`scripts/clean-tmp.mjs`，四份 reference 补临时产物落点。

## [0.5.0] - 2026-11-19

### Changed

- 四个 PPT 类技能移出分发：`dashi-ppt`、`guizang-ppt`、`html-ppt`、`ppt-master` 从 `.dsh/skills/` 移除，本机留档在 `archive/skills/`（不进版本库）。四者合计约 170 MB，是 `giget` 下载失败的主因。
- 随仓库分发的技能变为 5 个：`all-in-fde`、`ai-flavor-guard`、`token-budget`、`ponytail`、`rea-video`，整包不到 1 MB。
- 移出技能的元数据保留在 `docs/skills/<name>.json`；完整来源说明可用 `git show v0.4.0:.dsh/skills/<name>/PROVENANCE.md` 取回。
- `INSTALL.md` 的全局安装与单技能命令改用 `.dsh/skills` 子路径。

### Notes

- 实测 `npx giget@latest gh:1234567KF/all-in-fde` 在 58 MB 的包上反复报 `zlib: unexpected end of file`，换 token、清 npx 缓存都复现；瘦身后下载恢复正常。

## [0.4.0] - 2026-11-19

### Changed

- 仓库根改成 DSH 工作区：技能从 `skills/` 迁到 `.dsh/skills/`，预设从 `bundles/` 迁到 `.dsh/bundles/`。`npx giget@latest gh:1234567KF/all-in-fde "<项目路径>"` 下载完即得到可直接加载的 `.dsh`，不再有源码副本与运行时副本两份。
- 索引文件移到仓库根：`skills/skills.json` → `skills.json`，`skills/README.md` → `SKILLS.md`。
- 校验脚本与文档同步改用 `.dsh/skills` 路径；`.gitattributes` 的 vendored 标记跟着改。

### Removed

- 删除 `scripts/sync-runtime.mjs`、`.githooks/post-commit`、`docs/runtime-sync.md`：两份副本合并成一份后，同步与钩子没有存在意义。

## [0.3.0] - 2026-11-19

### Added

- 入口技能 `all-in-fde` 0.1.0：七份 reference、三个脚本（E0 自检 / 票据检查 / 证据校验）、需求采集表模板、评测集。
- 技能 `ponytail` 5.3.3、`rea-video` 0.1.0。
- `bundles/fde-presets`：`fde-lead` / `fde-worker` / `fde-qa` 三个 DSH 子代理预设。
- [INSTALL.md](INSTALL.md)：用 `giget` 只取 `skills/` 子目录，一条命令落到项目级或全局 `.dsh/skills`，含更新、卸载与验证。
- `scripts/check-links.mjs`（Markdown 相对链接）与 `scripts/check-public-artifacts.mjs`（内网地址、本机路径、内部项目名）。
- `token-budget` 0.2.0：自带 `vendor/dsh-cost`，新增 `doctor.mjs`、`package.mjs`、`sync-vendor.mjs`。

### Changed

- 技能目录改为自包含：安装后不再需要仓库里的其他文件，`giget` 只下载 `skills/` 也能直接用。
- `token-budget/scripts/install.mjs`：技能已经位于 `.dsh/skills` 时跳过目录联接，不再生成嵌套的 `.dsh/.dsh`。
- README 去掉本机 MinGit 绝对路径，补安装段、新技能与预设计算目录。

### Removed

- 删除 `dist/` 构建产物（`package.mjs` 可随时重新生成）与文档工具中间产物目录。

## [0.2.0] - 2026-11-18

### Added

- `scripts/sync-runtime.mjs`：仓库副本 `skills/` 与运行时 `.dsh/skills/` 单向同步，支持 `--check`、`--pull`、`--global`、`--prune`，跳过依赖与运行产物，遇到目录联接不写入。
- `.githooks/post-commit`：提交后自动同步运行时，`git config core.hooksPath .githooks` 启用。
- `.tmp/` 统一临时目录，配套 `scripts/clean-tmp.mjs`（预览 / `--all` / `--older-than` / `--legacy`）。
- `docs/runtime-sync.md`：同步规则、跳过清单、联接处理、反向同步说明。
- 归档 `token-budget` 0.1.0。

### Changed

- 临时脚本与测试产物从 `archive/scratch/` 迁到 `.tmp/legacy/`；`archive/` 只留归档文档和引用资料。
- `.gitignore` 增加测试产物规则（`test-output/`、`coverage/`、`__snapshots__/`、`artifacts/` 等）。
- 仓库改为公开，`README` 与 `NOTICE.md` 更新为公开后的状态。

### Notes

- `dashi-ppt` 与 `ai-flavor-guard` 仍无许可证，现已随公开仓库分发，需尽快补许可或移除。

## [0.1.1] - 2026-11-18

### Removed

- 删除 `templates/skill/`。新技能暂不按统一规范编写，模板用不上；`docs/skill-spec.md` 与 `scripts/check-skills.mjs` 保留，作字段参考和校验用。

## [0.1.0] - 2026-11-18

### Added

- 建立目录规范与技能模板：`templates/skill/`。
- 归档 5 个技能：`ai-flavor-guard` 0.1.0、`dashi-ppt` 0.4.14、`guizang-ppt` 0.1.0、`html-ppt` 0.1.0、`ppt-master` 6.9.0。
- 每个技能补 `META.json`、`PROVENANCE.md`、`CHANGELOG.md`，记录来源、许可和导入范围。
- 新增 `NOTICE.md`，汇总第三方许可与再分发条件。
- 新增 `scripts/check-skills.mjs`（校验）与 `scripts/sync-index.mjs`（生成 `skills/skills.json`）。
- 新增 `docs/skill-spec.md`、`docs/versioning.md`、`docs/release.md`。
- 新增 PR 模板与 GitHub Actions 校验工作流。

### Changed

- 根目录整理：方案文档、白皮书、调研稿移入 `archive/docs/`，探针脚本与临时目录移入 `archive/scratch/`，引用资料移入 `archive/reference/`。这些目录不进版本库。
- 技能快照剔除 `node_modules`（`dashi-ppt` 约 62 MB），恢复方式见各技能的 `PROVENANCE.md`。

### Notes

- 仓库暂未配置远端，不推送到 GitHub。
- `ai-flavor-guard` 与 `dashi-ppt` 缺许可证，公开前须处理。
