# kf-kb-envoy — LLM Wiki Schema (Enhanced)

> 基于 Karpathy LLM Wiki 模式，增强版。Phase 4 与 all-in-md 联动。
>
> 知识库根目录：当前项目的 `kb/`。下文 `raw/`、`wiki/` 均相对该根目录。

## 问答行为（自动触发）

当用户问问题时，按以下流程处理：

```
用户问题
  ↓
判断是否涉及知识库领域 (all-in-md 文档处理)
  ↓
是 → 先读 wiki/meta/index.md 定位 → 再读相关 wiki/ 页面
否 → 正常回答
  ↓
需要更多细节 → 再读 raw/ 源文件
  ↓
涉及文档审查需求 → 启动 Phase 4 联动 → 调用 all-in-md review 模式
```

---

## 知识库结构

```
<project>/kb/
├── raw/      ← 不可变的原始文件（人类放入，LLM 只读）
└── wiki/     ← LLM 生成和维护的结构化知识库
```

### raw/ 目录规则

- **放入即不可修改**：文件放入后不能编辑，只增不删
- **支持格式**：.md, .txt, .docx, .pdf, .xlsx, .pptx, .jpg
- **PDF 自动解析**：读取 raw/ 里的 .pdf（含扫描件）时，先自动调用 kf-pdf-reader（本地 MinerU）解析为 Markdown + 结构化 JSON + 图片，再读内容；解析产物放项目临时目录，不算 raw 原件。未装 CLI 才停下来说明。

### wiki/ 目录规则

| 子目录 | 内容 | 命名规范 |
|--------|------|---------|
| concepts/ | 概念页 | 英文 kebab-case，一页一概念 |
| entities/ | 实体页 | 实体名称 kebab-case |
| processes/ | 流程文档 | 动词开头 kebab-case |
| rules/ | 决策规则 | 名词性 kebab-case |
| meta/ | 元信息 | index.md + log.md |
| sources/ | 源文档摘要 | `s_文件名.md` 前缀 |

---

## YAML Frontmatter 规范

每个 wiki 页面 MUST 包含以下 YAML frontmatter：

```yaml
---
title: 页面标题
type: concept | entity | process | rule | source-summary
sources:
  - raw/路径/文件名.md
related:
  - "[[关联页面1]]"
  - "[[关联页面2]]"
created: YYYY-MM-DD
updated: YYYY-MM-DD
confidence: high | medium | low
---
```

---

## wiki/ 写作规范

1. **每个概念一个独立 .md 文件**
2. **首段 = 一句话摘要**（TL;DR）
3. **使用 `[[wiki-link]]` 交叉引用**（kebab-case 文件名）
4. **断言标注来源**：末尾 `来源: raw/...`
5. **发现矛盾时**：先记录并标 `[待人工审核]`，再按"来源冲突与时间优先"裁决，不得静默覆盖
6. **级联更新**：修改概念页时，检查并更新所有 `[[引用]]` 该概念的页面

### 来源冲突与时间优先

同一概念、数字口径或关键描述在不同来源文件中不一致时：

1. **记录**：在涉及的 wiki 页面标注 `[待人工审核]`，并在 `wiki/meta/conflicts.md` 增加条目；
2. **时间优先**：比较来源文件的最近修改时间（mtime），**越新越优先**；用较新文件的说法/数值更新 wiki 页面，旧值仅作为历史注记保留在冲突条目；
3. **仍需人工确认**：即使已按时间选择，`[待人工审核]` 也要保留到人工确认后才移除；
4. **时间不可信时**（粘贴内容、时间戳被重置等）：不做默认选择，两种说法并列，直接列为待审核。

`wiki/meta/conflicts.md` 条目模板：

```markdown
## C-YYYYMMDD-序号：<冲突主题>
- 类型：概念 / 数字口径 / 描述
- 来源 A：`raw/...`（mtime: YYYY-MM-DD HH:mm）
- 来源 B：`raw/...`（mtime: YYYY-MM-DD HH:mm）
- 默认采用：来源 B（较新）
- 差异：A 说 …；B 说 …
- 待确认：…
- 状态：待人工审核
```

