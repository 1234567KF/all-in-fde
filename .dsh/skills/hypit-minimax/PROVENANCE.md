# 来源说明

## 基本信息

| 项 | 内容 |
| --- | --- |
| 技能名 | `hypit-minimax` |
| 版本 | 0.2.0 |
| 上游 | 无（用户自研的 Hypit 伴侣技能，不属于 Hypit 上游仓库） |
| 导入日期 | 2027-01-02 |
| 本机来源 | 工作区 `.agents/skills/hypit-minimax/`（已迁入本仓库） |

## 范围

本技能是 `hypit` 的伴侣技能，负责按需产出非证据性的辅助场景图，再把图片路径交给 Hypit 当静态素材。它不复制 Hypit 的源码，不把 MiniMax 注册成 Hypit Runtime Provider。

## 随技能打包的独立客户端（v0.2.0）

- `scripts/minimax-image.mjs` 为本仓库原创的单文件 Node 18.3+ 客户端，只用 Node 标准库，无 npm 依赖、无第三方源码复制、无 DSH 导入。
- 它直接调用 MiniMax 公开图像生成接口 `POST /v1/images/generations`，默认模型 `MiniMax-H3-Image`，默认端点 `https://api.minimaxi.com`；这是按公开 API 约定重写的客户端，不是从 `@local/minimax-image` 插件复制而来。
- `scripts/minimax-image.test.mjs` 只用本地回环 mock 服务器和临时目录测试，不需要真实密钥或付费额度。
- 不随包分发：API Key、模型权重、DSH 插件、其他模型服务。运行时仍需要用户自备 MiniMax API Key 与额度，并自行承担调用费用。

## 本仓库的修改（非上游）

- 从工作区迁入维护仓库 `.dsh/skills/hypit-minimax/`，成为唯一维护源码。
- 新增 `## 候选风格：晴雨渔港 Sunshower Harbor`：默认仍是澄光；只有用户点名或题材明显契合才切换；提示词取自同仓库 `sunshower-harbor/assets/sunshower-tokens.json` 的 `hypit` 节点；保持默认零张、先获授权、无文字/数字/Logo/二维码/水印、余额失败回退纯代码的边界。
- 补齐仓库旁注 `META.json`、`PROVENANCE.md`、`CHANGELOG.md` 与 MIT `LICENSE`。
- v0.2.0 起移除对 DSH `@local/minimax-image` 插件和 `generate_image` 工具的硬依赖；可选工具只作替代，不作为前置条件。
- 新增独立客户端、离线 mock 测试与 `--dry-run`、`--env-file`、退出码分级、密钥脱敏、覆盖保护。

## 许可证

MIT（© 2026 1234567KF），见 `LICENSE`。本技能自有代码可随仓库分发，保留许可证与版权声明；MiniMax 服务的使用受其自身条款约束。
