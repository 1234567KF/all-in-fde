# 路由表与场景 playbook

本文件是 kf-research-router 的执行细节。命令中 `<AS>` 代表内置 AnySearch 入口：

```bash
node <skill_dir>/scripts/as.mjs
# 在 all-in-fde 仓库根时：node .dsh/skills/kf-research-router/scripts/as.mjs
```

客户端 v4.0.0 随本技能在 `vendor/anysearch/` 分发，Node 零依赖；不需要另装 AnySearch 技能，也没有 Python 版依赖。密钥、配额与抽取限制见 [anysearch.md](anysearch.md)。

## 1. AnySearch 命令形状

```bash
# 通用搜索
<AS> search "query" --max_results 5
<AS> search "query" --zone cn --language zh-CN --max_results 5

# 纵向搜索：必须先 get_sub_domains 拿到 sub_domain 与 required 参数
<AS> get_sub_domains --domain academic
<AS> get_sub_domains --domains academic,ip,legal
<AS> search "query" --tag academic.paper --params 'sort=cited,year=2024-,open_access=true'
# 兼容旧写法：--domain academic --sub_domain academic.paper --sdp key=value,key2=value2

# 并行批量（共享参数对所有 query 生效，per-query 字段可覆盖）
<AS> batch_search --query "A" --query "B" --max_results 5
<AS> batch_search --queries '[{"query":"A","zone":"cn","language":"zh-CN"},{"query":"B","tag":"ip.patent","params":{"type":"GlobalPatent","keyword":"B"},"zone":"intl","language":"en"}]'

# 全文抽取（输出已是 Markdown，无 format 参数）
<AS> extract "https://example.com/page"
```

规则：
- **`--params`（别名 `--sdp` / `--sub_domain_params`）的值含空格时必须整体加引号**：`--params "type=GlobalPatent,keyword=solid state battery,cpc=H01M10/0525"`；复杂参数用 JSON 字符串更稳。batch_search 的 `--queries` JSON 同样整体加引号，或写成文件用 `--queries @queries.json`。
- 纵向域查询前必须 `get_sub_domains`（每会话每域一次，结果记入 manifest，不重复调用）；一次 `--domains` 最多 5 个域。
- `--params` 中 required 参数必须全部出现，无适用值传空串（如 `cn_code=`）。优先 `--tag 域.sub_domain`；只写 `--domain` 不带 sub_domain 会报错。
- `zone` 取 `cn|intl`、`language` 形如 `zh-CN|en`，都是来源偏好不是硬过滤。`batch_search` 的共享开关只灌注 tag/params/max_results；**zone 与 language 要放进每条子查询对象**。每条最多 5 个查询，子查询独立成败，逐个检查 `## Query N` 下是否有 `Search failed`。
- 有效 domain（17 个）：general, resource, social_media, finance, academic, legal, health, business, ip, code, energy, environment, agriculture, travel, film, gaming, cybersecurity。注意是 `cybersecurity`，不是 `security`；纵向为 16 个域的 37 个 tag，通用有 `general.general` 与 `general.realtime` 2 个，共 39 个。完整 tag 表见 anysearch.md §3。
- 拿不准通用还是纵向时用混合 batch：1 条通用 + N 条纵向并行。
- AnySearch 不可用（402 日额耗尽、429 限流、502 服务错误、网络失败）：先按 anysearch.md §4 处理（402 不重试、不换 IP、不自动开 key）；仍不可用时告知用户一次，经同意降级到内置 `web_search`/`web_fetch`，并在 manifest 记录降级。
- extract 正文最多 50,000 字符，JSON/Markdown 截断可能没有提示；长文、法规全文、论文关键表格要回到原件或 `kf-pdf-reader`，报告写明实际覆盖范围。

## 2. 纵向域参数规则

### academic.paper（论文检索）
参数：`authors`（全名，逗号分隔，名在前）、`doi`（精确查找，优先于其他过滤）、`language`、`min_citations`、`open_access`（true/false）、`publication_type`（journal_article, preprint, book, book_chapter, thesis, dataset, report, review, other）、`sort`（relevance, date_asc, date_desc, cited）、`venue`（官方全称）、`year`（YYYY / YYYY-YYYY / YYYY- / -YYYY）。

```bash
<AS> search "transformer attention efficiency" --tag academic.paper --params sort=cited,year=2023-,open_access=true --max_results 10
<AS> search "" --tag academic.paper --params doi=10.1038/s41586-021-03819-2
```

