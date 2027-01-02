# Style B · Liquid Glass（液态玻璃 / 深色科技风）

深色画布 + 磨砂玻璃卡片 + 翡翠绿强调色，构建在 PptxGenJS 上。风格来源：本机 liquid-glass 设计系统（Liquid Intelligence Design System）。

## ⚠️ PPTX 的硬约束（先读，决定实现方式）

PPTX **没有 CSS 的 `backdrop-filter: blur()`**。玻璃拟态在 PPTX 里只能"看起来像"，由四层叠加模拟：

| 层 | 作用 | PptxGenJS 实现 |
| --- | --- | --- |
| 1 背景 | 近黑画布 | `slide.background = { color: "0E0E11" }` |
| 2 光斑 | 背景辉光，让玻璃"透出"颜色 | 大 `oval` + `fill.transparency` 92-96 |
| 3 玻璃体 | 卡片主体 | `roundRect` + `fill { color:"1B1B1E", transparency:12 }` |
| 4 高光边 | 玻璃上缘反射 | `roundRect` 描边 `line { color:"FFFFFF", transparency:88 }` + 顶部 0.01" 细条 |

不要尝试用渐变填充伪造 blur——在投影仪上会明显失真。

## Design Tokens

```javascript
// 颜色（无 # 前缀；transparency 0-100，越大越透明）
const C = {
  canvas:      "0E0E11", // 画布底 surface-container-lowest
  glass:       "1B1B1E", // 玻璃卡 surface-container-low
  glassHigh:   "2A2A2D", // 悬浮/高亮卡 surface-container-high
  text:        "E4E1E6", // 主文字 on-surface
  textDim:     "BCCBB9", // 次文字 on-surface-variant
  textMuted:   "869585", // 三级文字 outline
  primary:     "22C55E", // 强调色 primary
  glow:        "4AE176", // 光晕 surface-tint
  secondary:   "D0BCFF", // 紫点缀
  tertiary:    "8BCFFF", // 蓝点缀
  danger:      "FFB4AB", // 错误/警示
  white:       "FFFFFF",
};

// 字体（未安装时回退，见文末「字体与投影」）
const FONT = {
  heading: "Manrope",       // 标题 600-700
  body:    "Inter",         // 正文 400
  mono:    "JetBrains Mono" // 数字、代码、编号
};

// 字号（pt）— 对齐 DESIGN.md
// 标题：48 cover / 40 section / 32 page / 24 card
// 正文：18 lead / 16 body / 14 small / 12 caption
// 数字：60-72 数据大字（mono，bold）

// 圆角：设计系统 --radius = 0.75rem = 12px ≈ 0.125"
// PptxGenJS 的 rectRadius 是相对短边的比例：1.5" 高卡片 → 0.08；2" → 0.06
const RADIUS = { card: 0.08, pill: 0.5, box: 0.04 };

// 玻璃工厂函数（必须用工厂，PptxGenJS 会改写对象）
const glassFill = () => ({ color: C.glass, transparency: 12 });
const glassLine = () => ({ color: C.white, transparency: 88, width: 0.75 });
const glowSpot  = (color, transparency = 94) => ({ color, transparency });
const softShadow = () => ({
  type: "outer", blur: 12, offset: 4, angle: 90, color: "000000", opacity: 0.35,
});
```

## ⚠️ 形状 API 版本差异（必读，否则运行即报错）

PptxGenJS 3.x 与 4.x 的形状枚举**命名不同**，写错会抛 `Missing/Invalid shape parameter!`：

| 形状 | 4.x（当前） | 3.x（旧） | 底层值 |
| --- | --- | --- | --- |
| 矩形 | `pres.shapes.RECTANGLE` | `pres.ShapeType.rect` | `"rect"` |
| 椭圆 | `pres.shapes.OVAL` | `pres.ShapeType.oval` | `"ellipse"` |
| 圆角矩形 | `pres.shapes.ROUNDED_RECTANGLE` | `pres.ShapeType.roundRect` | `"roundRect"` |
| 直线 | `pres.shapes.LINE` | `pres.ShapeType.line` | `"line"` |

**用兼容层，一次覆盖两版**（本文件全部代码采用此写法）：

