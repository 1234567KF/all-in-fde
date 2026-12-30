# Style E · Warm Coral（暖橙活力）

珊瑚橙 + 奶油色块，大圆角、斜向构图、有动势。营销方案、创意提案、内部动员、用户增长汇报。

## 设计取向

这套是四套里唯一"有温度"的：用大色块和圆角制造亲和力，用斜切和重叠圆形制造动势。**关键是把橙色用成"面"而不是"线"**——一处大色块比十处橙色小字更有活力。文字永远压在奶油或白色上，不压在深橙上（对比不够）。

## Design Tokens

```javascript
const C = {
  canvas:    "FFF7EF", // 画布：奶油底
  cream:     "FFF1E6", // 卡片底
  sand:      "FFD9BF", // 浅棕：次级色块
  peach:     "FFB37A", // 中橙：过渡块
  coral:     "E8590C", // 主色：大色块、强调
  coralDeep: "C24708", // 深橙：需要更重的强调时
  ink:       "2B1B12", // 主文字（深棕，不用纯黑）
  inkSoft:   "6B4A38", // 次文字
  inkDim:    "9A7A66", // 注释
  white:     "FFFFFF",
};

const FONT = {
  heading: "MiSans",   // 回退：HarmonyOS Sans → 微软雅黑（中文圆润感）
  body:    "MiSans",
  mono:    "JetBrains Mono", // 仅用于数字
};

// 字号：标题 46 cover / 38 section / 28 page / 18 card
// 正文：16 lead / 13 body / 11 caption / 数字 40-52（mono bold）

// 圆角：这套风格圆角大，是识别特征
const R = { card: 0.1, pill: 0.5, block: 0.06 };

const softShadow = () => ({ type: "outer", blur: 8, offset: 3, angle: 90, color: "C24708", opacity: 0.12 });
```

## ⚠️ 形状 API 版本差异

同前：4.x 用 `pres.shapes.ROUNDED_RECTANGLE` / `OVAL`，3.x 用 `pres.ShapeType.roundRect` / `oval`。兼容层：

```javascript
const _s = pres.shapes || pres.ShapeType || {};
const SHAPE = {
  rect: _s.RECTANGLE ?? _s.rect ?? "rect",
  oval: _s.OVAL ?? _s.oval ?? "ellipse",
  rounded: _s.ROUNDED_RECTANGLE ?? _s.roundRect ?? "roundRect",
};
```

## 复用助手

```javascript
// 奶油底 + 右下角大片浅棕斜块（制造纵深）
function paintCanvas(slide, pres, withBlock = true) {
  slide.background = { color: C.canvas };
  if (!withBlock) return;
  slide.addShape(SHAPE.rounded, {
    x: 6.6, y: 3.2, w: 4.6, h: 3.2, rectRadius: 0.35,
    fill: { color: C.sand, transparency: 45 },
    line: { color: C.sand, transparency: 100, width: 0 },
  });
}

// 大色块：橙色主强调，用于封面/章节页
function coralBlock(slide, pres, { x, y, w, h, color = C.coral, radius = 0.14, transparency = 0 }) {
  slide.addShape(SHAPE.rounded, {
    x, y, w, h, rectRadius: radius,
    fill: { color, transparency },
    line: { color, transparency: 100, width: 0 },
  });
}

// 圆形装饰：重叠的圆制造动势，透明度要低
function bubbles(slide, pres, specs) {
  for (const b of specs) {
    slide.addShape(SHAPE.oval, {
      x: b.x, y: b.y, w: b.d, h: b.d,
      fill: { color: b.color || C.peach, transparency: b.t ?? 60 },
      line: { color: b.color || C.peach, transparency: 100, width: 0 },
    });
  }
}

// 内容卡：白色卡底 + 浅棕描边（奶油底上必须用白卡，用奶油卡会糊成一片）
function addCard(slide, pres, { x, y, w, h, high = false }) {
  slide.addShape(SHAPE.rounded, {
    x, y, w, h, rectRadius: R.card,
    fill: { color: C.white },
    line: { color: high ? C.coral : C.sand, width: high ? 1.5 : 1, transparency: high ? 45 : 25 },
    shadow: softShadow(),
  });
}

// 编号气泡：橙色圆形 + 白字
function badge(slide, pres, { x, y, d = 0.42, num, color = C.coral }) {
  slide.addShape(SHAPE.oval, {
    x, y, w: d, h: d,
    fill: { color }, line: { color, transparency: 100, width: 0 },
  });
  slide.addText(String(num).padStart(2, "0"), {
    x, y: y + 0.02, w: d, h: d - 0.04,
    fontFace: FONT.mono, fontSize: 12, bold: true, color: C.white,
    align: "center", valign: "middle",
  });
}
```

