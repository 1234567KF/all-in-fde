# all-in-fde 安装（给 AI 执行）

这份文件是安装入口。用户把仓库地址或本文件交给你后，按下面的步骤把 all-in-fde 装进目标工作区，安装依赖、跑自检、注册预设包，最后报告结果。

**执行原则**

- 先读完整份文件，再动手；不要只复制其中一条命令。
- 不要用 `npx giget` 作为主安装方式；用 `git clone` 获取仓库，用 `node scripts/install.mjs` 安装依赖和自检。
- 不要覆盖用户已有的 `.dsh/`、`.fde/`、`.fde-tmp/` 或业务文件。目标目录非空时，先问用户装到哪里，或是否允许合并。
- 不要手写 DSH profile 的 `package.json`；预设包只通过 `plugin_manager` 注册。
- 不要声称“已安装”或“已通过”，除非下面的命令真实执行并返回成功。
- 缺系统工具时，先按第 1 节安装工具，再重跑安装器；不要跳过失败项。

## 0. 目标与结果

安装完成后，目标工作区应具备：

```text
<目标目录>/
├── .dsh/
│   ├── skills/                  # 9 个技能（含脚本与 vendor 依赖）
│   ├── bundles/fde-presets/     # 四个子代理预设
│   └── starter/liquid-glass-starter/  # 脚手架底座（已装依赖）
├── AGENTS.md
├── INSTALL.md
├── README.md
├── scripts/install.mjs          # 安装器
└── ...
```

AI 需要完成：

1. 检查并安装 Node.js、Bun、Python、Git。
2. 获取 all-in-fde 仓库到目标目录。
3. 运行 `node scripts/install.mjs`，安装脚手架依赖、dsh-cost，并跑仓库自检。
4. 用 `plugin_manager` 注册 `@local/dsh-fde-presets`。
5. 用 `node scripts/install.mjs --check` 复验，报告结果和仍需用户处理的事项。

## 1. 前置工具

| 工具 | 最低版本 | 用途 |
| --- | --- | --- |
| Node.js | 20 | 安装器、仓库校验、dsh-cost |
| Bun | 1.x | 脚手架依赖安装与 `bun run check` |
| Python | 3.10 | 技能脚本（扫描、解析、导出等） |
| Git | 任意较新版本 | 克隆与更新仓库 |

### Windows（PowerShell）

```powershell
winget install -e --id OpenJS.NodeJS.LTS
powershell -c "irm bun.sh/install.ps1 | iex"
winget install -e --id Python.Python.3.12
winget install -e --id Git.Git
```

装完新开一个终端，确认：

```powershell
node --version
bun --version
python --version
git --version
```

如果 `bun` 被 PowerShell 执行策略拦截，安装器会优先使用 `%USERPROFILE%\.bun\bin\bun.exe`；也可以直接运行这个 exe。`python` 若是应用商店占位程序，改用 `py -3` 或安装真实 Python 后重开终端。

### macOS

```bash
brew install node bun python@3.12 git
```

### Linux

用系统包管理器安装 Node.js 20+、Python 3.10+、Git；Bun 用官方脚本：

```bash
curl -fsSL https://bun.sh/install | bash
```

装完新开终端，确认四个命令都能输出版本号。缺工具时不要继续后面的步骤。

## 2. 获取仓库

如果当前目录已经是 all-in-fde 仓库（存在 `.dsh/skills/all-in-fde/SKILL.md` 和 `scripts/install.mjs`），跳到第 3 节。

否则把仓库克隆到目标目录：

```bash
git clone https://github.com/1234567KF/all-in-fde.git <目标目录>
cd <目标目录>
```

目标目录已有文件时，先确认不会覆盖用户内容；不要用 `git clone --force` 或删除目录来“重装”。

更新已有仓库：

```bash
git pull --ff-only
```

如果只想把技能装到全局（所有项目可用），在克隆后把 `.dsh/skills/*` 复制或链接到 `~/.dsh/skills/`；预设包仍建议按第 4 节注册。全局安装不是主路径，优先使用工作区安装。

## 3. 运行安装器

在仓库根目录执行：

```bash
node scripts/install.mjs
```

安装器会依次：

