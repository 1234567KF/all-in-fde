# 变更记录

## [0.15.2] - 2027-01-02

### Fixed

- `scripts/e7-fresh-copy.mjs`：改用逐项递归复制替代带 `filter` 的 `fs.cpSync`（Node 26 Windows 下会直接崩溃退出 127），保留原有跳过规则（`.git`/`node_modules`/`dist`/`.fde-tmp`/数据库文件等）与符号链接处理。

## [0.15.1] - 2027-01-02

### Changed

- 双宿主适配（DSH / QoderCN）：派发段、`present`、`ask_user_question` 写法改宿主中立（QoderCN 用自定义 Agent 与 `present_visualization`，没有角色时走既有的同屏执行规则）；新增 `scripts/lib/host.mjs`；`scripts/starter-info.mjs` 本机坐标增加 `~/.qoder-cn/all-in-fde/starter.json` 候选。状态机、门禁与证据规则未变。

## [0.15.0] - 2026-12-30

### Changed

- **入口对齐卡**：`references/understand.md` 阶段 A 增目标复述、问题复述、已知约束、歧义/矛盾四要素；关键疑问改为每轮 3–5 条能改变结果的决策问题（带推荐假设），其余进 S13；领域词汇可选先列 5–10 个内行术语。`intake.md` 的 brief 必须含目标/问题/约束/歧义收敛结果。
- **结果约束工单**：`references/slice.md` 要求票面与 brief 四块齐全——目标、约束（含硬门禁/安全/合规/不可逆边界）、验收证据、交付路径；不写死实现步骤、不贴代码片段。`implement.md` 明确 Worker 领票时决定内部设计与方法，质量护栏与硬门禁不变。
- **术语表**：`references/spec.md` 要求 PRD 附录 B 与 glossary 使用人确认术语、用户原话或一手来源，不熟悉行业先核对内行常用词；拿不准留在 S13。
- **主 SKILL** 增工作方式摘要；硬门禁、契约、权限、安全、合规与不可逆边界明确不参与放权或删减；七道阻断门与 46 个检查 ID 未变。

## [0.14.2] - 2026-12-30

### Changed

- 上下文优化：description 从 478 字符降到 253 字符。保留原有触发语、「不用于」边界与主流程，配套技能列表收成“按需自动调用调研、PDF 解析、Word/PDF 导出、去 AI 味、知识库”。`SKILL.md` 另做两处等价措辞调整（验收卡上的点选、不得修改），流程不变；`META.json` 描述同步。

## [0.14.1] - 2026-12-27

### Added

- `references/harness.md` 增 §11「旧项目补装（上一版已交付完成的系统）」：不改业务代码、不改已签字旧证据，按“补录基线”接入：盘点能力矩阵/已有测试 → 选 3–5 条当前已验收核心流 → 新建 harness/ 与独立测试文件 → 先 check 看到未封装 → 人审 expected 后 `--seal` → 真实运行留报告并追加为 E6/E7 附件 → 之后维护按 harness 规则走；含给 AI 的复制提示词与无 E2E/无能力矩阵的降级办法。

## [0.14.0] - 2026-12-26

**P0：新增独立验收 harness 与旁路测试规则（不改门编号，先试点）**

- 新增 `references/harness.md`：工程根 `harness/` 薄层（复用已有 `e2e/`，不复制业务代码、不新建测试框架）；`manifest.json` 的 lane（capability_ref → test → expected → owner）+ 人批准 `--seal` 冻结基线；旧 lane 不可由 AI 改绿，合法变更 `--seal --by --reason` 记入 `changes[]`，新功能只追加 lane；旁路隔离、人怎么跑、E6/E7 证据附件关系。
- 新增 `scripts/harness-check.mjs`：校验 manifest 必填字段/唯一 id/能力矩阵 CAP-ID/测试文件存在/active lane 基线与哈希匹配；`--seal` 封装/更新基线；`--report`/`--json` 输出红绿灯；退出码 0/1/2。P0 只做静态检查，不执行测试。
- 新增 `assets/harness-manifest-template.json` 与 `tests/harness-check.test.mjs`（未封装失败、封装后过、改测试/期望变红、无理由重封被拒、带理由重封留痕等回归）。
- `SKILL.md` 加载规则/什么算完接入 harness；`verify.md` 把 harness 结果作为 E6 证据附件并加验收判据；`delivery.md` 交接说明与 E7 副本复跑要求；`implement.md` 交付后维护票改前/改后跑基线、旧 lane 不变、新行为追加；`scripts/README.md` 登记脚本。
- 决策按用户确认：harness 放独立薄目录；不新开门 ID（P0 证据附件）；严格冻结核心基线；先试点再进 starter（P1）。

