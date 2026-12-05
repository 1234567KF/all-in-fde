# 变更记录

## [0.10.0]

**模式 C：契约先封、分工先行、模块 spec 按波次滚动 + spec-code 实时对应**（用户探讨定案）：

- **流程重排**：PRD 审定后不再全量写模块 spec——先写 4 个固定专题（全局契约）并**全局封版**（E2.5-global），然后**切片分工**（依据 PRD+全局契约，分工先行、不过度设计），模块 spec **按波次**编写、人审、**波次封版**（E2.5-wave-N）后才派发该波次票；Wave N 实现期间滚动写 Wave N+1 的 spec。spec.md 阶段 C/D/E 重构，slice.md 切片依据与计划锚点规则同步。
- **两级封版**：E2.5 证据分 `E2.5-global.json`（target: global）与 `E2.5-wave-<N>.json`（target: wave-N）；五个 item 按 scope 取义（全局阶段模块集合为空；覆盖率全局=PRD↔采集表、波次=本波次、最后一波=全量空）。校验器对缺 target 告警。
- **分层瘦身**：spec 只写决策性内容（规则/契约/四态/验收谓词），实现细节一律不进 spec；简单 CRUD 可薄到一页，六节是上限不是下限。spec-skeleton.md 同步。
- **spec-code 实时对应（E5-10 新检查项，39→40）**：两条通道——对齐性更新（代码对、spec 不准）同票回写 spec、bump updatedAt、交付回执记 `spec-sync: <路径>#<章节>`；决策性变更（业务语义变）停下报人走 prd-impact 重封。判据：diff 触碰契约/状态机/规则时回执必须有 spec-sync 或「无逻辑变更」声明，两者皆无 = E5-10 FAIL（校验器执法）。QA 独立复核增 spec-code 一致性核对。
- **派发前波次封版门**（slice.md）：票的 Spec 锚点切片时是计划锚点，派发前必须真实存在且该波次 E2.5-wave PASS。
- SKILL.md 先读现场/动作表/票铁律/描述同步；checklist 门表与硬约束第 8 条同步。

## [0.9.0]

**吸收复盘②（2026-12-02，人测连挂五次，R13–R20）**——根因：有头 E2E 只测「路是通的」，没测「人站在路口能不能找到路」；验收只覆盖成功路径的「形」，没覆盖失败与中间路径的「义」。

- **R13 页面四态矩阵**（verify.md E2E 节 + spec 模板 §4 + checklist E6-7）：每个工作台页面必测 空/中间/完整/异常 四态，全部要有可读解释——空态有解释+下一步入口；中间态写明「卡在哪一步、谁去做、点哪里」；异常给具体原因与解锁条件。
- **R14 可操作性断言**（verify.md + spec 模板）：判「人能不能按」不是「能不能 200」——disabled 与缺项一致且缺项文案可见（文案缺失=断言失败）；选择控件与提交控件区分（aria-pressed/role=radio + 「选好后点下方按钮」）；字段 label+占位示例+含义三件套；内部主键一律选择器不手填。
- **R15 跨期与边界必测形态**（implement.md 数据断言节）：金额/期间域用例必含同月、跨月、跨年、金额边界（0.01/上限/超限）、守恒；造数不许全用 today；期间口径（按创建/到账/开票取数）在 spec 写明并用跨期用例验证。
- **R16 手册字段表单源**（gen-manual.mjs 升级）：humanStep 增 `fields:[{name,example,meaning}]`，有输入的步骤缺字段表即报错；手册渲染字段说明表，与场景输入定义同源；发布前抽查 5 处按钮文案逐字相同。
- **R17 演示库只读纪律**（verify.md 新节）：验证用独立 DATA_DIR+端口并打印目标库路径；禁止在客户演示库上写；演示性写操作用演示账号+单独单据并登记 `.fde/reports/demo-mutations.md`。
- **R18 人测失败=回归锁**（implement.md 第 11 步 + verify.md）：人测发现的问题修完必须新增一条自动化断言（同页面/同状态/同判据）进场景库，断言路径写交付回执；无断言不算修完。
- **R19 入口唯一性**（spec.md §4 + access-matrix）：每个动作一个合理入口且页面名能解释动作；跨页入口在源页面给显式按钮；动作→唯一入口页映射进 access-matrix。
- **R20 复盘节奏与状态表**（delivery.md）：每次人测回合结束追加复盘；改进维护「改进/状态/证据」表，落地只认代码与断言，写进文档不算落地。
- **人测开始判据六条**（verify.md 新节）：主线+中间态全绿、四态有断言、字段三件套+禁用提示、跨期守恒用例、手册同源+文案抽查、目标人测零阻塞——六条同时满足才请人上手。
- `.fde/` 白名单扩充 reports/ 与 destructive.md（与 v0.8.0 R9/R17 落点对齐）。