1. 检查 Node.js、Bun、Python、Git 版本。
2. 运行 `node scripts/bootstrap.mjs`：在 `.dsh/starter/liquid-glass-starter` 执行 `bun install`，再跑 `bun run check`（typecheck、lint、迁移检查、架构检查、测试）。
3. 运行 `.dsh/skills/token-budget/scripts/install.mjs`，把 dsh-cost 装到 `~/.dsh/dsh-cost`（可用 `--no-dsh-cost` 跳过）。
4. 运行 `token-budget/scripts/doctor.mjs`、`scripts/check-skills.mjs`、`scripts/check-links.mjs`、`scripts/check-context-budget.mjs`。
5. 打印可选能力状态（Word/PDF 导出、PDF 解析、AnySearch、uv、pptxgenjs 等）。

常用参数：

```bash
node scripts/install.mjs --check         # 只检查，不修改文件
node scripts/install.mjs --force         # 强制重装脚手架依赖
node scripts/install.mjs --no-dsh-cost   # 跳过全局 dsh-cost 安装
node scripts/install.mjs --help          # 查看帮助
```

退出码：`0` 就绪；`1` 安装或自检失败；`2` 缺前置工具。

如果 `bun run check` 偶发单条测试超时（例如 5000ms 上限），先重跑一次；持续失败时按输出修，不要跳过。安装器不会修改用户业务文件。

## 4. 注册预设包（AI 必须做）

技能会被 DSH 自动发现，但预设包不会自动激活。用 `plugin_manager` 完成：

1. `plugin_manager` `action: list_bundles`，查 `@local/dsh-fde-presets` 是否已 `installed: true`。已装则跳到第 5 节。
2. 未装则 `plugin_manager` `action: install_bundle`，`target` 设为**当前仓库**的 `.dsh/bundles/fde-presets` 绝对路径。不要用别人的机器路径，不要手写 profile 的 `package.json`。
3. 确认返回 `application: applied`。
4. 告诉用户**新开一个会话**，在预设下拉里确认出现「FDE 主控 / FDE 逐单 / FDE 验收 / FDE 预算」。已存在的会话保留旧插件版本，需要新会话才拿到。
5. 如果当前工具集没有 `plugin_manager`：告诉用户在 **Plugins > Add plugin** 里添加 `<目标目录>/.dsh/bundles/fde-presets` 这个本地目录；不要为了拿工具去改预设。

起项目只选「FDE 主控」；逐单与验收由主控派发，预算预设留给不走 all-in-fde 的普通任务。

## 5. 验证

安装器跑完后，再执行一次只读检查：

```bash
node scripts/install.mjs --check
```

期望退出码为 `0`。也可以单独跑：

```bash
node .dsh/skills/token-budget/scripts/doctor.mjs
node scripts/check-skills.mjs
node scripts/check-context-budget.mjs
node scripts/check-links.mjs
```

`doctor.mjs` 应显示 `bin ✓`、`pricing ✓`。`check-skills.mjs` 应显示 9 个技能、0 个错误、0 个警告。

`node scripts/sync-index.mjs --check` 是仓库开发检查，不是安装检查；如果用户本地改过技能文件，它可能提示 `skills.json` 不一致。只有确实改了技能目录时才运行 `node scripts/sync-index.mjs` 重建索引，不要为了通过安装检查去改用户文件。

## 6. 初始化与启动

1. 新开会话，选择预设 **FDE 主控**。
2. 一句话说需求，例如「做个合同管理，能录入、经理审批、批完通知我」。
3. 技能会先收活、填采集表、等人审定，然后到「起架」——用 `.dsh/starter/liquid-glass-starter` 生成项目，不 clone、不联网。

可选：启动计费同步（后台运行，不阻塞）：

```bash
node ~/.dsh/dsh-cost/bin/dsh-cost.mjs watch
```

如果仓库里有本地 `tools/dsh-cost`，也可以用：

```bash
node tools/dsh-cost/bin/dsh-cost.mjs watch
```

定价表在 `~/.dsh/dsh-cost/pricing.json`（或本地 `tools/dsh-cost/pricing.json`）。搜 `_needVerify`，从各平台控制台核实占位单价后，运行：