## [0.13.1] - 2026-12-25

### Changed

- 加载规则把「要读 PDF」改为「**遇到 PDF 自动读（硬规则）**」：本地目录、网页/下载来源、需求附件、验收交付材料、扫描件里出现需要阅读的 `.pdf` 时，自动加载 `kf-pdf-reader` 解析（不用等用户点名）；先读 markdown，重点图表看 images 原图。description 同步改为「遇到 PDF 自动本地解析」。

## [0.13.0]

**接入 PDF 图文解析技能 kf-pdf-reader**：

- SKILL.md 加载规则增「要读 PDF」时机：需求附件、论文/报告、合同、验收材料、扫描件等已有 PDF → 先本地 MinerU 解析成 Markdown + 结构化 JSON + 图片（`kf-pdf-reader`）；图片内容交能读图的模型或人核对。
- description 增列 kf-pdf-reader。

## [0.12.9]

**纳入知识库技能 kf-kb-envoy（只保留清爽框架，不含本机知识库数据）**：

- SKILL.md 加载规则增「知识库」时机：项目里有 `kb/` 目录（`raw/` 原件、`wiki/` 结构化知识），或要沉淀/查阅知识、审核/润色知识库页面、做 9 项 lint 时加载 `kf-kb-envoy`。
- description 增列 kf-kb-envoy（知识库沉淀、查询与 9 项 lint）。

## [0.12.8]

**接入文档、调研、去味三个配套技能，可按时机自动调用，也可独立调用**：

- `SKILL.md` 加载规则改写：允许在合适时机加载 `kf-research-router`（需求涉及外部事实、标准、法规、选型对比）、`kf-markdown-to-docx`（PRD、验收手册、交付文档要导出 Word/PDF）、`ai-flavor-guard`（对外文档定稿前扫描去味）、`kf-markdown-to-xlsx`（交表格）。未装就跳过并注明「未装」，不阻塞；也都可以由用户显式单独调用，不依赖 all-in-fde。
- 文档交付约定写进 SKILL.md：无特殊说明用标准文档格式（`标准文档模板.docx`，不自动编号）；用户给了模板、版式、规范或样例就严格按给定格式；需要给人留的反馈写成文档批注（`{{批注: 内容}}`），不混进正文，不暴露 AI 身份。
- 调用点写进各 reference：`understand.md`（调研提前做）、`spec.md` 阶段 B（PRD 导出与去味）、`verify.md`（验收手册/报告导出）、`delivery.md`（交付三件套导出）。

## [0.12.7]

**复盘⑤（2026-12-22）：把「全绿仍漏场景 / 客户卡死向导 / 服务随会话退出」落成判据与门**：

- `references/checklist.md` 增 12–16：E6-11 场景全集三方闭合（R37）、覆盖范围声明（R38）、整轮断言场景自持（R39）、就绪信号结构化（R40）、驱动自身不变量测试（R41）；E5-11 入口选项与创建守卫同源 + 非法入口用例（R42）。
- `references/verify.md`：「什么算完」增 R37–R44 检查项；「人测开始判据」增第 7 条（服务健康检查通过且独立于 agent 会话）；「常见错」增 6 条：注册表内部一致≠场景完整、能力覆盖数字冒充流程范围、整页断言/写死 id、侧边栏文案当就绪、服务挂会话、生成物字段解析失败不报错/口径多源。
- `references/implement.md`：状态机条补「入口选项与创建守卫同源」——前端不渲染非法入口类型，后端创建接口显式 400，用例覆盖非法入口，守卫变更后扫描存量非法数据。
- `references/delivery.md`：新增「验收服务生命周期（R43）」（detached 启动、start/health/stop、交接件命令）与「生成物自校验与口径单点化（R44）」（时间/计数可解析、轮次范围单点配置）；「什么算完」同步。
- 来源项目：真实交付项目的人工验收；2026-12-16 整轮 13 场景 / 250 步全绿、s2–s8 重新登记并通过「脚本目录 → 注册表」反向扫描、场景自持断言、复评入口坏草稿修复。复盘全文见该项目 `docs/retro/` 下的复盘⑤。

