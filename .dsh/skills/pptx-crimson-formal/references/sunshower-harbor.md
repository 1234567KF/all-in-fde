# G · Sunshower Harbor（晴雨渔港）— 候选风格规范

> 版本：v0.1.0（候选，不替换 F 澄光的默认地位）  
> 来源：`github.com/loaff123/SunshowerHarbor` @ `33729ef` 的 28 张官方预览图与源码数值；上游未发现 LICENSE，本风格只带原创矢量图元与数值 token，不打包上游图片、模型或代码。  
> 配套技能：`sunshower-harbor`（完整 token、CSS、Canvas 插画、96 秒天气循环与来源说明）。

## 1. 何时选 G

用户点名「晴雨渔港 / Sunshower Harbor / 太阳雨 / 红白灯塔 / 绣球花 / 微缩手作绘本风」，或题材明确适合夏日海边、旅行与生活方式、治愈手作、绘本式轻科普、与晴雨渔港视频配套的汇报时选 G。拿不准时保持 F（澄光）或先问一句；一个 deck 只用一种风格。

## 2. 视觉签名

- **大面积**：天青 `B4F1FC`、浅海 `61CBCA`、深海 `0F7E9E`、奶油纸底 `FAF9F1` / `FFFBDF`。
- **小面积焦点**：朱红 `E93923`（灯塔、浮标、印章、关键数字），每页 ≤ 2 处、面积 ≤ 一成。
- **辅助色**：陶土 `C07449`、叶绿 `34734F` / `5F9641`、绣球蓝紫 `5875E4` / `7F58DC` / `D375A7`、黄铜 `E8B965`、灯芯 `FFDF8D` / `FFCB66`。
- **墨线与文字**：深青墨 `0B2838`（标题）、`173F48`（次级标题）、`526E70`（正文）、`70857F`（弱化）；不用纯黑。
- **光**：三阶手绘光，暖高光、冷青影；阴影用 `245853` 低透明度，不用灰黑。
- **字体**：标题 `Noto Serif SC`（宋体骨架，粗体），正文 `Noto Sans SC`，等宽 `Consolas`。缺字体时回退 Source Han Serif SC / SimSun 与 Microsoft YaHei，并在交付说明中注明。
- **形状**：大圆角卡片（0.22–0.34 in）、胶囊标签、细进度轨、灯塔小图标、绣球花团、原创矢量渔港明信片。

## 3. Token 表（与 `sunshower-harbor/assets/sunshower-tokens.json → pptx` 对齐）

### 3.1 画布与间距

| Token | 值 | 说明 |
| --- | --- | --- |
| `canvas` | 10 × 5.625 in | `LAYOUT_16x9` |
| `margin` | 0.58 in | 左右页边距 |
| `railY` | 5.243 in | 底部进度轨 y |
| `contentWidth` | 8.84 in | `10 - 0.58 × 2` |
| 卡片间距 | 0.19 in | 三卡 / 指标卡 |
| 页眉 y | 0.302 in | 灯塔标 + 栏目名 + 页码 |
| 标题 y | 0.912 in | 页眉下方 |
| 脚注 y | 4.806 in | 进度轨上方 |

### 3.2 颜色（PptxGenJS 用无 `#` 6 位十六进制）

| 语义 | 色值 | 用法 |
| --- | --- | --- |
| ink | `0B2838` | 大标题、深色文字 |
| inkSoft | `173F48` | 卡片标题、次级标题 |
| body | `526E70` | 正文 |
| muted | `70857F` | 注释、页码、英文小标 |
| faint | `9FB3AE` | 卡片 footer |
| line | `BDCFC8` | 分隔线、描边、石堤 |
| paper | `FAF9F1` | 页面底色 |
| ivory | `FFFBDF` | 灯塔塔身、章节圆盘、暖卡 |
| white | `FFFFFF` | 卡片、云、浪花 |
| canvas | `F6FFFD` | 浅色画布（备用） |
| sky | `B4F1FC` | 天空、水彩晕染 |
| skySoft | `E3F8FB` | 明信片天空底 |
| aqua | `61CBCA` | 浅海、进度轨、强调线 |
| aquaSoft | `D9F4F2` | 胶囊底、轨道底、水彩晕染 |
| lagoon | `308B96` | 中景海水 |
| sea | `0F7E9E` | 深海、关键数字、条形图 |
| deepSea | `067D94` | 深海渐变备用 |
| teal | `196963` | 栏目名、标签文字 |
| tealActive | `00605C` | 链接/激活态备用 |
| lantern | `367891` | 灯塔灯室 |
| vermilion | `E93923` | 朱红焦点、灯塔条纹、强调条 |
| vermilionRim | `B62620` | 灯塔檐口、朱红深色文字 |
| sun | `C84528` | 暖阳强调备用 |
| brass | `E8B965` | 黄铜、暖色描边 |
| lamp | `FFDF8D` | 灯光、暖晕 |
| lampCore | `FFCB66` | 灯芯、发光阴影 |
| terracotta | `C07449` | 陶土屋顶、码头桩 |
| terracottaLight | `DD875C` | 屋顶受光面、木栈道 |
| leaf | `34734F` | 叶片深色 |
| leafLight | `5F9641` | 叶片亮色 |
| hydrangeaBlue | `5875E4` | 绣球蓝 |
| hydrangeaViolet | `7F58DC` | 绣球紫 |
| hydrangeaRose | `D375A7` | 绣球粉 |
| shadow | `245853` | 阴影色（低透明度） |
| blush | `FDEBE4` | 朱红胶囊底 |
| mist | `F1FAF8` | 非激活行底 |

