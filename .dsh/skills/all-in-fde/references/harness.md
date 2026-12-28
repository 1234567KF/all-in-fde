# 独立验收 harness 与旁路测试（P0）

> 一句话：把「已经验收通过、以后不能被 AI 改坏的核心业务」变成一套**不靠 AI、人能自己启动运行的红绿灯检查**。新功能可以往上加；旧灯不能由 AI 自己改绿。

本文件是 P0 规则：先定义、先试点。**不新增门编号**；harness 结果作为 E6（验收）与 E7（交付）证据的附件。等试点确认有效后再考虑升级为独立门。

## 1. 它是什么、不是什么

- **是**：项目根目录 `harness/` 下一个薄清单与说明，登记「哪些关键业务算数、用哪条测试检查、期望是什么、谁批准过」，人可以在普通终端一键跑。测试本体优先复用已有 `e2e/`、接口脚本或命令行冒烟，不复制一份业务代码。
- **不是**：第二套测试框架；不是把业务代码拷一份做副本；不是 E6 一次性 E2E 的替代。E6 的串跑/覆盖表/场景契约仍按 verify.md 执行；harness 是交付后继续维护时也用的**冻结基线**。
- **不是**：所有测试都要塞进来。只挑核心业务流：登录/权限、支付/金额、审批状态、数据删除、主数据增改、对外导出等。一个十来页的小系统先 1–3 条，普通项目 3–5 条起步；简单命令行工具/纯接口项目可只做接口或 CLI 冒烟，不硬上浏览器。

## 2. 目录约定（薄层）

```text
<project>/
├── e2e/                        已有 Playwright 测试，照旧
├── server/、client/ …          业务代码；不得 import harness
└── harness/
    ├── README.md               给人看：怎么跑、红了怎么办、怎么加新 lane
    ├── manifest.json           冻结清单（本文件是 harness 的单一事实源）
    ├── critical-flows.md       关键业务流清单（可并入 README）
    └── reports/                生成的检查报告（run 产出，可写 e2e-report/ 或指定目录）
```

- harness 放工程根，是给人和交付验收的总入口；**不把现有 `e2e/` 改名为 harness，也不把测试代码搬进 harness**。
- 建议一条 lane 一个独立测试文件（如 `e2e/harness-login-required.spec.ts`）；复用已有文件时注意：**整份测试文件参与基线哈希**，改该文件任何内容都会让引用它的 lane 变红，需重新封印。新增功能请新建自己的测试文件，别改旧文件。
- `harness/` 里的报告可用 `.md`/`.json`；原始 trace、截图仍落 `.fde-tmp/`，不入库。

## 3. `manifest.json` 结构（`fde.harness/v1`）

```json
{
  "schema": "fde.harness/v1",
  "project": "项目名",
  "run": "bun run test:e2e",
  "lanes": [
    {
      "id": "auth-login-required",
      "name": "不登录进不了工作台",
      "capability_ref": "CAP-AUTH-01",
      "spec_ref": "spec/auth.md#登录",
      "test": "e2e/harness-login-required.spec.ts",
      "case": "未登录访问工作台被拦截",
      "expected": ["未登录访问 /workspace 跳转 /login", "不渲染工作台菜单"],
      "owner": "项目负责人",
      "run": "bun run test:e2e -- harness-login-required",
      "status": "active",
      "baseline": {
        "version": 1,
        "approved_by": "张三",
        "frozen_at": "2026-12-26",
        "sha256": "由 harness-check.mjs --seal 生成，不要手填"
      }
    }
  ],
  "changes": []
}
```

字段说明：

