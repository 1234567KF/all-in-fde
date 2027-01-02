# QoderCN 角色扩展（对应 DSH 的 fde-presets）

DSH 侧用 `.dsh/bundles/fde-presets` 提供四个预设；QoderCN 没有预设包机制，这里给出等价物。技能本体不依赖角色扩展，没装时按 all-in-fde 的退回规则同屏执行并补做隔离复核。

## 实测结论（QoderCN 0.6.14）

- 智能团队（Team）只认随应用内置发布的 `forge-team` 插件：`app.asar` 里的团队加载逻辑只从内置插件读 `team.json` / `team.md` / `forge/roles/`，本地插件的 `team.json` 不会被加载为 Team。
- 团队创建、成员登记与启停只开放给人在「Settings > Agent Teams」界面操作，Agent 侧的设置工具无法代办。
- 可行路径是自定义 Agent：QoderCN 约每 60 秒扫描 `<配置根>/agents/*.md`，落盘即被识别（frontmatter 支持 `name`、`description`、`skills`），不用逐张在界面保存，也不依赖付费 credit。`usageScopes` 存 profile，默认 `main` + `subagent`，要参与团队需再补 `collaboration`（设置界面或 `manage_app_agent` `update`）。

## 目录

```text
qoder/
├── README.md
└── fde-team/
    └── roles/                     # 三个角色的说明，也是自定义 Agent 的 instructions 来源
        ├── fde-lead.md
        ├── fde-worker.md
        └── fde-qa.md
```

角色分工对齐 DSH 预设：`fde-lead`（主控，只派活不写实现）、`fde-worker`（逐单，一票一代理）、`fde-qa`（验收，只读只跑）。预算角色（对应 `fde-budget`）不单设：QoderCN 下由 token-budget 技能按需加载承担。

## 安装方式（二选一）

### 方式 A：三个自定义 Agent（推荐）

用脚本把角色正文装到 QoderCN 的 Agent 目录（默认 `~/.qoder-cn/agents`，约 1 分钟内自动生效）：

```bash
node scripts/qoder-cn-agents.mjs            # 安装/刷新三个 Agent
node scripts/qoder-cn-agents.mjs --check    # 只读核验
node scripts/qoder-cn-agents.mjs --remove   # 只删脚本生成的文件
node scripts/qoder-cn-agents.mjs --dry-run  # 只打印动作
```

脚本生成的文件带 `managed-by` 标记；同名的非脚本文件报冲突，不覆盖。生成后：

| Agent | instructions 来源 | 技能引用 | usageScopes 建议 | 工具约束建议 |
| --- | --- | --- | --- | --- |
| FDE 主控 | `roles/fde-lead.md` | all-in-fde、token-budget、kf-research-router | main + subagent + collaboration | 可派发、可读写 |
| FDE 逐单 | `roles/fde-worker.md` | ponytail、token-budget | subagent + collaboration | 可读写、可跑命令 |
| FDE 验收 | `roles/fde-qa.md` | token-budget | subagent + collaboration | 只读 + 可跑命令；禁写文件/编辑工具（若界面提供 `disallowedTools`） |

脚本落盘后 `usageScopes` 默认是 `main` + `subagent`；要让三者进团队，在设置里打开 Collaboration 范围，或在 QoderCN 会话用 `manage_app_agent` `update` 把 `usageScopes` 改成 `["main","subagent","collaboration"]`。然后在「Settings > Agent Teams > Create」中把已启用的三者组成团队（leader 为 FDE 主控），团队由你本人保存。

也可以不用脚本：在界面新建三个自定义 Agent 手动填同样内容，或让 QoderCN 会话调用 `manage_app_agent` `action=create` 生成草稿卡，由你点「继续配置」并保存。

### 方式 B：不装角色

all-in-fde 检测不到角色就同屏执行；实现与复核同源时必须换不同模型或新会话做只读复核，并在复核记录写明「实现与复核未隔离」。

## 卡片与交付物（尽量用 QoderCN 自带界面）

| 交付物 | QoderCN 做法 | DSH 做法 |
| --- | --- | --- |
| 理解卡 / 提案卡 / 验收卡（HTML） | `present_visualization`：把 HTML 片段写进会话可视化目录再展示；或 Canvas | `present` |
| 计费看板（大 HTML 文件） | 给人文件路径（`.fde-tmp/dsh-cost/dashboard.html`）或用会话可视化承载摘要，不整页贴聊天 | `present` |
| Markdown 报告 / 文档 | 写文件后给路径；需要摘要时用会话可视化 | 同左 |
