# 来源说明

## 基本信息

| 项 | 内容 |
| --- | --- |
| 技能名 | `pptx-crimson-formal` |
| 版本 | 1.4.0 |
| 上游 | 本地自研（用户原创，原 all-in-md 技能目录） |
| 导入日期 | 2026-12-30 |
| 导入来源 | all-in-md 仓库 `.qoder/skills/pptx-crimson-formal`（本机源目录，迁入后保持不动） |
| 来源基线 | commit `698a18b`（2026-12-08，1.2.0）+ 导入时工作树中尚未提交的 1.3.0 Style F 更新 |

## 导入范围

完整导入当时源目录的 10 个文件（合计 113,540 字节）：

- `SKILL.md`
- `templates.md`
- `references/crimson-formal.md`
- `references/liquid-glass.md`
- `references/luminous-clean-tech.md`
- `references/swiss-minimal.md`
- `references/tech-blue.md`
- `references/warm-coral.md`
- `assets/luminous-pptx.cjs`
- `examples/luminous-demo.cjs`

导入时源工作树的 Git 状态：`SKILL.md` 已修改；`assets/`、`examples/`、`references/luminous-clean-tech.md` 未跟踪。三者均为 1.3.0 Style F 内容，按要求按最新全量一并导入；源目录未改动。导入核对期间源目录仍在并行更新（Style F 示例更新了说明注释），最终于 2026-12-30 17:45:37 取得稳定快照后复制，复制前后源目录哈希一致。

## 与源目录的差异

- `SKILL.md` 仅压缩 frontmatter 的 `description`（1,284 → 382 字符），以符合本仓库常驻描述 ≤400 字符预算；六套风格名与主要中英文触发词保留，正文未改，`metadata.version` 仍为 1.3.0。
- 其余 9 个文件与源逐字节一致；`SKILL.md` 除 frontmatter 的 `description` 块外逐字节一致。
- 新增本仓库旁注：`META.json`、`PROVENANCE.md`、`CHANGELOG.md`、`LICENSE`（MIT）。

## 1.4.0 新增：候选风格 G · Sunshower Harbor

- **来源**：`https://github.com/loaff123/SunshowerHarbor`，commit `33729ef7067fcb479de89f5b4f53afc6061d8a6c`（2026-12-20）。仅作为风格研究与数值 token 提取的参考；未复制上游图片、模型、纹理或代码。
- **许可证状态**：上游仓库未发现 LICENSE 文件，因此不假定可再分发；本技能不打包任何上游素材。G 的插画、图标、版式与 PptxGenJS 模块均为本机原创实现。
- **新增文件**：
  - `assets/sunshower-pptx.cjs` — 原创纯矢量 PptxGenJS 模块，`createSunshower(PptxGenJS)`。
  - `examples/sunshower-demo.cjs` — 8 页演示生成器。
  - `references/sunshower-harbor.md` — G 的规范、token、页型与 QA。
- **修改文件**：`SKILL.md`（七套风格、G 选型与规则、版本 1.4.0、description 压缩至 375 字符）、`META.json`（1.4.0、`candidateStyles`）、`CHANGELOG.md`（[1.4.0]）、`references/luminous-clean-tech.md`、`references/liquid-glass.md`、`examples/luminous-demo.cjs`（去掉 `.dsh` 与本机绝对路径，按宿主/环境变量解析技能目录与交付工具）。
- **配套来源**：`sunshower-harbor` v0.1.0（独立技能，不在本仓库）保存完整 token、CSS、Canvas 插画、动效与来源说明；G 模块的 `THEME` 与其 `assets/sunshower-tokens.json → pptx` 对齐。
- **字体**：标题 `Noto Serif SC`、正文 `Noto Sans SC`、等宽 `Consolas`；缺字体时回退到 Source Han Serif SC / SimSun 与 Microsoft YaHei，并在交付说明中注明。

## 许可证

MIT，版权 2026 1234567KF，全文见目录内 `LICENSE`。