## [0.12.6]

**术语统一：原子工作单元叫「任务票/票」，不叫「卡」**（用户审定术语）：

- SKILL.md「票」节增术语约定明文：派发给一个实现者的原子工作单元叫**任务票**（简称**票**）；「卡」只用于卡片工件（理解卡/提案卡/验收卡），与「票」不混用；分组叫波次/批次；WBS 是分解方法（树）不是单元名；对外白话可说「任务」，技能正式术语用「票」。
- 修 `docs/starter-to-fde-建议清单.md`「领任务卡」→「领任务票」。
- 对外宣讲 PPT（archive/docs/人人都是FDE-LiquidGlass.pptx）工作单元「卡」统一改「票」（18 处：拆票/一张票/每票/票收口/读票/依赖票等），关卡/理解卡/提案卡/卡片/KPI卡/卡在 保留不动。
- 审计确认：技能操作层（slice/spec/verify/implement/checklist）本就用「票」指工作单元、「卡」指卡片工件，本次补明文约定 + 清零星「任务卡」，使技能与对外材料口径一致。CHANGELOG 历史条目保留原貌。

## [0.12.5]

**按「稳定/一致/实时同步」原则自查并补齐缺口**（用户要求自查最近测试优化是否达到「需求变→代码变→spec同步→测试脚本同步→文档更新」）：

自查发现 3 个真缺口，本次补齐前两个（第三个如实标注边界）：

- **缺口1 文档不同步（已修）**：
  - 脚手架 AGENTS.md 命令段补 `test:e2e:report`/`e2e:coverage`/`e2e:check`（此前只有 test:e2e/headed/install）。
  - 仓库 `docs/证据schema与门禁ID对照.md` 从「31 条 v0.1」整体同步到「46 条七道门 v0.12」：补 E0-7、E2.5（6 项）、E2.6（3 项）、E3（2 项）、E5-10/11、E6-11，更新 E6-4 首末动作/头部计数。此前缺整门 E2.5/E2.6/E3。
- **缺口2 能力矩阵↔注册表无机械关联（已修，最核心）**：
  - `e2e/scenario-check.mjs` 增 cap 覆盖核对：读 `spec/capability-*.md`，每个「已实现」能力（cap ID）必须在 `scenarios.json` 有对应场景，否则 FAIL。闭合「需求→能力矩阵→注册表→脚本」链条——需求加新能力但测试没跟上即拦截（此前 capability-diff 不读 scenarios.json，「场景覆盖能力矩阵」只是 prose）。
  - starter 补示范能力矩阵 `spec/capability-auth.md`/`capability-user.md`（与示范场景 cap ID 对应）。
  - verify.md/checklist.md/scripts/README.md 同步 cap 覆盖核对说明。
- **缺口3 run 内数据隔离（如实标注边界）**：reset-db 保证跨 run 清理重置；run 内场景共享库，「场景自包含」仍是 prose 约定（无机械强制）。已在 verify.md 注明，不夸大为全自动。

实测：当前 4 场景 + 4 能力 cap 覆盖核对 PASS（退出 0）；负例（能力矩阵加 CAP-USER-03 已实现但注册表无场景）核对 FAIL（退出 1，缺口 1），证明需求→测试链条执法生效。

## [0.12.4]

**场景注册表从「输出文档」升级为「脚本编写的硬契约」**（用户追问：表格只是输出文档，写脚本时会考虑并严格执行吗？答：此前不会，靠自觉；本次加机械执法）：