- **必填**：`id`（唯一、kebab-case）、`name`（人话）、`capability_ref`（能力矩阵行 ID，如 `CAP-AUTH-01`）、`test`（相对项目根的测试文件路径）、`expected`（字符串或字符串数组：这条流必须成立的可观察结果）、`owner`（谁负责这条）。
- 可选：`spec_ref`（对应规格章节）、`case`（测试用例标题）、`run`（本 lane 的运行命令）、`status`（`active` 默认；`retired` 表示退役，需 change 记录）、顶层 `run`（缺省运行命令）。
- `baseline` 由脚本写入：`--seal <id> --by "<人>"` 首次封装；记录 `version`、`approved_by`、`frozen_at`、`sha256`。
- `baseline.sha256` 覆盖：lane 的 `id/name/capability_ref/spec_ref/test/case/expected/run` 规范化 JSON，加上 `test` 文件的 SHA-256（换行统一 LF）。**不要手改 sha256**；验证用 `harness-check.mjs`。

## 4. 冻结与变更规则（核心）

1. **首次封装**：lane 实现完毕、E6 验收通过、人确认后，运行 `--seal <id> --by "<批准人>"`。从此该 lane 的步骤、期望与测试文件冻结。
2. **默认不改旧 lane**：AI 后续加功能时不得改旧 lane 的 `expected`/测试文件来变绿；旧 lane 只是运行。若新功能需要改旧行为，必须先取得**人**的明确同意。
3. **合法变更走显式记录**：人批准后运行
   ```bash
   node <技能目录>/scripts/harness-check.mjs --harness harness --seal <id> --by "<批准人>" --reason "为什么改，旧行为→新行为"
   ```
   脚本会把旧值归档进 `changes[]`（`from_version`、`old_sha256`、`new_sha256`、`reason`、`approved_by`、`approved_at`），基线 `version+1` 重新冻结。改业务规则的，同时按流程更新 PRD/spec/能力矩阵对应条目；不得只改测试不改规格。
4. **新功能只追加新 lane**：每条新验收的核心行为新增一条 lane 并 `--seal`；旧 lane 的哈希必须保持不变。新 lane 引用的测试文件应是新文件，不要往旧文件里追加（否则旧 lane 一起变红）。
5. **退役**：业务下线，由人把 `status` 改为 `retired` 并加 change 说明/批准；`harness-check` 只统计 active lane，退役 lane 需明确记录原因与批准人。
6. **不允许 AI 自动重封**：`--seal` 只能在人明确说「同意变更/批准基线」后运行。模型不得自己改旧期望、删 lane、改 `approved_by` 或把测试文件改松来过关。

## 5. 旁路隔离纪律

- 测试走**外部行为**：浏览器界面、HTTP API、CLI、文件输出；不 import 产品内部私有函数，不复制业务逻辑到 harness（否则业务改了副本不改会假绿）。
- harness **不写生产数据**；用独立测试库/端口/租户，运行前重置（沿用脚手架 `e2e/reset-db.mjs` 或写等效命令）。涉及资金/删除的流程只在隔离环境跑。
- 旁路运行不能改变产品业务状态/生产配置；报告落 `harness/reports/` 或 `e2e-report/`，原始 trace 落 `.fde-tmp/`。
- 失败退出码必须非 0，不能吞错；红了的 lane 要给出名字、期望、实际、证据（截图/日志）位置，让人能判断是回滚还是修复。
- 每条 lane 自包含：自己造数据、不依赖前一条 lane 的残留；不能依赖 AI 会话上下文或对话记忆。

## 6. 人怎么跑

`harness/README.md` 至少写清 3 条命令、要先装什么、端口/数据库、红/绿分别怎么办：

```text
1) 首次装依赖：bun install（或项目原有安装命令）
2) 检查清单完整性：node <技能目录>/scripts/harness-check.mjs --harness harness
3) 真正跑核心看门狗：<项目 run 命令，如 bun run test:e2e>
```

运行 `harness-check.mjs`（P0 静态检查）：

```bash
node <技能目录>/scripts/harness-check.mjs --harness harness [--project <项目根>] \
  [--matrix <能力矩阵文件或目录>] [--report harness/reports/check.md] [--json harness/reports/check.json]
```