### 3.3 字号与圆角

| 用途 | 字号 / 值 |
| --- | --- |
| 封面主标题 | 40 pt，Noto Serif SC Bold，行距 50 |
| 章节页标题 | 37.5 pt，Noto Serif SC Bold，行距 46 |
| 内页标题 | 28 pt，Noto Serif SC Bold，行距 36 |
| 目录标题 | 32.5 pt，Noto Serif SC Bold，行距 42 |
| 结束页标题 | 35.5 pt，Noto Serif SC Bold，行距 45 |
| 卡片标题 | 18.5 pt，Noto Serif SC Bold，行距 25.5 |
| 指标数字 | 44 pt，Noto Serif SC Bold |
| 正文 | 11.15 pt，Noto Sans SC，行距 17.8 |
| 封面副标题 | 13.2 pt，行距 22.5 |
| 章节副标题 | 15 pt，行距 25.5 |
| 英文小标 / 页码 | 7.3–8.5 pt，Consolas Bold，字距 0.95–1.3 |
| 胶囊标签 | 7.5–8.2 pt，Noto Sans SC Bold |
| 脚注 | 8.5 pt，Noto Sans SC |
| 圆角 | card 0.22 / panel 0.28 / xl 0.34 / lg 0.26 / md 0.18 / sm 0.12 / pill 0.50 in |

## 4. 安装与调用

```js
const PptxGenJS = require("pptxgenjs");
const { createSunshower } = require("./assets/sunshower-pptx.cjs");
const d = createSunshower(PptxGenJS);
d.cover({ title: "把一场太阳雨，\n装进渔港。", page: 1, total: 8 });
d.cards({ eyebrow: "VISUAL GRAMMAR / 版式语法", title: "三件事，决定它像不像。", items: [...] });
await d.writeFile("deck.pptx");
```

运行演示（需要 `pptxgenjs@4.0.1`）：

```powershell
npm.cmd install --no-fund --no-audit --save-exact pptxgenjs@4.0.1
node examples\sunshower-demo.cjs out.pptx
```

`pptxgenjs` 装在别处时，把 `NODE_PATH` 指向其 `node_modules`，或用 `PPTX_SKILL_DIR` 指向本技能目录。

`createSunshower` 返回：`p`（PptxGenJS 实例）、`theme`、`shapes`、`softShadow`、`glowShadow`、`txt`、`rect`、`oval`、`aura`、`ring`、`card`、`pill`、`chrome`、`header`、`note`、`lighthouseMark`、`hydrangea`、`harborPostcard`、`chapterMark`、`cover`、`toc`、`divider`、`cards`、`metrics`、`bars`、`evidence`、`closing`、`writeFile(path)`。

## 5. 八种页型