- 此前 `scenarios.json` 只被 coverage.mjs 渲染成表给人看，写脚本没有机制强制「注册表每场景每步骤都被脚本执行」——表是表、脚本是脚本，两张皮。注册了但脚本漏写只显示「未执行/场景级」，不拦截。
- **新增 `e2e/scenario-check.mjs`**：把注册表当契约逐条核对脚本——① 每个注册场景有对应用例（scenario 注解）且通过；② 每个注册步骤（seq）有对应 test.step（标题以 seq 开头）；缺任一即 FAIL（退出 1）。孤儿用例（带注解不在注册表）WARN。产出 `e2e-report/scenario-check.{md,json}` 作 E6-11 artifact。无注册表自动跳过。
- **`test:e2e:report` 串上契约核对**：`playwright test && coverage && scenario-check`，核对失败阻断整条命令。新增 `e2e:check` 单独跑。
- **技能固化**：verify.md 增「注册表是脚本编写的硬契约」——写脚本必须先读 scenarios.json，逐场景写用例、逐步骤写 test.step、断言每步 expect；checklist.md E6-11 增场景契约核对要求；scripts/README.md 同步。
- 边界诚实：机械核对判「场景/步骤有没有被执行」；「期望结果是否被*正确*断言」属语义判断，脚本判不了断言内容，由 qa-judge 复核。

实测：当前 4 场景核对 PASS（退出 0）；负例（注册幻影场景 S-99 无用例 + S-01 漏步骤 A9.9）核对 FAIL（退出 1，缺口 2）。

## [0.12.3]

**覆盖表通用化 + 按需启用 + 真实场景填满矩阵**（用户纠正：字段名按项目实际定义，不套电商；总分结构只参考逻辑，复杂流程才用）：

- **通用化**：verify.md 覆盖表条目明确——`opTypes`/`precondition`/`branch` 由项目能力矩阵决定（审批项目[提交,审批,驳回,撤回]、电商[仅退款,退货,换货]、工具[创建,编辑,删除]），**逻辑参考总分结构，字段名不得照搬别的行业**。新增 `assets/scenarios-template.json` 通用模板（占位字段 + 字段含义说明）。
- **按需启用**：涉及审批/驳回/逆向流程等复杂逻辑分支才用总分模式；简单项目无状态分支不建注册表，覆盖表自动退化为平铺，不硬套总分。
- **示范矩阵改用真实功能**：starter 注册表 opTypes 从凭空的[登录,禁用账号,改密]改为真实的[登录,个人资料编辑]（starter 用户模块只有 GET/PUT /me，无禁用/改密端点——不能造假覆盖）。新增 `e2e/scenario-profile.spec.ts`：S-03 改名保存并持久化（reload 后名称为新值，真实数据断言）/ S-04 清空名称保存按钮禁用（缺项拦截，可操作性断言）。矩阵两列均由真实场景填满。
- 修 strict-mode 冲突：个人设置页有多个「保存」按钮（个人资料/登录密码），定位器限定到 #displayName 祖父容器内。

实测：有头全量 10 条（4 场景+4 冒烟+2 视觉）连跑全绿；总分矩阵 登录/个人资料编辑 两列填满，四态 完整6/异常2/空0/中间0；typecheck:e2e 通过。

## [0.12.2]

**E2E 覆盖表改总分结构 + 状态驱动分支**（用户提供一份电商逆向流程的人工测试脚本作范式：总表是场景×操作类型覆盖矩阵+前置状态驱动分支，分表是组→子步骤层级明细期望vs实际）：

- **coverage.mjs 重写为总分模式**：提供 `e2e/scenarios.json` 注册表时启用——
  - 总表 = 场景覆盖矩阵（行=场景含前置状态，列=操作类型，✓/✗/空 标覆盖与通过）+ 场景注册明细（编号·场景描述·前置状态·操作类型·分支·能力矩阵行·正向编号·测试人·轮次·状态）。前置状态驱动分支：同一操作在不同前置状态下期望不同（仅退款审核：发货单未审核→自动同意，已审核→拒绝）。未覆盖操作列留空即暴露缺口。
  - 分表 = 每场景步骤明细，组(A-1/A-2)→子步骤(A1.1/A2.1)层级，列 顺序号·业务步骤·操作岗位·系统·期望结果·实际结果·是否通过·证据。期望来自注册表（测试脚本），实际来自 Playwright 运行。
  - 无注册表退化为平铺表（兼容简单套件）。平铺用例表始终作附录保留。
