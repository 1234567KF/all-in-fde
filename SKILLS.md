# 技能索引

一个技能一个目录，位于 `.dsh/skills/`。版本号以各目录的 `META.json` 为准，根目录的 `skills.json` 是脚本生成的机器可读副本。

## 随仓库分发（9 个）

| 技能 | 版本 | 许可证 | 上游 | 说明 |
| --- | --- | --- | --- | --- |
| [all-in-fde](.dsh/skills/all-in-fde/) | 0.15.0 | MIT | 自研 | 把一段需求推进到可验收的小型 IT 系统；对齐卡（目标/问题/约束/歧义 + 3–5 个带推荐答案的问题）、结果约束工单（目标/约束/验收证据/交付路径，不写死实现步骤）；含 P0 独立验收 harness（含旧项目补装） |
| [ai-flavor-guard](.dsh/skills/ai-flavor-guard/) | 0.5.3 | MIT | 本地自研 | 控制中文文本的 AI 味：词汇剂量 + 口吻句式；豆包体口癖 AF-17、多输出面扫描（docx/HTML/字幕等）；文档默认格式与批注约定；delivery 档交付物完整性审查；规则维护须带扫描规则/正反例/回归；SKILL 只留路由与关键边界 |
| [kf-research-router](.dsh/skills/kf-research-router/) | 1.1.0 | MIT | 本地自研 | 调研路由：SCOPE 先复述问题/约束/歧义与领域术语，按场景与深度检索、三角验证、证据账本；内置 AnySearch v4.0.0 客户端（免另装、匿名可用）；遇 PDF 来源转 kf-pdf-reader |
| [kf-pdf-reader](.dsh/skills/kf-pdf-reader/) | 1.0.1 | MIT | 本地自研 | PDF 图文解析：本地 MinerU 4.x → Markdown + 结构化 JSON + 图片；默认不上传；遇到 PDF 自动解析，不用显式点名 |
| [kf-kb-envoy](.dsh/skills/kf-kb-envoy/) | 1.2.0 | MIT | 本地自研 | 知识库：raw→wiki 沉淀、查询、9 项 lint；`scripts/lint_kb.mjs` 做机械检查，冲突/过期/低置信度交人工复核 |
| [kf-markdown-to-docx](.dsh/skills/kf-markdown-to-docx/) | 1.0.3 | MIT | 本地自研 | Markdown 转 DOCX/PDF（Pandoc 模板、公式、Mermaid、Word 批注）；交付前保留退出码/日志与实际成品检查 |
| [pptx-crimson-formal](.dsh/skills/pptx-crimson-formal/) | 1.3.0 | MIT | 自研（用户原创，从 all-in-md 迁入） | PptxGenJS 六套 token 驱动 PPTX 风格：Crimson Formal / Liquid Glass / Tech Blue / Swiss Minimal / Warm Coral / Luminous Clean Tech；常驻 SKILL 保留选型与共用规则，按所选风格读对应参考与共享资源 |
| [token-budget](.dsh/skills/token-budget/) | 0.5.0 | MIT | 自研 | Token 预算：plan / brief / squeeze / verify / stat + 上下文审计（context-audit：预算盘点、代码化、盲法消融、规则存留） |
| [ponytail](.dsh/skills/ponytail/) | 5.3.3 | MIT | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | 写代码时的最小完整改动，先复用再新写 |

## 已移出分发

体积大（合计约 170 MB，其中 `dashi-ppt` 的 `node_modules` 约 62 MB），会让下载不稳定，已从 `.dsh/skills/` 移出。

| 技能 | 版本 | 许可证 | 上游 | 本机状态 |
| --- | --- | --- | --- | --- |
| `html-ppt` | 0.1.0 | MIT | [lewislulu/html-ppt-skill](https://github.com/lewislulu/html-ppt-skill) | 留档在 `archive/skills/html-ppt/` |
| `ppt-master` | 6.9.0 | MIT | [hugohe3/ppt-master](https://github.com/hugohe3/ppt-master) | 已转正为现役（`~/.dsh/skills/ppt-master`） |
| `guizang-ppt` | 0.1.0 | AGPL-3.0 | [op7418/guizang-ppt-skill](https://github.com/op7418/guizang-ppt-skill) | 已删除（2026-12-05） |
| `dashi-ppt` | 0.4.14 | 未声明 | 无上游 | 已删除（2026-12-05） |
| `rea-video` | 0.1.0 | Apache-2.0 | [JuneYaooo/rea-video](https://github.com/JuneYaooo/rea-video) | 已移出（2026-12-07），按上游重装即可 |

需要时从上游装回 `html-ppt` / `guizang-ppt` / `rea-video` 即可；`dashi-ppt` 没有上游地址，也不再随仓库或历史分发。

## 每个目录里的文件

| 文件 | 作用 |
| --- | --- |
| `SKILL.md` | 技能正文，Agent 加载的入口 |
| `META.json` | 版本、许可、上游，版本号的唯一真源 |
| `PROVENANCE.md` | 来源、导入范围、许可证、恢复命令 |
| `CHANGELOG.md` | 该技能的变更记录 |
| `LICENSE` | 技能本体的许可证（第三方技能才有） |

规范见 [docs/skill-spec.md](docs/skill-spec.md)，版本策略见 [docs/versioning.md](docs/versioning.md)。