### academic.citation（标识符与引用网络）
`op` 单选：metadata（默认）/ citations / references / citation-count / reference-count / author / editor / venue-citation-count / citation。
标识符：metadata 支持 DOI/PMID/ISSN/ISBN/OMID；citations/references/count 支持 DOI/PMID/OMID；author/editor 用 ORCID/OMID；venue-citation-count 用 ISSN；citation 用 OCI。
`filter`/`sort` 仅用于 citations/references（如 `creation:>2020`、`creation:desc`）。引用超 10 万条返回 TOO_MANY_CITATIONS，改用 count 或加 filter。

```bash
<AS> search "" --tag academic.citation --params op=metadata,id=10.1038/s41586-021-03819-2
<AS> search "" --tag academic.citation --params 'op=citations,id=10.1038/s41586-021-03819-2,filter=creation:>2022,sort=creation:desc'
<AS> search "" --tag academic.citation --params op=citation-count,id=10.1038/s41586-021-03819-2
```

### ip.patent（专利著录项）
参数：`type=GlobalPatent`（必传）、`keyword`、`applicant`、`date_start`（公开日，YYYY/YYYYMMDD/YYYY-MM-DD）、`ipc`、`cpc`。
**互斥规则：applicant、date_start、ipc、cpc 四者每次调用只能带一个**（彼此不可组合），keyword 可与其中之一同用。多条件检索拆成多次调用，再按公开号合并去重。

```bash
<AS> search "solid state battery sulfide electrolyte" --tag ip.patent --params "type=GlobalPatent,keyword=solid state battery,cpc=H01M10/0525"
<AS> search "Toyota solid state battery" --tag ip.patent --params "type=GlobalPatent,applicant=Toyota"
```

返回的是著录项级信息（标题/申请人/分类/日期），不等于权利要求全文。查新与侵权比对必须取全文：
- Google Patents：`https://patents.google.com/patent/<公开号>/en`（extract 或浏览器）。
- USPTO：Patent Center / PatFT 全文；已装 USPTO MCP 时优先。
- 欧洲同族：Espacenet；已装 EPO OPS 客户端时用 OPS。
- 中国：CNIPA 专利检索系统（需交互时用浏览器 MCP，用户自己的账号）。
结论边界：本技能输出线索与比对材料，"是否具备新颖性/是否侵权"的最终判断留给用户或专利代理人，报告注明。

### legal.*（法律）
- `legal.legislation`：`jurisdiction`（单个 ISO 3166-1 alpha-2，如 CN/US/GB/EU；次级行政区 ISO 3166-2 如 CN-GD）、`document_type`（statute, regulation, directive, notice 等；public_law/report/hearing 等仅 US，directive/decision 仅 EU）、`language`。
- `legal.judicial`：`jurisdiction`、`case_type`（civil/criminal/administrative/enforcement/other，仅对 CN 生效）、`document_type`（judgment/ruling/decision/order/advisory/other）、`language`。GB/DE/FR 等返回的是欧洲人权法院对该国的案件，不是本国判例——报告必须注明。
- `legal.enforcement`：`jurisdiction` + 自然语言描述（主题/文号/机关/当事人/年份/金额）。
- **陷阱：jurisdiction 传了数据源不认识的值会静默回退 US**；不传则默认 US。拿到结果先核对法域是否真的是目标法域，不符就换官方源（政府公报、法院网站、全国人大/司法部官网）直接抽取。

```bash
<AS> search "个人信息保护 行政处罚" --tag legal.enforcement --params jurisdiction=CN
<AS> search "数据出境 安全评估" --tag legal.legislation --params jurisdiction=CN,document_type=regulation,language=zh
```

### 其他域（finance / code / health / social_media / cybersecurity 等）
一律先 `get_sub_domains --domain <域>`，按返回的 sub_domain 与 required 参数构造 `--params`。金融行情类用 `--tag finance.quote --params type=stock,market=US,symbol=AAPL` 这类写法，注意 `type`、`market`、`symbol` 等 required 不能省；参数定义很长时只读当前 sub_domain 段，不整段灌进上下文。

## 3. 场景 playbook

### 3.1 通用议题
1. 分解：把主题拆成 3–5 个子问题（现状/机制/数据/争议/趋势），每个子问题 2–3 个关键词变体（中英文各一组）。
2. 检索：混合 batch（通用 + 相关纵向域）；每子问题至少覆盖 官方/一手、媒体、行业/学术 三类来源。
3. 精读：选 3–5 个关键来源 extract 全文；数据类论断必须找到原始出处（论文/公告/统计局），不停在转述。
4. 核验：核心论断按档位要求独立来源数；冲突走 protocol.md §3。
5. 常见坑：把厂商博客当事实、把旧数据当现状（先确认当前日期再定时间窗）、只搜中文或只搜英文。