- **注册表单一事实源** `e2e/scenarios.json`（与 gen-manual 同源）：场景 id/name/role/precondition/op/branch/cap/forwardRef/tester/rounds + groups[].steps[]（seq/do/role/system/expect/doc）。用例注解 `{type:'scenario',description:'S-01'}` join 注册表；test.step 标题以子步骤 seq 开头供步骤级实际结果匹配。
- **示范场景** `e2e/scenario-login.spec.ts`：登录操作的状态分支（S-01 密码正确→成功落工作台 / S-02 密码错误→拒绝并提示），test.step 层级 + scenario/precondition/op/branch/cap 注解。注册表示范 opTypes=[登录,禁用账号,改密]，后两列空暴露覆盖缺口。
- **技能固化**：verify.md 覆盖表条目改写为总分结构约定 + 状态分支场景写法。

实测：有头全量 8 条（2 场景 + 4 冒烟 + 2 视觉）连跑全绿；总分覆盖表正确渲染矩阵+注册明细+分表层级步骤（期望vs实际）+平铺附录；四态 完整4/异常2/空0/中间0 如实显示。

## [0.12.1]

**E2E 数据可复跑 + 覆盖表格**（用户要求：有头全量用例要有人工可读的覆盖表；测试数据每次可复跑）：

- **数据可复跑**：脚手架新增 `e2e/reset-db.mjs`，由 `playwright.config.ts` 的 `webServer.command` 前置调用（`node e2e/reset-db.mjs && bun run dev`）——每次运行前删 E2E 隔离库（`.e2e-artifacts/db`），API 冷启动重新播种，整条套件从同一份干净种子起步。此前注释声称「删库重建可自动执行」但根本没实现，库残留导致业务用例复跑必挂。只删隔离库，不碰开发库/演示库；启动打印目标库路径。
- **覆盖表格**：脚手架新增 `e2e/coverage.mjs`，读 Playwright JSON 报告（config 已内置 json reporter，始终输出）渲染人工可读覆盖表（Markdown + 自包含 HTML，落 `e2e-report/`，在 outputDir 之外以免被下次运行清空）。列：用例·文件·模式(无头/有头)·状态·耗时·**能力矩阵行·四态·角色·页面**·证据(截图)。业务场景声明注解 `cap/state/role/page` 即可 join 到 E2.6 能力矩阵、统计四态覆盖；四态空缺可见，不许只报「全绿」。
- 脚本：`e2e:coverage`（单独生成）、`test:e2e:report`（有头+覆盖表）。冒烟用例补 role/page/state 注解作示范。
- **技能固化**：verify.md E2E 节增「数据每次可复跑」「覆盖表格作 E6 证据」两条；checklist.md E6-11 硬约束增覆盖表与重置要求；scripts/README.md E2E 条目同步。覆盖表与串跑日志一起作 E6-11 artifact。

实测：有头全量 6 条连跑两次均 6 passed（重置生效）；覆盖表四态统计 完整 3 / 异常 1 / 空 0 / 中间 0（冒烟不覆盖空/中间态，如实显示）；reset-db.mjs 单独运行确认删库。

## [0.12.0]

**验收参照系纠正 + 七道门**（真实交付项目复盘③④，R21–R36 落地）：验收全绿仍漏 6 条业务常识、验收连挂两轮，根因是「验收从实现者的票出发」的自证闭环，以及状态机/验收环境不是唯一事实源。

