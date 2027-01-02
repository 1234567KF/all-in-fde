# 第三方技能与许可声明

本仓库根目录的 `LICENSE`（MIT）只覆盖自写文件。`.dsh/skills/` 下每个技能沿用各自目录内的许可证，本文件汇总它们的来源和再分发条件。

## 随仓库分发的技能

| 技能 | 版本 | 许可证 | 上游 | 能否公开分发 |
| --- | --- | --- | --- | --- |
| `all-in-fde` | 0.15.0 | MIT | 自研 | 可以 |
| `ai-flavor-guard` | 0.5.3 | MIT | 本地自研 | 可以，保留 `LICENSE` 与版权声明 |
| `kf-research-router` | 1.0.5 | MIT | 本地自研 | 可以，保留 `LICENSE` 与版权声明 |
| `kf-pdf-reader` | 1.0.1 | MIT | 本地自研 | 可以，保留 `LICENSE` 与版权声明 |
| `kf-markdown-to-docx` | 1.0.3 | MIT | 本地自研 | 可以，保留 `LICENSE` 与版权声明 |
| `kf-kb-envoy` | 1.2.0 | MIT | 本地自研 | 可以，保留 `LICENSE` 与版权声明 |
| `pptx-crimson-formal` | 1.4.0 | MIT | 用户自研（原 all-in-md 技能库，已迁入；含候选风格 G） | 可以，保留 `LICENSE` 与版权声明 |
| `token-budget` | 0.5.0 | MIT | 自研 | 可以，保留 `LICENSE` 与版权声明 |
| `ponytail` | 5.3.3 | MIT | https://github.com/DietrichGebert/ponytail | 可以，保留 `LICENSE` 与版权声明 |
| `hypit` | 0.3.8 | LicenseRef-Hypit（修改版 Apache-2.0） | https://github.com/hypit-ai/hypit（commit `11ddf34`） | 可以按相同许可证非商业再分发；商业再分发、多租户托管需 Hypit.AI 书面授权；保留 `LICENSE` 与版权/LOGO 声明 |
| `hypit-minimax` | 0.2.0 | MIT | 用户自研（内置原创独立客户端，不依赖 DSH 插件） | 可以，保留 `LICENSE` 与版权声明 |
| `sunshower-harbor` | 0.1.0 | MIT | 本机原创实现（参考 loaff123/SunshowerHarbor，未复制其素材或代码） | 可以，保留 `LICENSE` 与版权声明 |

12 个随包技能全部有明确许可证。除 `hypit` 受上游非商业再分发条款约束外，其余可自由公开分发；全部保留各自许可证与版权声明。

## 已移出分发的技能

`dashi-ppt`、`guizang-ppt`、`html-ppt`、`ppt-master` 因为体积过大（合计约 170 MB）已从 `.dsh/skills/` 移出。

| 技能 | 许可证 | 处理 |
| --- | --- | --- |
| `ppt-master` 6.9.0 | MIT | 已转正为本机现役技能（`~/.dsh/skills/ppt-master`，不进本仓库） |
| `html-ppt` 0.1.0 | MIT | 本机留档 `archive/skills/html-ppt/`，不进版本库；需要时按上游重装 |
| `guizang-ppt` 0.1.0 | AGPL-3.0 | **已于 2026-12-05 删除**；需要时按上游重装，并**保持 AGPL 独立授权** |
| `dashi-ppt` 0.4.14 | 未声明 | **无授权**；已于 2026-11-19 用 `git filter-repo` 从全部历史中删除，2026-12-05 删除本机留档 |

`guizang-ppt` 若将来重新引入的约束：保留许可证全文与版权声明；对它的修改按 AGPL 提供源码；不能当作 MIT 内容再分发。

## 历史重写说明

2026-11-19 为清除 `dashi-ppt`，用 `git filter-repo` 重写了全部提交，所有提交哈希与标签都已改变。此前 clone 过本仓库的人需要重新 clone，不能靠 `git pull` 或 `git rebase` 跟上。

GitHub 侧的限制：重写后旧提交不再被任何分支或标签引用，但可能在一段时间内仍可从 GitHub 的缓存或已有 fork 中访问。要彻底清除缓存需要联系 GitHub Support；已经存在的 fork 不受影响。

## 版本依据

| 技能 | 版本来源 |
| --- | --- |
| `ppt-master` | `SKILL.md` frontmatter 的 `metadata.version` |
| `dashi-ppt` | `SKILL.md` 正文与 `project/distribution-source.json` 的 `0.4.14` |
| `guizang-ppt`、`html-ppt` | 上游未声明版本，按导入顺序记为 `0.1.0` |

留档技能的元数据保留在 `docs/skills/`，完整来源说明仍可用 `git show v0.4.0:.dsh/skills/<name>/PROVENANCE.md` 取出。
