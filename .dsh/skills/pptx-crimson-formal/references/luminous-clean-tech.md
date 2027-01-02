# Style F · Luminous Clean Tech（澄光）

近白微光画布、纯白大圆角软影卡片、近黑重标题，蓝绿红只作语义标记。适合技术讲解、产品与数据故事、培训课件、研究摘要，以及希望与澄光风格视频保持同一视觉语言的演示文稿。上述题材只是适用场景：版式和语义色随稿件组织，不照搬参考片的二维码题材、正文或品牌。

## 设计取向

大面积近白留白先建立呼吸感，再用一张纯白大卡片或三张等宽卡承载证据。标题用近黑粗体给出结论，正文为灰蓝，浅灰只用于注释、图例和页眉页码。主蓝用于关键读数、索引与结构，绿表示成立或正常，红表示风险或错误，橙用于待关注事项。高饱和色保持小面积，不做渐变字、荧光描边、硬错位影或通铺深色底。

这是 `luminous-clean-tech` 设计系统的 PPTX 纯矢量适配，不是原视频的逐像素重排。字体、卡片和徽章重新校准为 16:9 演示尺寸，不使用位图、外部网络素材、二维码装饰或付费生图。PptxGenJS 导出静态页面；如原流程需要配音、字幕或视频动效，仍按相应视频或演示流程另行制作。

## 配套旁白：科技科普默认音色

仅当这份演示需要实际制作旁白时适用，静态 PPTX 不自动嵌入音频。简体中文科技科普在用户未指定其他音色、语言、性别或角色时，默认用 `zh-CN-YunyangNeural`（云扬），通过 `edge-tts` 从 `rate=+3%`、`pitch=+0Hz`、`volume=+0%` 起步。这是成熟稳健、新闻播报式清晰吐字的成年男声；不是角色腔，不克隆真人。其他语种、方言、用户指定声音及非科普体裁另行按实际要求选择。

本机装有 `luminous-clean-tech` 技能时，机器配置在其 `assets/voice-default.json`（DSH 在 `~/.dsh/skills/luminous-clean-tech`，QoderCN 在 `~/.qoder-cn/skills/luminous-clean-tech`），选型依据、适用例外、合成代码、逐场景时间戳与混音规则见其 `references/voice-audio.md`；未装该技能时按上段参数直接调用 `edge-tts` 并记录实际值。生成时保留每段原始 MP3 和实际参数记录；需要嵌音或导出视频时，再由所用制作工具把音频与页面时间线合成并验收。本风格包的生图、PPTX 渲染与视觉校验不因配音而调用网络或付费模型。

**匹配依据与边界：**参考音轨在 CAM++ 与 ERes2Net 两个中文说话人模型上与云扬的余弦相似度分别为 0.8747、0.8661，均大幅领先其余五个受控普通话声音；八个时间窗共 16/16 次最近匹配亦为云扬，并复现了独立跨文本历史录音的高度相似性。因此它是高度吻合、可直接调用的默认音色，不等同于取得原片的供应商、账号、模型或生成参数证明；`+3%` 是制作起点，不是从混合音轨测出的唯一原值。

## Design Tokens

唯一可执行真源是 `../assets/luminous-pptx.cjs` 导出的 `THEME`。下表供选型与检查，使用时直接加载模块，不要再复制一套十六进制常量到生成脚本。

```javascript
// 摘自 THEME.color；全部为无 # 的 6 位十六进制
canvas:      "FCFBFE",  // 近白微暖画布，非纯白
canvasMid:   "F6F6F9",
paper:       "FFFFFF",  // 内容卡纯白
panel:       "F5F4F7",  // 内嵌面板 / 未选中底
ink:         "141518",  // 近黑重标题与主读数
inkSoft:     "30343C",
body:        "68717F",  // 灰蓝正文
muted:       "8D95A3",  // 页眉、页码、脚注
faint:       "B3B9C5",
line:        "E8E7ED",
lineStrong:  "DAD9E2",
primary:     "126BCB",
primarySoft: "EAF4FD",
success:     "0F7E3D",  // 成立、积极或正常
successSoft: "EEFAF2",
warning:     "B05A24",  // 待关注或待补齐
danger:      "E22B1D",  // 实心警示 / 负值强调
dangerText:  "C65360",  // 需较柔和的红色文字
track:       "E7E6EB",
railActive:  "B5B4BB",
highlight:   "EEFCF2",
// 其余 token：ice50 ice100 ice200 ice300 ice400 ice500；auraLilac auraBlue auraPeach；
// shadowInk shadowDeep shadowBlue；以及 success/warning/danger 的 soft、line 派生底色。
// 冰蓝及 aura* 只用于背景、轨道、光晕，不得升级为正文主色。
```