## [0.8.0]

**吸收真实项目复盘（2026-11-30，24 条事故 / 6 条致命根因 / 12 条改进 R1–R12）**：

- **R1 E0 能力探测**：`e0-selfcheck.mjs` 升级为七项，产出 `.fde/env.json`（spawn 子进程 node/bun、符号链接、headless 浏览器、防火墙入站+局域网 IP、中文路径编码）。后续脚本按 env.json 选策略，不再「先跑挂再猜」；缺项 = E0-7 FAIL。
- **R2 E3 升为决策门**：此前是记录门，换栈不需人签 = 默认允许自建（致命事故根因）。现 skipped 必须带具名签名（与 E2.5 同规格）+ 票里「换栈决定」（成本+理由+人签）；校验器执法。阻断门 5→6，检查项 36→39。
- **R3 E6 强制浏览器层**：至少一条链路由真实浏览器从登录页第一个输入框完成、逐步截图；禁止读库/调接口替代 UI 输入（验证码/下拉/上传）；HTTP 级 E2E 只补 E5 不替 E6；E6-10 PASS 必须附浏览器 artifact（校验器拦）；降级须 SKIP+原因，不许冒充 PASS。
- **R4 手册由场景生成**：新增 `gen-manual.mjs`，验收手册从 UI 场景 humanSteps 渲染，与 headed 录制截图同源；手写手册视为缺陷。
- **R5 access-matrix 固定专题**：新增 `spec/access-matrix.md`（端×角色×应见菜单×应拦入口×职责链首动作），与 data-model/api-map/glossary 并列封版；E6 逐端逐角色断言菜单集合，换端登录须有指路提示而非空菜单。保留字增补。
- **R6 运行态一致性**：新增 `dev-health.mjs`（监听进程启动时间 ≥ 最近提交时间），每票收尾与 E6 前各跑一次；STALE 重启并记录——堵住「进程跑旧代码、新菜单全 404」。
- **R7 工具链红线**（implement.md）：中文文本一律 read/write/edit，禁 Get-Content+Set-Content 管道；日志重定向必须声明 UTF-8（UTF-16 让证据解析静默归零）；dev server 抢文件先停服再改；跑不起来先查 env.json。
- **R8 夹具预算与超时**：夹具文件数 >200 改按需复制；测试超时统一 60s，避免偶发红污染门禁。
- **R9 端/目录生命周期纪律**（scaffold.md）：--blank 重建前必须列「将被丢弃页面/模块」清单并人确认；破坏性操作记 `.fde/destructive.md` 带回滚命令。
- **R10 权限三件套**（spec.md）：权限建模为（资源:动作 × 端 × 角色）三元组；禁止通用状态流转 HTTP 端点，跨环节写操作须具名 action；接口负例按端拆。
- **R11 种子可作业**：种子验收从「角色都能登录」升级为「每角色至少一条可被其处理的业务数据」，缺一项 = 冒烟失败（E6-2）。
- **R12 职责链验证**：岗位角色按业务链给最小权限集，每个角色用真实请求完成职责链第一个动作（E6-4）。

## [0.7.2]

