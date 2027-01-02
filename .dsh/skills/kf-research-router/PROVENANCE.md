# 来源说明

## 基本信息

| 项 | 内容 |
| --- | --- |
| 技能名 | `kf-research-router` |
| 当前版本 | 1.1.0（2027-01-02 内置 AnySearch v4） |
| 上游 | 本地自研（原 all-in-md 仓库技能目录） |
| 导入日期 | 2026-12-25 |
| 导入来源 | 本机全局技能目录（原 all-in-md 仓库技能目录） |

## 导入范围

- `SKILL.md`
- `references/backends.md`
- `references/protocol.md`
- `references/routing.md`
- `scripts/ledger.py`

## 与上游的差异

3 处本机绝对路径改为 $HOME 相对写法（backends.md 2 处、routing.md 1 处），使其跨机器可用。

## 许可证

MIT，版权 2026 1234567KF，全文见目录内 `LICENSE`。可随仓库公开分发，再分发时保留许可证与版权声明。

## 随技能内置的第三方客户端

- `vendor/anysearch/`：AnySearch Skill **v4.0.0** 的 Node CLI 与共享数据，Apache-2.0（见该目录 `LICENSE`、`NOTICE`、`VENDOR.json`）。
- 来源：`https://cdn.anysearch.com/anysearch-skill/anysearch-skill-4.0.0.zip`；归档 SHA-256 与 CLI SHA-256 记在 `VENDOR.json`，CLI 哈希与上游 `SHA256SUMS.txt` 一致。
- 仅原样保留 Node CLI、共享数据、许可证与校验文件；未包含上游 `SKILL.md`（不构成嵌套技能）、其它语言 CLI 与 `.env.example`，未修改上游代码。入口 `scripts/as.mjs` 由本技能实现，负责密钥文件读取与禁用 `update`。
