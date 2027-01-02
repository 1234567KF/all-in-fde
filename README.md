# all-in-fde 技能库

一个 DSH 工作区：把一段需求推进到可验收的小型 IT 系统。AI 读完本文件和 [AGENTS.md](AGENTS.md) 即可自主执行，人只在三个触点拍板。

## 给人看：你需要做什么

1. **安装**（一次性）：把仓库地址或 [INSTALL.md](INSTALL.md) 交给 AI，它会先判定这台机器上的宿主（QoderCN 或 DSH），再按对应分支安装依赖、跑自检，并建全局技能链接/角色（QoderCN）或注册预设包（DSH）。
2. **新开会话**：在预设下拉里选「FDE 主控」。
3. **可选**：启动 watch、核实定价表里的占位单价；AI 可以代跑命令，真实单价需要你从各平台控制台确认。

之后所有命令由 AI 自动执行。你只需要在以下三个时刻做决定：

| 触点 | AI 给你什么 | 你做什么 |
| --- | --- | --- |
| 理解卡 / 提案卡 | HTML 卡片 + 问题清单 | 确认方向、回答疑问 |
| 采集表审定 | xlsx + 核验戳脚本结果 | 逐条审定、盖章 |
| 票面走查 | 切片后的任务票 | 调整优先级、批准并行 |

其余步骤（PRD、spec、封版、实现、验收、看板）AI 按技能流程自动推进。说"统计"或"看板"即出计费面板。

上表只是最短版。完整流程从需求、设计评审、分工、执行、测试，到人工核验、独立验收 harness 与反馈修改，每个环节你该出现在哪、说什么、看哪份文件，见 [docs/all-in-fde-使用流程.md](docs/all-in-fde-使用流程.md)（适用 all-in-fde v0.15.2）。第一次用建议先读它第 0 节分清两个 harness，再看第 14 节的全程表。

## 对外材料

| 文件 | 说明 |
| --- | --- |
| [docs/人人都是FDE-宣贯.pptx](docs/人人都是FDE-宣贯.pptx) | 方法论宣贯 PPT（32 页，Liquid Glass 风格）：六个习惯、十二步流程、七道关卡、工程保障（测试体系 / 规格与测试文档 / 前端风格） |
| [docs/ppt-build/](docs/ppt-build/) | 上述 PPT 的可复现生成脚本与配图。在该目录内 `bun add pptxgenjs && node build.cjs` 重新生成 |

## 给 AI 看：首次进入怎么做

先读 [INSTALL.md](INSTALL.md) 完成安装，再读 [AGENTS.md](AGENTS.md)。它们会告诉你：

- 怎么检查前置工具、运行 `node scripts/install.mjs`、跑自检
- **怎么安装预设包**（让 FDE 主控/逐单/验收/预算 四个模式出现在预设下拉里）
- 怎么起新项目（选 FDE 主控预设，一句话说需求）
- 计费技能的自动触发时机
- 上下文审计与规则存废（`token-budget` 的 `context-audit.mjs` + `references/context-audit.md`；预算、代码化、盲法消融；硬门禁/安全不参与删减）
- 改动边界（哪些能改、哪些不能改）

**不要让人敲命令**。除了上面"给人看"的三步，其余操作你自己执行。

## 当前状态

- 远端：<https://github.com/1234567KF/all-in-fde>，分支 `main`，入口版本 `all-in-fde v0.15.2`（各技能版本见 [SKILLS.md](SKILLS.md)）
- 12 个技能、1 个预设包（4 个模式）、1 个脚手架底座
- 许可证见 [NOTICE.md](NOTICE.md)，公开分发无阻塞项
- 大型 PPT 类与视频类技能已移出分发；用户自研的 `pptx-crimson-formal` 已随技能库分发，见 [SKILLS.md](SKILLS.md)

## 安装

把仓库地址或本文件交给 AI，让它按 [INSTALL.md](INSTALL.md) 执行。AI 会先判定宿主（QoderCN 或 DSH）、检查 Node.js、Bun、Python、Git，再克隆仓库、安装依赖、跑自检，并按宿主完成全局技能链接与角色（QoderCN）或预设包注册（DSH）。

