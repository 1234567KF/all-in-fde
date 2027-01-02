# AnySearch 客户端（随 kf-research-router 内置）

版本 **4.0.0**，来自官方发布包 `anysearch-skill-4.0.0.zip`（安装页：<https://www.anysearch.com/docs/skill-install>）。本目录只保留 Node 零依赖 CLI 与共享数据，供 `scripts/as.mjs` 调用。上游许可与声明见 `LICENSE`、`NOTICE`，校验值见 `VENDOR.json`、`SHA256SUMS.txt`。

- 调用：`node .dsh/skills/kf-research-router/scripts/as.mjs <命令> [选项]`；先跑 `--which` 看客户端、版本与密钥状态（不显示密钥）。
- 密钥：可选。环境变量 `ANYSEARCH_API_KEY`、仓库根 `.local/anysearch.env`、技能 `.env`、`~/.dsh/all-in-fde/anysearch.env`、`~/.qoder-cn/all-in-fde/anysearch.env` 按此顺序读取；都无则匿名。`ANYSEARCH_ENV_FILE` 可指定单个密钥文件。`.local/` 已被 `.gitignore` 忽略，不要提交密钥。
- 升级：不运行上游 `update`。`scripts/as.mjs` 会拦截 `update`；升级客户端通过更新本仓库的 `vendor/anysearch` 并重新校验哈希。
- 差异：未包含上游 `SKILL.md`、其它语言 CLI 与 `.env.example`；搜索纪律、配额与用法见 `../../references/anysearch.md`。