## Slide Templates

### 1. Cover（封面）

橙色大色块压左下，标题压在奶油的留白区。

```javascript
function cover(pres, title, subtitle, meta) {
  const s = pres.addSlide();
  paintCanvas(s, pres, false);
  coralBlock(s, pres, { x: 5.6, y: -0.8, w: 5.2, h: 3.0, radius: 0.3 });
  bubbles(s, pres, [
    { x: 7.4, y: 2.5, d: 1.5, color: C.peach, t: 55 },
    { x: 8.6, y: 3.4, d: 1.0, color: C.sand, t: 35 },
  ]);
  s.addText(title, {
    x: 0.85, y: 1.55, w: 4.6, h: 1.5,
    fontFace: FONT.heading, fontSize: 44, bold: true, color: C.ink,
    lineSpacing: 52, charSpacing: -0.5,
  });
  if (subtitle) s.addText(subtitle, {
    x: 0.85, y: 3.2, w: 4.4, h: 0.75,
    fontFace: FONT.body, fontSize: 15, color: C.inkSoft, lineSpacing: 21,
  });
  coralBlock(s, pres, { x: 0.85, y: 4.08, w: 1.0, h: 0.06, radius: 0.5 });
  if (meta) s.addText(meta, {
    x: 0.85, y: 4.28, w: 5, h: 0.3,
    fontFace: FONT.body, fontSize: 11, color: C.inkDim, charSpacing: 1,
  });
  return s;
}
```

### 2. TOC（目录）

编号气泡 + 奶油卡，纵向排列。

```javascript
function toc(pres, title, items) {
  const s = pres.addSlide();
  paintCanvas(s, pres, false);
  coralBlock(s, pres, { x: 7.8, y: -1.2, w: 3.2, h: 2.6, radius: 0.4, transparency: 15 });
  s.addText(title, {
    x: 0.85, y: 0.55, w: 6, h: 0.6,
    fontFace: FONT.heading, fontSize: 28, bold: true, color: C.ink,
  });
  const startY = 1.42, cardH = 0.62, gap = 0.12;
  items.slice(0, 4).forEach((it, i) => {
    const y = startY + i * (cardH + gap);
    addCard(s, pres, { x: 0.85, y, w: 8.2, h: cardH });
    badge(s, pres, { x: 1.05, y: y + 0.12, d: 0.38, num: i + 1 });
    s.addText(it.title, {
      x: 1.62, y: y + 0.13, w: 5.4, h: 0.36,
      fontFace: FONT.heading, fontSize: 17, bold: true, color: C.ink,
    });
    if (it.desc) s.addText(it.desc, {
      x: 7.0, y: y + 0.17, w: 1.85, h: 0.3,
      fontFace: FONT.body, fontSize: 11, color: C.inkDim, align: "right",
    });
  });
  return s;
}
```

### 3. Section Divider（章节页）

左侧橙色竖向色块 + 巨大数字。

