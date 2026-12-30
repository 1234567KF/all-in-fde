# Style C · Tech Blue（科技蓝）

深空蓝渐变画布 + 青蓝数据光效，企业技术方案、架构评审、产品技术汇报。

## 设计取向

理性、高对比、信息密度中上。背景压暗让数据图形跳出来，文字只用白与浅蓝两档。避免多彩装饰——一套蓝色 + 一个青色强调就够。

## Design Tokens

```javascript
const C = {
  bgDeep:   "071A31", // 画布最深处
  bgMid:    "0A2540", // 画布主色
  bgPanel:  "102F52", // 卡片 / 面板底
  bgPanelHi:"143A63", // 高亮面板
  primary:  "0057D9", // 品牌蓝：主按钮、重点块
  accent:   "22D3EE", // 青色：数据光效、强调线、关键数字
  accentDim:"7DD3FC", // 浅青：次级强调
  text:     "FFFFFF", // 主文字
  textDim:  "B8CCE4", // 次文字
  textMuted:"7A93B0", // 三级 / 注释
  grid:     "1E3A5F", // 网格线
  white:    "FFFFFF",
};

const FONT = {
  heading: "Inter",        // 标题 600-700（中文回退：思源黑体 / 微软雅黑）
  body:    "Inter",        // 正文 400
  mono:    "JetBrains Mono", // 数字、代码、版本号
};

// 字号（pt）：标题 44 cover / 36 section / 28 page / 20 card
// 正文：16 lead / 14 body / 12 caption / 数字 40-56（mono bold）

const ACCENT_RULE = () => ({ color: C.accent, transparency: 0, width: 1.5 });
const softShadow = () => ({ type: "outer", blur: 10, offset: 3, angle: 90, color: "000000", opacity: 0.3 });
```

## ⚠️ 形状 API 版本差异

同 [liquid-glass.md](liquid-glass.md)：4.x 用 `pres.shapes.ROUNDED_RECTANGLE`，3.x 用 `pres.ShapeType.roundRect`。统一用兼容层：

```javascript
const _s = pres.shapes || pres.ShapeType || {};
const SHAPE = {
  rect: _s.RECTANGLE ?? _s.rect ?? "rect",
  oval: _s.OVAL ?? _s.oval ?? "ellipse",
  rounded: _s.ROUNDED_RECTANGLE ?? _s.roundRect ?? "roundRect",
  line: _s.LINE ?? _s.line ?? "line",
};
```

## 复用助手

```javascript
// 页面底：深空蓝 + 极细网格（用透明线条画，不占视觉）
function paintCanvas(slide, pres, withGrid = true) {
  slide.background = { color: C.bgMid };
  // 顶部深色压暗带，制造纵深
  slide.addShape(SHAPE.rect, {
    x: 0, y: 0, w: 10, h: 1.6,
    fill: { color: C.bgDeep, transparency: 25 },
    line: { color: C.bgDeep, transparency: 100, width: 0 },
  });
  if (!withGrid) return;
  for (let i = 1; i < 6; i++) {
    slide.addShape(SHAPE.line, {
      x: i * 1.6, y: 0, w: 0, h: 5.625,
      line: { color: C.grid, width: 0.5, transparency: 55 },
    });
  }
  for (let j = 1; j < 4; j++) {
    slide.addShape(SHAPE.line, {
      x: 0, y: j * 1.4, w: 10, h: 0,
      line: { color: C.grid, width: 0.5, transparency: 60 },
    });
  }
}

// 数据光点：小圆 + 青色，聚集在图形附近
function addDataDots(slide, pres, baseX, baseY, count = 9) {
  const seed = [0.0, 0.35, 0.62, 0.18, 0.8, 0.45, 0.9, 0.28, 0.7];
  for (let i = 0; i < count; i++) {
    const r = 0.035 + (i % 3) * 0.015;
    slide.addShape(SHAPE.oval, {
      x: baseX + seed[i % seed.length] * 1.5,
      y: baseY + seed[(i + 3) % seed.length] * 0.9,
      w: r, h: r,
      fill: { color: i % 3 === 0 ? C.accent : C.accentDim, transparency: i % 3 === 0 ? 15 : 45 },
      line: { color: C.accent, transparency: 100, width: 0 },
    });
  }
}

// 面板：稍微提亮的圆角块
function addPanel(slide, pres, { x, y, w, h, high = false }) {
  slide.addShape(SHAPE.rounded, {
    x, y, w, h, rectRadius: 0.05,
    fill: { color: high ? C.bgPanelHi : C.bgPanel, transparency: 8 },
    line: { color: C.grid, width: 0.75, transparency: 20 },
  });
}

// 标题下的青色短线
function accentRule(slide, pres, { x, y, w = 0.9 }) {
  slide.addShape(SHAPE.rect, {
    x, y, w, h: 0.03,
    fill: { color: C.accent }, line: { color: C.accent, transparency: 100, width: 0 },
  });
}
```

