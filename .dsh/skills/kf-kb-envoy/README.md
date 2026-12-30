# kf-kb-envoy — Knowledge Base Envoy

基于 Karpathy LLM Wiki 模式的知识库技能。技能本体可以全局安装，数据固定放在**当前项目**的 `kb/`：

```
<project>/kb/
├── raw/       ← 人工投放区（只读，只增不删）
└── wiki/      ← LLM 生成和维护的结构化知识
    ├── concepts/
    ├── entities/
    ├── processes/
    ├── rules/
    ├── sources/
    └── meta/
```

技能目录内是 `SKILL.md`、`AGENTS.md`、`README.md` 与 `scripts/lint_kb.mjs`（9 项 lint 的机械检查）；数据和技能分离，避免多份副本漂移。

## 使用方法

1. 把待摄入的原始文档放进 `kb/raw/`（按主题建子目录也可以）
2. 对 Agent 说 **"摄入"** — 自动读 `kb/raw/` → 生成 `kb/wiki/` 页面 → 更新索引
3. 提问时自动路由到 `kb/wiki/` 查询
4. 定期说 **"做 lint 检查"** 维护一致性；机械项由 `node scripts/lint_kb.mjs --root <项目或kb目录>` 检查，冲突/过期/低置信度交人工复核

## 技术来源

- [Karpathy LLM Wiki 模式](https://www.digitaltoday.co.kr/cn/view/45525/karpathy-reveals-personal-ai-knowledge-base-built-with-three-folders)

## 许可证

MIT
