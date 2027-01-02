# QoderCN 角色扩展（对应 DSH 的 fde-presets）

DSH 侧用 `.dsh/bundles/fde-presets` 提供四个预设；QoderCN 没有预设包机制，这里给出等价物。技能本体不依赖角色扩展，没装时按 all-in-fde 的退回规则同屏执行并补做隔离复核。

## 目录

```text
qoder/
├── README.md
└── fde-team/                      # QoderCN 智能团队插件（优先走这条路）
    ├── .qoder-plugin/plugin.json  # 插件清单
    ├── team.json                  # leader=fde-lead；members=fde-worker,fde-qa
    ├── team.md                    # 团队指令（派发原则 + 省流纪律 + 边界）
    └── roles/                     # 三个角色的说明（也是自定义 Agent 的 instructions 来源）
        ├── fde-lead.md
        ├── fde-worker.md
        └── fde-qa.md
```

角色分工对齐 DSH 预设：`fde-lead`（主控，只派活不写实现）、`fde-worker`（逐单，一票一代理）、`fde-qa`（验收，只读只跑）。预算角色（对应 `fde-budget`）不单设：QoderCN 下由 token-budget 技能按需加载承担。

## 安装方式（二选一，优先智能团队）

### 方式 A：智能团队插件（推荐）

把 `qoder/fde-team` 作为本地插件加入 QoderCN（Plugins 界面的添加本地插件入口，或本机插件目录机制），启用后在新会话的团队/模式入口选择 **all-in-fde**，由 `fde-lead` 作为 leader 协调 `fde-worker` 与 `fde-qa`。

- 该插件不随应用发布，属于本机插件；若 QoderCN 当前版本只接受随应用发布的团队插件，改用方式 B。
- 验证：`list_agents` 返回的 `teams` 出现 all-in-fde；或团队入口可选。
- 卸载：在 Plugins 里停用/移除 `fde-team`。

### 方式 B：自定义 Agent（免费、自定义本体）

在 QoderCN 的 Agent 设置里新建三个自定义 Agent，instructions 直接取 `qoder/fde-team/roles/*.md` 的正文（frontmatter 之后的全部内容）：

| Agent | instructions 来源 | usageScopes 建议 | 工具约束建议 |
| --- | --- | --- | --- |
| FDE 主控 | `roles/fde-lead.md` | main + collaboration | 可派发、可读写 |
| FDE 逐单 | `roles/fde-worker.md` | subagent + collaboration | 可读写、可跑命令 |
| FDE 验收 | `roles/fde-qa.md` | subagent + collaboration | 只读 + 可跑命令；禁写文件/编辑工具（若界面提供 `disallowedTools`） |

Agent 由你本人在设置表单里保存；说明正文里的脚本路径已写双宿主（`~/.qoder-cn/skills/...` 与 `~/.dsh/skills/...`）。

### 方式 C：不装角色

all-in-fde 检测不到角色就同屏执行；实现与复核同源时必须换不同模型或新会话做只读复核，并在复核记录写明「实现与复核未隔离」。

## 卡片与交付物（尽量用 QoderCN 自带界面）

| 交付物 | QoderCN 做法 | DSH 做法 |
| --- | --- | --- |
| 理解卡 / 提案卡 / 验收卡（HTML） | `present_visualization`：把 HTML 片段写进会话可视化目录再展示；或 Canvas | `present` |
| 计费看板（大 HTML 文件） | 给人文件路径（`.fde-tmp/dsh-cost/dashboard.html`）或用会话可视化承载摘要，不整页贴聊天 | `present` |
| Markdown 报告 / 文档 | 写文件后给路径；需要摘要时用会话可视化 | 同左 |
