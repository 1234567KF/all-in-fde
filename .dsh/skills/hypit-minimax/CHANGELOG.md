# 变更记录

## [0.2.0] - 2027-01-02

### Changed

- **不再依赖 DSH 插件**：移除对 `@local/minimax-image`、`generate_image`、`image-01` 和 DSH 会话附件目录的硬依赖；技能改为在任意 Node 18.3+ 环境直接调用 MiniMax 图像 API，默认模型 `MiniMax-H3-Image`。
- 重写 `SKILL.md`：写明随包内容、仍需自备的 Key 与额度、独立客户端用法、模型/比例/尺寸/数量限制、失败回退和 DSH 工具仅可选替代。
- 更新 frontmatter 与 `META.json` 描述，让目录直接说明独立运行方式。

### Added

- `scripts/minimax-image.mjs`：零 npm 依赖的单文件客户端，支持 `--prompt/--prompt-file`、`--out-dir`、`--name`、`--model`、`--aspect-ratio`、`--area`、`--size`、`--n`、`--base-url`、`--timeout-ms`、`--env-file`、`--no-prompt-enhancement`、`--dry-run`、`--help`、`--version`。
- 密钥只读 `MINIMAX_API_KEY`（其次 `MINIMAX_CN_API_KEY`）或 `--env-file`；错误输出脱敏；生图前检查同名文件，已有文件不覆盖也不发起付费请求；成功输出机器可读 JSON。
- `scripts/minimax-image.test.mjs`：11 项测试覆盖请求体、参数校验、密钥解析、响应解析、dry-run、本地 mock 成功写文件、同名冲突、余额不足回退、无密钥、帮助/版本，以及经 Windows Junction 调用时的入口识别。

## [0.1.0] - 2027-01-02

### Added

- 将 `/hypit-minimax` 从工作区 `.agents/skills/hypit-minimax/` 迁入维护仓库 `.dsh/skills/hypit-minimax/`，全局 DSH 目录改用链接引用。
- 新增 `## 候选风格：晴雨渔港 Sunshower Harbor`：默认澄光不变；点名或题材契合时加载 `sunshower-harbor`，按 token 的 `hypit` 节点写 MiniMax 提示词（16:9、`n:1`）；只做辅助静帧，默认零张、先获授权，失败照常交纯代码版本。
- 补齐仓库旁注 `META.json`、`PROVENANCE.md`、`CHANGELOG.md` 与 MIT `LICENSE`。
- 在 frontmatter 与 `META.json` 的 description 末尾补「可选候选风格：晴雨渔港 Sunshower Harbor（仅点名或题材契合时；默认澄光）」，让技能目录可直接发现。
