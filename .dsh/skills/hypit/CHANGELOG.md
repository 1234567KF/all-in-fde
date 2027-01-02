# 变更记录

## [0.3.8] - 2027-01-02

### Added

- 将 `/hypit` 从工作区 `.agents/skills/hypit/` 迁入维护仓库 `.dsh/skills/hypit/`，成为唯一维护源码；全局 DSH 目录改用链接引用。
- 新增 `### DSH-local candidate style: 晴雨渔港 Sunshower Harbor` 候选风格段：默认澄光保持不变，点名或题材契合时启用；含 1920×1080 / 96px 安全区、0–15s 雨幕至 33–35.5s 灯塔闪光的节拍、青绿 + 奶油 + 小面积朱红的配色、原创 Canvas 入口与不打包上游素材的边界。
- 补齐仓库旁注 `META.json`、`PROVENANCE.md`、`CHANGELOG.md`，保留上游 `LICENSE`。
- 在 frontmatter 与 `META.json` 的 description 末尾补一句候选风格提示（晴雨渔港 / 太阳雨 / 红白灯塔），让技能目录可直接发现；默认仍是澄光。

### Upstream

- 基线：`hypit-ai/hypit` commit `11ddf34c5a5f20cc17e82e9277fc879d2c371fd3`（版本 0.3.8，71 个文件，英文正文未改写）。
