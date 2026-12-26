# 脚本说明

| 脚本 | 状态 | 说明 |
| --- | --- | --- |
| `gen-understand-card.mjs` | 可用 | 生成 HTML 理解卡：接收 JSON 数据，输出 liquid-glass 风格单文件 HTML |
| `prd-impact.mjs` | 可用 | PRD 变更影响分析：grep spec/tickets 中的章节或编号，输出受影响文件清单 |
| `check-review-stamp.mjs` | 可用 | 核验戳检查：校验采集表 xlsx 指定 sheet 的「客户核验」列是否全部已核验 |
| `spec-coverage.mjs` | 可用 | spec 覆盖率核验：AC/BR/REQ/页面 双向差集报告，差集非空不许封版 |
| `harness-check.mjs` | 可用（P0 试点） | 独立验收 harness 清单校验与基线封装：校验 `harness/manifest.json` 必填字段/id 唯一/CAP-ID/测试文件/冻结哈希；`--seal <id> --by "<批准人>" [--reason "<为什么改>"]` 由人封装或记录变更；`--report`/`--json` 输出红绿灯。只做静态检查，不执行测试。见 `references/harness.md` |
| `verify-evidence.mjs` | 可用 | 校验证据 shape、ID 全集、门级一致性；`--strict` 把重复证据、E6-9 越权判 PASS、E5-2 日志超 20 分钟、E5-9 复核记录缺失、E2.5/E2.6/E3 无签名、E6-10 无浏览器 artifact、E6-11 无串跑日志、E5-11 无状态机/可进入性记录变错误 |
| `capability-diff.mjs` | 可用 | E2.6 能力矩阵双向差集：清单六要素+来源、已实现行锚点存在、反向操作覆盖、关系矩阵落地、反向盘点有人签；产出 `E2.6-capability-<module>.json`，PASS 须 `--by` 确认人。差集空才进 E6 |
| `card-evidence.mjs` | 可用 | 验收卡 → E6 证据：人点选后带签名落盘；未点选拒绝封卡，有问题写 FAIL |
| `e0-selfcheck.mjs` | 可用 | 环境自检 + 能力探测：七项三态退出码 0/1/2；产出 `.fde/env.json`（spawn/符号链接/headless 浏览器/防火墙+局域网 IP/中文编码），后续脚本按它选策略 |
| `dev-health.mjs` | 可用 | 运行态一致性：监听进程启动时间 ≥ 最近提交时间；0=FRESH / 1=STALE（重启并记录）/ 2=未运行或无法判定 |
| `gen-manual.mjs` | 可用 | 验收手册由场景 humanSteps 渲染生成，与 headed 截图同源；手写手册视为缺陷 |
| `check-tickets.mjs` | 可用 | 票依赖图 + 票面纪律：无环、三阶段禁第三态、勾①必须有回执、批次票告警 |
| `e7-fresh-copy.mjs` | 可用 | 干净目录复跑：复制项目（不带依赖/数据/.git），可选 `--run` 装与跑门禁 |
| `starter-info.mjs` | 可用 | 解析脚手架坐标（工作区 → 本机 → 环境变量），`--check-reach` 探测可达 |
| `ensure-tmp.mjs` | 可用 | 建 `.fde-tmp/` 并写进本机 `.git/info/exclude`（幂等，支持 worktree） |
| `safe-remove.mjs` | 可用 | 删目录前体检：拦未入库文件、拦当前工作目录及其祖先；`--yes` 才真删 |
| `clean-tmp.mjs` | 可用 | 清理工作区 `.fde-tmp/`：预览、`--all`、`--older-than N` |
| `seed-demo` | 随脚手架落地 | 单源造数，dev-only；依赖脚手架的表结构 |
| E2E（Playwright） | **已在脚手架内落地** | `playwright.config.ts` + `e2e/smoke.spec.ts` + `e2e/support.ts`（登录与控制台错误断言）+ `e2e/reset-db.mjs`（每次运行前重置隔离库，数据可复跑）+ `e2e/coverage.mjs`（覆盖表格）+ `e2e/scenario-check.mjs`（注册表↔脚本契约核对，缺场景/步骤/能力 cap 覆盖即 FAIL）。命令：`bun run e2e:install`（下载 Chromium）→ `bun run test:e2e`（无头门禁）/ `bun run test:e2e:headed`（有头）/ `bun run test:e2e:report`（有头+覆盖表+契约核对）/ `bun run e2e:coverage`（覆盖表）/ `bun run e2e:check`（契约核对），报告落 `e2e-report/` |

E2E 不再需要「按脚手架临时生成」：`liquid-glass-starter` 自带配置与冒烟用例，生成项目直接继承。`seed-demo` 仍依赖具体表结构，随项目落地。

## 典型用法

```bash
# 1. 开工：建 .fde-tmp 并排除
node <技能>/scripts/ensure-tmp.mjs

# 1.5 收活：生成理解卡让人确认
node <技能>/scripts/gen-understand-card.mjs --data .fde-tmp/understand.json --out .fde-tmp/understand-card.html
# 然后用 present 工具交付 .fde-tmp/understand-card.html 给用户

# 2. 切片后：查依赖与票面纪律
node <技能>/scripts/check-tickets.mjs .fde/tickets

# 3. 验收：先跑冷启动脚本拿 E6-<脚本>.json，再让人填卡
node <技能>/scripts/card-evidence.mjs --card .fde/cards/E6-01.md \
  --from .fde/evidence/E6-coldstart.json --by "张三"

# 4. 交付：干净目录复跑
node <技能>/scripts/e7-fresh-copy.mjs --src . --run

# 5. 收口：严格校验
node <技能>/scripts/verify-evidence.mjs .fde/evidence --strict
```

仓库级校验脚本（**不在本技能内**，只在仓库里可用）：`scripts/check-public-artifacts.mjs`（产物净化）、`scripts/check-links.mjs`（链接可达）、`scripts/check-skills.mjs`（技能目录校验）。技能单独安装时这些不存在，不影响运行。
