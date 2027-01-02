# 来源说明

## 基本信息

| 项 | 内容 |
| --- | --- |
| 技能名 | `hypit` |
| 版本 | 0.3.8（上游 `package.json` 的版本；上游 `SKILL.md` 未声明版本） |
| 上游 | <https://github.com/hypit-ai/hypit> |
| 导入 commit | `11ddf34c5a5f20cc17e82e9277fc879d2c371fd3` |
| 导入日期 | 2027-01-02 |
| 本机来源 | 工作区 `.agents/skills/hypit/`（由 `skills-lock.json` 跟踪的 GitHub 安装副本，`installMode: copy`） |

## 导入范围

- 完整保留工作区安装副本的 71 个文件：`SKILL.md`、`agents/openai.yaml` 与 `references/` 下的全部参考页。
- 上游技能正文为英文，本仓库不翻译、不重排其章节。

## 本仓库的修改（非上游）

- 在 `## Give the work useful structure` 之前新增 `## DSH-local candidate style: 晴雨渔港 Sunshower Harbor`：默认仍是澄光，晴雨渔港只在用户点名或题材明显契合时启用；给出画布与安全区、天气节拍、配色与字体、原创 Canvas 入口和授权边界。风格资产由同仓库的 `sunshower-harbor` 技能提供，缺失时可按 token 数值原创绘制，不依赖 MiniMax。
- 新增本仓库旁注 `META.json`、`PROVENANCE.md`、`CHANGELOG.md`，并保留上游 `LICENSE` 原文。

## 许可证与再分发

- 许可证为修改版 Apache License 2.0（见 `LICENSE`，© 2026 Hypit.AI），SPDX 记为 `LicenseRef-Hypit`。
- 允许为本组织自用、为客户项目工作、修改并以同一许可证非商业再分发；多租户托管服务、商业转售或捆绑收费需 Hypit.AI 书面授权；不得移除 CLI、运行报告和清单中的名称、LOGO 与版权信息。以 `LICENSE` 全文为准。
- 仓库根目录的 MIT 许可不覆盖本技能；本技能的授权以上游 `LICENSE` 为准。

## 恢复上游副本

需要无本地修改的上游技能时，按 `skills-lock.json` 用 skills CLI 重装，或从上游仓库该 commit 取 `skills/hypit/`。不要用上游文件覆盖本目录的 `META.json`、`PROVENANCE.md`、`CHANGELOG.md`。