它核对：manifest 必填字段与唯一 id、`capability_ref` 能在 `.fde/spec/capability-*.md` 找到（无矩阵文件时只警告，不当作通过能力校验）、测试文件存在、每条 active lane 已封装且哈希匹配。**它不执行测试**（P0）；实际测试按 `manifest.run`/项目 E2E 命令跑。

退出码：`0` = 清单与基线合法；`1` = 有失败（未封装、哈希不符、字段缺失、能力引用找不到等）；`2` = 参数/文件错误。

`--seal` 用法见 §4；`--by` 必填，脚本记录名字与时间。

## 7. 它和 E6/E7 的关系（P0：证据附件，不新开编号）

- **E6 验收**：除了既有 `E6-10`（浏览器层）、`E6-11`（串跑/覆盖），再要求交付前把 `harness/manifest.json`、`harness-check` 结果与至少一次真实运行报告作为 E6 证据附件；E6 的“什么算完”加：所有 active lane 已封装且哈希一致、harness-check 退出 0、报告有 lane 名称与通过/失败。
- **E7 交付**：交接三件套（README/部署/回滚）补一节 harness：人怎么跑、看什么、红了怎么办；`e7-fresh-copy.mjs` 的干净目录副本也要保留 `harness/` 并跑得起来（至少 `harness-check` 通过，测试命令按项目条件跑）；E7 证据记副本中 harness 检查结果。
- **不新增门 ID**：P0 不改 `checklist.md` 的 46 个编号、不改 `verify-evidence.mjs` 的 ID 全集。harness 结果放现有 E6/E7 证据目录里的附件文件（如 `.fde/evidence/E6-harness-report.md`、`.fde/evidence/harness-check.json` 与 `.fde/harness/`），具体字段先由项目自定；试点后再决定是否正式入 schema。
- **小项目也可用**：没有 UI 的项目可用 API/CLI lane；没有 Playwright 脚本的可用一个最小 curl/node 测试；真正做不了的写清原因与降级（不能假装 PASS）。

## 8. 什么时候执行、维护规则

- **首次验收/交付前**：按能力矩阵挑核心流 → 写/确认 lane → `--seal`（人批准）→ 跑 E2E/脚本 → 报告入 E6 证据 → 交接写明。
- **交付后收到新票/新需求（含修复）**：
  1. 改前先跑一遍基线，确认全绿（记录结果）；
  2. 实现改动；
  3. 再跑一次：红 → 定位、回滚或修复，不许改旧 lane 让自己变绿；
  4. 新行为验收后追加为新 lane（人批准 `--seal`）；有意改变旧行为走显式 change。
- **每次迭代**都加 lane 而不是改旧 lane；旧红灯全部转绿才能交付。

## 9. 常见错与边界

- ❌ AI 为了让测试通过把旧 `expected` 改宽、把测试文件改松、删断言。✅ 只有人能批准重新封装，变更要有理由并保留旧哈希。
- ❌ 把整份业务代码复制一份当测试。✅ 走公共入口/真实页面/API；测试只断言可观察结果。
- ❌ 一大堆测试都塞进 `e2e/smoke.spec.ts`，一改全红。✅ 每条 lane 尽量独立测试文件；旧文件不动。
- ❌ 跑在持久脏库/生产上。✅ 隔离 DB/租户/端口，每次重置。
- ❌ 把 P0 的 `harness-check` 静态检查当「测试跑过了」。✅ 它只查清单和哈希；真绿要实际运行项目 E2E/脚本并有报告。
- ❌ 所有项目硬套重 harness。✅ 小项目从 1–3 条关键流起步；非核心一次性功能可不入基线但说明原因。
- ❌ 把 harness 的绿灯说成产品质量全部合格。✅ 它只证明登记过的核心流不回归；其他质量仍靠 E5/E6/E7 与人的走查。

## 10. 模板与工具

- 清单模板：[assets/harness-manifest-template.json](../assets/harness-manifest-template.json)
- 校验/封装脚本：[scripts/harness-check.mjs](../scripts/harness-check.mjs)
- 脚本回归测试：`node tests/harness-check.test.mjs`（在技能目录跑）

