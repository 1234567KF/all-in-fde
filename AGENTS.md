# 工作区说明（Agent 必读）

这是一个 DSH 工作区，装了三样东西：

| 位置 | 是什么 |
| --- | --- |
| `.dsh/skills/all-in-fde` | 入口技能：把一段需求推进到可验收的小型 IT 系统 |
| `.dsh/bundles/fde-presets` | 四个子代理预设：FDE 主控 / FDE 逐单 / FDE 验收 / FDE 预算。**起项目只用选「FDE 主控」**——逐单与验收由主控派发，不需要你手动建会话；预算预设留给不走 all-in-fde 的普通任务 |
| `.dsh/starter/liquid-glass-starter` | 本地脚手架底座（Bun + Hono + Drizzle + React），起项目用 |

## 开工前先确认预设（本工作区必须是 FDE 主控）

DSH 只支持一个全局默认预设（当前是「FDE 预算」，方便其他工作区的普通任务）。**本工作区的流水线需要 Router 职责，会话必须是「FDE 主控」。**

判断方法：看你的角色描述里有没有 `You are the all-in-fde Router`。

- **有** → 你是主控，按 SKILL.md 走 12 步。
- **没有**（落在预算 / 逐单 / 验收或任何其他预设）→ 开工第一句先告诉用户：本工作区建议**新开一个 FDE 主控会话**跑流水线；当前会话可以继续做普通问答、读文档、改脚本，但不承担拆票派活与门禁推进。不要硬用非主控预设跑流水线——逐单与验收的职责边界会串。

用户问为什么不能自动切：DSH 预设是会话创建时决定的插件组合，会话内不能换；工作区级默认预设 DSH 暂不支持，只能靠这条自检。

## 首次进入：先完成安装，再谈开发

判断依据：`.dsh/starter/liquid-glass-starter/node_modules` 不存在，说明还没装。

**一键**：

```bash
node scripts/bootstrap.mjs
```

它会：检查 bun → 在 `.dsh/starter/liquid-glass-starter` 跑 `bun install` → 跑 `bun run check`。

**如果没有 bun**，先装一个（不要跳过）：

```powershell
powershell -c "irm bun.sh/install.ps1 | iex"      # Windows
curl -fsSL https://bun.sh/install | bash          # macOS / Linux
```

装完新开一个终端，再跑 `node scripts/bootstrap.mjs`。

`bun run check` 全绿之前，**不要开始起项目**。空模板都绿不了，后面所有绿都不可信。

### 安装预设包（让 FDE 主控 / 逐单 / 验收 / 预算 四个模式可用）

技能（`.dsh/skills/`）giget 下来会被自动发现，但**预设包（`.dsh/bundles/fde-presets`）不会自动激活**——它要注册进当前 profile 才出现在预设下拉里。giget 只把文件放到工作区，注册这一步由 AI 在首次进入时做：

1. 先用 `plugin_manager` `action: list_bundles` 查 `@local/dsh-fde-presets` 是否已 `installed: true`。已装就跳过。
2. 未装则 `plugin_manager` `action: install_bundle`，`target` 设为**本工作区**的 `.dsh/bundles/fde-presets` 绝对路径（不要用别人的机器路径）。它会自行完成 profile 注册，不要手写 profile 的 `package.json`。
3. 装完确认返回 `application: applied`，并**新开会话**验证预设下拉里出现「FDE 主控 / FDE 逐单 / FDE 验收 / FDE 预算」。已存在的会话保留旧插件版本，需新会话才拿到。
4. 若当前工具集没有 `plugin_manager`：告诉用户预设包目录是 `<工作区>/.dsh/bundles/fde-presets`，在 **Plugins > Add plugin** 里添加该本地目录即可；不要为了拿工具去改预设。

装好后，起项目选「FDE 主控」即可；逐单 / 验收由主控自动派发，预算模式给不走 all-in-fde 的普通任务。

