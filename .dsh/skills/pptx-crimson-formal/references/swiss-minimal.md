# Style D · Swiss Minimal（瑞士黑白）

纯白画布 + 巨型无衬线 + 一点红。高端咨询、设计提案、架构评审、需要"克制感"的场合。

## 设计取向

这是四套里最"减法"的一套：**没有卡片、没有阴影、没有圆角、没有渐变**。画面靠三样东西成立——极大的留白、极端的字号对比（44pt 标题 vs 12pt 注释）、一条红线。任何多余的装饰都会立刻让它变廉价。

## Design Tokens

```javascript
const C = {
  paper:  "FFFFFF", // 画布：纯白，不用米色
  ink:    "111111", // 主文字 / 主色块
  inkSoft:"333333", // 次级标题
  gray:   "6B6B6B", // 正文
  grayDim:"9B9B9B", // 注释 / 页码
  rule:   "D8D8D8", // 细分割线
  red:    "E00000", // 唯一强调色
};

const FONT = {
  heading: "Helvetica Neue", // 回退：Inter → Arial（中文：思源黑体 / 微软雅黑）
  body:    "Helvetica Neue",
  mono:    "Helvetica Neue", // 瑞士风不用等宽，数字也用无衬线
};

// 字号对比是这套风格的核心，不要压缩差距
// 标题：56 cover / 44 section / 32 page / 20 sub
// 正文：16 lead / 13 body / 11 caption / 数字 48-64
```

## ⚠️ 形状 API 版本差异

同前：4.x 用 `pres.shapes.RECTANGLE`，3.x 用 `pres.ShapeType.rect`。兼容层：

```javascript
const _s = pres.shapes || pres.ShapeType || {};
const SHAPE = {
  rect: _s.RECTANGLE ?? _s.rect ?? "rect",
  line: _s.LINE ?? _s.line ?? "line",
};
```

本风格只用 `rect` 与 `line`——**不用 rounded、不用 oval**，圆角与圆形会破坏瑞士风。

## 复用助手

```javascript
// 白底 + 可选顶部细分隔线
function paintPaper(slide, pres, withTopRule = false) {
  slide.background = { color: C.paper };
  if (withTopRule) {
    slide.addShape(SHAPE.rect, {
      x: 0.8, y: 0.52, w: 8.4, h: 0.006,
      fill: { color: C.rule }, line: { color: C.rule, transparency: 100, width: 0 },
    });
  }
}

// 红线：整套风格唯一的强调手段
function redBar(slide, pres, { x, y, w = 0.8, h = 0.04 }) {
  slide.addShape(SHAPE.rect, {
    x, y, w, h,
    fill: { color: C.red }, line: { color: C.red, transparency: 100, width: 0 },
  });
}

// 细横线：分隔内容区
function hRule(slide, pres, { x, y, w, color = C.rule, weight = 0.6, transparency = 0 }) {
  slide.addShape(SHAPE.rect, {
    x, y, w, h: weight / 72,
    fill: { color, transparency }, line: { color, transparency: 100, width: 0 },
  });
}

// 页码 / 页脚元信息：每页固定位置
function footer(slide, pres, left, right) {
  const y = 5.05;
  hRule(slide, pres, { x: 0.8, y, w: 8.4 });
  slide.addText(left || "", {
    x: 0.8, y: y + 0.1, w: 5, h: 0.28,
    fontFace: FONT.body, fontSize: 9, color: C.grayDim, charSpacing: 1,
  });
  slide.addText(right || "", {
    x: 6.2, y: y + 0.1, w: 3, h: 0.28,
    fontFace: FONT.body, fontSize: 9, color: C.grayDim, align: "right", charSpacing: 1,
  });
}
```

## Slide Templates

### 1. Cover（封面）

关键：标题巨大、左对齐、上方留大片空白。

```javascript
function cover(pres, title, subtitle, meta) {
  const s = pres.addSlide();
  paintPaper(s, pres);
  s.addText(title, {
    x: 0.8, y: 1.5, w: 8.4, h: 1.55,
    fontFace: FONT.heading, fontSize: 56, bold: true, color: C.ink,
    charSpacing: -2, lineSpacing: 62,
  });
  redBar(s, pres, { x: 0.8, y: 1.28, w: 0.62 });
  if (subtitle) s.addText(subtitle, {
    x: 0.8, y: 3.25, w: 7.2, h: 0.5,
    fontFace: FONT.body, fontSize: 16, color: C.gray,
  });
  footer(s, pres, meta || "", "");
  return s;
}
```

