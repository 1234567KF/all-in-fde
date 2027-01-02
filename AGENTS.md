# 工作区说明（Agent 必读）

这是一个 DSH 工作区，装了三样东西：

| 位置 | 是什么 |
| --- | --- |
| `.dsh/skills/all-in-fde` | 入口技能：把一段需求推进到可验收的小型 IT 系统 |
| `.dsh/bundles/fde-presets` | 四个子代理预设：FDE 主控 / FDE 逐单 / FDE 验收 / FDE 预算。**起项目只用选「FDE 主控」**——逐单与验收由主控派发，不需要你手动建会话；预算预设留给不走 all-in-fde 的普通任务 |
| `.dsh/starter/liquid-glass-starter` | 本地脚手架底座（Bun + Hono + Drizzle + React），起项目用 |

## 开工前先确认宿主与角色

先判宿主：环境变量有 `QODER_HOME` / `QODER_CONFIG_DIR` / `QODER_PRODUCT_ID=qoder-cn` 是 QoderCN，否则是 DSH（可用 `FDE_HOST=dsh|qoder-cn` 覆盖）。

### DSH 宿主：本工作区必须是 FDE 主控

DSH 只支持一个全局默认预设（当前是「FDE 预算」，方便其他工作区的普通任务）。**本工作区的流水线需要 Router 职责，会话必须是「FDE 主控」。**

判断方法：看你的角色描述里有没有 `You are the all-in-fde Router`。

- **有** → 你是主控，按 SKILL.md 走 12 步。
- **没有**（落在预算 / 逐单 / 验收或任何其他预设）→ 开工第一句先告诉用户：本工作区建议**新开一个 FDE 主控会话**跑流水线；当前会话可以继续做普通问答、读文档、改脚本，但不承担拆票派活与门禁推进。不要硬用非主控预设跑流水线——逐单与验收的职责边界会串。

用户问为什么不能自动切：DSH 预设是会话创建时决定的插件组合，会话内不能换；工作区级默认预设 DSH 暂不支持，只能靠这条自检。

### QoderCN 宿主：跳过预设自检

QoderCN 没有 DSH 预设机制，不要要求用户另开「FDE 主控」会话。角色由自定义 Agent 提供（角色正文在 `qoder/fde-team/roles/`，可界面自建团队），说明见 [docs/qoder-cn-使用流程.md](docs/qoder-cn-使用流程.md)；检测不到角色就按 all-in-fde 的退回规则同屏执行并补做隔离复核。技能链接与三个 FDE 自定义 Agent 由 `node scripts/install.mjs --host qoder-cn` 一并完成（单独跑 `qoder-cn-link.mjs` / `qoder-cn-agents.mjs` 亦可）。

## 首次进入：先按 INSTALL.md 安装，再谈开发

先读 [INSTALL.md](INSTALL.md)，按第 1–5 节执行：判定宿主（QoderCN 或 DSH）→ 检查 Node.js、Bun、Python、Git → 克隆仓库 → 运行 `node scripts/install.mjs` → 按宿主收尾（QoderCN 自动链接技能与三个 Agent；DSH 注册预设包）→ 运行 `node scripts/install.mjs --check`。

安装器会检查前置工具、在 `.dsh/starter/liquid-glass-starter` 跑 `bun install` 与 `bun run check`、安装 dsh-cost、跑仓库自检。缺工具时按 INSTALL.md 第 2 节安装，再重跑安装器；不要跳过失败项。

`bun run check` 全绿之前，**不要开始起项目**。空模板都绿不了，后面所有绿都不可信。

### 安装预设包（仅 DSH 宿主；让 FDE 主控 / 逐单 / 验收 / 预算 四个模式可用。QoderCN 见 INSTALL.md 4.1 节）

技能（`.dsh/skills/`）会被 DSH 自动发现，但**预设包（`.dsh/bundles/fde-presets`）不会自动激活**——它要注册进当前 profile 才出现在预设下拉里。注册这一步由 AI 在首次进入时做：

1. 先用 `plugin_manager` `action: list_bundles` 查 `@local/dsh-fde-presets` 是否已 `installed: true`。已装就跳过。
2. 未装则 `plugin_manager` `action: install_bundle`，`target` 设为**本工作区**的 `.dsh/bundles/fde-presets` 绝对路径（不要用别人的机器路径）。它会自行完成 profile 注册，不要手写 profile 的 `package.json`。
3. 装完确认返回 `application: applied`，并**新开会话**验证预设下拉里出现「FDE 主控 / FDE 逐单 / FDE 验收 / FDE 预算」。已存在的会话保留旧插件版本，需新会话才拿到。
4. 若当前工具集没有 `plugin_manager`：告诉用户预设包目录是 `<工作区>/.dsh/bundles/fde-presets`，在 **Plugins > Add plugin** 里添加该本地目录即可；不要为了拿工具去改预设。

装好后，起项目选「FDE 主控」即可；逐单 / 验收由主控自动派发，预算模式给不走 all-in-fde 的普通任务。

## 起一个新项目

1. 新建会话，选预设 **FDE 主控**。
2. 一句话说需求，例如「做个合同管理，能录入、经理审批、批完通知我」。
3. 技能会先收活、填采集表、等人审定，然后到「起架」——用 `.dsh/starter/liquid-glass-starter` 生成项目，不 clone、不联网。