### 3.2 学术论文 / 文献综述
1. 明确综述类型：叙述性 / 系统性（PRISMA）/ 范围综述。系统性综述先写纳入排除标准与检索式，再检索。
2. 检索：academic.paper（多组检索式，记录每组的 query/过滤/日期/命中数）；用 academic.citation 做 DOI 核对、cited-by 滚雪球、references 回溯。
3. 全文：OA 链接直接 extract；已装 paper-search CLI 时 `paper-search search "..." -s fast -n 5` / `paper-search download <source> <id> -o ./downloads`；PDF 用本地读取。付费墙走 protocol/backends 的 OA 渠道，不绕过。
4. 筛选（系统性）：记录 检索命中→去重→题摘筛选→全文获取→全文排除（带理由）→纳入 的数量链；deep 档做两轮独立筛选+分歧仲裁。
5. 核验：每条引用核对 DOI/标题/作者一致性；"引用存在"不等于"支撑该句"，逐句比对；预印本注明未经同行评议，追踪是否已正式发表。
6. 常见坑：只搜一个库、漏预印本、把综述的转述当原始证据、检索式不可复现。

### 3.3 专利 / 查新
1. 明确目的：查新（新颖性线索）/  landscape（布局）/ 侵权比对材料 / 申请人监控。
2. 初筛：ip.patent 按互斥规则拆多次调用（关键词+IPC 一组、关键词+CPC 一组、申请人一组、时间窗一组），按公开号合并去重。
3. 全文：对候选逐件取 Google Patents/USPTO/Espacenet/CNIPA 全文；权利要求逐条与技术特征对照表。
4. 扩展：同族（INPADOC）、引证/被引证、法律状态（有效/失效/审查中）——法律状态必须查官方登记，著录项快照可能过期。
5. 输出：特征对照表 + 相关度排序 + 法律状态 + 未决问题；注明最终判断需专业人士。
6. 常见坑：把摘要当权利要求、忽略同族与法律状态、只用一个分类号。

### 3.4 法律合规
1. 先定法域与层级（法律/行政法规/部门规章/地方规定/判例/执法案例）。
2. legislation 找条文 → 官方公报/官网核对原文与生效日期、修订版本；judicial 找判例 → 注意 GB/DE/FR 的 ECHR 陷阱；enforcement 找处罚案例。
3. 时效：确认条文现行有效（废改立），引用注明版本与生效日。
4. 常见坑：法域静默回退 US、引用已废止条文、把征求意见稿当生效规定。

### 3.5 金融数据
1. get_sub_domains finance → 行情/财报/宏观按 sub_domain 查。
2. 数字必须回到原始披露（财报 PDF、交易所公告、统计局/央行），核对口径（报告期、币种、合并范围、调整后/调整前）。
3. 常见坑：不同来源口径不同直接比大小、把预测当实际、忽略报告期。

### 3.6 社媒舆情
1. 已装 last30days 时优先（近 30 天、多平台、按互动排序）；否则 social_media 域 + 通用检索限定站点（reddit.com / x.com / youtube.com / v2ex.com / 小红书等）。
2. 区分 事实陈述 / 观点 / 情绪 / 营销；高互动不等于真实或正确。
3. 关键论断仍要回到一手来源核验；社媒只作线索与情绪证据。
4. 常见坑：把段子当事实、水军/营销号当独立来源、时间窗外的旧帖当近期舆情。

### 3.7 事实核查
1. 从用户给的文本/论断中抽取全部可核查断言，逐条编号（主体/时间/定义/数值/范围）。
2. 每条先找一手来源，再尝试找反驳证据；verdict：supported / contradicted / unverified / insufficient-evidence。
3. 输出 verdict 表 + 每条的证据引用 + 修改建议；contradicted 的给出正确表述与来源。
4. 常见坑：只找支持证据不找反驳、把"没搜到"当"不存在"（标 insufficient 而非 contradicted）。

### 3.8 混合请求
拆子问题后每个子问题独立选路；共享证据账本；综合时标注各子问题的覆盖度与置信度，不用一个子问题的强证据掩盖另一个的缺口。

## 4. 降级路径

| 缺失 | 降级 |
|---|---|
| AnySearch 不可用 | 内置 web_search/web_fetch（经用户同意），manifest 记录 |
| 无 paper-search | academic.paper + OA 页面 extract；全文缺口显式标注 |
| 无浏览器 MCP | extract → Jina Reader → web_fetch；仍失败标 inaccessible，给合法替代渠道 |
| 无专利 MCP | Google Patents / USPTO / Espacenet / CNIPA 页面抽取 |
| 无 last30days | social_media 域 + 站点限定通用检索 |
