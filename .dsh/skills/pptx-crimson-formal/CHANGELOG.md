# 变更记录

## [1.4.0] - 2026-12-31

### Added

- 新增候选风格 **G · Sunshower Harbor（晴雨渔港）**：从 `github.com/loaff123/SunshowerHarbor`（commit `33729ef`）的 28 张官方预览图与源码提取的数值 token，配套原创纯矢量 PptxGenJS 模块。
- 新增 `assets/sunshower-pptx.cjs`：`createSunshower(PptxGenJS)`，含 `THEME`、`harborPostcard`、`lighthouseMark`、`hydrangea`、`chapterMark` 与 8 种页型（cover / toc / divider / cards / metrics / bars / evidence / closing）。
- 新增 `examples/sunshower-demo.cjs`：8 页可运行演示；新增 `references/sunshower-harbor.md`：token、安装、页型、图元与 QA。
- 新增 `META.json` 的 `candidateStyles` 字段，标记 G 为候选风格。

### Changed

- `SKILL.md` 标题与正文由六套改为七套，新增 G 的选型表行、判别顺序第 6 条、文件表、共享规则 11 与 QA 项；`metadata.version` 1.3.1 → 1.4.0。
- frontmatter `description` 重写为 375 字符（≤400 预算），保留 A–G 七套风格名与主要触发词。
- 明确 G 不替换 F（澄光）的默认地位；G 仅在用户点名或题材明确契合时启用。
- 上游仓库未发现 LICENSE；G 只带原创矢量图元与数值 token，不打包上游截图、模型或代码。
- 双宿主适配：`SKILL.md`、`references/luminous-clean-tech.md`、`references/liquid-glass.md` 去掉 `.dsh` 硬编码与 `present`/`office_render` 单宿主写法；`examples/luminous-demo.cjs` 与 `references/sunshower-harbor.md` 改为按宿主/`PPTX_SKILL_DIR` 解析技能目录，移除本机绝对路径。

## [1.3.0] - 2026-12-30

### Added

- 纳入 all-in-fde 技能框架维护（随仓库分发），源为 all-in-md 技能目录；全局技能链接改指本仓库副本，源目录保持不动。
- 导入 1.3.0 全量内容：六套风格（新增 F Luminous Clean Tech）、`assets/luminous-pptx.cjs`、`examples/luminous-demo.cjs`、`references/luminous-clean-tech.md`。
- 补齐本仓库旁注文件：`META.json`、`PROVENANCE.md`、`CHANGELOG.md`、`LICENSE`（MIT）。

### Changed

- 为符合本仓库 `description ≤400` 字符预算，将 frontmatter `description` 从 1,284 字符压缩到 382 字符（保留六套风格名和主要触发词）；正文、参考、模板、脚本、示例未改。
