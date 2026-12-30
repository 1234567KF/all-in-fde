# 变更记录

## [1.0.3] - 2026-12-30

### Changed

- `SKILL.md` 质量检查清单增「实证」一项：保留转换/导出退出码与日志，实际打开成品核对版式（或保存渲染截图），交付说明附结果而不是口报完成。脚本与转换行为未变。

## [1.0.2] - 2026-12-30

### Changed

- 上下文优化：description 从 509 字符降到 386 字符，保留 DOCX/PDF、Pandoc 模板、Mermaid、Word 批注等触发词与用途；`META.json` 描述同步。
- `SKILL.md` 从 10,602 字符降到 3,473 字符（约 −67%）：把首次安装、依赖、Mermaid CLI/Chrome 与跨环境部署抽到 `references/setup.md`；把排障、自动修复清单与脚本内置处理抽到 `references/troubleshooting.md`；正文只留运行环境入口、DOCX/批注/PDF 命令、模板选择规则与交付前质量检查清单，并删掉重复的 Full Pipeline 命令段。转换脚本与流程行为未变。

## [1.0.1] - 2026-12-25

### Added

- Word 原生批注支持：Markdown 里的 `{{批注: 内容}}` 在转换后成为 Word 批注，挂在所在段落旁，正文里不留标记；作者默认「审阅人」，可用环境变量 `DOCX_COMMENT_AUTHOR` / `DOCX_COMMENT_INITIALS` 指定。
- SKILL.md 增「文档批注」一节与质量检查项。

### Changed

- 一键安装命令改为本仓库路径 `gh:1234567KF/all-in-fde/.dsh/skills/kf-markdown-to-docx`。

## [1.0.0] - 2026-12-25

### Added

- 纳入 all-in-fde 仓库维护（随 giget 分发；全局技能目录改为指向本仓库的 junction）。
- 补齐本仓库旁注文件：META.json、PROVENANCE.md、CHANGELOG.md、LICENSE（MIT）。

### Changed

- 剔除 scripts/__pycache__ 运行残留；不带 .venv（首次运行按 SKILL.md 的安装说明建）。