```javascript
const FONT = { heading: "Noto Sans SC", body: "Noto Sans SC", mono: "Consolas" };

// rectRadius 是实际圆角半径（英寸）与短边之比；不是旧样式示例里的 0.1 固定值。
const R = { card: 0.30, xl: 0.36, md: 0.22, sm: 0.16, pill: 0.50 };

// 10 × 5.625 in，LAYOUT_16x9。单位：坐标英寸，字号磅，颜色不带 #。
const SLIDE = { w: 10, h: 5.625, margin: 0.58, railY: 5.243 };
```

字号不设第二张表：封面主标 41pt、目录标题 32.5pt、章节标题 37.5pt、内容页主标题 29pt、片尾主标 35.5pt；卡标题约 15–18.5pt，正文约 10.5–13.4pt，页眉与脚注约 7–8.5pt。封面副题 13.4pt，卡内正文 11.15pt，计量数字 39–47pt Consolas 粗体，章节序号 68pt。所有值已编译进页型；确需适配长文时，优先删减字数或拆页，不为塞字把正文缩至 9pt 以下。

背景用 `aura()` 叠加多层微小透明度变化的矢量椭圆模拟近白底上的淡蓝、淡紫、淡桃光斑；`ring()` 画低对比细轨道。每一页都必须保持浅色底和同一色温，氛围层不得压过白卡与标题。投影是低透明冷灰蓝外阴影，统一由 `softShadow()` / `glowShadow()` 工厂调用，每次返回新对象；背景柔光不是主题色块。

## 安装与最小用法

全局技能根目录含此模块。使用前在项目安装固定版本 `pptxgenjs@4.0.1`，生成器放在工作区项目里，不把依赖装进技能目录：

```powershell
npm.cmd install --no-fund --no-audit --save-exact pptxgenjs@4.0.1
node build_deck.cjs
```

```javascript
const path = require("path");
const os = require("os");
const PptxGenJS = require("pptxgenjs");
// 技能根目录：工作区 .dsh/skills/pptx-crimson-formal，或全局 ~/.dsh/skills（DSH）/ ~/.qoder-cn/skills（QoderCN）
const SKILL_DIR = process.env.PPTX_SKILL_DIR
  || path.join(os.homedir(), ".qoder-cn", "skills", "pptx-crimson-formal");
const { createLuminous, THEME } = require(path.join(SKILL_DIR, "assets", "luminous-pptx.cjs"));

const L = createLuminous(PptxGenJS);
const total = 8;
L.cover({ page: 1, total });
L.toc({ page: 2, total, items: [
  { title: "先给结论", desc: "01", active: true },
  { title: "再给依据", desc: "02" },
  { title: "最后收束", desc: "03" }
] });
L.divider({ page: 3, total, number: "01", eyebrow: "CHAPTER 01  /  THE QUESTION",
  title: "把问题放对位置。", subtitle: "先确认读者要做的决定。", meta: "ONE QUESTION, ONE PAGE." });
L.cards({ page: 4, total, eyebrow: "01  /  FRAMING",
  title: "三个事实，构成同一结论。", subtitle: "每张卡只承担一条支持证据。",
  items: [
    { tag: "事实", title: "先写清现状", body: "用一句可核对的话描述。" },
    { tag: "依据", title: "再标出来源", body: "把数据与解释分开。" },
    { tag: "推论", title: "最后说结论", body: "让行动紧接结论出现。" }
  ], footnote: "示例文案 · 换成你的稿件与证据。" });
L.metrics({ page: 5, total, eyebrow: "02  /  READOUT", title: "关键读数，先被看见。",
  metrics: [
    { value: "88%", label: "核心流程覆盖", desc: "口径写清，单位跟读数", delta: "示例数据", tone: "success" },
    { value: "24 h", label: "反馈闭环用时", desc: "对比必须使用同一尺度", delta: "示例数据", tone: "primary" },
    { value: "6.4%", label: "待补齐比例", desc: "缺什么，直接写在卡上", delta: "需补样本", tone: "warning" }
  ], footnote: "以上均为版式演示数据，不代表真实业绩或测量结果。" });
await L.writeFile(path.join(__dirname, "luminous-deck.pptx"));
// 每次调用页型都会按顺序新增一页；total 由调用方维护。
```