**提案卡工作量改为报价口径**（用户试用反馈）：

- 提案卡「预估工作量」改为**报价参考**：按人工产能基线换算——1 人天 = 10 个简单 CRUD 模块，或 3 个复杂模块（简单=单表增删改查+列表；复杂=状态机/审批/跨模块联动/报表）。人天 = 简单×0.1 + 复杂÷3，向上取整到 0.5 天。卡上标注「人工产能口径，仅供报价，非 AI 工时」。
- **AI 实现不按人天估时、不按人天排期**：切片派发只看票依赖与上下文容量；常见错新增「拿报价人天给 AI 排期」。
- `gen-understand-card.mjs` estimate 渲染标签同步改为报价口径；页脚版本号修正。
- 修复 understand.md 悬空引用：`gen-proposal-card.mjs` 不存在，改为复用 `gen-understand-card.mjs`（solution/estimate 字段）或同款风格手写 HTML。

## [0.7.1]

**白皮书核心要义自检后的两处补漏**（对照「四权分立 / 快准顺省」）：

- **E2.5 封版门脚本执法**（补「需求对齐权」执法缺口）：此前 `verify-evidence.mjs` 的文件名正则与 `GATE_IDS` 都不认 E2.5，`E2.5-sealed.json` 被静默忽略——宣称阻断却纯荣誉制。现纳入执法：识别 `E2.5-*.json` 与 5 个 item（E2.5-1 PRD封版 / -2 业务spec封版 / -3 固定专题封版 / -4 追溯非空 / -5 覆盖率差集空），门级 PASS 必须带封版人签名 `signature.by`（脚本不许自封），E2.5-5 PASS 应附覆盖率摘要或 S15 豁免。checklist 检查项 31→36，新增合法性硬约束第 5 条；spec.md 第 20 步写明 item 与签名。四夹具实测：合规过、缺签名/缺项/FAIL项均拦。
- **「人的三处」重写为「人的三类触点」**：旧段落与 12 步流水线矛盾（声称人只审采集表五页，实则理解卡/提案卡/PRD/spec 都要人审）。改为拍板（各设计决策审定）/走查（每票）/封卡（验收）三类，与白皮书「人的心流用在设计决策、检查、抽查」对齐；明确 AI 只勾①、②③人来、封版封卡须具名签名。
- checklist 标题「四道阻断门」→「五道阻断门」（E2.5 加入后遗留笔误）。

## [0.7.0]

**PRD/spec 章节模式与数据设计补位**（来自营销模块实战反馈）：

- **P0-1 spec 固定专题**（`spec.md` 阶段C 步骤13）：新增 `data-model.md`（逐列定义+索引+迁移计划）、`api-map.md`（全量路由×权限码×schema）、`glossary.md`（编号族速查+易混词）。与业务模块 spec 并列生成、并列审定、并列封版。裁决顺序：物理列名看 data-model，业务口径指回 S8/S9，冲突改 data-model 不改采集表。
- **P0-2 PRD 分卷模式规范化**（`spec.md` 阶段B 步骤6）：重写为双模式（单文件 / 分卷）。分卷模式吸收真实多端项目验证过的结构：7 个固定横切卷（00-decisions / 01-roles / 02-flows / 03-ia-pages / 08-rules / 09-acceptance / 10-delivery-openitems）+ 端×域纵切卷。配套 SSOT 声明、HOLD 编号、每卷管/不管声明。新增 `assets/prd-split-manifest.md` 模板。
- **P0-3 变更传播链**（`spec.md` 阶段D 步骤18）：新增 `scripts/prd-impact.mjs`，grep spec/tickets 中的章节或编号，输出受影响文件清单。封版后改 PRD 必须先跑它。spec 元信息新增机器可读字段 `prd_refs`。
- **P1-4 核验戳脚本执法**（`spec.md` 阶段A 步骤3、`intake.md` 出口判据）：新增 `scripts/check-review-stamp.mjs`，校验采集表 xlsx 指定 sheet 的「客户核验」列。阶段 A→B 门禁从「AI 自认为审过」变成「脚本说审过」。
- **P1-5 UI 事实源裁决块**（`spec.md` 步骤12 模板 §4）：spec 模板 §4 固定三行裁决块（业务展示口径=S7；视觉=DESIGN.md+packages/ui；冲突时前者赢业务后者赢呈现）。
- **P1-6 spec 覆盖率核验**（`spec.md` 阶段C 步骤16、阶段D 步骤19）：新增 `scripts/spec-coverage.mjs`，AC/BR/REQ/页面双向差集报告，差集非空不许封版。新增 `assets/spec-skeleton.md` 六节模板。
- **P2-8 保留字清单**（`spec.md` 阶段C 步骤11）：data-model / api-map / glossary / INDEX 为固定专题专用名，业务模块不得使用。
- **checklist.md E2.5 增强**：固定专题 sealed + spec-coverage 差集为空纳入封版检查项。
- **scripts/README.md**：新增 prd-impact / check-review-stamp / spec-coverage 三个脚本条目。

