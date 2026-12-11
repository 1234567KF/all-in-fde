# 来源说明

## 基本信息

| 项 | 内容 |
| --- | --- |
| 技能名 | `ai-flavor-guard` |
| 版本 | 0.2.0 |
| 上游 | 本地自研（原工作区技能源目录） |
| 上游版本 | 未声明（按文件时间戳记为 2026-12-10 版本） |
| 首次导入 | 2026-11-18（v0.1.0） |
| 最近同步 | 2026-12-11（v0.2.0，同步 2026-12-10 的源目录内容） |
| 导入来源 | 本机技能源目录 `D:\all-in-md\.qoder\skills\ai-flavor-guard`（全局技能目录以目录联接指向此处） |

## 导入范围

保留全部 7 个内容文件：

- `SKILL.md`
- `AI味词汇规避规则.md`（可整份粘贴当系统提示的派生快照）
- `references/contexts.md`（语境判定与预算表，数值唯一真相源）
- `references/lexicon.md`（AF-A…AF-G 词库与替换对照）
- `references/style.md`（口吻、句式与冗余，v0.2.0 新增）
- `references/examples.md`（正反例）
- `scripts/scan_flavor.py`（确定性扫描器）

旁注文件 `META.json`、`CHANGELOG.md`、`LICENSE`、`PROVENANCE.md` 为本仓库所有，同步时不覆盖。

没有依赖目录，不需要剔除。`scripts/__pycache__/` 是运行残留，不入库。

## 与上游的差异

v0.1.0 到 v0.2.0 期间技能内容有实质扩容，差异见 `CHANGELOG.md` 的 0.2.0 条目。
本仓库不修改技能逻辑，只加旁注文件；如需回退，取对应时间点的提交。

## 许可证

MIT，版权 2026 1234567KF，全文见目录内 `LICENSE`。可随仓库公开分发，再分发时保留许可证与版权声明。

## 恢复命令

技能是纯文本加一个 Python 脚本，不依赖安装步骤。脚本只用标准库，任何 Python 3 均可：

```powershell
python .dsh/skills/ai-flavor-guard/scripts/scan_flavor.py <文本.md> --profile <档ID>
```

Windows 上若 `python` 指向应用商店占位程序（静默退出 49），改用 `python3.12` 或共用环境：

```powershell
%USERPROFILE%\.dsh\skills\kf-markdown-to-docx\.venv\Scripts\python.exe
```
