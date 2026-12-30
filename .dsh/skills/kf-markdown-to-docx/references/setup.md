# 安装与运行环境（按需加载）

> 常规转换不需要读本文件；首次安装、补装依赖、配置 `ALL_IN_MD_OFFICE_VENV`、Mermaid CLI/Chrome 或跨环境部署时加载。以下命令从技能根目录执行。

## Auto Setup (First Time)

### 一键安装 (npx giget)

```bash
npx giget gh:1234567KF/all-in-fde/.dsh/skills/kf-markdown-to-docx docx-tool
```

只取到技能文件；依赖环境按下一节准备。

### 运行环境与安装

跨工作区共用的依赖环境只有一份，本文其余 `python …` 命令均指该解释器。
设了 `ALL_IN_MD_OFFICE_VENV` 时以它为准（指向 venv 目录本身，可位于任何路径）：

```
Windows  %ALL_IN_MD_OFFICE_VENV%\Scripts\python.exe
POSIX    $ALL_IN_MD_OFFICE_VENV/bin/python
```

未设该变量时回退到默认位置：

```
Windows  %USERPROFILE%\.qoder\skills\kf-markdown-to-docx\.venv\Scripts\python.exe
POSIX    ~/.qoder/skills/kf-markdown-to-docx/.venv/bin/python
```

已装：python-docx、pypandoc-binary（自带 pandoc 3.9，系统 PATH 不需要装 pandoc）、
requests、openpyxl、markdown、pymdown-extensions。缺包时自建 venv 并安装（Windows 示例）：

```powershell
python -m venv "$HOME\.qoder\skills\kf-markdown-to-docx\.venv"
& "$HOME\.qoder\skills\kf-markdown-to-docx\.venv\Scripts\pip.exe" install python-docx pypandoc-binary requests openpyxl markdown pymdown-extensions
```

若同时在 all-in-md 仓库里，也可跑它根目录的 `setup-office.ps1` / `setup-office.sh`（自建 venv、装包并自检，可重复执行）。

技能没装在 `~/.qoder/skills/` 时（例如只给了 Claude），用
`-SkillDir` / `--skill-dir` 指向实际的 `kf-markdown-to-docx` 目录，
上面那个解释器路径跟着换。`install.ps1` / `install.sh` 已经自动传这个参数。

想让环境彻底脱离技能目录（卸载某个宿主后仍可用），设 `ALL_IN_MD_OFFICE_VENV`
指向一个独立目录，引导脚本会在那里建环境，不再要求目录内有 `SKILL.md`。
优先级：显式 `-SkillDir` / `--skill-dir` > `ALL_IN_MD_OFFICE_VENV` > 默认位置。
下文手工补装示例写的是默认路径，设了变量时换成 `$ALL_IN_MD_OFFICE_VENV/Scripts/python.exe`。

手工补装等价于：

```bash
uv pip install --python "$HOME/.qoder/skills/kf-markdown-to-docx/.venv/Scripts/python.exe" \
  python-docx pypandoc-binary requests openpyxl markdown pymdown-extensions
```

Mermaid 渲染另需 Node 侧组件：在技能目录本地 `npm install @mermaid-js/mermaid-cli`
（跳过 Puppeteer 下载），并要有 Chrome。不含图表的转换不依赖它们。

三条禁忌：

- 不要对 `~/.local/bin/python3.12` 执行 pip：它由 uv 托管，PEP 668 拒绝写入。
- 不要用 `uv run --no-project python` 跑转换脚本：每次新建临时环境，读不到已装的包。
- 不要把本技能目录改成指向仓库的 junction：`.venv` 就在本目录内，一旦被链接替换，
  跨工作区环境随之消失。安装器已防这一手：`-Mode link` / `--mode link` 对本技能强制复制。

`scripts/setup.py` 只在普通（非 uv 托管）Python 下可用，它会往全局解释器装包，
且不含 openpyxl；优先用 `setup-office.ps1` / `setup-office.sh`。

## Cross-Environment Deployment

To deploy this skill to another environment:

1. Copy the entire kf-markdown-to-docx/ folder — it must include both bundled templates: `标准文档模板.docx` and `标准文档模板-带编号标题.docx` (they live next to `scripts/`, i.e. at the skill root)
2. Run python scripts/setup.py
3. Done!

The setup script auto-detects missing dependencies and installs them.
