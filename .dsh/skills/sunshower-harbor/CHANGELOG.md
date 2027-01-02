# 变更记录

## [0.1.0] - 2027-01-02

### Added

- 将晴雨渔港候选风格技能从交付目录迁入维护仓库 `.dsh/skills/sunshower-harbor/`，并注册到全局 DSH 技能目录。
- 完整保留 18 个文件：`SKILL.md`、217 个 `--sh-*` token、语义 CSS、原创 Canvas 渔港明信片、96 秒天气循环、样本页、验证脚本与参考文档。
- 补齐仓库旁注 `META.json`、`PROVENANCE.md`、`CHANGELOG.md` 与 MIT `LICENSE`。

### Verified

- `python scripts/validate.py`：0 error / 0 warning。
- `node scripts/selftest.cjs`：10 项通过。

### Changed

- `scripts/render.py` 改为只从 `SH_BROWSER`、`ProgramFiles` / `LOCALAPPDATA` 环境变量与 `PATH` 探测 Edge/Chrome，移除硬编码的本机浏览器路径，便于跨机器维护。
