# 门与证据（checklist）

技能自带的最小门禁手册。完整版在仓库的 `docs/证据schema与门禁ID对照.md`，但技能被单独安装时只认这一份。

## 六道阻断门

| 门 | 判什么 | 执行体 | 通过条件 |
| --- | --- | --- | --- |
| E0 环境 | 运行时、git、端口、依赖、磁盘、模板可达、**能力探测** | 脚本 | 七项全 PASS，或 SKIP 已写原因；env.json 缺项 = FAIL |
| **E2.5 封版（两级）** | 全局：PRD + 4 专题封版；波次：该波次模块 spec 壳封版、壳级映射差集空 | 人工 + 脚本 + 证据文件 | E2.5-global PASS 后才切片；E2.5-wave-N PASS 后才派发该波次票 |
| **E3 起架决策** | 坐标已解析、空门禁绿；自建/换栈须人签 | 脚本 + 人签 | starter（name@ref）+ check 绿；skipped 必须带具名签名 |
| E5 实现 | 每票验收谓词有证据、数据断言不为零、spec 对齐 | 脚本 + 复核 | 十项全 PASS |
| E6 人用 | 冷启动后真实后端能登录、核心旅程能走、**浏览器层证据** | 人卡 + 脚本 | 十项全过，卡上无「有问题」；E6-10 须有浏览器 artifact |
| E7 交付 | 干净目录可起、可回滚 | 脚本 | 六项全 PASS |

E1 收活、E2 规格、E4 拆解只记录、不阻断。

**E3 是 v0.8.0 升级的决策门**（复盘 R2：此前是记录门，换栈不需要人签，等于默认允许自建）：`starter.json` 必须存在且 `--check-reach` 通过；`skipped` 必须带**具名人签名**（与 E2.5 封版同规格），否则 E3 FAIL；换栈（自建/换框架）必须在票里有一条「换栈决定」，含成本与理由，人签后才允许。

**E2.5 是 v0.5.0 新增的阻断门，v0.11.0 波次改封壳**（模式 B：契约壳先封、实现体领票时写）：**全局封版**（PRD + 4 固定专题）是切片的前置；**波次封壳**（该波次模块 spec 壳）是派发该波次票的前置。封壳 = 壳元信息 `status: shell-sealed`、`sealed_at`/`sealed_by` 非空、票的验收谓词能追溯到已封 PRD 的 AC、对应 scope 的壳级映射差集为空（或 S15 有豁免；最后一波全量映射差集必须空）。实现体不在此封，由 Worker 领票时详设、票收口时 E5-10 核对。证据 `E2.5-global.json` / `E2.5-wave-<N>.json`，target 分别为 `global` / `wave-<N>`。

## 40 条检查项

| 门 | 条目 |
| --- | --- |
| E0 | 1 运行时 / 2 git / 3 依赖可装 / 4 端口空闲 / 5 脚手架可达 / 6 磁盘与写权限 / 7 能力探测（env.json：spawn/符号链接/headless 浏览器/防火墙+局域网 IP/中文编码） |
| E2.5 | 1 PRD 封版 / 2 业务模块 spec 壳封版 / 3 固定专题 spec 全封版 / 4 验收谓词追溯到已封 PRD AC / 5 壳级映射差集空（或 S15 豁免） |
| E3 | 1 坐标解析 + check-reach / 2 空门禁绿（skipped 须具名签名 + 换栈决定票） |
| E5 | 1 验收谓词逐条有证据 / 2 门禁全绿 / 3 测试静态检查 / 4 seam 预确认 / 5 反恒真断言 / 6 测行为不测实现 / 7 不变量负例 / 8 范围核对 / 9 独立复核 / 10 spec 对齐（spec-sync 或「无逻辑变更」声明） |
| E6 | 1 删库重置 / 2 后端冷启动（种子可作业） / 3 前端启动 / 4 逐端逐角色登录（菜单矩阵 + 职责链首动作） / 5 禁用与改密 / 6 核心旅程 / 7 异常与四态（空/中间/完整/异常各有解释；禁用按钮缺项提示可见） / 8 控制台无 A 类错 / 9 验收卡 / 10 E2E 浏览器层 |
| E7 | 1 干净目录 / 2 按 README 装与起 / 3 冒烟 / 4 回滚 / 5 内网坐标扫描 / 6 已知问题登记 |

ID 形如 `E5-3`。发布后不复用；删项留空号。

## 证据文件

一条门一个文件（同一 `gate + target` 只保留一份，重跑**覆盖同名文件**或升 `revision` 并写 `supersedes`），放 `.fde/evidence/`：`E0-<日期>.json`、`E2.5-global.json`、`E2.5-wave-<N>.json`、`E3-<日期>.json`、`E5-<票号>.json`、`E6-<卡号>.json`、`E7-<日期>.json`。

最小字段：

```json
{
  "schema": "fde.evidence/v1",
  "gate": "E5",
  "target": "W1-T03",
  "revision": 1,
  "supersedes": null,
  "mode": "PASS",
  "by": { "kind": "script", "id": "bun run check" },
  "started_at": "2026-11-18T10:25:00+08:00",
  "finished_at": "2026-11-18T10:31:00+08:00",
  "cmd": "bun run check",
  "exit": 0,
  "artifact": ["reports/check.log"],
  "summary": "五道门禁全绿，312 测试通过",
  "items": [{ "id": "E5-2", "mode": "PASS", "observed": "exit 0", "evidence": ["reports/check.log"] }],
  "signature": null
}
```