```javascript
const _s = pres.shapes || pres.ShapeType || {};
const SHAPE = {
  rect:    _s.RECTANGLE ?? _s.rect ?? "rect",
  oval:    _s.OVAL ?? _s.oval ?? "ellipse",
  rounded: _s.ROUNDED_RECTANGLE ?? _s.roundRect ?? "roundRect",
};
```

随后一律写 `slide.addShape(SHAPE.rounded, {…})`，不要写 `pres.ShapeType.roundRect`。

> 已验证：pptxgenjs 4.0.1 下 `SHAPE` 解析为 `{rect:"rect", oval:"ellipse", rounded:"roundRect"}`，生成 4 页 16:9 正常。
> Style A（[../templates.md](../templates.md)）用的是 4.x 写法 `deck.shapes.RECTANGLE`；若在 3.x 上跑，同样用上面的兼容层替换。

## 复用助手

```javascript
// 画光斑：在背景层制造辉光，玻璃卡才有"透出颜色"的观感
function addGlow(slide, { x, y, w, color = C.primary, transparency = 94 }) {
  slide.addShape(SHAPE.oval, {
    x, y, w, h: w * 0.6,
    fill: glowSpot(color, transparency),
    line: { color, transparency: 100, width: 0 },
  });
}

// 玻璃卡：填充 + 高光边 + 顶部反光线 + 阴影
function addGlassCard(slide, { x, y, w, h, high = false }) {
  slide.addShape(SHAPE.rounded, {
    x, y, w, h, rectRadius: RADIUS.card,
    fill: { color: high ? C.glassHigh : C.glass, transparency: 12 },
    line: glassLine(),
    shadow: softShadow(),
  });
  // 顶部反光细线：模拟玻璃上缘
  slide.addShape(SHAPE.rect, {
    x: x + 0.12, y: y + 0.02, w: w - 0.24, h: 0.012,
    fill: { color: C.white, transparency: 82 },
    line: { color: C.white, transparency: 100, width: 0 },
  });
}
```

## Slide Templates

### 1. Cover（封面）

```javascript
function cover(pres) {
  const s = pres.addSlide();
  s.background = { color: C.canvas };
  addGlow(s, { x: 6.4, y: -1.6, w: 4.6, color: C.primary, transparency: 92 });
  addGlow(s, { x: -0.8, y: 3.4, w: 3.2, color: C.secondary, transparency: 96 });

  s.addText("季度技术方案", {
    x: 0.9, y: 1.55, w: 8.2, h: 0.9,
    fontFace: FONT.heading, fontSize: 48, bold: true, color: C.text, charSpacing: -1,
  });
  s.addText("Liquid Glass 风格 · 2026 Q4", {
    x: 0.9, y: 2.55, w: 8.2, h: 0.45,
    fontFace: FONT.body, fontSize: 18, color: C.textDim,
  });
  // 绿色强调短线
  s.addShape(SHAPE.rect, {
    x: 0.9, y: 3.2, w: 1.1, h: 0.035,
    fill: { color: C.primary }, line: { color: C.primary, transparency: 100, width: 0 },
  });
  s.addText("内部资料 · 请勿外传", {
    x: 0.9, y: 3.45, w: 6, h: 0.35,
    fontFace: FONT.mono, fontSize: 12, color: C.textMuted, charSpacing: 2,
  });
  return s;
}
```

### 2. TOC（目录）

```javascript
function toc(pres, items) {
  const s = pres.addSlide();
  s.background = { color: C.canvas };
  addGlow(s, { x: 7.2, y: -2.0, w: 4.0, color: C.tertiary, transparency: 96 });

  s.addText("CONTENTS", {
    x: 0.8, y: 0.45, w: 4, h: 0.3,
    fontFace: FONT.mono, fontSize: 12, color: C.primary, charSpacing: 4,
  });
  s.addText("汇报内容", {
    x: 0.8, y: 0.75, w: 6, h: 0.6,
    fontFace: FONT.heading, fontSize: 32, bold: true, color: C.text,
  });

  const startY = 1.7, cardH = 0.72, gap = 0.16;
  items.slice(0, 5).forEach((it, i) => {
    const y = startY + i * (cardH + gap);
    addGlassCard(s, { x: 0.8, y, w: 8.4, h: cardH });
    s.addText(String(i + 1).padStart(2, "0"), {
      x: 1.02, y: y + 0.16, w: 0.7, h: 0.4,
      fontFace: FONT.mono, fontSize: 20, bold: true, color: C.primary,
    });
    s.addText(it.title, {
      x: 1.75, y: y + 0.14, w: 5.4, h: 0.42,
      fontFace: FONT.heading, fontSize: 20, bold: true, color: C.text,
    });
    if (it.desc) s.addText(it.desc, {
      x: 7.1, y: y + 0.2, w: 1.9, h: 0.32,
      fontFace: FONT.body, fontSize: 12, color: C.textMuted, align: "right",
    });
  });
  return s;
}
```