### 2. TOC（目录）

数字列表 + 细线，不要卡片。

```javascript
function toc(pres, title, items) {
  const s = pres.addSlide();
  paintPaper(s, pres);
  s.addText(title, {
    x: 0.8, y: 0.62, w: 6, h: 0.5,
    fontFace: FONT.heading, fontSize: 32, bold: true, color: C.ink, charSpacing: -1,
  });
  hRule(s, pres, { x: 0.8, y: 1.28, w: 8.4, color: C.ink, weight: 1.2 });

  const startY = 1.62, rowH = 0.62;
  items.slice(0, 5).forEach((it, i) => {
    const y = startY + i * rowH;
    s.addText(String(i + 1).padStart(2, "0"), {
      x: 0.8, y, w: 0.7, h: 0.42,
      fontFace: FONT.heading, fontSize: 15, color: C.red, charSpacing: 1,
    });
    s.addText(it.title, {
      x: 1.6, y: y - 0.03, w: 5.6, h: 0.45,
      fontFace: FONT.heading, fontSize: 20, color: C.ink,
    });
    if (it.desc) s.addText(it.desc, {
      x: 7.3, y: y + 0.02, w: 1.9, h: 0.35,
      fontFace: FONT.body, fontSize: 11, color: C.grayDim, align: "right",
    });
    if (i < 4) hRule(s, pres, { x: 0.8, y: y + rowH - 0.14, w: 8.4 });
  });
  footer(s, pres, "", "");
  return s;
}
```

### 3. Section Divider（章节页）

超大数字做背景层，标题压在下方。

```javascript
function divider(pres, num, title, subtitle) {
  const s = pres.addSlide();
  paintPaper(s, pres);
  s.addText(String(num).padStart(2, "0"), {
    x: 0.62, y: 0.55, w: 5, h: 2.9,
    fontFace: FONT.heading, fontSize: 150, bold: true, color: C.ink, transparency: 88,
    charSpacing: -6,
  });
  s.addText(title, {
    x: 0.8, y: 2.55, w: 8, h: 0.85,
    fontFace: FONT.heading, fontSize: 44, bold: true, color: C.ink, charSpacing: -1.5,
  });
  redBar(s, pres, { x: 0.8, y: 3.52, w: 0.85 });
  if (subtitle) s.addText(subtitle, {
    x: 0.8, y: 3.76, w: 7.5, h: 0.4,
    fontFace: FONT.body, fontSize: 14, color: C.gray,
  });
  footer(s, pres, "", "");
  return s;
}
```

### 4. Content — Columns（分栏要点）

三栏并置，用竖线分隔，不用卡片。

```javascript
function columns(pres, title, cards) {
  const s = pres.addSlide();
  paintPaper(s, pres);
  s.addText(title, {
    x: 0.8, y: 0.55, w: 8.4, h: 0.6,
    fontFace: FONT.heading, fontSize: 32, bold: true, color: C.ink, charSpacing: -1,
  });
  hRule(s, pres, { x: 0.8, y: 1.38, w: 8.4, color: C.ink, weight: 1.2 });

  const colW = 2.6, gap = 0.3, y = 1.68;
  cards.slice(0, 3).forEach((c, i) => {
    const x = 0.8 + i * (colW + gap);
    s.addText(String(i + 1).padStart(2, "0"), {
      x, y, w: colW, h: 0.3,
      fontFace: FONT.heading, fontSize: 12, color: C.red, charSpacing: 1.5,
    });
    s.addText(c.title, {
      x, y: y + 0.34, w: colW, h: 0.62,
      fontFace: FONT.heading, fontSize: 20, bold: true, color: C.ink, lineSpacing: 24,
    });
    s.addText(c.body, {
      x, y: y + 1.06, w: colW, h: 1.9,
      fontFace: FONT.body, fontSize: 12, color: C.gray, lineSpacing: 18,
    });
    if (i < 2) {
      s.addShape(SHAPE.rect, {
        x: x + colW + gap / 2 - 0.005, y: y, w: 0.006, h: 3.1,
        fill: { color: C.rule }, line: { color: C.rule, transparency: 100, width: 0 },
      });
    }
  });
  footer(s, pres, "", "");
  return s;
}
```

### 5. Content — Numbers（数据页）

大数字 + 小标签，红只用于变化值。