## Slide Templates

### 1. Cover（封面）

```javascript
function cover(pres, title, subtitle, meta) {
  const s = pres.addSlide();
  paintCanvas(s, pres);
  addDataDots(s, pres, 6.2, 1.2, 12);
  s.addText(title, {
    x: 0.8, y: 1.85, w: 8.4, h: 0.9,
    fontFace: FONT.heading, fontSize: 44, bold: true, color: C.text, charSpacing: -0.5,
  });
  if (subtitle) s.addText(subtitle, {
    x: 0.8, y: 2.85, w: 7.6, h: 0.45,
    fontFace: FONT.body, fontSize: 16, color: C.textDim,
  });
  accentRule(s, pres, { x: 0.8, y: 3.55, w: 1.1 });
  if (meta) s.addText(meta, {
    x: 0.8, y: 3.8, w: 8, h: 0.35,
    fontFace: FONT.mono, fontSize: 11, color: C.textMuted, charSpacing: 2,
  });
  return s;
}
```

### 2. TOC（目录）

```javascript
function toc(pres, title, items) {
  const s = pres.addSlide();
  paintCanvas(s, pres);
  s.addText("CONTENTS", {
    x: 0.8, y: 0.55, w: 4, h: 0.3,
    fontFace: FONT.mono, fontSize: 11, color: C.accent, charSpacing: 4,
  });
  s.addText(title, {
    x: 0.8, y: 0.85, w: 8, h: 0.6,
    fontFace: FONT.heading, fontSize: 28, bold: true, color: C.text,
  });
  const startY = 1.75, rowH = 0.72;
  items.slice(0, 5).forEach((it, i) => {
    const y = startY + i * rowH;
    addPanel(s, pres, { x: 0.8, y, w: 8.4, h: 0.6 });
    s.addText(String(i + 1).padStart(2, "0"), {
      x: 1.0, y: y + 0.13, w: 0.6, h: 0.34,
      fontFace: FONT.mono, fontSize: 16, bold: true, color: C.accent,
    });
    s.addText(it.title, {
      x: 1.7, y: y + 0.12, w: 6.2, h: 0.36,
      fontFace: FONT.heading, fontSize: 16, color: C.text,
    });
    if (it.desc) s.addText(it.desc, {
      x: 8.0, y: y + 0.16, w: 1.0, h: 0.3,
      fontFace: FONT.mono, fontSize: 10, color: C.textMuted, align: "right",
    });
  });
  return s;
}
```

### 3. Section Divider（章节页）

```javascript
function divider(pres, num, title, subtitle) {
  const s = pres.addSlide();
  paintCanvas(s, pres, false);
  addDataDots(s, pres, 6.8, 0.6, 8);
  s.addText(String(num).padStart(2, "0"), {
    x: 0.6, y: 0.7, w: 3.6, h: 2.6,
    fontFace: FONT.mono, fontSize: 120, bold: true, color: C.primary, transparency: 35,
  });
  s.addText(title, {
    x: 0.85, y: 2.5, w: 8, h: 0.8,
    fontFace: FONT.heading, fontSize: 36, bold: true, color: C.text,
  });
  accentRule(s, pres, { x: 0.85, y: 3.42, w: 1.6 });
  if (subtitle) s.addText(subtitle, {
    x: 0.85, y: 3.62, w: 7.5, h: 0.4,
    fontFace: FONT.body, fontSize: 14, color: C.textDim,
  });
  return s;
}
```

### 4. Content — Panels（要点面板）

```javascript
function panels(pres, title, cards) {
  const s = pres.addSlide();
  paintCanvas(s, pres);
  s.addText(title, {
    x: 0.8, y: 0.45, w: 8.4, h: 0.55,
    fontFace: FONT.heading, fontSize: 26, bold: true, color: C.text,
  });
  accentRule(s, pres, { x: 0.8, y: 1.02, w: 0.8 });

  const cw = 2.73, ch = 3.3, y = 1.35;
  cards.slice(0, 3).forEach((c, i) => {
    const x = 0.8 + i * (cw + 0.2);
    addPanel(s, pres, { x, y, w: cw, h: ch, high: i === 0 });
    s.addText(String(i + 1).padStart(2, "0"), {
      x: x + 0.22, y: y + 0.22, w: cw - 0.44, h: 0.32,
      fontFace: FONT.mono, fontSize: 12, color: C.accent, charSpacing: 2,
    });
    s.addText(c.title, {
      x: x + 0.22, y: y + 0.6, w: cw - 0.44, h: 0.7,
      fontFace: FONT.heading, fontSize: 17, bold: true, color: C.text,
    });
    s.addText(c.body, {
      x: x + 0.22, y: y + 1.35, w: cw - 0.44, h: 1.7,
      fontFace: FONT.body, fontSize: 12, color: C.textDim, lineSpacing: 18,
    });
  });
  return s;
}
```