## 起一个新项目

1. 新建会话，选预设 **FDE 主控**。
2. 一句话说需求，例如「做个合同管理，能录入、经理审批、批完通知我」。
3. 技能会先收活、填采集表、等人审定，然后到「起架」——用 `.dsh/starter/liquid-glass-starter` 生成项目，不 clone、不联网。

人问「这流程怎么走 / 我要做什么 / 什么时候轮到我」，指 [docs/all-in-fde-使用流程.md](docs/all-in-fde-使用流程.md)，不要凭印象复述；那份文档第 10 节是全程表，第 11 节是六道门里哪几关要人签字。

想在**别的工作区**用这套脚手架：在那个目录开 FDE 主控会话，说「用脚手架起这个项目」。技能按顺序找脚手架坐标：

1. `<那个工作区>/.fde/starter.json`（项目级，可指向任意本机副本）
2. `~/.dsh/all-in-fde/starter.json`（本机级）
3. 本技能自带的 `.dsh/starter/liquid-glass-starter`（开箱即用）

## 改动边界

- `.dsh/starter/` 是**模板底座**，不要改。要定制请在生成出来的项目里改。
- `.dsh/skills/all-in-fde/` 是技能本体，可以改；改完跑 `node scripts/check-skills.mjs`。
- 中间产物写工作区根目录的 `.fde-tmp/`，由 `scripts/ensure-tmp.mjs` 建好并写进 `.git/info/exclude`，不进版本库。

## 省流与计费（token-budget / dsh-cost）——所有任务通用

本工作区自带计费技能。**不限于 all-in-fde**：任何实质性任务（编码、调研、写文档、分析），AI 都按下面的时机自动执行省流动作，不需要人敲命令。闲聊和单句问答除外。

| 时机 | AI 动作 |
| --- | --- |
| 任何实质性任务开工 | 跑 `node .dsh/skills/token-budget/scripts/plan.mjs --task "<用户原话>" --json`，按返回的 `effort`/`readStrategy` 执行；高峰时段把 `suggestDefer` 提示给用户一次，不代做决定 |
| 派子代理（subagent/fork/workflow 节点） | 先 `brief.mjs --goal ... --max-return 1500` 生成简报，用简报当 prompt，不发裸指令 |
| 要贴进对话的命令日志超 ~200 行 | 先 `squeeze.mjs <log> --level medium --out <log>.squeezed.log`，引用压缩版；**源代码与文档正文永不压缩** |
| all-in-fde 收尾 / 用户说"统计""看板""计费" | 跑 `stat.mjs`，present 生成的 dashboard.html |
| 新会话只说"统计" | token-budget 直接出看板，不走 all-in-fde |
| all-in-fde 票面有 `#task=` 标签 | Worker prompt 首行带上，供 verify 关联成本 |

红线：质量优先于省钱；脚本缺失或报错时注明一句然后继续，不因省流工具卡住正题。

**跨工作区生效**：在别的工作区开 FDE 主控 / 逐单 / 验收会话时，这些纪律同样适用于该会话的整个生命周期（含后续普通问答）——all-in-fde SKILL.md 已内嵌同样的触发规则。想在别的工作区的**任意**会话（非 all-in-fde）获得此纪律，建会话时选预设「FDE 预算」，或把本节复制到那个工作区的 AGENTS.md。

**首次使用需启动 watch**（增量同步会话日志，让看板实时）：

```bash
node tools/dsh-cost/bin/dsh-cost.mjs watch
```

watch 跑在后台，不阻塞。重启机器后需重新启动。状态检查：`node tools/dsh-cost/bin/dsh-cost.mjs status`。

**定价表维护**：`tools/dsh-cost/pricing.json` 是源文件，改完跑 `node .dsh/skills/token-budget/scripts/sync-vendor.mjs` 同步到 vendor。标 `_needVerify: true` 的单价是占位估算值，需从各平台控制台核实后覆盖。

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