## [0.6.0]

**12 步流水线 + liquid-glass 理解卡 + 六个人审触点**：

- **12 步全流程对齐**：人梳理需求 → AI 理解提问 → 人回复 → AI 粗提案 → 人审定 → AI 采集表 → 人审定 → AI PRD → 人审定 → AI 原型 → 人审定 → AI spec → 人审定 → 封版 → 切片→交付。每步都有明确的人审触点，未审定不许进下一步。
- **理解卡拆为两阶段**：§A 理解+提问（HTML 卡片或 DSH 交互选择题）→ §B 粗提案（HTML 卡片）。不再合并成一张卡。
- **liquid-glass 设计系统**：理解卡 HTML 模板全面采用 liquid-glass-starter 的 theme-tokens.css 变量体系（玻璃面板、翡翠绿主色、Inter/Manrope 字体、语义色阶），与脚手架生成的项目视觉一致。
- **spec.md 重写**：四阶段改为 A(采集表人审) → B(PRD+原型+各自人审) → C(spec+人审) → D(封版)。每个人审触点显式化为阻断性步骤。
- **intake.md 重写**：只负责"从已审定提案生成采集表"，不再从零收原文。前提是 understand.md §B 已完成。
- **SKILL.md**：先读现场增加到 18 个中间态；七步表格扩展为 9 行（收活拆为理解/提案/出采集表三步）。
- **流程图 HTML**：按 12 步重做，liquid-glass 风格，区分人步（橙色渐变）和 AI 步（蓝色渐变）。

## [0.5.1]

**新增理解卡环节（v0.5.1）**：

- **新增 `references/understand.md`**：在收活之后、填采集表之前，AI 主动生成 HTML 理解卡（用 `present` 展示），让人快速确认 AI 的理解是否正确、有没有遗漏、方案设想是否合理。六个区块：核心理解 / 关键疑问 / 初步方案 / 范围边界 / 利益相关者 / 下一步行动。
- **新增 `scripts/gen-understand-card.mjs`**：接收结构化 JSON，输出单文件深色主题 HTML，零外部依赖。
- **SKILL.md**：先读现场增加「理解卡未确认」「理解卡已确认」两个中间态；七步表格拆分为「收活·理解卡」+「收活·出brief」两步；加载规则表增加 understand.md。
- **intake.md**：前提改为「理解卡已确认」，从理解卡提取内容沉淀到 brief + S0，不再从零收原文。
- **spec.md**：阶段A入口改为「brief.md 齐（理解卡已确认）」。
- **设计理念**：贯彻「先理解、先提问、先设想方案」，让人在填表前就与 AI 共脑同频；HTML 卡片比纯文本 brief 更易读、主次分明；理解卡不落盘为证据，确认后内容进 brief/采集表即可。

## [0.5.0]

**三级真源 + 封版门禁 + ponytail 档位联动**：