- **新增阻断门 E2.6 能力矩阵**（R21/R29，最关键）：把 PRD + 用户指南拆成能力清单（角色·页面·操作·前置·结果·来源），与实现做**双向差集**（清单有实现无=漏项；实现有清单无=补清单或删功能），**每模块差集空才进 E6**。验收参照系从「我写的票」改为「用户手里那份指南」。新增 `scripts/capability-diff.mjs`（核对锚点存在/来源齐全/反向覆盖/关系落地，PASS 须确认人签名）+ `assets/capability-matrix.md` 模板。证据 `E2.6-capability-<module>.json`。 <!-- nocheck -->
- **关系矩阵先行**（R22）：`data-model.md` 固定一节，每实体回答「和谁有关系、几对几、谁依赖谁」；实现里孤立实体对 = E2.6-3 / E5 FAIL。 <!-- nocheck -->
- **反向操作清单强制化**（R24/R31）：采集表新增 **S16-反向与运维操作** 表（拒绝/驳回/撤回/停用/启用/改密/重置/沿用/扩项/撤销/终止），每个业务对象至少答一次，不答不许过 E2.5（新增 **E2.5-6**）；PRD 模板 §3.2.1 固定栏同源。 <!-- nocheck -->
- **状态机唯一事实源 + 可进入性**（R25/R30，新增 **E5-11**）：页面按钮/可编辑区间由 `canX` 派生，禁止页面自算导航；给定状态与步骤至少一条可行动作或明确退出（不能全禁用）。堵复评换发死锁（锁定步渲染但下一步被拦、上一步禁用）。spec 壳/PRD §3.3/spec-skeleton 同步声明。 <!-- nocheck -->
- **PRD 缺项回填**（R26）：实现中发现 PRD 没写的操作 → 先回写让人拍板再实现，默默按直觉补 = 违规。spec.md 阶段 E 增第三通道。 <!-- nocheck -->
- **验收判据改串跑**（R32，新增 **E6-11**）：`--all` 同进程连跑全绿才算数，单场景过不算；建议连跑 3 次防 flaky。 <!-- nocheck -->
- **有头环境基线**（R33）：脚手架 `playwright.config.ts` 内置抗遮挡降频参数（`--disable-backgrounding-occluded-windows` 等），`e2e/support.ts` 增 `clickWithHitCheck()`（elementFromPoint 命中自检）；`e0-selfcheck.mjs` 的 `e2eRunner.baseline` 记录这些参数。 <!-- nocheck -->
- **职责链末端动作**（R34）：E6-4 从「首动作」扩到「首末动作」（评审员→整改复核、财务→对账归档、监督→发证）；access-matrix 同步。 <!-- nocheck -->
- **手册参照系 + gap sweep + 回归锁强化**（R23/R27/R28）：场景追溯到能力矩阵行 ID，实现者不得自拟 E6 场景；每轮人测后按角色→页面逐页 gap sweep（操作齐/反向有/关系可见）；人测问题修复须「断言 + 能力矩阵条目」两者齐全。 <!-- nocheck -->
- **演示库重置告知**（R35）：schema 变更后重置演示库并主动告知客户「旧单作废，从第 1 步重走」，登记 demo-reset。 <!-- nocheck -->
- **复盘转判据唯一验收**（R36）：改进状态表增「落点（门+item+脚本）」列，无判据标「未落地」，不允许「已优化但无判据」。 <!-- nocheck -->
- **门禁手册**：六道门 → 七道门，40 条 → 46 条检查项；`verify-evidence.mjs` 增 E2.6 签名校验、E5-11/E6-11 observed/artifact 校验、E2.5 六 item。 <!-- nocheck -->

## [0.11.0]

**模式 B：模块 spec 拆「契约壳 / 实现体」两层，详细设计移到领票时**（用户探讨定案，接 0.10.0 模式 C）：

- **核心改动**：0.10.0 要求整份模块 spec 派发前写完封版，导致「前期设计必然不充分」。现拆两层——
  - **契约壳**（派发前写薄、封版）：模块边界、对外接口签名（指向 api-map）、表归属（指向 data-model）、**验收谓词（来自 PRD AC，必须前置）**、四态*意图*、复杂模块关键设计决策。
  - **实现体**（Worker 领票时详设）：内部规则细化、四态具体文案与跳转、组件拆分、自测中发现的边界。**详细技术设计贴着实现写才准**，不在派发前锁死。