### 3. Section Divider（章节分隔）

```javascript
function divider(pres, num, title, subtitle) {
  const s = pres.addSlide();
  s.background = { color: C.canvas };
  addGlow(s, { x: 5.8, y: -1.2, w: 5.4, color: C.primary, transparency: 93 });

  // 超大编号：半透明 mono，作为背景层
  s.addText(String(num).padStart(2, "0"), {
    x: 0.7, y: 0.9, w: 4.5, h: 3.2,
    fontFace: FONT.mono, fontSize: 140, bold: true, color: C.primary, transparency: 82,
  });
  s.addText(title, {
    x: 0.9, y: 2.55, w: 7.5, h: 0.75,
    fontFace: FONT.heading, fontSize: 40, bold: true, color: C.text,
  });
  if (subtitle) s.addText(subtitle, {
    x: 0.9, y: 3.35, w: 7.5, h: 0.4,
    fontFace: FONT.body, fontSize: 16, color: C.textDim,
  });
  s.addShape(SHAPE.rect, {
    x: 0.9, y: 3.85, w: 2.4, h: 0.03,
    fill: { color: C.primary }, line: { color: C.primary, transparency: 100, width: 0 },
  });
  return s;
}
```

### 4. Content — Glass Cards（卡片组）

```javascript
function glassCards(pres, title, cards) {
  const s = pres.addSlide();
  s.background = { color: C.canvas };
  addGlow(s, { x: 6.6, y: 2.8, w: 4.4, color: C.secondary, transparency: 96 });

  s.addText(title, {
    x: 0.8, y: 0.42, w: 8.4, h: 0.55,
    fontFace: FONT.heading, fontSize: 28, bold: true, color: C.text,
  });

  // 三列布局：10" 宽 - 0.8 左右边距 - 2×0.2 间隙 = 8.4 / 3 = 2.73
  const cw = 2.73, ch = 3.5, y = 1.3;
  cards.slice(0, 3).forEach((c, i) => {
    const x = 0.8 + i * (cw + 0.2);
    addGlassCard(s, { x, y, w: cw, h: ch, high: i === 0 });
    s.addText(c.tag || `0${i + 1}`, {
      x: x + 0.24, y: y + 0.24, w: cw - 0.48, h: 0.3,
      fontFace: FONT.mono, fontSize: 11, color: C.primary, charSpacing: 2,
    });
    s.addText(c.title, {
      x: x + 0.24, y: y + 0.62, w: cw - 0.48, h: 0.72,
      fontFace: FONT.heading, fontSize: 20, bold: true, color: C.text,
    });
    s.addText(c.body, {
      x: x + 0.24, y: y + 1.45, w: cw - 0.48, h: 1.7,
      fontFace: FONT.body, fontSize: 13, color: C.textDim, lineSpacing: 20,
    });
  });
  return s;
}
```

### 5. Content — Data Board（数据看板）

```javascript
function dataBoard(pres, title, metrics, note) {
  const s = pres.addSlide();
  s.background = { color: C.canvas };
  addGlow(s, { x: -1.0, y: -1.4, w: 4.6, color: C.primary, transparency: 94 });

  s.addText(title, {
    x: 0.8, y: 0.42, w: 8.4, h: 0.55,
    fontFace: FONT.heading, fontSize: 28, bold: true, color: C.text,
  });

  const mw = 2.73, y = 1.35, mh = 2.1;
  metrics.slice(0, 3).forEach((m, i) => {
    const x = 0.8 + i * (mw + 0.2);
    addGlassCard(s, { x, y, w: mw, h: mh });
    s.addText(m.label, {
      x: x + 0.24, y: y + 0.24, w: mw - 0.48, h: 0.3,
      fontFace: FONT.body, fontSize: 12, color: C.textMuted,
    });
    s.addText(m.value, {
      x: x + 0.24, y: y + 0.66, w: mw - 0.48, h: 0.85,
      fontFace: FONT.mono, fontSize: 44, bold: true, color: C.primary, charSpacing: -2,
    });
    s.addText(m.delta || "", {
      x: x + 0.24, y: y + 1.55, w: mw - 0.48, h: 0.3,
      fontFace: FONT.mono, fontSize: 12, color: C.glow,
    });
  });

  if (note) {
    addGlassCard(s, { x: 0.8, y: 3.75, w: 8.4, h: 0.85 });
    s.addText(note, {
      x: 1.04, y: 3.95, w: 7.9, h: 0.5,
      fontFace: FONT.body, fontSize: 13, color: C.textDim,
    });
  }
  return s;
}
```