- **核心真源从采集表迁移到 PRD → spec**：采集表只是输入，PRD 是第一级真源（可单文件 `prd.md` 或分块 `prd/<章节>.md`），`spec/<module>.md` 是第二级真源（按业务模块命名）。切片依据改为 PRD + spec 的整体技术方案，不再是采集表行号。
- **新增 E2.5 封版门禁（阻断）**：PRD + 所有 spec 必须标记 `status: sealed`、追溯完整后才能进切片。未封版就切片 = 流程错误。证据文件 `E2.5-sealed.json`。
- **spec.md 重写**：拆成四阶段（填表→出PRD→出spec→封版），含 PRD 推荐结构、拆分规则、元信息块格式、spec 推荐结构、封版检查清单。
- **ponytail 档位联动**：推理档 off→lite / low,high→full / max→ultra。Worker persona 同步更新，按派发 prompt 里的档位切换。
- **slice.md**：切片入口从「采集表+PRD已定」改为「PRD+spec已封版」；分组依据从 S7 页面行改为 spec 模块边界；票的 Spec 字段路径改为 `spec/<module>.md#章节`；新增 ponytail 档位联动表。
- **SKILL.md**：先读现场增加 PRD/spec/封版三个中间态；七步表格校准行更新；阻断门从四道变五道。
- **checklist.md**：新增 E2.5 封版条目；阻断门表更新为五道。
- **starter-map.md**：两处约定从「规格模板二选一」改为「三级真源」。
- **intake.md**：明确收活出口是 brief+S0，不是 PRD。
- **fde-presets**：Worker persona 更新 ponytail 档位联动指令。

## [0.4.1]

复核 v0.4.0 时发现 5 处没收干净，补掉：

- `verify.md` 的 QA 预设名写成 `fde-verify`（实际是 `fde-qa`），`implement.md` 写成 `fde-逐单`（实际是 `fde-worker`）——派发时会指向不存在的预设。
- `scaffold.md` 的一处换行被写成字面量 `\n`，两条常见错粘成一行。
- `PROVENANCE.md` 仍引用已删除的 `sync-runtime.mjs`，且 bundles 路径停留在重命名前。
- `e7-fresh-copy.mjs` 把退出码判定写成 `!== 1`：包管理器退出 2/127 时会被当成成功，属于会制造假绿的缺陷；改为「非 0 即失败」。
- E5-2 时效、E5-9 时序此前只有文字要求，`verify-evidence.mjs` 并不核对；现在脚本兜底：日志 mtime 与 `started_at` 超 20 分钟、E5-9 指向的复核记录不存在、复核文件晚于证据落盘，`--strict` 下直接报错。\n- 新增 `scripts/safe-remove.mjs`：删目录前断言「文件都已入库」「不是当前工作目录或其祖先」，把「删除类操作前置断言」从建议变成可执行动作。

## [0.4.0]

来自一次真实项目（一码通溯源系统）的复盘反馈，逐条落成判据/脚本：

- **验收卡有可执行落盘路径**：新增 `scripts/card-evidence.mjs`。人填卡片 → 脚本合成 E6 证据（带 `signature`），未点选拒绝封卡、有问题写 FAIL；其余九项只能来自脚本证据。此前没有落盘工具，出现过「脚本把 E6-9 判 PASS」的假证据。
- **E6-9 只能由卡片产出**：`verify-evidence.mjs` 校验 `by.kind` 与 `signature`；脚本产出的 E6 里 E6-9 只能是 SKIP/FAIL。
- **一条门一个文件**：`verify-evidence.mjs` 检测同 `gate+target` 重复 `revision`，`--strict` 下报错；文档要求重跑覆盖同名文件。
- **E5-2 时效**：明确「check 日志必须在 20 分钟内」，`implement.md` 要求记录日志路径与时间。
- **E5-9 时序**：先复核、后出证据；同屏实现时复核必须换模型只读，并写明「实现与复核未隔离」。
- **票面纪律**：`check-tickets.mjs` 拦第三态符号（◐）、勾①无回执、挂 REQ 超过 3 个前缀的批次票告警；`slice.md` 增加「一票一条演示路径」硬规则与批次票反例。
- **E7 干净目录复跑**：新增 `scripts/e7-fresh-copy.mjs`（复制时不带依赖/数据/.git，可 `--run` 装与跑门禁）。
- **E6 十步判据**：`verify.md` 补齐「控制台 A 类错用 Playwright console 监听」「E2E 需无头/有头 parity」的具体做法。
- **换栈证据序列**：`checklist.md` 新增换栈/换目录/换进程模型时的阶段前缀与 `supersedes` 规则。
- **临时产物**：`SKILL.md` 增加收尾核对 `git ls-files .fde-tmp` 为空；明确还原被跟踪文件用 `git checkout`，禁止文本管道（会导致换行丢失、忽略规则失效）。
- **坐标与端口**：`scaffold.md` 要求把 `name@ref`、命令与端口写进 `.fde/starter.json`。
- **retro 节奏**：起架后、每批迁移后、验收后、交付后各补一条，不只交付时跑一次。