```javascript
function numbers(pres, title, metrics, note) {
  const s = pres.addSlide();
  paintPaper(s, pres);
  s.addText(title, {
    x: 0.8, y: 0.55, w: 8.4, h: 0.6,
    fontFace: FONT.heading, fontSize: 32, bold: true, color: C.ink, charSpacing: -1,
  });
  hRule(s, pres, { x: 0.8, y: 1.38, w: 8.4, color: C.ink, weight: 1.2 });

  const colW = 2.6, gap = 0.3, y = 1.75;
  metrics.slice(0, 3).forEach((m, i) => {
    const x = 0.8 + i * (colW + gap);
    s.addText(m.value, {
      x, y, w: colW, h: 1.0,
      fontFace: FONT.heading, fontSize: 54, bold: true, color: C.ink, charSpacing: -2.5,
    });
    s.addText(m.label, {
      x, y: y + 1.02, w: colW, h: 0.3,
      fontFace: FONT.body, fontSize: 11, color: C.gray, charSpacing: 1,
    });
    if (m.delta) s.addText(m.delta, {
      x, y: y + 1.34, w: colW, h: 0.3,
      fontFace: FONT.heading, fontSize: 13, color: C.red,
    });
  });
  if (note) {
    hRule(s, pres, { x: 0.8, y: 3.95, w: 8.4 });
    s.addText(note, {
      x: 0.8, y: 4.05, w: 8.4, h: 0.5,
      fontFace: FONT.body, fontSize: 11, color: C.grayDim, lineSpacing: 15,
    });
  }
  footer(s, pres, "", "");
  return s;
}
```

### 6. Thank You（结束页）

```javascript
function thankYou(pres, headline = "谢谢", sub = "THANK YOU") {
  const s = pres.addSlide();
  paintPaper(s, pres);
  s.addText(headline, {
    x: 0.8, y: 2.05, w: 8.4, h: 1.0,
    fontFace: FONT.heading, fontSize: 60, bold: true, color: C.ink, align: "center", charSpacing: -2,
  });
  redBar(s, pres, { x: 4.62, y: 3.2, w: 0.76 });
  s.addText(sub, {
    x: 0.8, y: 3.4, w: 8.4, h: 0.3,
    fontFace: FONT.body, fontSize: 11, color: C.grayDim, align: "center", charSpacing: 6,
  });
  return s;
}
```

## 排版纪律（这套风格的成败全在这里）

| 规则 | 要求 | 违反后果 |
| --- | --- | --- |
| 留白 | 单页有效内容不超过画布 60%，四周留白 ≥ 0.8" | 一挤就变"信息汇报"，瑞士感消失 |
| 字号对比 | 标题:正文 ≥ 2.5:1，最小正文 11pt | 对比不够就没有视觉张力 |
| 颜色 | 全片只有黑、灰、白 + 唯一的红 | 第二个颜色出现即破坏 |
| 红线用量 | 每页 ≤ 2 处，宽度 0.04"，长度 ≤ 1.0" | 红线变粗变多就成了装饰条 |
| 对齐 | 全部左对齐（结束页除外），不做居中排版 | 居中是中式汇报习惯，与瑞士风冲突 |
| 形状 | 只用矩形与直线，禁止圆角、圆、图标 | 圆角一出现就像通用模板 |

## QA Checklist (Style D)

- [ ] 每页背景纯白（`FFFFFF`），没有渐变或纹理
- [ ] 全片只有 `111111` / `333333` / `6B6B6B` / `9B9B9B` / `E00000` 五种颜色
- [ ] 红色每页 ≤ 2 处
- [ ] 没有圆角矩形、没有圆形、没有阴影
- [ ] 标题与正文的字号比 ≥ 2.5:1
- [ ] 每页有页脚细线与页码位（封面、结束页可不加页码）
- [ ] 内容区左右边距都 ≥ 0.8"
- [ ] 未混入其他三套风格的元素

## 字体

- `Helvetica Neue` 在 Windows 上通常不存在，会回退到 Arial（字形更宽，长标题可能折行）。交付前把标题字号按 Arial 实测一遍，或直接用 `Arial` / `Microsoft YaHei` 保证跨平台一致。
- 中文强烈建议配思源黑体 Heavy；只有微软雅黑时把标题字重设 `bold` 并把字距收紧（`charSpacing: -1.5`）以保持紧凑感。

## 投影与打印

- 纯白底 + 黑字是所有风格里投影最稳的，强光下仍清晰。
- 打印最省墨，不需要另出浅色版。
