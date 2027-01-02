# 后端探测、命令形状与可选安装

## 1. 环境自检（每会话一次，结果记入 manifest）

```powershell
# 内置 AnySearch（随 kf-research-router/vendor/anysearch，Node 零依赖，无需另装）
node "<skill_dir>/scripts/as.mjs" --which
node --version
python --version

# 可选 CLI
Get-Command paper-search -ErrorAction SilentlyContinue   # paper-search-mcp
Get-Command parallel-cli -ErrorAction SilentlyContinue   # Parallel（付费）

# 已装技能（全局目录：QoderCN 为 .qoder-cn，DSH 为 .dsh）
Get-ChildItem (Join-Path $HOME ".qoder-cn\skills"), (Join-Path $HOME ".dsh\skills") -Directory -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name -Unique
# 关注：paper-search / academic-research-skills / deep-research(199-bio) / ECC / last30days / fact-check 类

# 可选 MCP 工具：看当前会话工具列表里有没有
#   mcp__paper-search__*        论文多源检索
#   mcp__playwright__* / browser-use 类   浏览器（登录态/JS）
#   mcp__patent* / uspto*       专利
```

探测只跑一次；工具列表里没有的 MCP 不要假装存在。缺失后端按 routing.md §4 降级。

## 2. AnySearch 命令形状

见 [anysearch.md](anysearch.md) 与 routing.md §1–2（search / batch_search / extract / get_sub_domains、tag/params/zone/language、上限与错误处理）。要点：
- 入口 `node <skill_dir>/scripts/as.mjs`；`--which` 看客户端版本与密钥状态，匿名可用、不需要付费 key，`update` 被禁用。
- 纵向域先 `get_sub_domains`；required 参数全传，无值传空串；优先 `--tag` + `--params`。最多 5 条并发；`zone/language` 在 batch 中放进每条子查询。
- extract 无 format 参数，输出已是 Markdown；正文最多 50,000 字符，JSON/Markdown 可能无提示截断。论文、报告、法规等原文下载后交给 `kf-pdf-reader`，不要把截断内容当全文。
- 匿名 20 次/天、免费 key 1,000 次/天（官方文档口径）；402 不重试、不换 IP、不自动开户；429 看服务端等待指令；400/401/403/415 修正后再请求。
- 查询含个人信息/商业秘密时先问用户，再决定是否发往第三方 API；不把 key 写进命令、日志或报告。

## 3. 抽取升级梯（登录墙 / JS / 反爬）

按顺序尝试，每级失败再升级；全程不绕过付费墙、不破解验证码、不伪造身份。

1. **AnySearch extract**：`<AS> extract "<url>"`。多数公开页面到此为止。
2. **Jina Reader**：`web_fetch https://r.jina.ai/<url>`。对 JS 渲染页与部分反爬有效，免费额度有限。
3. **内置 web_fetch**：直接抓 URL。
4. **浏览器 MCP**（已装 playwright/browser-use 时）：真实浏览器渲染；需要登录态的站点复用**用户本人**的浏览器配置/会话。使用前征得同意，说明要访问哪些站、用谁的登录态；不采集、不存储、不外传用户凭证；敏感站点（银行/政务/公司内部）默认不碰，除非用户明确要求。
5. **仍失败**：标 inaccessible，写进报告来源清单与覆盖缺口；给合法替代渠道：
   - 论文：Unpaywall（DOI 查 OA）、OpenAlex OA 链接、PMC/Europe PMC、arXiv/bioRxiv/medRxiv、CORE、机构知识库、作者主页、图书馆馆际互借。
   - 新闻/报告：公开摘要 + 多源交叉核验；需全文时用用户自己的订阅账号合法登录。
   - 专利：Google Patents / Espacenet / CNIPA 公开全文。
   - Sci-Hub 等侵权渠道：不主动使用、不推荐；用户明确要求时说明法律与账号风险，由用户自行决定，本技能不代为执行绕过。

## 4. 可选后端安装（setup 路由，逐项征得同意）

AnySearch 已随本技能内置，不在此表，也不需要另外安装任何 AnySearch 技能。以下只在用户明确想升级调研能力时按需安装：

| 后端 | 作用 | 安装 | 许可/风险 |
|---|---|---|---|
| paper-search-mcp | 20+ 学术源检索+全文下载，MIT，带 DSH 集成 | `uv tool install paper-search-mcp`（需 uv）；或 DSH bundle：clone 仓库后 `dsh plugin --profile web add link:./dsh`；技能形态见仓库 claude-code/SKILL.md | MIT；Google Scholar 验证码不自动解；Sci-Hub 默认关闭 |
| ARS（学术流水线） | 13-agent、PRISMA、引文审计 | DSH 移植：`dsh plugin --profile web add github:TY-Cheng/dsh-academic-research-skills#v0.4.10`；或 Claude Code 插件 marketplace | CC BY-NC 4.0 禁商用；移植版星标低，先试跑 |
| 199-bio deep-research | 通用调研+三本账本+核验脚本 | `git clone https://github.com/199-biotechnologies/claude-deep-research-skill` 到技能目录 | 许可证未标注；2026-04 后更新少 |
| ECC deep-research | 来源安全/防注入规则 | `npx skills add https://github.com/affaan-m/ECC`（整仓较大，可只取 skills/deep-research） | MIT；依赖 firecrawl/exa MCP |
| firecrawl-workflows | 分档调研+论文索引 | `npx skills add https://github.com/firecrawl/firecrawl-workflows --skill firecrawl-deep-research` | ISC；需 FIRECRAWL_API_KEY（付费） |
| playwright-mcp | 浏览器渲染/登录态 | MCP 配置：`npx @playwright/mcp@latest`（按 DSH mcp-bundle 方式接入） | Apache-2.0；登录态属用户隐私，先同意 |
| last30days | 近 30 天社媒多平台 | `/plugin marketplace add mvanhorn/last30days-skill`（Claude Code）；DSH 下按其 SKILL.md 手动装 | MIT；需 Python 3.12+ |
| USPTO 专利 MCP | 美国专利全量数据 | 见 github.com/riemannzeta/patent_mcp_server README | MIT；仅美国；项目小，先验证 |

安装第三方代码前：读其 SKILL.md/README 与脚本，确认无恶意指令、无凭证外传；装完重跑 §1 自检。不自动批量安装。

## 5. ledger.py 用法

```powershell
$L = "<skill_dir>/scripts/ledger.py"
$D = "<workspace>/research/<slug>-<date>"

python $L init $D --topic "主题" --tier standard
python $L add-source $D --json '{"url":"https://...","title":"...","type":"official","publisher":"...","date":"2026-12-01","independence_group":"原始发布方","credibility":85}'
python $L add-evidence $D --json '{"source_id":"S1","quote":"原文引句","locator":"§2 / p.5"}'
python $L add-claim $D --json '{"text":"论断","evidence_ids":["E1","E2"],"status":"supported"}'
python $L verify $D --min-per-claim 2 --report "$D/report.md"
python $L status $D
```

- add-source 按规范化 URL/DOI 去重；independence_group 缺省取发布方域名，转载/通稿手动设为原始发布方。
- Windows 下 JSON 含中文或引号易被 shell 拆坏：把对象写入临时 .json 文件，用 `--json-file <路径>` 代替 `--json`。
- status：supported / contested / unverified / insufficient。contested 与 unverified 不受 min-per-claim 阻断，但必须出现在报告"冲突与未决"节。
- verify 退出码 0 才可交付；失败项逐条修复后重跑。
