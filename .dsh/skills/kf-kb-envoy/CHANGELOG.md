# 变更记录

## [1.2.0] - 2026-12-30

### Added

- 新增 `scripts/lint_kb.mjs`：把 9 项 lint 中可机械判定的 6 项（死链、孤立页、缺失来源、缺失概念、index.md 同步、格式合规）落成脚本；3 待审核冲突、4 过期断言、7 低置信度只作人工复核提醒；支持 `--root` / `--now` / `--json` / `--out` / `--strict`，退出码 0/1/2。
- 新增 `scripts/lint_kb.test.mjs`：正例 KB 通过；反例覆盖死链、孤立页、待审核冲突、过期、缺失来源、缺失概念、低置信度、index 缺页与缺 frontmatter。

### Changed

- `SKILL.md` 增「9 项 lint 脚本」章节与命令，目录结构同步；`AGENTS.md` 标注机械项命令；README 同步。规则代码化不改变 9 项检查口径。

## [1.1.0] - 2026-12-25

### Changed

- SKILL.md 增「PDF 自动解析（硬规则）」：摄入 `raw/` 或查阅知识库来源遇到 `.pdf`（含扫描件），先自动调 `kf-pdf-reader`（本地 MinerU）解析再读；解析产物作中间件放项目临时目录，`raw/` 原件保持只增不改，wiki `sources` 指向原始 PDF 并注明页码；description 同步。
- `AGENTS.md` raw/ 目录规则与提问流程补一句：遇到 PDF 自动解析后再读。

## [1.0.0] - 2026-12-25

### Added

- 纳入 all-in-fde 仓库维护（随 giget 分发；全局技能目录改为指向本仓库的 junction）。
- 补齐本仓库旁注文件：META.json、PROVENANCE.md、CHANGELOG.md、LICENSE（MIT）。

### Changed

- 仅保留清爽框架（SKILL.md / AGENTS.md / README.md），不含本机具体知识库数据；实际知识库数据放在使用项目自己的 `kb/` 目录，不入仓库。
- SKILL.md 补 `metadata.version` 并注明 all-in-md 未安装时跳过 Phase 4 联动、独立完成。