| 页型 | 用途 | 关键结构 |
| --- | --- | --- |
| `cover` | 封面 | 左侧英文小标 + 40 pt 宋体大标题 + 副标题 + 朱红短条 + meta；右侧原创矢量渔港明信片（天空、太阳、云、彩虹、海、石堤、灯塔、船屋、栈道、两艘船、绣球、雨丝） |
| `toc` | 目录 | 左侧标题 + lead + 朱红短条；右侧白卡 4 行，编号胶囊、标题、英文 desc、细分隔线 |
| `divider` | 章节页 | 左侧章节号小标 + 37.5 pt 标题 + 朱红短条 + 副标题 + meta；右侧奶油圆盘大号数字、轨道环、绣球与朱红/黄铜小点 |
| `cards` | 三卡观点 | 三张白卡，顶部色条 + 编号 + 胶囊标签 + 宋体标题 + 正文 + 等宽 footer；首卡朱红、次卡浅海、三卡深青 |
| `metrics` | 指标 | 三张指标卡：等宽 kicker、44 pt 宋体大数字、粗体标签、说明、胶囊 delta、右下双波浪短线 |
| `bars` | 对比/洞察 | 左白卡 3 行 before/after 圆角条（before 灰青、after 深海或朱红警示）；右洞察卡：胶囊标签、大号宋体结论、标签、正文、等宽 kicker |
| `evidence` | 引语/判断 | 左侧 26.5 pt 宋体引语 + lead + 朱红短条；右侧两张判断卡（胶囊状态、粗体标题、两行正文） |
| `closing` | 结束页 | 居中灯塔小标 + 英文小标 + 35.5 pt 宋体标题 + 朱红短条 + tagline + 副句；两侧绣球、水彩晕染与轨道环 |

## 6. 原生矢量图元

- `lighthouseMark(s, {x, y, scale})`：页眉/结束页的小灯塔，奶油塔身 + 两道朱红条纹 + 深青灯室 + 灯芯 + 朱红圆顶。
- `hydrangea(s, {cx, cy, scale, colors})`：绣球花团，叶片 + 8 个四瓣花球（蓝/紫/粉）+ 奶油花心。
- `harborPostcard(s, {x, y, w, h})`：原创渔港明信片，全部由圆角矩形、椭圆、细条组成；不含任何位图。
- `chapterMark(s, {cx, cy, number, scale})`：章节圆盘 + 轨道环 + 水彩晕染 + 绣球。
- `aura`：9 层嵌套半透明椭圆，模拟水彩晕染；`ring`：无填充轨道环；`card` / `pill`：统一圆角与阴影。

## 7. 制作规则

1. 背景用 `FAF9F1` 纸底，不用纯白满版；水彩晕染只做局部（右上天空、左下浅海、右下暖灯）。
2. 朱红每页 ≤ 2 处，优先给灯塔、编号、关键数字或一个结论；不要整页朱红。
3. 标题用 Noto Serif SC Bold，正文用 Noto Sans SC；英文小标/页码用 Consolas，字距略放开。
4. 阴影用 `softShadow()` 工厂函数，颜色 `245853`，透明度 0.11–0.18；发光用 `glowShadow()`，颜色 `lampCore`。
5. 所有形状必须在 10 × 5.625 in 画布内；正文距底边 ≥ 0.35 in；脚注在 y=4.806，进度轨在 y=5.243。
6. 中文引号在 JS 字符串里用 `\u201C` / `\u201D`；文本数组用 `breakLine: true`；项目符号用 `bullet: true`。
7. 不把上游截图、模型、纹理或代码放进 PPTX；不声称是上游官方模板。
8. 静态 PPTX 默认不加音轨；如另做旁白，沿用 F 的云扬默认或用户指定声线，并记录实际参数。

## 8. QA 清单

- [ ] 只使用 G，未与 A–F 混用
- [ ] 颜色全部为无 `#` 的 6 位十六进制
- [ ] 青绿/奶油纸底占大面积，朱红每页 ≤ 2 处
- [ ] 标题 Noto Serif SC、正文 Noto Sans SC、等宽 Consolas；缺字体已回退并注明
- [ ] 阴影/发光来自工厂函数，颜色为 `245853` / `lampCore`
- [ ] 所有形状在画布内，正文与脚注不重叠，距底边 ≥ 0.35 in
- [ ] 中文引号为 unicode 转义
- [ ] 重新打开 `.pptx` 核对页数、文字、字号、颜色；渲染 PNG 逐页目检
- [ ] 无上游图片/模型/代码；来源说明与候选边界已保留
- [ ] 未把 G 说成默认风格；用户未点名且题材不契合时保持 F 或先问

## 9. 已验证

- 生成器：`examples/sunshower-demo.cjs`，8 页，输出 `sunshower-harbor-demo.pptx`（约 427 KB）。
- 渲染：PowerPoint 导出 PDF（约 8.3 MB）与 8 张 1920×1080 PNG；逐页目检通过。
- 审计：python-pptx 核对 8 页、纯矢量（无图片）、字体与颜色、形状边界。