- **两条底线保留**：① 跨模块契约仍由全局四专题先封（并行 Worker 靠它对齐）；② 验收谓词必须来自已封 PRD AC、在壳里前置——Worker 不能「先看到答案再给自己出评分标准」。
- **E2.5-wave-N 改封壳**：封的是壳（`status: shell-sealed`），不是体；判据改为「验收谓词追溯到已封 PRD AC + 壳级映射差集空」。实现体不在此封。
- **E5-10 管体收口**：实现体领票时写、自测中改，票收口时强制 spec 与代码一致；过程中短暂落后可接受，收口不一致不可接受。
- **人审点位移**：原来派发前人审整份详设；现在每票 2 分钟走查审「代码与 spec 收敛后的结果」。复杂模块的壳写厚关键决策，让 Worker 大方向没得自由发挥。
- **spec.md** 阶段 D 重写（壳/体模板逐节标注）、阶段 E 补「体在领票时写」、封版证据与「什么算完」改封壳语义、常见错增 4 条。
- **spec-skeleton.md** 每节标 [壳]/[体]，status 增 `shell-sealed`，验收谓词标「必须前置」。
- **slice.md** 票面 Spec 指向壳、派发前检查改「波次封壳门」、验收谓词追溯 PRD AC。
- **implement.md** 增步骤 2b「领票详设实现体」。
- **verify.md** 独立复核补「体收口一致 + 验收谓词不许 Worker 自拟 + 走查审收敛结果」。
- **checklist.md / SKILL.md / verify-evidence.mjs 注释** 同步封壳语义（校验器结构不变：E2.5 仍 5 项+签名，E5-10 仍 spec-sync 检查）。

## [0.10.0]

**模式 C：契约先封、分工先行、模块 spec 按波次滚动 + spec-code 实时对应**（用户探讨定案）：

- **流程重排**：PRD 审定后不再全量写模块 spec——先写 4 个固定专题（全局契约）并**全局封版**（E2.5-global），然后**切片分工**（依据 PRD+全局契约，分工先行、不过度设计），模块 spec **按波次**编写、人审、**波次封版**（E2.5-wave-N）后才派发该波次票；Wave N 实现期间滚动写 Wave N+1 的 spec。spec.md 阶段 C/D/E 重构，slice.md 切片依据与计划锚点规则同步。 <!-- nocheck -->
- **两级封版**：E2.5 证据分 `E2.5-global.json`（target: global）与 `E2.5-wave-<N>.json`（target: wave-N）；五个 item 按 scope 取义（全局阶段模块集合为空；覆盖率全局=PRD↔采集表、波次=本波次、最后一波=全量空）。校验器对缺 target 告警。 <!-- nocheck -->
- **分层瘦身**：spec 只写决策性内容（规则/契约/四态/验收谓词），实现细节一律不进 spec；简单 CRUD 可薄到一页，六节是上限不是下限。spec-skeleton.md 同步。 <!-- nocheck -->
- **spec-code 实时对应（E5-10 新检查项，39→40）**：两条通道——对齐性更新（代码对、spec 不准）同票回写 spec、bump updatedAt、交付回执记 `spec-sync: <路径>#<章节>`；决策性变更（业务语义变）停下报人走 prd-impact 重封。判据：diff 触碰契约/状态机/规则时回执必须有 spec-sync 或「无逻辑变更」声明，两者皆无 = E5-10 FAIL（校验器执法）。QA 独立复核增 spec-code 一致性核对。 <!-- nocheck -->
- **派发前波次封版门**（slice.md）：票的 Spec 锚点切片时是计划锚点，派发前必须真实存在且该波次 E2.5-wave PASS。 <!-- nocheck -->
- SKILL.md 先读现场/动作表/票铁律/描述同步；checklist 门表与硬约束第 8 条同步。 <!-- nocheck -->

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

来自一次真实交付项目（溯源业务）的复盘反馈，逐条落成判据/脚本：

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