### 6. Thank You（结束页）

```javascript
function thankYou(pres, headline = "谢谢", sub = "THANK YOU") {
  const s = pres.addSlide();
  s.background = { color: C.canvas };
  addGlow(s, { x: 3.0, y: 0.4, w: 4.2, color: C.primary, transparency: 90 });

  s.addText(headline, {
    x: 0.8, y: 2.0, w: 8.4, h: 0.95,
    fontFace: FONT.heading, fontSize: 56, bold: true, color: C.text, align: "center",
  });
  s.addText(sub, {
    x: 0.8, y: 3.1, w: 8.4, h: 0.35,
    fontFace: FONT.mono, fontSize: 13, color: C.textMuted, align: "center", charSpacing: 6,
  });
  s.addShape(SHAPE.rect, {
    x: 4.45, y: 3.6, w: 1.1, h: 0.03,
    fill: { color: C.primary }, line: { color: C.primary, transparency: 100, width: 0 },
  });
  return s;
}
```

## 配色纪律

| 用途 | Token | 约束 |
| --- | --- | --- |
| 强调、关键数字、主按钮 | `primary` 22C55E | 每页 ≤ 3 处，多了就失去强调意义 |
| 光晕 | `glow` 4AE176 | 只用于背景 oval，透明度 90-96 |
| 次要点缀（第二/第三序列） | `secondary` D0BCFF / `tertiary` 8BCFFF | 一眼页最多各 1 处 |
| 警示 | `danger` FFB4AB | 只用于风险条目，不做装饰 |
| 主/次/三级文字 | `text` / `textDim` / `textMuted` | 不要用纯白 FFFFFF 做正文，对比过强刺眼 |

## QA Checklist (Style B)

- [ ] 每页都有 `slide.background = { color: C.canvas }`，没有遗漏成白底
- [ ] 玻璃卡的 `transparency` 全片一致（默认 12），不要逐卡随手调
- [ ] 每张玻璃卡都有顶部反光细线 + 描边 `transparency: 88`
- [ ] 光斑透明度在 90-96 之间，且位于内容层**下方**（先画光斑再画卡片）
- [ ] 正文与背景对比度 ≥ 4.5:1（`textDim` 在 `glass` 上约 7:1，`textMuted` 只用于 caption）
- [ ] 强调绿每页 ≤ 3 处
- [ ] 数字用 `mono` + `charSpacing: -2`，不要用正文字体排大数字
- [ ] 圆角统一：卡片 0.08、胶囊 0.5、方框 0.04
- [ ] 未混入 Style A 的红色元素
- [ ] 交付前渲染一页（`office_render` 或本机 PowerPoint/LibreOffice），确认深色在目标显示环境不发灰

## 字体与投影（交付前必读）

**字体**：`Manrope` / `Inter` / `JetBrains Mono` 需在打开 PPTX 的机器上安装。缺字体时 PowerPoint 会回退（通常是等线 / 微软雅黑 / Consolas），字形与字宽会变，可能导致原本贴合的单行标题折行。交付前二选一：

1. 确认目标机器已装（企业内部通常有 Manrope/Inter）；
2. 或改用安全组合：标题 `Microsoft YaHei` 加粗、正文 `Microsoft YaHei`、数字 `Consolas`——牺牲风格纯度换零回退。

**投影**：大面积近黑（0E0E11）在亮环境投影仪上会偏灰、玻璃层对比变弱。两档应对：

- 现场确认显示器/投影能表现深色（先投一页实测）；
- 或把画布提亮到 `1B1B1E`、玻璃提到 `2A2A2D`，保留结构但降低深色依赖。

**打印**：深色满版会耗墨且易出条纹；需要打印时另出浅色版，不要把深色版直接送去打印。