### 5. Content — Data Board（数据看板）

```javascript
function dataBoard(pres, title, metrics, note) {
  const s = pres.addSlide();
  paintCanvas(s, pres);
  addDataDots(s, pres, 8.0, 3.4, 6);
  s.addText(title, {
    x: 0.8, y: 0.45, w: 8.4, h: 0.55,
    fontFace: FONT.heading, fontSize: 26, bold: true, color: C.text,
  });
  accentRule(s, pres, { x: 0.8, y: 1.02, w: 0.8 });

  const mw = 2.73, y = 1.4, mh = 2.05;
  metrics.slice(0, 3).forEach((m, i) => {
    const x = 0.8 + i * (mw + 0.2);
    addPanel(s, pres, { x, y, w: mw, h: mh });
    s.addText(m.label, {
      x: x + 0.22, y: y + 0.22, w: mw - 0.44, h: 0.28,
      fontFace: FONT.body, fontSize: 11, color: C.textMuted,
    });
    s.addText(m.value, {
      x: x + 0.22, y: y + 0.62, w: mw - 0.44, h: 0.8,
      fontFace: FONT.mono, fontSize: 38, bold: true, color: C.accent, charSpacing: -1,
    });
    if (m.delta) s.addText(m.delta, {
      x: x + 0.22, y: y + 1.5, w: mw - 0.44, h: 0.3,
      fontFace: FONT.mono, fontSize: 11, color: C.accentDim,
    });
  });
  if (note) {
    addPanel(s, pres, { x: 0.8, y: 3.75, w: 8.4, h: 0.8 });
    s.addText(note, {
      x: 1.0, y: 3.95, w: 8.0, h: 0.42,
      fontFace: FONT.body, fontSize: 12, color: C.textDim,
    });
  }
  return s;
}
```

### 6. Thank You（结束页）

```javascript
function thankYou(pres, headline = "谢谢", sub = "THANK YOU") {
  const s = pres.addSlide();
  paintCanvas(s, pres);
  addDataDots(s, pres, 3.6, 0.9, 14);
  s.addText(headline, {
    x: 0.8, y: 2.1, w: 8.4, h: 0.95,
    fontFace: FONT.heading, fontSize: 50, bold: true, color: C.text, align: "center",
  });
  accentRule(s, pres, { x: 4.5, y: 3.2, w: 1.0 });
  s.addText(sub, {
    x: 0.8, y: 3.42, w: 8.4, h: 0.32,
    fontFace: FONT.mono, fontSize: 12, color: C.textMuted, align: "center", charSpacing: 6,
  });
  return s;
}
```

## 配色纪律

| 用途 | Token | 约束 |
| --- | --- | --- |
| 关键数字、强调线、序号 | `accent` 22D3EE | 每页 ≤ 4 处；青色是"数据"的信号，不要用于纯装饰 |
| 强调块、按钮 | `primary` 0057D9 | 与青色同页时，蓝色只做底块不做文字 |
| 正文 | `text` FFFFFF / `textDim` B8CCE4 | 只用这两档，不要引入第三档灰 |
| 注释、meta | `textMuted` 7A93B0 | 仅 11-12pt 小字 |
| 网格 | `grid` 1E3A5F，透明度 55-60 | 网格必须弱，压过它画面就脏 |

## QA Checklist (Style C)

- [ ] 每页 `paintCanvas` 已调用，背景是 `0A2540` 而非默认白
- [ ] 网格透明度在 55–60，肉眼几乎不抢内容
- [ ] 青色（accent）每页 ≤ 4 处，且都落在数字或强调线上
- [ ] 数字一律 `mono` + 负字距，不用正文字体排大数字
- [ ] 面板圆角统一 0.05，透明度统一 8
- [ ] 未混入红（Crimson）或玻璃卡片（Liquid Glass）
- [ ] 深色投影偏灰风险已提示

## 字体与投影

- `Inter` / `JetBrains Mono` 未安装时回退为系统无衬线（中文通常是微软雅黑）与等宽（Consolas），字宽变化可能导致单行标题折行——交付前确认目标机器字体，或改用 `Microsoft YaHei` + `Consolas` 安全组合。
- 大面积深蓝在亮环境投影会偏灰、青色光效变弱；现场先投一页实测，必要时把 `bgMid` 提到 `0F2E52`。
- 打印：深底满版耗墨，需要打印时另出浅色版。