## [0.3.3]

- 脚手架坐标增加第 4 档兜底：技能自带的 `.dsh/starter/liquid-glass-starter`，开箱即用、零配置。
- 仓库新增 `AGENTS.md` 与 `scripts/bootstrap.mjs`：giget 下载后由 AI 读 AGENTS.md，自动跑 bun 安装与空门禁自检。

## [0.3.2]

- 脚手架改为**本机完整副本**：从内网下载一次后，运行期零网络（模板本地、端口分配默认关闭）。不做删减式脱敏，CI/部署/端口分配器都保留，只是默认不触发。
- `starter-info --check-reach` 只检查本机副本存在性。

## [0.3.1]

- 试验过「删减式脱敏」：去掉 CI、部署脚本与端口分配。该做法丢能力，已被 0.3.2 取代。

## [0.3.0]

- 修「起架缺坐标」：新增脚手架坐标契约（`.fde/starter.json` → 本机 → 环境变量），`scripts/starter-info.mjs` 负责解析与可达性检查；没有坐标时退出码 3，强制先问人不许自建。
- 新增 `references/starter-map.md`：目录职责、改动落层、门禁分工，以及规格模板与模块实现归属两处约定。
- `scaffold.md` 重写：取法、生成、多端、空门禁、E3 证据必须记 `starter` 或 `skipped`。
- `slice.md` 的票命令改为真命令；`checklist.md` 的 E0-5 改为「脚手架可达」，E3 增加记录要求；`e0-selfcheck.mjs` 接入可达性检查。

## [0.2.2]

- 对接 `token-budget`：开工 `plan`，收尾/用户说“统计”执行 `stat.mjs`，生成当前工作空间看板。
- 加载规则允许主动加载 `token-budget`；新会话只说“统计”由 `token-budget` 直接出看板。

## [0.2.1]

- 新增 `scripts/ensure-tmp.mjs`：建 `.fde-tmp/` 并把相对路径写进本机 `.git/info/exclude`，保证临时产物不进对方版本库；不改 `.gitignore`，支持子目录与 worktree。
- `SKILL.md` 明确「开跑第一步跑 ensure-tmp」，四条硬规矩同步收紧。

## [0.2.0]

- 新增临时产物约定：中间产物只写工作区根目录 `.fde-tmp/`，附 `scripts/clean-tmp.mjs`（预览 / `--all` / `--older-than`）。
- 四份 reference 补上落点：实现日志、验收截图与 trace、规格草稿、交付打包临时件。

## [0.1.0] - 2026-11-19

- 首版：入口 `SKILL.md`（Router）+ 七份 reference（收活 / 校准 / 切片 / 起架 / 逐单 / 验收 / 交付）+ 需求采集表模板资产。
- 证据 schema、门禁 ID、任务卡融合、数据断言、无头/有头分工，均按 `docs/all-in-fde-v1-实现方案.md` 落地。
- 补 `LICENSE`（MIT），随仓库公开分发。