---

## 级联更新规则

当 ingest 一个新源文件或修改一个 wiki 页面时：

1. 识别受影响的概念（关键词匹配 + 引用链追踪）
2. 更新相关实体的描述
3. 更新相关流程的步骤
4. 更新相关规则的适用范围
5. 更新所有 [[引用]] 这些页面的 cross-reference 页面
6. 检查是否有新冲突产生，按"来源冲突与时间优先"记录到 `wiki/meta/conflicts.md`

**单次 ingest 通常级联更新 10-15 个页面。**

---

## 完整 Lint 检查清单（9 项）

运行 `lint` 时逐项检查：

| # | 检查项 | 方法 |
|---|--------|------|
| 1 | **死链** | 扫描所有 `[[wiki-link]]`，验证目标文件存在 |
| 2 | **孤立页** | 检查 wiki/ 下每个文件是否至少被 1 个其他页面引用 |
| 3 | **待审核冲突** | 检查 `[待人工审核]` 与 `wiki/meta/conflicts.md`，确认是否已有结论 |
| 4 | **过期断言** | 检查 `updated` 超过 30 天的页面，标记为 `[可能过期]` |
| 5 | **缺失来源** | 验证每个 wiki 页面的 `sources` 字段指向的 raw 文件存在 |
| 6 | **缺失概念** | 搜索 wiki 页中 `[[未创建]]` 风格的红色链接，列出待创建页面 |
| 7 | **置信度衰退** | 标记 `confidence: low` 的页面，检查是否需要更新 |
| 8 | **index.md 同步** | 检查 wiki/meta/index.md 是否包含所有 wiki 页面 |
| 9 | **格式合规** | 检查所有页面是否有 YAML frontmatter 和 `来源:` 标注 |

机械项可运行 `node <技能目录>/scripts/lint_kb.mjs --root <项目根或 kb 目录>`；冲突裁决、来源可信度与知识正确性仍需人工复核。

---

## 日常操作

| 你说 | 我会做 |
|------|--------|
| 问问题（涉及知识库领域） | 读 index.md → 定位 → 读相关 wiki 页面 → 回答 |
| "摄入文件" / "ingest" | 读 raw/ 新文件 → 级联更新 wiki → 更新 index → 追加 log |
| "做 lint 检查" / "检查知识库" | 执行 9 项 lint → 输出报告 |
| "做分析报告" / "关于 X 的报告" | 查 wiki/ + raw/ → 生成结构化分析报告 |
| "更新知识库" | 扫描 raw/ 新文件做 ingest → 跑 lint → 报告状态 |

---

## Phase 4 — all-in-md 联动

当用户涉及文档质量需求时，kf-kb-envoy 与 all-in-md 联动形成闭环：

### 触发场景

| 触发词 | 联动操作 |
|--------|---------|
| "审核这份文档" | 从 wiki 中提取相关审查标准 → 调用 all-in-md review 模式 |
| "优化这份文档" | 从 wiki 中补充术语/规则上下文 → 调用 all-in-md optimize 模式 |
| "ingest 前检查" | 用 all-in-md review 模式审核 raw 文件质量 → 通过后再 ingest |
| "wiki 页面润色" | 用 all-in-md optimize 模式优化 wiki 页面表述 → 重新写入 |

### 双向数据流

```
kf-kb-envoy                      all-in-md
    │                                │
    ├─ 提供审查标准 ────────────────→│ (Stage3 审查参考)
    ├─ 提供术语规则 ────────────────→│ (Stage0 需求解析)
    ├─ 提供门禁规则 ────────────────→│ (Gate 条件参考)
    │                                │
    │←─ 审核 wiki 页面 ─────────────┤ (review 模式)
    │←─ 润色 wiki 页面 ─────────────┤ (optimize 模式)
    │←─ 审核 raw 文件 ──────────────┤ (ingest 前置检查)
```
- 知识库操作遵循本技能目录下的 AGENTS.md 中的 Wiki Schema
