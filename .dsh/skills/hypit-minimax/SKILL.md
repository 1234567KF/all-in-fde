---
name: hypit-minimax
description: "独立的 Hypit × MiniMax 生图辅助工作流（v0.2.0）：内置零 npm 依赖的 Node 18.3+ 客户端，直接调用 MiniMax 图像 API（默认 MiniMax-H3-Image），不依赖 DSH 插件或 generate_image 工具。用于 /hypit-minimax、为 Hypit 视频按需生成非证据性辅助场景图。需自备 MINIMAX_API_KEY；默认零张、先获授权；无密钥或余额不足回退纯代码。候选风格：晴雨渔港 Sunshower Harbor（点名或契合时，默认澄光）。"
---

# Hypit × MiniMax 生图联动（独立版）

本技能是 `hypit` 的伴侣技能，不替代上游 Hypit。它只做一件事：**按需生成非证据性的辅助场景图片，把图片文件作为已准备好的静态素材交给 Hypit。** 生图客户端随技能分发，不要求 DSH 安装 `minimax-h3-image` 或任何生图插件；Hypit CLI 不持有 MiniMax API Key，也不把 MiniMax 注册成 Hypit Runtime Provider。

## 打包了什么，还缺什么

- **已随技能打包**：`scripts/minimax-image.mjs`，单文件 Node 18.3+ 客户端（内置 `fetch` 与 `parseArgs`，零 npm 依赖）。它负责参数校验、调用 MiniMax 图像 API、解码 `b64_json` 或下载返回的 URL、按文件头识别格式、读取尺寸、拒绝覆盖已有文件，并输出 JSON 清单。
- **仍需用户提供**：可用的 MiniMax API Key 和对应额度，以及能访问 `api.minimaxi.com` 的网络。密钥和模型权重不随技能分发；Key 只从环境变量或用户指定的 `.env` 读取。
- **不需要**：DSH 的 `generate_image` 工具、`@local/minimax-image` 插件、DSH credential store 或 `plugin_manager`。其他宿主只要能运行 Node 18.3+，同样可用。
- **没有密钥、余额不足或服务不可用**：不阻塞视频制作，直接走 Hypit 的纯代码路线，并说明哪些图没有生成及原因。

## 候选风格：晴雨渔港 Sunshower Harbor

默认仍是澄光（Luminous Clean Tech）。只有用户点名「晴雨渔港 / Sunshower Harbor / 太阳雨渔港 / 红白灯塔 / 绣球花渔港 / 微缩手作绘本风」或题材明显契合（夏日、海边、旅行、治愈、手作、绘本）时才切换；不因本技能被调用就改风格。

- 先加载同仓库（或全局链接）的 `sunshower-harbor` 技能。MiniMax 只做非证据性辅助场景图，默认零张、先获用户授权，不生成文字、数字、Logo、二维码、水印。
- 提示词从 `sunshower-harbor/assets/sunshower-tokens.json` 的 `hypit` 节点取：`promptSubject` + `promptStyle` + `promptLight` + `promptPalette`，负向词用 `promptNegative`；保持 16:9、`n:1`、`--area 2K`（默认值）。完整模板见 `sunshower-harbor/references/production.md` 第 4 节。
- 画面优先用 `sunshower-harbor/assets/sh-assets.js`、`sunshower.css` 的原创 Canvas / HTML 组件；生图只做静帧背景或转场，交给 Hypit 当已准备好的静态素材，不声称实时 3D 或上游原图。
- 旁白可用澄光默认的 `zh-CN-YunyangNeural`（+3%）或降到 0%～+3%，句间留 0.3–0.5s；没有音频授权不擅自换音色。余额不足或辅助图缺失、失败时照常交纯代码版本，并说明哪些图没生成及原因。

## 调用生图客户端

在技能目录下运行（也可用全局链接 `~/.dsh/skills/hypit-minimax/` 下的同一份文件）：

```powershell
node scripts/minimax-image.mjs --prompt-file prompt.txt --out-dir assets/generated --name scene-harbor-01 --aspect-ratio 16:9 --area 2K --n 1 --env-file .env
node scripts/minimax-image.mjs --help
```

- 密钥：优先 `MINIMAX_API_KEY`，其次 `MINIMAX_CN_API_KEY`；可写在 `--env-file` 指向的 `.env`（`KEY=VALUE`，允许 `export` 与引号，已有环境变量优先）。不要让用户在对话里粘贴密钥，不要把它写进 prompt、清单、命令输出或仓库文件；`.env` 应在 `.gitignore` 中。
- 先用 `--dry-run` 校验参数和请求体：它不读取密钥、不发网络请求。用户已批准且确认有额度后，去掉 `--dry-run` 再实际生成。
- 提示词含引号、换行或多语言时用 `--prompt-file`，不要把长提示词塞进命令行参数。
- 成功时 stdout 是 JSON：`transport`（`bundled-minimax-image`）、`model`、`prompt`、`request_id`、`files[]`（`file` 绝对路径、`media_type`、`bytes`、`width`、`height`、可选 `revised_prompt`）。退出码 0 才表示文件已写入。
- 失败时 stderr 是 `[错误码] 说明`，密钥会被脱敏。退出码：`2` 参数错误、`3` 无密钥、`4` 余额不足、`5` API 错误、`6` 网络错误、`7` 文件已存在、`8` 文件读写错误、`9` 响应无效。生图前会先检查同名输出，冲突时不会发出付费请求。

### 常用参数