## 11. 旧项目补装（上一版已交付完成的系统）

上一版技能已经开发完、甚至已经验收交付的项目，**不用重做，也不用改已签字的旧证据**；按“补录基线”的方式把 harness 接上即可。从“当前已经验收通过的行为”开始冻结，不追溯否定旧记录。

1. **在原项目工作区开工**：加载新版 all-in-fde 的 `references/harness.md`。可以直接对 AI 说：
   > 这个项目是上一版 all-in-fde 已交付完成的。请不要改业务代码；按新版 references/harness.md 给现有项目补 P0 独立验收 harness：先读 .fde/ 与 e2e/，挑 3–5 条最核心且已验收的业务流；没有能力矩阵就先用 --matrix 指现有验收文档，或补一份最小 CAP 清单；新建 harness/ 与独立测试文件，跑当前系统确认全绿；把候选 lane 与结果给我审，等我明确批准后再 --seal。
2. **盘点现有资产**：
   - 能力矩阵 `.fde/spec/capability-*.md`；旧项目没有时，从已交付的功能/验收手册里整理一份最小 `.md`，给每条核心能力一个 `CAP-…` 编号即可；也可用 `--matrix <自己的文档>` 指定一个含 `CAP-…` 编号的文件；
   - 已有测试 `e2e/` 或接口/CLI 冒烟；先按原 README 把项目跑起来，确认你挑的这几条**现在确实是绿的**；
   - 旧 `.fde/evidence/` 里的 E6/E7 证据保持原样，不重签、不改哈希，只追加 harness 附件。
3. **只挑 3–5 条核心流**：登录/权限、支付/金额、核心增改、审批/状态流转、对外导出等。选“现在确认正确、以后不想被改坏”的行为；不要一次补全量。
4. **建 `harness/`**：复制模板为 `harness/manifest.json`，每条 lane 尽量**新建独立测试文件**（如 `e2e/harness-login-required.spec.ts` 或 `harness/tests/` 下），不要改旧的 `smoke.spec.ts`/共享 spec；不复制业务代码。`expected` 写可观察行为（如“未登录访问 /orders 返回 401 或跳登录页”），不写内部实现。`harness/README.md` 写清怎么装、怎么启动、怎么跑、报告在哪。
5. **先检查，再让人封装**：
   - `node <技能目录>/scripts/harness-check.mjs --harness harness --project .` → 正常看到“尚未封装”；按提示修字段/测试路径；
   - 人看一遍 `expected`，确认是当前已验收行为后，逐条运行 `--seal <lane-id> --by "<批准人>"`；再跑检查应 PASS；
   - 按 `manifest.run`/项目 E2E 命令**真实跑一次**并保存报告（`harness-check` 只是静态检查）。
6. **留档**：`harness/` 随项目保留；把 harness-check 结果与真实运行报告附到 `.fde/evidence/`（如 `E6-harness-report.md`、`harness-check.json`）；交付 README 补一节 harness 怎么跑。旧签字证据不动。
7. **之后维护**：改前先跑基线确认绿 → 改动 → 再跑；旧 lane 变红先修复/回滚，不得改旧期望或测试变绿；新验收的核心行为追加为新 lane；确需改变旧行为经人批准后 `--seal <id> --by "<人>" --reason "<为什么改>"`，并同步规格/能力矩阵。

**旧项目常见情况**：没有 UI/E2E → 先用已有 API/CLI 写 1–2 条最小冒烟（如登录成功 200、未登录 401、关键查询返回预期行数）；没有能力矩阵 → 先用 `--matrix` 指现有验收文档或补最小 CAP 清单；完全没有可运行测试 → 先补最小旁路问题，不要写假 PASS 或只留 TODO。旧项目若原本有坏测试/飘测试，先修稳或换成更核心稳定的流，别把不稳定当基线。