- `by.kind=script` 必须有 `cmd` 与 `exit`；`by.kind=card|human` 必须有 `signature`。
- `mode` 三态：PASS / FAIL / SKIP。
- 证据只能由脚本或卡片工具写出，agent 只读。

### 合法性硬约束（v0.4.0 新增）

1. **E6-9 只能由验收卡产出**：`by.kind` 必须是 `card`/`human`，且带 `signature.by`。脚本产出的 E6 里 E6-9 只能是 `SKIP`（待人点选）或 `FAIL`；判 `PASS` 一律无效。注意连带效应：冷启动脚本证据里 E6-9 是 `SKIP`，所以它的门级 `mode` 必须是 `FAIL`，等人点选后由卡片证据转 PASS。
2. **一条门一个文件**：同一 `gate+target` 出现两份 `revision` 相同的证据 = 重复证据。交付前 `node scripts/verify-evidence.mjs --strict` 必须过。
3. **E5-2 的 check 日志必须在 20 分钟内**：引用昨天的全绿日志给今天的票背书不算证据；日志文件 mtime 与 `started_at` 相差超过 20 分钟即判 E5-2 无效（`verify-evidence.mjs` 会核对，`--strict` 下报错；找不到日志文件同样报错）。
4. **E5-9 必须先复核、后出证据**：独立复核结论要落在文件里（如 `.fde/evidence/qa-review-<阶段>.md`），E5-9 的 `evidence` 指向该文件；先出证据、后补复核的，视为顺序无效。`--strict` 下 E5-9 的 `evidence` 至少要有一个路径真实存在，否则报「复核记录不存在」；复核文件的 mtime 若晚于证据的 `finished_at`（容差 1 分钟），报「先复核、后出证据」。
5. **E2.5 封版必须具名封版人**（v0.7.1 起脚本执法）：`evidence/E2.5-global.json` / `E2.5-wave-<N>.json` 门级 `mode: PASS` 必须带 `signature.by`（封版人）——封版是人的决策，脚本不许自封。五个 item（E2.5-1..5）齐全且无 FAIL/SKIP 才能判 PASS；E2.5-5 判 PASS 应在 `observed` 附覆盖率差集报告摘要或 S15 豁免理由。缺证据或签名，`--strict` 报错，**未全局封版不许切片、未波次封壳不许派发该波次票**。
6. **E3 skipped 必须具名人签**（v0.8.0，复盘 R2）：自建/换栈是决策不是记录。`evidence/E3-*.json` 含 `skipped` 或任何 SKIP 项时，必须带 `signature.by`，且票里有「换栈决定」（成本+理由+人签）。缺签名 `--strict` 报错。
7. **E6-10 必须有浏览器层 artifact**（v0.8.0，复盘 R3）：E6-10 判 PASS 必须附截图/trace 证据路径。至少一条链路由真实浏览器从登录页第一个输入框开始完成；**禁止**用直接读库/直接调接口替代界面输入（验证码、下拉、上传都在此列）。HTTP 级 E2E 只能作 E5 补充，不能替代 E6。浏览器跑不起来时 E6-10 记 SKIP+原因，不许降级冒充 PASS。
8. **E5-10 spec 对齐**（v0.10.0，v0.11.0 壳/体）：E5-10 判 PASS 的 `observed` 必须是 `spec-sync: <路径>#<章节>` 条目或「无逻辑变更」声明。diff 触碰契约/状态机/规则却两者皆无 = FAIL。实现体由 Worker 领票时写进 spec、自测中改，票收口时强制 spec 与代码一致（过程中短暂落后可接受）。对齐性更新同票回写；决策性变更须人拍板走变更传播，Worker 无权自行改业务语义。验收谓词必须来自已封 PRD AC，Worker 自拟验收标准 = FAIL。

## 换栈 / 换目录 / 换进程模型

v1 → v2 这类「大动作」（换脚手架、换目录、换端口模型）会复用同一套门。为了不让证据混在一起：

- 新阶段证据文件名带阶段前缀：`E5-v2-code.json`、`E6-v2-01.json`；
- 每个新文件写 `supersedes: {"stage": "v1", "note": "换脚手架重建"}`；
- 旧阶段证据不要删，留在目录里（校验器按 `target` 分组，不会互相覆盖）。

## 聚合规则

- 缺项 = 该门不过（脚本按 ID 全集比对）；
- 门 `mode=PASS` 但有条目 FAIL = 证据无效；
- 除 E0-5 外，SKIP 不算通过；
- 校验脚本：`node scripts/verify-evidence.mjs <证据目录> [--strict]`，退出 0 才算过。

## 验收卡

E6-9 的卡：3–5 项，每项指到可打开的东西（文件行号、页面路由、截图、测试名），其中固定一项「抽 1–2 笔数据手工验算」。

卡片由人填，**只能经 `scripts/card-evidence.mjs` 落盘**：

```bash
node scripts/card-evidence.mjs \
  --card .fde/cards/E6-01.md \
  --from .fde/evidence/E6-coldstart.json \
  --by "张三"
```

- 任一项未点选 → 脚本拒绝封卡（退出 1），E6 保持人未验收；
- 任一项「有问题」→ 写出 FAIL 证据并列出问题；
- 其余九项只能来自 `--from` 的脚本证据，卡片不许编造。

**E6 的最终状态以 `E6-<卡号>.json`（`by.kind=card`）为准**；`E6-<脚本>.json` 是它的输入，保留作 artifact，两者 `target` 不同、不互相覆盖。

**对外汇报逐门报状态**（如「E0 PASS / E5 PASS / E6 FAIL（待人点选）/ E7 PASS」），不写「四门全绿」这种总括词。