如果由你手动执行，最短路径是：

```bash
git clone https://github.com/1234567KF/all-in-fde.git <项目路径>
cd <项目路径>
node scripts/install.mjs
```

技能实际在 `.dsh/` 下：

```text
<项目路径>\.dsh\
├── skills\      12 个技能（含脚本与 vendor 依赖）
├── bundles\     fde-presets 子代理预设（主控/逐单/验收/预算）
└── starter\     liquid-glass-starter 脚手架底座
```

安装器负责依赖、自检和 dsh-cost；技能本体只有 `.dsh/skills/` 一份，不生成第二份源码。全局安装、更新与卸载见 [INSTALL.md](INSTALL.md)。

> **技能与预设的安装方式不同**：`skills/` 下的技能会被 DSH 自动发现；`bundles/fde-presets` 预设包**需要注册进 profile 才生效**，这一步由 AI 在首次进入时自动做（`plugin_manager install_bundle`，见 [INSTALL.md](INSTALL.md) 第 4 节）。装好后新开会话，预设下拉里就有「FDE 主控 / 逐单 / 验收 / 预算」。起项目选「FDE 主控」即可。

### 双宿主：DSH 与 QoderCN

同一份 `.dsh/skills/` 源码，两个宿主都能用：

- **DSH**：工作区直接被发现；预设包按 [INSTALL.md](INSTALL.md) 第 4.2 节注册。
- **QoderCN**：`node scripts/install.mjs --host qoder-cn` 会安装依赖与自检，并自动运行 `qoder-cn-link.mjs`（把 12 个技能链接到 `~/.qoder-cn/skills`，可用 `--home` 指定）与 `qoder-cn-agents.mjs`（写入三个 FDE 自定义 Agent 到 `~/.qoder-cn/agents`）；两个脚本都支持 `--check` / `--remove` / `--dry-run`，链接脚本还有 `--host auto|qoder-cn|dsh|both`。宿主按 `QODER_HOME` / `QODER_CONFIG_DIR` / `QODER_PRODUCT_ID` 自动判定；操作说明见 [docs/qoder-cn-使用流程.md](docs/qoder-cn-使用流程.md)。

> **仓库包含完整文档与脚本**，不只是 `.dsh/`：根目录的 `README.md`、`AGENTS.md`、`INSTALL.md`、`scripts/`、`docs/` 都会落到 `<项目路径>` 下。只需要 `.dsh/` 时，装完自行删除其余目录即可（`docs/人人都是FDE-宣贯.pptx` 约 3.3 MB，不需要可单独删）；`skills.json`、`SKILLS.md` 是仓库级索引，删掉不影响技能运行。

## 技能清单