| 参数 | 说明 |
| --- | --- |
| `--prompt TEXT` / `--prompt-file PATH` | 二选一；文件为 UTF-8，`-` 读标准输入 |
| `--out-dir DIR` | 输出目录，默认当前目录下 `assets/generated/` |
| `--name STEM` | ASCII 文件名前缀，输出 `STEM-1.png` 等；默认 `minimax-<模型>-<UTC时间>` |
| `--model ID` | 默认 `MiniMax-H3-Image`；也接受 `MiniMax-H3-Image-Highspeed` |
| `--aspect-ratio RATIO` | `auto` 或 1:3～3:1 的 `X:Y`，默认 `auto`；课件推荐显式 `16:9` |
| `--area TIER` | `1K` / `2K` / `4K`，默认 `2K`；使用 `--size` 时忽略 |
| `--size WxH` | 显式像素尺寸，总像素 655,360～20,000,000；与宽高比/档位互斥 |
| `--n COUNT` | 1～10，默认 `1`；只生成已批准的最少数量 |
| `--base-url URL` | 默认 `https://api.minimaxi.com`；也可用 `MINIMAX_IMAGE_BASE_URL` |
| `--timeout-ms MS` | 单次请求/下载超时，默认 `180000` |
| `--env-file PATH` | 可选的密钥文件；不传则只读环境变量 |
| `--no-prompt-enhancement` | 关闭服务端提示词改写；此时必须给出 `--aspect-ratio` 或 `--size` |
| `--dry-run` / `--help` / `--version` | 校验预览 / 帮助 / 版本 |

模型也可用 `MINIMAX_IMAGE_MODEL` 指定。API Key 只能来自环境变量或 `--env-file`，没有命令行密钥参数。

## 能力与边界

- MiniMax 只做**非证据性的辅助场景插画／氛围背景**：工厂远景、仓储、货架、手持扫描操作、防伪纹理等。技术流程图、架构图、时序图、状态机、对比表、数字图表仍由 Hypit 的 HTML/SVG/Canvas 代码视觉生成。
- 生图必须无文字、无数字、无 Logo、无证书／印章／认证标识、无真实或可扫描的二维码／条码、不仿冒真实品牌、客户现场或特定人物。装饰性码纹只能用代码画并标明“示意”。
- 不要在未获用户授权时生成图片。默认零张；用户明确要求或同意数量后才调用，一次只生成已批准的最少数量。
- 遇到 `INSUFFICIENT_BALANCE`（退出码 4）或其他余额错误：记录错误，不反复重试，不改用别的账号或收费服务，不把其他视觉模型偷偷当作 MiniMax。立即继续 Hypit 的纯代码路线；最终明确说明哪些图没有生成以及原因。
- DSH 若恰好暴露了其他直接生图工具，只能在用户同意时把它当作可选替代，并记录实际工具与模型；不得假定模型是 `image-01`，也不得把本技能改成必须依赖该工具。

## 工作流

1. **定位项目。** 默认从当前工作区 `lessons/` 下找已有 Hypit 项目或建立 `lessons/<slug>/`。每个项目的辅助图放在 `assets/generated/`，最终图只从该目录交给 Hypit。保留 `hypit.runtime.json` 与源文件，不覆盖已有素材。
2. **先读 Hypit。** 需要制作视频时加载 `hypit` 技能并遵循其流程。用 `hypit.cmd version`，并在项目内用 `hypit.cmd runtime status --project .` 确认运行时；不要因 MiniMax 不可用而跳过 Hypit 的本地纯代码能力。
3. **规划图片用途。** 每张图写清：只用于哪一拍、是背景还是过渡、为什么代码图不适合该作用。没有必要时直接跳过生图。先向用户说明数量、用途与预计消耗，获得授权后再调用。
4. **准备提示词。** 写入项目内临时文件（例如 `.fde-tmp/prompt-harbor.txt` 或项目 `assets/prompts/`），遵守上面的禁区；先 `--dry-run`，再运行客户端。指定 `--out-dir <项目>/assets/generated`、ASCII `--name`、`--n 1`、`--aspect-ratio 16:9`。若没有可用密钥或返回余额/服务错误，记录并跳过本步。
5. **检查并归档。** 用返回的绝对路径确认文件存在，记录真实尺寸、格式与 `request_id`；人工或视觉模型检查是否有乱码、假二维码、Logo、多余肢体或错误技术含义。不合格不进入成片。更新 `assets/generated/manifest.json`：`status`、`file`、`purpose`、`beat`、模型、生成工具（`bundled-minimax-image 0.2.0` 或实际工具）、日期、提示词、`request_id`、尺寸和备注（标明“AI 场景示意”）。失败也记录状态与原因，不写密钥，不伪造文件名。
6. **交给 Hypit 合成。** 在给 Hypit 的任务里明确：只使用 `manifest.json` 中 `status: "generated"` 的列明文件作辅助静帧；把它们当作已准备好的输入素材，不再调用 Hypit 的付费生图或视频模型；技术示意图与动画全部由代码生成。若清单为空或全部失败，照常做纯代码版本，不将缺图说成已完成。
7. **验收。** 最终交付要列出实际用到的 MiniMax 图片及用途，并标明 AI 场景示意；若未生成任何图片，明确写“纯代码视觉”及原因。技术正确性、可读性、发音、音画同步仍按 Hypit 的验收规则检查。

## 用户可用说法

- `/hypit-minimax 为防伪溯源微课先规划 1 张工厂远景辅助图；若 MiniMax 不可用就只做代码动画，不装任何 DSH 插件。`
- `用 Hypit 做一条 75 秒教学片，用 hypit-minimax 自带的生图客户端出一张远景，技术图全部代码绘制。`

若用户只要纯代码课件，或明确说不用生图，直接走 `hypit`，不要启动本流程。
