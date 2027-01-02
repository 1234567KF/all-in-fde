# QoderCN 角色扩展（对应 DSH 的 fde-presets）

DSH 侧用 `.dsh/bundles/fde-presets` 提供四个预设；QoderCN 没有预设包机制，这里给出等价物。技能本体不依赖角色扩展，没装时按 all-in-fde 的退回规则同屏执行并补做隔离复核。

## 实测结论（QoderCN 0.6.14）

- 智能团队（Team）只认随应用内置发布的 `forge-team` 插件：`app.asar` 里的团队加载逻辑只从内置插件读 `team.json` / `team.md` / `forge/roles/`，本地插件的 `team.json` 不会被加载为 Team。
- 团队创建、成员登记与启停只开放给人在「Settings > Agent Teams」界面操作，Agent 侧的设置工具无法代办。
- 可行路径是自定义 Agent：`manage_app_agent` 的 create 动作会在会话里生成可编辑草稿卡，由你点「继续配置」并保存后生效，不依赖付费 credit。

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

在 QoderCN 里新建三个自定义 Agent，instructions 取 `qoder/fde-team/roles/*.md` 的正文（frontmatter 之后的全部内容）：

| Agent | instructions 来源 | usageScopes 建议 | 工具约束建议 |
| --- | --- | --- | --- |
| FDE 主控 | `roles/fde-lead.md` | main + subagent + collaboration | 可派发、可读写 |
| FDE 逐单 | `roles/fde-worker.md` | subagent + collaboration | 可读写、可跑命令 |
| FDE 验收 | `roles/fde-qa.md` | subagent + collaboration | 只读 + 可跑命令；禁写文件/编辑工具（若界面提供 `disallowedTools`） |

也可以让 QoderCN 会话直接生成草稿卡：调用 `manage_app_agent`，`action=create`，`fields.instructions` 填对应角色正文，`skillRefs` 建议主控填 `all-in-fde`、`token-budget`、`kf-research-router`，逐单填 `ponytail`、`token-budget`，验收填 `token-budget`。草稿必须由你在界面上保存才会生效。

保存后，如需在会话中把三者组成团队：在「Settings > Agent Teams > Create」中把已启用的本地 Agent 加入团队（成员需启用 Collaboration 范围），由 FDE 主控担任 leader。团队同样由你本人保存。

### 方式 B：不装角色

all-in-fde 检测不到角色就同屏执行；实现与复核同源时必须换不同模型或新会话做只读复核，并在复核记录写明「实现与复核未隔离」。

## 卡片与交付物（尽量用 QoderCN 自带界面）

| 交付物 | QoderCN 做法 | DSH 做法 |
| --- | --- | --- |
| 理解卡 / 提案卡 / 验收卡（HTML） | `present_visualization`：把 HTML 片段写进会话可视化目录再展示；或 Canvas | `present` |
| 计费看板（大 HTML 文件） | 给人文件路径（`.fde-tmp/dsh-cost/dashboard.html`）或用会话可视化承载摘要，不整页贴聊天 | `present` |
| Markdown 报告 / 文档 | 写文件后给路径；需要摘要时用会话可视化 | 同左 |