```javascript
function divider(pres, num, title, subtitle) {
  const s = pres.addSlide();
  paintCanvas(s, pres, false);
  coralBlock(s, pres, { x: 0, y: 0, w: 3.1, h: 5.625, radius: 0 });
  bubbles(s, pres, [
    { x: 1.9, y: 4.2, d: 1.6, color: C.coralDeep, t: 25 },
    { x: -0.5, y: 0.4, d: 1.4, color: C.coralDeep, t: 20 },
  ]);
  s.addText(String(num).padStart(2, "0"), {
    x: 0.6, y: 1.55, w: 2.2, h: 2.2,
    fontFace: FONT.mono, fontSize: 96, bold: true, color: C.white, align: "center",
  });
  s.addText(title, {
    x: 3.55, y: 2.0, w: 5.6, h: 0.9,
    fontFace: FONT.heading, fontSize: 36, bold: true, color: C.ink, lineSpacing: 44,
  });
  coralBlock(s, pres, { x: 3.58, y: 2.92, w: 0.9, h: 0.05, radius: 0.5 });
  if (subtitle) s.addText(subtitle, {
    x: 3.55, y: 3.15, w: 5.4, h: 0.6,
    fontFace: FONT.body, fontSize: 14, color: C.inkSoft, lineSpacing: 20,
  });
  return s;
}
```

### 4. Content — Cards（三卡要点）

```javascript
function cards(pres, title, items) {
  const s = pres.addSlide();
  paintCanvas(s, pres, false);
  bubbles(s, pres, [{ x: 8.9, y: -0.9, d: 2.0, color: C.sand, t: 55 }]);
  s.addText(title, {
    x: 0.85, y: 0.5, w: 8.2, h: 0.55,
    fontFace: FONT.heading, fontSize: 28, bold: true, color: C.ink,
  });
  const cw = 2.62, gap = 0.18, y = 1.32, ch = 3.35;
  items.slice(0, 3).forEach((it, i) => {
    const x = 0.85 + i * (cw + gap);
    addCard(s, pres, { x, y, w: cw, h: ch, high: i === 0 });
    badge(s, pres, { x: x + 0.22, y: y + 0.22, d: 0.4, num: i + 1, color: i === 0 ? C.coral : C.peach });
    s.addText(it.title, {
      x: x + 0.22, y: y + 0.78, w: cw - 0.44, h: 0.75,
      fontFace: FONT.heading, fontSize: 17, bold: true, color: C.ink, lineSpacing: 22,
    });
    s.addText(it.body, {
      x: x + 0.22, y: y + 1.6, w: cw - 0.44, h: 1.55,
      fontFace: FONT.body, fontSize: 12, color: C.inkSoft, lineSpacing: 18,
    });
  });
  return s;
}
```

### 5. Content — Numbers（数据页）

数字压在橙色圆或奶油卡上，强调"增长"。

```javascript
function numbers(pres, title, metrics, note) {
  const s = pres.addSlide();
  paintCanvas(s, pres, false);
  s.addText(title, {
    x: 0.85, y: 0.5, w: 8.2, h: 0.55,
    fontFace: FONT.heading, fontSize: 28, bold: true, color: C.ink,
  });
  const mw = 2.62, gap = 0.18, y = 1.38, mh = 2.2;
  metrics.slice(0, 3).forEach((m, i) => {
    const x = 0.85 + i * (mw + gap);
    addCard(s, pres, { x, y, w: mw, h: mh, high: i === 0 });
    s.addText(m.value, {
      x: x + 0.2, y: y + 0.32, w: mw - 0.4, h: 0.95,
      fontFace: FONT.mono, fontSize: 42, bold: true,
      color: i === 0 ? C.coral : C.ink, charSpacing: -1.5,
    });
    s.addText(m.label, {
      x: x + 0.2, y: y + 1.3, w: mw - 0.4, h: 0.3,
      fontFace: FONT.body, fontSize: 11, color: C.inkDim,
    });
    if (m.delta) {
      coralBlock(s, pres, { x: x + 0.2, y: y + 1.66, w: 1.0, h: 0.3, radius: 0.4, color: C.sand });
      s.addText(m.delta, {
        x: x + 0.2, y: y + 1.69, w: 1.0, h: 0.26,
        fontFace: FONT.mono, fontSize: 10, color: C.coralDeep, align: "center",
      });
    }
  });
  if (note) s.addText(note, {
    x: 0.85, y: 3.85, w: 8.2, h: 0.5,
    fontFace: FONT.body, fontSize: 11, color: C.inkDim, lineSpacing: 16,
  });
  return s;
}
```