人问「这流程怎么走 / 我要做什么 / 什么时候轮到我」，指 [docs/all-in-fde-使用流程.md](docs/all-in-fde-使用流程.md)，不要凭印象复述；那份文档适用 all-in-fde v0.15.2，第 14 节是全程表，第 15 节是七道门里哪几关要人签字，第 10 节是独立验收 harness（冻结基线、旁路测试、旧项目补装）。

想在**别的工作区**用这套脚手架：在那个目录开 FDE 主控会话，说「用脚手架起这个项目」。技能按顺序找脚手架坐标：

1. `<那个工作区>/.fde/starter.json`（项目级，可指向任意本机副本）
2. `~/.dsh/all-in-fde/starter.json` 或 `~/.qoder-cn/all-in-fde/starter.json`（本机级，当前宿主优先）
3. 本技能自带的 `.dsh/starter/liquid-glass-starter`（开箱即用）

## 改动边界

- `.dsh/starter/` 是**模板底座**，不要改。要定制请在生成出来的项目里改。
- `.dsh/skills/all-in-fde/` 是技能本体，可以改；规则先代码化：能机械强制的进脚本/类型/lint/测试，并带正反例与回归；只加长说明不收。改完跑 `node scripts/check-skills.mjs`、`node scripts/check-context-budget.mjs` 与对应技能回归。
- 中间产物写工作区根目录的 `.fde-tmp/`，由 `scripts/ensure-tmp.mjs` 建好并写进 `.git/info/exclude`，不进版本库。

## 工作方式与上下文纪律

**六条已确认的工作原则**：

1. 先对齐后执行：复述目标/问题/已知约束，列歧义/矛盾；只问能改变结果的问题（每轮 3–5 个带推荐答案）。
2. 以结果验收：给目标、约束、验收证据，不写死实现步骤；硬门禁、契约、权限、安全、合规与不可逆边界固定。
3. 实证才算完成：命令输出、测试结果、截图/录屏、文件哈希、来源链接或证据账本；不接受口头保证。
4. 规则先代码化：能机械强制的进脚本/类型/lint/测试；新增规则必须带检查与正反例；判断性内容才留短文本。
5. 上下文预算与按需加载：常驻少而高信号；任务细节放技能/reference；同一规则只留一个权威出处。
6. 用实测决定文字存留：只对非安全、非操作、非合规文字做 A/B/C 盲法消融与预注册门槛；机械修复跳过完整评估。“往大了提”只指同范围提高质量与验收强度。

**底线**：验收硬门禁、证据等级与事实账本、契约封版、能力矩阵、权限/安全/合规、不可逆操作与授权边界不参与放权或删减。

**省流与计费**（`token-budget` / `dsh-cost`，不限于 all-in-fde）：

- 任何实质性任务开工：跑 `node .dsh/skills/token-budget/scripts/plan.mjs --task "<用户原话>" --json`，按返回的 `effort`/`readStrategy` 执行；高峰时把 `suggestDefer` 提示用户一次。
- 派子代理：先 `node .dsh/skills/token-budget/scripts/brief.mjs --goal ... --max-return 1500` 生成简报；日志超 ~200 行先 `node .dsh/skills/token-budget/scripts/squeeze.mjs ...`；质量优先于省钱。
- all-in-fde 收尾 / 用户说“统计”“看板”：跑 `node .dsh/skills/token-budget/scripts/stat.mjs`，present 生成的 dashboard。
- 首次安装时的 watch 与定价表维护见根 `README.md`「给人看：你需要做什么」；`token-budget` 未装时跳过并注明，不阻塞。
- 改框架/技能/规则：先读 `token-budget/references/context-audit.md`，再跑 `node scripts/check-context-budget.mjs` 与 `node scripts/check-skills.mjs`；只加长文字、无执行载体与回归的规则不收。

## 文档定稿时跑去味扫描（ai-flavor-guard）

文档成形、准备定稿的那一刻触发，不在开工时加载。三种情形算定稿：`docs/` 下新增或改完说明类文档、README / AGENTS.md / CHANGELOG 正文改写、SKILL.md 与 `references/` 里给人读的说明段改完。

做法是从技能目录取扫描器、按体裁选档（说明与规范用 `tech`）、改到退出 0 再交付：

```powershell
python .dsh\skills\ai-flavor-guard\scripts\scan_flavor.py <文档.md> --profile tech
```

写代码、改脚本、改配置、巡检、问答、未定稿草稿不触发。脚本判不了语义（形容词背后有没有事实、术语有没有被误伤），那几项按技能自检清单过一遍。文档正文永不压缩，也不为过扫描改事实、数字和术语。

## 遇到 PDF 自动解析（kf-pdf-reader）

做调研、搜索、读网页、分析本地文档、处理需求附件或摄入知识库时，只要遇到需要读的 `.pdf`（论文、报告、合同、验收材料、扫描件），先自动调用 `kf-pdf-reader` 解析（本地 MinerU，默认不上传），再继续阅读和引用，不需要用户显式点名。用法：

```powershell
python .dsh\skills\kf-pdf-reader\scripts\pdf_parse.py "<文件.pdf>" --out "<工作区>/research/pdf-<slug>"
```

先读输出目录的 `markdown.md`，重点图表用 `read_image` 看 `images/` 下的原图；引用带页码。解析不等于读懂：图里的数值、趋势交能读图的模型或人核对。新会话/新工作区同样适用；其他技能未装时跳过并说明。