```bash
node .dsh/skills/token-budget/scripts/sync-vendor.mjs
```

## 7. 可选能力（按需安装）

核心安装不依赖这些能力；首次用到对应技能时再装。安装器会报告它们的状态。

| 能力 | 安装方式 | 说明 |
| --- | --- | --- |
| Word/PDF 导出（`kf-markdown-to-docx`） | 建 venv 后安装 `python-docx pypandoc-binary requests openpyxl markdown pymdown-extensions` | 详见 `.dsh/skills/kf-markdown-to-docx/references/setup.md`；默认解释器在 `~/.qoder/skills/kf-markdown-to-docx/.venv`，也可用 `ALL_IN_MD_OFFICE_VENV` 指定 |
| PDF 解析（`kf-pdf-reader`） | `uv tool install --python 3.12 "mineru>=4.0,<5"` | 需要 Python 3.11–3.14；Windows 默认装到 `%USERPROFILE%\.local\bin\mineru-kit.exe`，不在 PATH 时设 `MINERU_KIT`；首次解析会下载模型 |
| 调研检索（`kf-research-router`） | 安装 AnySearch 技能/CLI | 未装时技能会提示，经用户同意可降级到内置 `web_search`/`web_fetch` |
| PPTX 生成（`pptx-crimson-formal`） | 在项目里 `bun add pptxgenjs` | 按项目安装，不随核心安装自动装 |
| 其他技能 | 按对应 `SKILL.md` 的前置说明 | 缺依赖时先读技能文档，不要猜命令 |

## 8. 更新

```bash
git pull --ff-only
node scripts/install.mjs
```

如果依赖或脚手架需要重装，加 `--force`。预设包有变化时，重新执行第 4 节的 `plugin_manager` 注册，并新开会话验证。

## 9. 卸载

- 删除目标工作区里的 all-in-fde 仓库目录；不要删用户项目的 `.fde/` 和业务文件。
- 删除全局 dsh-cost：`~/.dsh/dsh-cost`（如果装过）。
- 如果装过全局技能链接，删除 `~/.dsh/skills/` 下对应链接；不要删用户自己的技能。
- 在 DSH 的 Plugins 里移除 `@local/dsh-fde-presets` 预设包（如果不再需要）。

## 10. 故障排查

| 现象 | 处理 |
| --- | --- |
| `缺少 Bun` | 按第 1 节安装 Bun，新开终端；Windows 确认 `%USERPROFILE%\.bun\bin\bun.exe` 存在 |
| `缺少 Python >= 3.10` | 安装 Python 3.12；Windows 用 `py -3 --version` 确认不是应用商店占位程序 |
| `bun run check` 单条测试超时 | 先重跑一次；持续失败时把失败测试名和输出交给用户，不要跳过 |
| `check-skills` 报版本不一致 | 看具体技能：`SKILL.md` 的 `metadata.version` 与 `META.json` 必须一致；这是仓库或本地改动问题，不要用安装器掩盖 |
| `sync-index --check` 报不一致 | 只有改过技能目录才运行 `node scripts/sync-index.mjs`；安装检查不要求这一步 |
| `plugin_manager` 不可用 | 让用户在 Plugins > Add plugin 添加 `.dsh/bundles/fde-presets` 本地目录 |
| `doctor.mjs` 找不到 dsh-cost | 重跑 `node scripts/install.mjs`；或检查 `DSH_COST_HOME` 是否指向错误位置 |
| 可选能力显示“未装” | 核心安装已完成；首次用到对应技能时按第 7 节安装 |

## 11. 给 AI 的完成报告

安装结束后，向用户报告：

- 仓库位置、Node/Bun/Python 版本。
- `node scripts/install.mjs --check` 的退出码和关键结果（starter 自检、doctor、check-skills、check-links、check-context-budget）。
- 预设包是否已注册（`application: applied`），以及是否需要新开会话。
- 哪些可选能力已装、哪些未装、首次用到时怎么装。
- 仍需用户处理的事项（例如没有 `plugin_manager` 时需要手动 Add plugin）。

不要只回复“安装完成”；没有命令输出或退出码时，不要声称通过。