不要用 `L.theme.color.ink = ...` 改主题：`THEME` 已冻结。若建立品牌派生版，在项目内复制模块并保留版本与来源说明，重跑全部 QA。`examples/luminous-demo.cjs` 是完整八页样张生成器，复制到已安装依赖的项目即可改写。它从技能目录加载可复用模块，故不必把该模块再复制到 `node_modules`。

## 八种页型与调用参数

所有页型返回实际 slide；需要加原生图表、证据图片或自定义元素时，继续在该 slide 上调用 `addChart/addImage/addText`。`page/total` 由调用方维护，`chrome()` 用 `page/total` 画进度，默认值只适合快速试验。整个 deck 只用一个主题。

| 页型 | API | 用途与要点 |
| --- | --- | --- |
| 封面 | `L.cover({ eyebrow, title, subtitle, meta, page, total, section })` | 左侧粗标题 + 小蓝短线；右侧纯白圆角卡承载 `focusOrb()` 矢量材质，卡脚放 LIGHT / LAYER / FOCUS 小标签。标题用 `\n` 主动分行。 |
| 目录 | `L.toc({ eyebrow, title, lead, items, page, total, section })` | 左侧短标题与引导语，右侧白卡最多 4 行。`items[]` 为 `{ title, desc?, active? }`；仅第一项或显式 active 项用淡蓝索引与蓝字。 |
| 章节页 | `L.divider({ number, eyebrow, title, subtitle, meta, page, total, section })` | 左侧眉题、粗标题、蓝短线、两行内副题；右侧 `chapterMark()` 为淡色光晕圆章与粗蓝序号。`number` 建议两位字符串。 |
| 三卡 | `L.cards({ eyebrow, title, subtitle?, items, footnote?, page, total, section })` | 最多 3 张等宽白卡。每项 `{ tag?, title, body, footer?, tagW? }`；第一张可有淡蓝顶边，其余保持纯白。`title/body` 用 `\n` 控行，tag 为短词。 |
| 指标 | `L.metrics({ eyebrow, title, metrics, footnote?, page, total, section })` | 三张 KPI 卡：`{ value, label, desc?, delta?, tone?: 'primary'\|'success'\|'warning'\|'danger', kicker?, valueSize?, valueColor?, deltaW? }`。主读数默认第一张蓝、其余近黑；`delta` 是说明胶囊，不与读数混用。 |
| 对比与差距 | `L.bars({ eyebrow, title, rows, insight, footnote?, page, total, section })` | 左侧白卡最多 3 行百分比条，`rows[]` 为 `{ label, before, after, afterTone?: 'warning' }`，0–100 自动夹取；before 为灰，after 为蓝（可标 warning）。右侧白卡 `insight: { tone?, tag?, value, label, body, kicker?, tagW?, valueSize? }`。数值是输入数据，勿为版式篡改。 |
| 证据判断 | `L.evidence({ eyebrow, title, quote, lead?, verdicts, footnote?, page, total, section })` | 左侧大字主张与引导句，右侧最多两张判定卡。`verdicts[]` 为 `{ status, title, body, tone?: 'success'\|'danger'\|'warning', tagW? }`；绿只给成立/正常，红只给风险/错误。 |
| 片尾 | `L.closing({ title, tagline, note, page, total, section })` | 居中结论、蓝短线、等宽疏排 tagline 与一句补充。保持大留白，不放联系方式占位或虚构背书。 |

内容页统一顺序：背景光斑 → `chrome()` 左上小蓝点与栏目、右上页码和底部细轨 → 蓝色等宽眉题 → 近黑粗标题 → 灰蓝副标题 → 主体 → 底部小注。内容主体常从 y≈1.77in 起，底边不低于 5.243in 的进度轨；脚注约 y=4.806in。主蓝进度填充、页码与眉题属于辅助结构，不要扩大到整块背景。需要脚注时使用真实口径或明确标“示例数据”，不把说明伪装成实测值。

## 构件与自定义

模块还导出 `p`（底层 PptxGenJS 实例）、`theme`、`shapes`、`txt`、`rect`、`oval`、`aura`、`ring`、`card`、`pill`、`chrome`、`header`、`note`、`focusOrb`、`chapterMark`、`softShadow`、`glowShadow` 与 `writeFile`。自写页时从这些函数组合，沿用同一间距和 token。

