# 晴雨渔港 · 设计 Token 参考

> 机器权威：[`assets/sunshower-tokens.json`](../assets/sunshower-tokens.json)（v0.1.0，candidate，前缀 `sh`）。
> CSS 镜像：[`assets/tokens.css`](../assets/tokens.css)（由 `scripts/build_tokens.py` 生成，217 个自定义属性）。
> 语义组件：[`assets/sunshower.css`](../assets/sunshower.css)。本文件是阅读地图，数值冲突时以 JSON 为准。

## 1. 来源与可信度

- 上游：[loaff123/SunshowerHarbor](https://github.com/loaff123/SunshowerHarbor)，commit `33729ef7067fcb479de89f5b4f53afc6061d8a6c`。
- 标记：`S` = 上游源码直接读取；`M` = 对 28 张官方预览帧做 OKLab 统计/聚类测得；`T` = 为 2D / PPTX / Hypit 使用而做的转译。
- 上游仓库未发现 LICENSE 授权文件。本技能只分发原创代码、原创 Canvas 插画与数值 token，不打包上游图片、模型或代码。详见 [provenance.md](provenance.md)。

## 2. 颜色 Color

### 2.1 核心色板（S）

| Token | Hex | 角色 |
|---|---|---|
| `color.sky.zenith` | `#B4F1FC` | 天空顶部天青 |
| `color.sky.horizon` | `#F6FFFD` | 地平线雾白 |
| `color.sky.clear` | `#D2F8FC` | 上游渲染器清屏色 |
| `color.sky.cloudWarm` | `#FFF7F0` | 云朵暖白 |
| `color.sky.sunGlow` | `#FFF3C4` | 太阳光晕 |
| `color.sea.shallow` | `#70E8E0` | 浅滩亮青 |
| `color.sea.aqua` | `#61CBCA` | 浅海青绿 |
| `color.sea.lagoon` | `#308B96` | 泻湖蓝绿 |
| `color.sea.mid` | `#0F7E9E` | 中海蓝 |
| `color.sea.deep` | `#067D94` | 深海蓝 |
| `color.sea.foam` | `#F6FFFD` | 浪花/高光 |
| `color.ink.outline` | `#0B2838` | 插画墨线（深青，不用纯黑） |
| `color.ink.primary` | `#173F48` | 正文标题墨色 |
| `color.ink.deep` | `#234556` | 招牌底、深色块 |
| `color.accent.vermilion` | `#E93923` | 灯塔朱红、主强调 |
| `color.accent.vermilionRim` | `#B62620` | 朱红暗部/檐口 |
| `color.accent.vermilionRail` | `#A33425` | 栏杆/深红 |
| `color.accent.sun` | `#C84528` | 网页强调字/按钮 |
| `color.accent.brass` | `#E8B965` | 黄铜、灯座、金属件 |
| `color.accent.lamp` | `#FFDF8D` | 灯光暖黄 |
| `color.accent.lampCore` | `#FFCB66` | 灯芯橙黄 |
| `color.accent.lampHot` | `#FFFFEB` | 灯芯高光 |
| `color.paper.ivory` | `#FFFBDF` | 象牙白墙面/船身 |
| `color.paper.album` | `#FAF9F1` | 页面纸底 |
| `color.paper.viewer` | `#FFFCF3` | 卡片/浮层纸底 |
| `color.paper.frame` | `#E3EEEB` | 图片框底 |
| `color.teal.lantern` | `#367891` | 灯室玻璃、窗 |
| `color.teal.door` | `#2A7376` | 门、船身饰条 |
| `color.teal.album` | `#196963` | 网页链接/导航青 |
| `color.text.dim` | `#526E70` | 次级正文 |
| `color.text.line` | `#BDCFC8` | 分隔线 |
| `color.wood.terracotta` | `#C07449` | 陶土屋顶 |
| `color.wood.terracottaLight` | `#DD875C` | 屋顶受光 |
| `color.wood.bark` | `#82563F` | 木桩/深木 |
| `color.wood.ochre` | `#C5AA62` | 栈桥木板 |
| `color.foliage.deep` | `#34734F` | 深叶 |
| `color.foliage.leaf` | `#41834E` | 叶片 |
| `color.foliage.olive` | `#629742` | 橄榄绿 |
| `color.foliage.sunlit` | `#709E40` | 受光叶 |
| `color.bloom.hydrangeaBlue` | `#5875E4` | 绣球蓝 |
| `color.bloom.violet` | `#7F58DC` | 绣球紫 |
| `color.bloom.magenta` | `#B356A9` | 绣球品红 |
| `color.bloom.rose` | `#D375A7` | 绣球粉 |
| `color.sign.ground` | `#234556` | 招牌底 |
| `color.sign.text` | `#FFF8DB` | 招牌字 |

### 2.2 浅色水洗 Wash（T）

`aquaSoft #D9F4F2`、`skySoft #E3F8FB`、`ivorySoft #FFF9E8`、`blush #FDEBE4`、`mist #F1FAF8`。用于大面积背景、卡片底、表格斑马纹，避免整页纯白。

### 2.3 实测色板 Measured（M）

对 28 张官方预览帧（OKLab）统计：平均明度 `L=0.7092`，平均彩度 `C=0.0636`；`34.28%` 像素 `L>0.8`，仅 `4.23%` 像素 `L<0.4`，`77.33%` 像素有彩度（`C>0.035`）。

有彩像素色相占比：青 `36.99%`、绿 `14.17%`、黄 `12.52%`、蓝 `9.21%`、橙 `4.09%`、紫/品红 `0.30%`、红 `0.04%`。→ 画面以青绿为绝对主色，朱红只做小面积焦点。

K-means k=14 主色（占比）：`#C2F3F7` 14.90%、`#75A5A7` 11.12%、`#ADC4BA` 10.30%、`#3E6B66` 8.55%、`#354948` 7.30%、`#308B96` 6.85%、`#70857F` 6.71%、`#D7DCB4` 6.26%、`#F3FBE7` 5.88%、`#C5AA62` 5.78%、`#61CBCA` 4.82%、`#C07449` 4.60%、`#82563F` 3.92%、`#5F9641` 3.02%。

### 2.4 配色比例（建议）

- 60% 高明度青/雾白/纸底（天空、海面浅部、留白）。
- 25% 中明度青绿/灰绿/木色（海面深部、石岸、屋顶、叶片）。
- 10% 象牙白/奶油（建筑、船身、卡片）。
- 5% 朱红/黄铜/绣球蓝紫（灯塔、灯、花、按钮、关键数字）。
- 禁止大面积纯黑；最深用 `#0B2838`，阴影用带色相的青灰。

## 3. 光与材质 Light（S）

| Token | 值 | 说明 |
|---|---|---|
| `light.sun` | `(-0.53, 0.87, 0.43)` | 归一化主光方向：左上方暖阳 |
| `light.cel.shadowMax` | `0.63` | 暗部上限 |
| `light.cel.midMax` | `0.21` | 中间调上限 |
| `light.cel.litMax` | `0.16` | 亮部上限 |
| `light.cel.shadowEdge` / `shadowFull` | `-0.05` / `0.11` | 暗部过渡阈值 |
| `light.cel.midEdge` / `midFull` | `0.46` / `0.59` | 中间调过渡阈值 |
| `light.fill` | `(0.515, 0.687, 0.786)` | 冷色环境补光 |
| `light.hemi` | `(0.163, 0.112, 0.061)` | 半球环境光 |
| `light.warmTint` | `(1.08, 1.036, 0.958)` | 暖阳染色 |
| `light.shadowLift` | `(0.032, 0.050, 0.060)` | 暗部抬亮，避免死黑 |
| `light.specular` | `(1, 0.91, 0.69)` | 高光暖白 |
| `light.specular.gleam` / `rim` | `0.045` / `0.014` | 点状反光 / 轮廓光 |
| `light.ink.outline` | `0.306` | 墨线强度 |
| `light.ink.crease` | `0.073` | 折痕线 |
| `light.ink.ao` / `aoMax` | `0.099` / `0.413` | 接触阴影 |
| `light.rainbow.radius` / `width` / `strength` | `0.407` / `3950` / `0.068` | 彩虹很淡，是空气感不是主角 |

**2D 转译规则**：每个物体最多三阶明暗（亮/中/暗），暗部偏青蓝而不是加黑；受光面偏暖奶油；轮廓用 `#0B2838` 约 2.5–3.6px 圆头描边；高光只用小面积暖白点/条。

## 4. 字体 Type（S/T）

| 角色 | 字体栈 | 用法 |
|---|---|---|
| Serif | `'Noto Serif SC','Source Han Serif SC','Songti SC','STSong','SimSun',serif` | 大标题、章节题、数字强调、招牌字 |
| Sans | `'Noto Sans SC','Microsoft YaHei UI','PingFang SC',Arial,sans-serif` | 正文、按钮、导航 |
| Micro | `'Segoe UI','Noto Sans SC',sans-serif` | 英文眉题、标签、图注 |
| Mono | `Consolas,'SFMono-Regular',monospace` | 时间码、token 名、技术读数 |

| Token | 值 | 说明 |
|---|---|---|
| `type.weight.regular/medium/semibold/bold` | 400 / 500 / 600 / 700 | 标题用 600，少用 700 |
| `type.size.display` | `clamp(36px, 4.04vw, 70px)` | 网页封面大标题 |
| `type.size.h2` | `clamp(23px, 1.92vw, 32px)` | 章节标题 |
| `type.size.h3` | `24px` | 卡片标题 |
| `type.size.meta` | `19px` | 元信息强调 |
| `type.size.lead` | `clamp(14px, 1.12vw, 18px)` | 导语 |
| `type.size.body` | `15px` | 正文 |
| `type.size.small` | `14px` | 辅助正文 |
| `type.size.micro` | `11.5px` | 眉题/标签 |
| `type.size.nano` | `10px` | 极小注记 |
| `type.size.mark` | `17px` | 标记字 |
| `type.size.button` | `14px` | 按钮 |
| `type.line.display/h2/body/copy/micro` | 1.29 / 1.5 / 1.65 / 1.7 / 1.45 | 行高 |
| `type.tracking.display/h2/meta/lead/body/micro/mark/button` | .075em / .09em / .045em / .05em / .02em / .19em / .18em / .08em | 字距 |

中文标题字距略宽（.04–.09em）是这套风格的呼吸感来源；英文眉题全大写 + .19em 字距。

## 5. 间距与版式 Space（S/T）

- 基准单位 `4px`；阶梯：`4, 8, 12, 14, 18, 20, 24, 28, 34, 36, 38, 48, 68, 84`。
- 页面：`pageMax 1540px`，`pageWidth 88%`，`headerPad 24px 0`。
- 封面：`coverSplit .49fr 1fr`，`coverGap 4%`。
- 画廊：`gridCols 3`，`gridGapRow 38px`，`gridGapCol 2%`，`frameAspect 16/9`。
- 章节：`sectionTop 68px`，`sectionBottom 84px`。
- 圆角：`0, 4, 8, 10, 14, 20, 28, 999px`。卡片常用 20–28px，胶囊 999px。
- 阴影：`viewer 0 3px 14px rgba(16,35,49,.094)`；`card 0 18px 48px rgba(23,63,72,.10), 0 2px 8px rgba(23,63,72,.06)`；`frame 0 10px 30px rgba(23,63,72,.10)`；`lamp 0 0 24px rgba(255,203,102,.75), 0 0 64px rgba(255,203,102,.35)`。阴影永远带青/暖色相，不用纯黑。

## 6. 动效 Motion（S/T）

- 总循环 `96s`。灯塔透镜 `0.64 rad/s`。闪光窗口 `33–35.5s`。彩虹 `21s` 起、`24s` 峰值、`28.5s` 退。
- 雨量：`0.702 + 0.094·sin(0.392t) + 0.059·sin(0.85t) − 0.424·light + 0.081·smooth(32,38,a)·smooth(46,39,a)`，其中 `light = smooth(15,20,a)·smooth(37,31,a)`，`a = t mod 96`。
- 阵风周期 `30s`，云周期 `30s`，波浪 `1.73s`，尾迹间隔 `1.41s`，尾迹衰减 `0.126`。
- UI：悬停 `0.4s`，缓动 `cubic-bezier(.22,.61,.36,1)`，入场 `0.7s`，错峰 `0.08s`。
- 必须尊重 `prefers-reduced-motion`：冻结在 `t=24.5s` 的太阳雨彩虹帧，或只保留极轻的透明度过渡。

## 7. PPTX 映射（T）

| 项 | 值 |
|---|---|
| 画布 | `10 × 5.625 in`（16:9），左右边距 `0.58 in`，页脚基线 `y=5.243 in` |
| 标题 / 正文 / 等宽 | `Noto Serif SC` / `Noto Sans SC` / `Consolas` |
| 字号 pt | 封面题 40、封面副题 14、页题 28、页副题 11.5、小标题 18、正文 11.5、小字 9.5、微字 7.5、指标 34、引文 24 |
| 圆角 in | 卡片 0.22、面板 0.28、胶囊 0.5 |
| 主色 | ink `173F48`、inkDeep `0B2838`、body `526E70`、muted `70857F`、line `BDCFC8`、paper `FAF9F1`、ivory `FFFBDF`、canvas `F6FFFD` |
| 强调 | vermilion `E93923`、vermilionRim `B62620`、sun `C84528`、brass `E8B965`、lamp `FFDF8D`、lampCore `FFCB66` |
| 海/天 | sky `B4F1FC`、skySoft `E3F8FB`、aqua `61CBCA`、aquaSoft `D9F4F2`、lagoon `308B96`、sea `0F7E9E`、deepSea `067D94` |
| 辅助 | teal `196963`、tealActive `00605C`、lantern `367891`、terracotta `C07449`、terracottaLight `DD875C`、leaf `34734F`、leafLight `5F9641`、hydrangeaBlue `5875E4`、hydrangeaViolet `7F58DC`、hydrangeaRose `D375A7`、shadow `245853` |

PPTX 里不要用整页高饱和青色；用 `paper`/`canvas` 做底，`aquaSoft`/`skySoft` 做卡片，朱红只给关键数字、页码、强调线。标题用宋体，正文用黑体，英文标签用 Consolas 大写小字距。

## 8. Hypit 映射（T）

- 场景 `1920×1080`，安全区 `96px`。
- 画面主体：微缩海边渔港、红白灯塔、白身青绿饰条小渔船、陶土屋顶船屋、绣球花、湿石岸、橘猫。
- 风格：明亮通透的手绘赛璐璐微缩模型，圆润造型，深青墨线，三阶手绘阴影，高明度粉彩，手作细节，绘本编辑感。
- 光线：左上暖阳，阴影里青绿反弹光，透亮青绿海水，细太阳雨丝，淡彩虹，薄雾。
- 负面词：文字、字母、数字、logo、水印、UI、写实照片、暗黑情绪、霓虹赛博、粗黑描边、粗糙颗粒、过饱和橙青调色、低多边形切面。
- 完整提示词见 `assets/sunshower-tokens.json → hypit`。