### 6. Thank You（结束页）

```javascript
function thankYou(pres, headline = "谢谢", sub = "THANK YOU") {
  const s = pres.addSlide();
  paintCanvas(s, pres, false);
  coralBlock(s, pres, { x: 1.4, y: 0.9, w: 7.2, h: 3.8, radius: 0.22 });
  bubbles(s, pres, [
    { x: 7.0, y: 3.3, d: 1.3, color: C.coralDeep, t: 22 },
    { x: 2.0, y: 1.2, d: 1.0, color: C.peach, t: 30 },
  ]);
  s.addText(headline, {
    x: 1.4, y: 2.0, w: 7.2, h: 1.0,
    fontFace: FONT.heading, fontSize: 52, bold: true, color: C.white, align: "center",
  });
  s.addText(sub, {
    x: 1.4, y: 3.12, w: 7.2, h: 0.32,
    fontFace: FONT.mono, fontSize: 11, color: C.cream, align: "center", charSpacing: 6,
  });
  return s;
}
```

## 配色纪律

| 用途 | Token | 约束 |
| --- | --- | --- |
| 大色块、主强调、关键数字 | `coral` E8590C | 每页 ≤ 2 处大色块；小字不要用橙 |
| 次级色块、气泡 | `peach` FFB37A / `sand` FFD9BF | 透明度 35–60，只做背景层次 |
| 卡片底 | `white` FFFFFF | **必须用白卡**：奶油卡（FFF1E6）压在奶油底（FFF7EF）上几乎消失，只靠描边救不回来 |
| 强调卡描边 | `coral` E8590C 1.5pt / 透明度 45 | 首卡用它区分主次，不要给所有卡加橙边 |
| 正文 | `ink` 2B1B12 / `inkSoft` 6B4A38 | 不用纯黑，纯黑在暖色底上显脏 |
| 深橙 | `coralDeep` C24708 | 只用于气泡阴影和 hover 态，不做大面积 |

## QA Checklist (Style E)

- [ ] 画布是奶油 `FFF7EF`，不是纯白
- [ ] 内容卡是**纯白**卡底（不是奶油卡），压在奶油画布上能一眼分清
- [ ] 每页 ≤ 2 处大面积橙块，且都承载内容（不是纯装饰条）
- [ ] 圆角统一：卡片 0.1、色块 0.14–0.22、胶囊 0.5
- [ ] 气泡透明度 20–60，压过内容即失败
- [ ] 正文压 `ink`/`inkSoft`，没有橙字压橙底
- [ ] 数字用 `mono`，中文标题用圆润黑体
- [ ] 未混入红金（Crimson）、深蓝（Tech Blue）、纯黑白（Swiss）

## 字体

- `MiSans` 多数机器没有，会回退到微软雅黑——**圆润感会丢一半**。交付前用实际字体渲染一页确认；没有 MiSans 时优先 `HarmonyOS Sans`，再退 `Microsoft YaHei`。
- 中文标题建议不加粗过重（`bold` 即可），过重会破坏暖色调的轻快感。

## 投影与打印

- 奶油底 + 深棕字投影清晰，橙块在强光下会偏亮但可读。
- 大面积橙块打印耗彩墨，批量打印前把 `coral` 降到 20% 透明度的浅版。