| 技能 | 版本 | 许可证 | 上游 |
| --- | --- | --- | --- |
| `all-in-fde` | 0.15.2 | MIT | 自研（入口技能；对齐卡 / 结果约束工单 / P0 独立验收 harness 基线） |
| `ai-flavor-guard` | 0.5.3 | MIT | 本地自研（去 AI 味、文档格式与批注约定、交付物完整性审查 E0–E5 / DG-01…DG-10） |
| `kf-research-router` | 1.1.0 | MIT | 本地自研（调研路由与证据账本；内置 AnySearch v4.0.0 客户端，Apache-2.0） |
| `kf-pdf-reader` | 1.0.1 | MIT | 本地自研（PDF 图文解析，本地 MinerU 4.x；解析不等于读懂，图片需视觉模型或人核对） |
| `kf-markdown-to-docx` | 1.0.3 | MIT | 本地自研（Markdown→Word/PDF，含 Word 批注） |
| `kf-kb-envoy` | 1.2.0 | MIT | 本地自研（知识库：raw→wiki 沉淀、9 项 lint，机械项由脚本检查） |
| `pptx-crimson-formal` | 1.4.0 | MIT | 用户自研（七套 token 驱动 PPTX 风格：Crimson Formal / Liquid Glass / Tech Blue / Swiss Minimal / Warm Coral / Luminous Clean Tech / Sunshower Harbor 候选） |
| `token-budget` | 0.5.2 | MIT | 自研（预算层 + 上下文审计/规则存留） |
| `ponytail` | 5.3.3 | MIT | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) |
| `hypit` | 0.3.8 | LicenseRef-Hypit（修改版 Apache-2.0） | [hypit-ai/hypit](https://github.com/hypit-ai/hypit)（commit `11ddf34`；英文正文 + 本机候选风格段） |
| `hypit-minimax` | 0.2.0 | MIT | 用户自研（Hypit × MiniMax 生图联动，内置独立 Node 客户端，不依赖 DSH 插件） |
| `sunshower-harbor` | 0.1.0 | MIT | 本机原创（晴雨渔港候选风格：217 个 token、原创 Canvas 渔港、96 秒天气循环、PptxGenJS 模块） |

`dashi-ppt`、`guizang-ppt`、`html-ppt`、`ppt-master`、`rea-video` 不随下载分发。其中 `ppt-master` 已转为本机现役技能，`html-ppt` 留档，`guizang-ppt`、`dashi-ppt`、`rea-video` 已移出，原因见 [SKILLS.md](SKILLS.md)。

## 目录结构

```text
all-in-fde/                              # 仓库根 = .dsh 上级
├── .dsh/
│   ├── skills/                          # 技能本体（运行时唯一一份）
│   │   ├── all-in-fde/                  # 入口技能 v0.15.2
│   │   │   ├── SKILL.md                 # 路由：角色、先读现场、七动作
│   │   │   ├── META.json                # 版本/许可/上游的唯一真源
│   │   │   ├── references/              # 九个动作细则，用到才加载
│   │   │   │   ├── understand.md        # 收活·理解卡+提案卡
│   │   │   │   ├── intake.md            # 收活·出采集表
│   │   │   │   ├── spec.md              # PRD→spec→封版（含固定专题）
│   │   │   │   ├── slice.md             # 切片与派发
│   │   │   │   ├── scaffold.md          # 起架：脚手架坐标契约
│   │   │   │   ├── implement.md         # 逐单实现+自测+证据
│   │   │   │   ├── verify.md            # 验收：复核+冷启动+E2E
│   │   │   │   ├── delivery.md          # 交付三件套+retro
│   │   │   │   ├── checklist.md         # 七道阻断门+46条ID
│   │   │   │   └── starter-map.md       # 脚手架对照+禁区清单
│   │   │   ├── scripts/                 # 执法器（agent 只调用不代写）
│   │   │   └── assets/                  # 模板件（采集表/spec骨架/PRD清单）
│   │   ├── kf-research-router/          # 调研路由 + 证据账本 + 内置 AnySearch v4 客户端（外部事实、标准、选型）
│   │   ├── kf-markdown-to-docx/         # Markdown→Word/PDF（模板、公式、批注）
│   │   ├── kf-kb-envoy/                 # 知识库：raw→wiki 沉淀、查询、9 项 lint
│   │   ├── kf-pdf-reader/               # PDF 图文解析：本地 MinerU → Markdown/JSON/图片
│   │   ├── token-budget/                # 预算层 + vendor/dsh-cost
│   │   ├── ponytail/                    # 最小改动纪律
│   │   └── ai-flavor-guard/             # 中文去 AI 味 + 文档格式与批注约定
│   ├── bundles/fde-presets/             # fde-lead / fde-worker / fde-qa / fde-budget
│   └── starter/liquid-glass-starter/    # 本地脚手架底座
├── AGENTS.md                            # AI 工作区说明（必读）
├── INSTALL.md                           # AI 安装手册（先读它）
├── README.md                            # 本文件
├── SKILLS.md / skills.json              # 仓库级索引（装完可删）
├── scripts/                             # 安装器与仓库级校验（装完可删）
├── tools/                               # 本地工具如 dsh-cost（gitignored，不下载）
└── docs/                                # 规范与方案文档（装完可删）

# 跑一次交付后，目标工作区长这样（与上面互不重叠）：
<项目工作区>/
├── .fde/                                # 正式产物，进版本库
│   ├── brief.md                         # 五节需求摘要
│   ├── starter.json                     # 脚手架坐标
│   ├── prd.md 或 prd/                   # 一级真源
│   ├── spec/<module>.md + 固定专题      # 二级真源
│   ├── tickets/<票号>-<slug>.md          # 任务票
│   ├── cards/E6-*.md                    # 人填验收卡
│   ├── evidence/E*-*.json               # 脚本/卡片产出的证据
│   └── handoff/ retro.md
└── .fde-tmp/                            # 截图/日志/草稿，随时可删
```

**三条规则**（比树本身更重要）：

1. **依赖方向**：`SKILL.md` 只做路由；`references/` 是动作细则，用到才加载；`scripts/` 是执法器，agent 只调用不代写产物；`assets/` 是模板不是产物。
2. **两个临时目录**：仓库根 `.tmp/` 给仓库开发用；工作区根 `.fde-tmp/` 给每次交付用，由 `ensure-tmp.mjs` 写进 `.git/info/exclude`，不改对方 `.gitignore`。
3. **`.fde/` vs `.fde-tmp/`**：前者是交付物与证据（进版本库、可回溯），后者是调试残留（收尾前确认 `git ls-files .fde-tmp` 为空）。

## 为什么只有一份

仓库里只有 `.dsh/skills/` 一份技能，没有源码副本或 dist 产物：

- 改技能就是改运行时，不存在"改了一边忘了另一边"
- 安装器只装依赖、跑自检，不复制或生成第二份技能
- 依赖跟着技能走：`token-budget` 自带 `vendor/dsh-cost`，下载完直接能跑

## 搜索、调研、知识库与严谨文档：all-in-fde 的配套能力

配套技能随仓库分发，all-in-fde 在合适时机自动调用；用户也可以直接单独调用（`/kf-research-router`、`/kf-kb-envoy`、`/kf-markdown-to-docx`、`/ai-flavor-guard`），不依赖 all-in-fde 在跑。未装时 all-in-fde 跳过并注明，不阻塞流程。

| 能力 | 技能 | 何时自动调用 | 产出与规则 |
| --- | --- | --- | --- |
| 搜索与充分调研 | `kf-research-router` | 收活·理解 / 提案时需求涉及外部事实、行业标准、法规、专利、技术选型对比 | 按场景与深度路由；内置 AnySearch v4 客户端（免另装，匿名可用，免费 key 可选），17 域 39 个纵向 tag，支持 `batch_search` 与 `extract` → 三角验证 → 综合 → 批判 → 成稿；带证据账本（sources/evidence/claims.jsonl）与引用编号的调研报告，冲突与未决单列 |
| PDF 图文解析 | `kf-pdf-reader` | **遇到 PDF 自动读，无需显式点名**：调研检索、网页/下载来源、本地目录、需求附件、论文/报告、合同、验收材料、扫描件；要提取文字、表格、公式、图片时 | 本地 MinerU 4.x（`mineru-kit parse -f zip`）→ `markdown.md` + 结构化 JSON + `images/` + manifest；默认不上传；图片内容要交给能读图的模型或人核对；解析 ≠ 读懂 |
| 知识库沉淀 | `kf-kb-envoy` | 项目有 `kb/` 目录（`raw/` 原件、`wiki/` 结构化知识），要入库、查询、维护知识库，或审核/润色知识库页面 | 把 `raw/` 原件摄入为 `wiki/` 结构化知识；9 项 lint（死链、孤立页、待审核冲突、过期断言、缺失来源等）；来源冲突按时间优先并保留待人工审核；知识库数据留在项目 `kb/`，不进仓库 |
| 基于知识库的严谨文档输出 | `kf-kb-envoy` + `kf-markdown-to-docx` + `ai-flavor-guard` | 审核/写作时需要引用知识库里的标准、术语与规则，然后产出正式文档 | 先从 `wiki/` + `raw/` 取有来源的规则与术语 → 写结构化文档 → 按需导出 Word（docx）/ PDF 规范文档，或输出为网页 / 原型页面；默认标准模板，给定模板严格遵循；给人类的反馈走 Word 批注 |
| 规范文档导出 | `kf-markdown-to-docx` | PRD、验收手册、交付三件套、评审材料、规范文档要交 Word / PDF | 默认 `标准文档模板.docx`（不自动编号）；用户给了模板、版式、规范或样例时严格按给定格式；`{{批注: 内容}}` 转成 Word 原生批注；PDF 支持 KaTeX 公式、标准/学术预设 |
| 去 AI 味 | `ai-flavor-guard` | 正式文档定稿前、对话回复、文档成形 | 判体裁选档后跑 `scan_flavor.py`，零 ERROR 才交付；反馈写成文档批注（像人写的旁注，不暴露 AI 身份）；平实直叙 |
| 表格交付 | `kf-markdown-to-xlsx` | 交表格（功能清单、验收记录等） | 按需加载 |

配套的文档约定：**批注作者**默认「审阅人」，用环境变量 `DOCX_COMMENT_AUTHOR` 指定真实审阅人；批注挂在原文段落旁，正文不出现标记。

## 独立验收 harness（P0 试点）

给已经交付、以后还会继续改的系统加一套“核心业务红绿灯”：不靠模型自己判断，人在普通终端也能跑。规则见 [references/harness.md](.dsh/skills/all-in-fde/references/harness.md)。

- 在项目根建 `harness/`：`README.md`（人怎么跑）+ `manifest.json`（关键业务 lane：`capability_ref` → `test` → `expected` → `owner`）。测试复用已有 `e2e/` 或接口脚本，**不复制业务代码、不新建测试框架**；一条 lane 尽量独立测试文件。
- 模板：[assets/harness-manifest-template.json](.dsh/skills/all-in-fde/assets/harness-manifest-template.json)。人确认后封装基线：`node .dsh/skills/all-in-fde/scripts/harness-check.mjs --harness harness --seal <lane-id> --by "<批准人>"`；之后检查：`node .dsh/skills/all-in-fde/scripts/harness-check.mjs --harness harness --report harness/reports/check.md`。
- 冻结与追加：旧 lane 的 `expected` 和测试文件不允许由 AI 擅自改绿；新功能只追加新 lane。确需改变旧行为：人明确批准后 `--seal <id> --by "<批准人>" --reason "<为什么改>"`，同时更新相关规格/能力矩阵。P0 不新增门 ID，检查报告作为 E6/E7 证据附件；`harness-check` 只做静态清单/哈希校验，实际测试要按 `manifest.run` 或项目 e2e 命令跑。
- 演练/测试脚本：`node .dsh/skills/all-in-fde/tests/harness-check.test.mjs`（在技能目录跑）。
- **旧项目补装**：上一版已开发/交付完的项目不用重做：先挑 3–5 条当前已验收核心流，新建独立测试文件并补齐清单，人审后 `--seal` 封基线；详见 [harness.md](.dsh/skills/all-in-fde/references/harness.md) §11「旧项目补装」。

## 文档定稿与去味（ai-flavor-guard）

`ai-flavor-guard` 不在开工时加载，在**文档成形、准备定稿的那一刻**触发：这一轮要交给人读的正式文档写完了，或者你要求「去 AI 味 / 太官方 / 别用黑话 / 太模板」。

落在本仓库的触发点有三个：`docs/` 下新增或改动说明类文档（方案、流程、SOP、安装教程）、README / AGENTS.md / CHANGELOG 正文改写、SKILL.md 与 `references/` 里给人读的说明段。写代码、改脚本、改配置、巡检、问答、还没定稿的草稿都不触发。

触发后做三步：判体裁选档（本仓库的说明与规范走 `tech`）→ 跑扫描器拿确定性结果 → 按报告改正文，改完复跑到 0 ERROR 才交付。

```powershell
python .dsh\skills\ai-flavor-guard\scripts\scan_flavor.py <文档.md> --profile tech
```

退出 1 就是还有 ERROR，改到退出 0。扫描器判不了语义（形容词背后有没有事实、术语有没有被误伤），那部分按 SKILL.md 的自检清单从头过一遍。文档正文永远不压缩，也不为过扫描而改事实、数字和术语。

### 交付物完整性审查（delivery 档）

软件工程交付、验收、标准、申报等正式文档包，在去味扫描之外再加一层。除原有字面/结构/安全/求和缺陷外，v0.4.0 加入：事实依据等级 E0–E5（合同/原始证据/批准设计/可研/草稿；资格与状态声明必须有同级证据）、DG-07 时态错位（方案写已完成实测、报告结果列写设计值）、DG-08 资质与环境声明缺证据、DG-09 汇总报告与权威文档一致、DG-10 内部假设登记（内部处置目标标明「对外以合同为准」，不得用常规值代填姓名/电话/印章/报告编号）。

**正文与批注边界**：正文不得留黄色高亮、【待补】、待定、TODO、孤立的 `/`；拿不准的、要问人的、待核实的内容写成 Word 原生批注（Markdown `{{批注: ...}}` → `kf-markdown-to-docx` 转批注），正文只留确定内容；无证据的据实写边界或删除，不编造、不补签、不合成截图。

```powershell
# DG-01/02/04/06/07/08：字面、结构、时态与资质候选（.md / .txt / .docx；--allow-yellow 仅草稿模式）
python .dsh\skills\ai-flavor-guard\scripts\audit_deliverable.py <文件或目录> --report report.md --json report.json
# DG-03：默认只做求和；跨文档对账必须给 facts.json（账本里的 authority 权威源不符=必须修；--auto-discover 仅候选）
python .dsh\skills\ai-flavor-guard\scripts\check_consistency.py <文件或目录> [--ledger facts.json] --report report.md --json report.json
# 回归测试
python .dsh\skills\ai-flavor-guard\tests\run_delivery_regression.py
```

严重度：`阻断` / `必须修` / `需确认` / `可选润色` / `误报保留`。脚本只做确定性检查与候选标记：无账本不跨文档比对，事实冲突只报「需确认」；证据、签章、生产参数由责任人看原件裁决。红线：不擦除生成工具指纹冒充人工，不伪造截图/签章，不代填未发生的「已完成」。报告分语言/字面/事实/证据四块看板，不给总分。详见 [delivery-integrity.md](.dsh/skills/ai-flavor-guard/references/delivery-integrity.md)、[evidence-triage.md](.dsh/skills/ai-flavor-guard/references/evidence-triage.md) 与作者向的 [author-guide.md](.dsh/skills/ai-flavor-guard/references/author-guide.md)。

## 开发者命令

以下命令面向**修改本仓库的开发者**，不是给用户用的。AI 在改完技能后自动执行校验，不需要人敲。

需要 Node.js ≥ 20、Bun、Python ≥ 3.10 和 git。

```powershell
# 校验
node scripts/install.mjs --check         # 安装与自检（只读）
node scripts/check-skills.mjs            # 元数据与索引一致性
node scripts/sync-index.mjs              # 重新生成 skills.json
node scripts/check-links.mjs             # Markdown 相对链接
node scripts/check-public-artifacts.mjs  # 对外产物无内网地址/本机路径
node scripts/check-context-budget.mjs    # 上下文预算

# 计费
node tools/dsh-cost/bin/dsh-cost.mjs watch    # 启动增量同步（后台）
node tools/dsh-cost/bin/dsh-cost.mjs status   # 检查 watch 状态
node .dsh/skills/token-budget/scripts/sync-vendor.mjs  # pricing.json 改完同步到 vendor

# 清理
node scripts/clean-tmp.mjs               # 查看临时产物
node scripts/clean-tmp.mjs --all         # 全部清空
```

## 新增或更新技能

1. 在 `.dsh/skills/` 下按 [docs/skill-spec.md](docs/skill-spec.md) 建目录
2. 放 `SKILL.md`、`META.json`、`PROVENANCE.md`、`CHANGELOG.md`
3. 改版本号、许可证、上游
4. 跑校验四件套 + `sync-index.mjs` + `check-context-budget.mjs`
5. 提交，格式见 [CONTRIBUTING.md](CONTRIBUTING.md)

技能目录必须自包含：外部依赖放进技能子目录（如 `vendor/`），不引用仓库外路径。

## 许可证

仓库根 [LICENSE](LICENSE)（MIT）覆盖自写文件。`.dsh/skills/` 里的技能沿用各自目录内的许可证，详见 [NOTICE.md](NOTICE.md)。