- `L.txt(slide, text, opts)`：`opts` 支持 `x,y,w,h,size,bold,color,face,align,valign,spacing,lineSpacing,rotate,margin,extra`；位置英寸，字号磅。多行用 `\n`，不用项目符号字符，保持文字可编辑。
- `L.card(slide, { x,y,w,h,radius?,fill?,line?,lineTransparency?,shadow?,accent? })`：白底圆角软影卡；`accent` 为浅色细边，不给整卡填饱和色。`L.pill(...)` 是浅色圆角语义胶囊。`L.aura(...)` 是背景柔光；`L.ring(...)` 是透明浅线轨道。
- 需要真实数据图时可用 `slide.addChart(L.p.charts.BAR, ...)` 等原生图表 API：类别/轴/正文用灰蓝或近黑，数据条优先主蓝，风险值用红，网格线保持 `line` 级别低对比。不要复制别的风格的大面积霓虹或彩色图表皮肤，也不要用装饰图形伪造统计曲线。
- PptxGenJS 4.0.1 的 `shadow` 属性每次由工厂生成；本模块已处理。原生图表、手工形状也沿用同一原则，不复用会被库修改的阴影对象。禁止颜色值带 `#`。中文引号若出现在 JS 字符串中写成 `\u201C` / `\u201D`。
- 主题没有内置照片或显微纹理。需要实拍证据或授权配图时另放项目资源，圆角与白卡由原生形状或裁切图片承担；没有素材时用矢量光晕、细轨、数据图与清晰字号完成页面，不以生成图冒充实测。二维码若与真实业务有关必须由可信库生成并验证可扫；本主题不提供假可扫码。

## 视觉纪律

| 元素 | 允许变化 | 不要做 |
| --- | --- | --- |
| 背景 | 光斑位置与透明度在低范围内调整，细轨数量保持克制 | 满版深色、强饱和渐变、网格科技底、把光斑当正文强调色 |
| 白卡 | 依据内容选择 1–3 张主卡，第一张可轻微提亮 | 每页都堆满描边卡、硬黑错位影、全页玻璃模糊 |
| 字体 | 标题短句、重点词或单位用蓝 | 长段加粗变色、彩虹眉题、为了填框随意缩字 |
| 语义色 | 蓝=结构/读数，绿=成立/正常，红=风险/错误，橙=待关注 | 为装饰随机轮换绿红橙，或在浅色底用极淡灰写核心论证 |
| 数字 | 保留真实单位、口径、小数位；演示值标“演示/示意” | 编造业绩、精确百分比或测量结论来让卡片好看 |
| 图表 | 同尺度比较、真实标签、以主蓝/灰/语义色区分 | 用 red/green 随意着色，切掉零基线夸大差异 |

## QA Checklist (Style F)

- [ ] 整本只用 F，未混入 A–E 的红条、深色玻璃、霓虹青、纯黑白或奶油橙块。
- [ ] 实际读取 `THEME` / 主题模块，未手写另一套冲突色号；输出颜色无 `#`。
- [ ] 画布为近白 `FCFBFE` 系，非纯白满底；主内容卡纯白 `FFFFFF`；背景柔光不过界抢正文。
- [ ] 标题近黑，正文灰蓝；蓝用于主结构和读数，绿成立、红风险、橙待关注，浅色小标签配同语义深色文字。
- [ ] 主标题通常一行，标题/副题与卡片区之间留白足够；卡内无文字被底边、徽章或下一张卡遮住，脚注与进度轨不相撞。
- [ ] 圆角、柔影由辅助函数生成；无硬错位影、重描边、荧光字或多重强调。
- [ ] 每个数值有合法单位与口径；演示数据明确标注，未伪造真实业绩或背书。
- [ ] 用 python-pptx 只读重开 PPTX，核对页数、可编辑文字、字号、字体名与颜色；再以真实 PowerPoint 渲染逐页查看，不能只靠坐标估算。
- [ ] 保存生成器、最终 PPTX 与渲染证据；要让别的机器复现标题字重，需安装 Noto Sans SC（Consolas 为 Windows 常用等宽字体，缺字体会被系统替换）。

## 字体、兼容与投影

本机已安装 Noto Sans SC 与 Consolas，用 PowerPoint 导出时中文与数字正常。`Noto Sans SC` 在无该字体的机器上可能被替换，标题字重和字宽会变化；交付前在目标机器检查，若无法安装，可把项目派生主题的 `FONT.heading/body` 换成已安装的 `Microsoft YaHei UI` 并重新渲染，不要同时混用两套字体。`Consolas` 仅用于仪表读数、眉题、页码和小型英文注记，中文正文不依赖它。

近白底配近黑标题在投影环境清晰，低对比辅助线可能因投影仪与亮度而消失，但信息不应只靠细灰线传达。打印时保留白卡与语义色即可；浅色光晕和阴影在低质量打印中会变淡，重要信息始终由墨色字、标签与数值承载。
