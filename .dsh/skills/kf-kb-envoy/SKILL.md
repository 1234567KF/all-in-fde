---
name: kf-kb-envoy
description: Karpathy LLM Wiki 知识库：把 raw/ 原件摄入为 wiki/ 结构化知识，提供 9 项 lint、审查标准、术语规则与门禁条件，并与 all-in-md 双向联动。用于资料入库、知识问答、知识库健康检查和文档审查前的规则查询。遇到 raw/ 或资料中的 PDF 时自动先用 kf-pdf-reader 解析再读。
metadata:
  version: "1.2.0"
---

# kf-kb-envoy — Knowledge Base Envoy

基于 Karpathy LLM Wiki 模式（raw/ → wiki/ → AGENTS.md）的知识库全生命周期管理。
作为 all-in-md 的知识底座，为文档处理流水线提供审查标准、术语规则、门禁条件等结构化知识。

## 路径约定

知识库数据固定在**当前项目根目录**的 `kb/`：

```
<project>/kb/
├── raw/    ← 人工投放区：待摄入文件放这里（只增不改）
└── wiki/   ← LLM 生成的结构化知识（可重建）
```

下文所有 `raw/`、`wiki/` 都相对该根目录。技能本体可以全局安装，但写入只发生在当前项目的 `kb/`。

## 四阶段流水线

- Phase 1 — 基建：搭建 raw/ + wiki/ + AGENTS.md 目录结构
- Phase 2 — 索引：摄入 raw/ 文件 → 生成 wiki 页面 → 冲突按"较新来源优先"裁决并记录待审核 → 更新 index
- Phase 3 — 交互：知识问答 + 任务执行 + 9 项 lint 检查
- Phase 4 — 绑定：与 all-in-md 双向联动（提供知识 ⇄ 审核/润色 wiki 页面）

## PDF 自动解析（硬规则）

摄入 `raw/` 或查阅知识库来源时遇到 `.pdf`（含扫描件），先自动调用 `kf-pdf-reader`（本地 MinerU，默认不上传）解析为 Markdown + 结构化 JSON + 图片，再读内容、建 wiki 页面；不用等用户点名 PDF 技能。解析产物是中间件，放项目临时目录（如 `.fde-tmp/pdf-<slug>/`），不要改写 `raw/` 原件；wiki 的 `sources` 仍指向原始 PDF 并注明页码。未装 CLI 才停下来说明。图片里的数值/趋势交能读图的模型或人核对。

## 与 all-in-md 联动

```
kf-kb-envoy                        all-in-md
    │                                  │
    ├─ 审查标准 ─────────────────→ Stage3 审查参考
    ├─ 术语规则 ─────────────────→ Stage0 需求解析
    ├─ 门禁条件 ─────────────────→ Gate 条件参考
    │                                  │
    │←─ 审核 wiki 页面 ──────────── review 模式
    │←─ 润色 wiki 页面 ──────────── optimize 模式
    │←─ ingest 前置检查 ─────────── review 模式
```

**嵌套防护**：调用 all-in-md 前 MUST 在被调项目的 `.all-in-md-out/run.json` 写
`depth = 本层 + 1` 并记 `parent`；若该文件已存在且 `depth ≥ 1`，MUST NOT 再嵌套调用，
直接在 kf-kb-envoy 内完成审查并报告原因（防止 kb-envoy ⇄ all-in-md 递归）。

## 目录结构

```
<project>/kb/
├── raw/       ← 人工投放区（只读，只增不删）
└── wiki/      ← LLM 生成和维护的结构化知识
    ├── concepts/   概念页（一页一概念，kebab-case）
    ├── entities/   实体页
    ├── processes/  流程文档
    ├── rules/      决策规则
    ├── sources/    源文档摘要
    └── meta/       索引 + 日志

<skill-dir>/
├── AGENTS.md  ← Schema 规则（含 9 项 lint）
├── SKILL.md   ← 技能定义
├── README.md
└── scripts/lint_kb.mjs  ← 9 项 lint 的机械检查脚本
```

> all-in-md 未安装时跳过 Phase 4 联动，知识库摄入、lint 与问答独立完成。

## 命令

| 命令 | 行为 |
|------|------|
| "摄入文件" / "ingest" | 读 raw/ → 级联更新 wiki/ → 更新 index → 追加 log |
| "lint" / "检查知识库" | 先跑 `scripts/lint_kb.mjs` 做机械检查，再按提醒人工复核矛盾/过期/低置信度 |
| "更新知识库" | 全量扫描 raw/ → ingest → lint → 报告 |
| "审核这份文档" | Phase 4 联动 → 从 wiki 提取标准 → 调用 all-in-md review |

## 9 项 lint 脚本

```powershell
node "<技能目录>/scripts/lint_kb.mjs" --root <项目根或 kb 目录> --now YYYY-MM-DD
```

机械项：1 死链、2 孤立页、5 缺失来源、6 缺失概念、8 index 同步、9 格式合规。3 待审核冲突、4 过期断言、7 低置信度输出提醒，交人工复核。`--json` / `--out <文件>` / `--strict` 可选；退出码 0 无 error，1 有 error（strict 下 warning 也算失败），2 参数或路径错误。脚本只按 schema 做确定性检查，不替代冲突裁决、来源可信度与知识正确性审阅。
