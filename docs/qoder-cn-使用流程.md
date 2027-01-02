# QoderCN 使用流程（双宿主）

本仓库的技能框架同时支持 DSH 与 QoderCN。技能源码只有 `.dsh/skills/` 一份，QoderCN 通过链接引用，改仓库即全局同步；DSH 侧行为不变。

## 1. 安装

前提：已按 [INSTALL.md](../INSTALL.md) 安装 Node.js、Bun、Python、Git，并拿到本仓库（`git clone` 即可，不需要另建副本）。

```bash
node scripts/install.mjs --host qoder-cn     # 安装依赖与自检，并自动建全局技能链接 + 三个 FDE 自定义 Agent
node scripts/qoder-cn-link.mjs               # 只建/刷新链接（幂等）
node scripts/qoder-cn-link.mjs --check       # 只读核验 12 个技能链接
node scripts/qoder-cn-link.mjs --remove      # 卸载链接（不碰真实目录）

node scripts/qoder-cn-link.mjs --host dsh --check    # 只读核验 DSH 全局目录 ~/.dsh/skills
node scripts/qoder-cn-link.mjs --host both           # 同时建/刷新 QoderCN 与 DSH 两处全局链接
node scripts/qoder-cn-link.mjs --host both --check   # 双宿主同时核验

node scripts/qoder-cn-agents.mjs             # 可选：安装三个 FDE 自定义 Agent（幂等）
node scripts/qoder-cn-agents.mjs --check     # 只读核验三个 Agent 定义
node scripts/qoder-cn-agents.mjs --remove    # 只删脚本生成的 Agent 文件
```

链接位置：`%QODER_HOME%\skills`（默认 `~/.qoder-cn/skills`；`--home DIR` 仅配合 `--host qoder-cn`），DSH 全局目录固定为 `~/.dsh/skills`。Windows 使用 junction，macOS/Linux 使用 symlink。任何一个宿主目录被删改，都会让该宿主看不到全局技能；用 `--host both --check` 一次核验两处，再用 `--host both` 修复。角色 Agent 写到 `%QODER_HOME%\agents`（默认 `~/.qoder-cn/agents`），QoderCN 约 1 分钟内自动发现。

## 2. 宿主判定

当前会话环境变量含 `QODER_HOME` / `QODER_CONFIG_DIR` / `QODER_PRODUCT_ID=qoder-cn` 时为 QoderCN，否则为 DSH。需要时用 `FDE_HOST=dsh|qoder-cn` 强制覆盖，例如：

```bash
FDE_HOST=dsh node .dsh/skills/token-budget/scripts/stat.mjs
```

## 3. 各环节与 DSH 的差异

| 环节 | DSH | QoderCN |
| --- | --- | --- |
| 技能发现 | 工作区 `.dsh/skills` + 全局 `~/.dsh/skills`（`--host dsh` 建/核验链接） | 全局 `~/.qoder-cn/skills`（`--host qoder-cn`，默认） |
| 角色派发 | 预设 `fde-lead/fde-worker/fde-qa`，`subagent` 工具 | 自定义 Agent（规则见第 4 节）；没装则按技能内退回规则同屏执行 |
| 展示卡片/HTML | `present` | `present_visualization`（写入会话可视化目录后展示）；大文件给文件路径让用户打开 |
| 计费看板输出 | `<工作空间>/.dsh/dsh-cost/dashboard.html` | `<工作空间>/.fde-tmp/dsh-cost/dashboard.html`（`--out` 可改） |
| dsh-cost 安装位置 | `~/.dsh/dsh-cost` | `~/.qoder-cn/dsh-cost` |
| 本机脚手架坐标 | `~/.dsh/all-in-fde/starter.json` | `~/.qoder-cn/all-in-fde/starter.json`（两处都会查，当前宿主优先） |
| 会话账本 | `~/.dsh/sessions/**/*.jsonl.zstd` | `~/.qoder-cn/projects/<项目>/<会话>.jsonl`（看板暂不含 QoderCN 会话费用） |

## 4. 角色扩展（FDE 主控 / 逐单 / 验收）

DSH 用 `.dsh/bundles/fde-presets` 预设包实现四个角色；QoderCN 没有预设包机制，等价物见 [qoder/README.md](../qoder/README.md)。

实测 QoderCN 0.6.14 的智能团队（Team）只加载随应用内置的 `forge-team` 插件，本地插件的 `team.json` 不会被识别；团队创建也只能在「Settings > Agent Teams」界面由人完成。因此改走自定义 Agent：QoderCN 约每 60 秒扫描 `<配置根>/agents/*.md`，运行 `node scripts/qoder-cn-agents.mjs` 直接落盘三个角色定义（正文取自 `qoder/fde-team/roles/*.md`），约 1 分钟后「设置 > Agent」里即为启用且就绪状态。落盘后 `usageScopes` 默认 `main` + `subagent`，要让三者进团队需补 `collaboration` 范围（界面或 `manage_app_agent` `update`），再由人在 Agent Teams 界面组队。也可用 `manage_app_agent` `create` 生成草稿卡后在界面保存。

没装角色时 all-in-fde 按 SKILL.md 的退回规则同屏执行，并必须补做「隔离复核」（不同模型或不同会话的只读复核），流程不阻塞。

## 5. 验证

```bash
node scripts/qoder-cn-link.mjs --host both --check
node <全局技能目录>/all-in-fde/scripts/ensure-tmp.mjs        # 在任意工作区根运行
node <全局技能目录>/token-budget/scripts/plan.mjs --task "测试" --json
```

期望：两宿主链接检查 24/24 通过（QoderCN 与 DSH 各 12）；`ensure-tmp.mjs` 建好 `.fde-tmp/`；`plan.mjs` 输出 JSON 且退出 0。然后新开对应宿主会话，确认可用技能列表里出现 12 个技能。

## 6. 卸载

```bash
node scripts/qoder-cn-link.mjs --remove
node scripts/qoder-cn-agents.mjs --remove
```

删除仓库目录即可；`~/.qoder-cn/dsh-cost` 与按本文注册的自定义 Agent/团队如不再需要可在界面移除。不要删除 QoderCN 自带的 `all-in-patent` 等真实目录。
