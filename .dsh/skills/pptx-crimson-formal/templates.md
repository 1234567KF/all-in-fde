# PptxGenJS Code Templates

Complete code snippets for each slide type. Copy and adapt as needed.

## Setup (every deck)

```javascript
const PptxGenJS = require("pptxgenjs");
const deck = new PptxGenJS();
deck.layout = "LAYOUT_16x9";
deck.author = "AI Slides";
deck.title = "你的标题";

const C = {
  red: "C00000", dark: "333333", black: "000000", white: "FFFFFF",
  lightGray: "F5F5F5", medGray: "E8E8E8", bodyBg: "FAFAFA",
};
const FONT = "Microsoft YaHei";
const shadowFn = () => ({
  type: "outer", blur: 4, offset: 2, angle: 135, color: "000000", opacity: 0.10,
});

// Helper: add red top + bottom bars
function addBars(slide) {
  slide.addShape(deck.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.06, fill: { color: C.red } });
  slide.addShape(deck.shapes.RECTANGLE, { x: 0, y: 5.565, w: 10, h: 0.06, fill: { color: C.red } });
}
```

## Cover Slide

```javascript
const s = deck.addSlide();
s.background = { color: C.white };
addBars(s);

s.addText("标题文字", {
  x: 0.8, y: 1.4, w: 8.4, h: 1.2,
  fontSize: 36, fontFace: FONT, bold: true,
  color: C.red, align: "center", valign: "middle",
});

s.addText("副标题说明", {
  x: 1.5, y: 2.7, w: 7, h: 0.6,
  fontSize: 16, fontFace: FONT,
  color: C.dark, align: "center", valign: "middle",
});

s.addText("2026年7月", {
  x: 3.5, y: 4.2, w: 3, h: 0.5,
  fontSize: 18, fontFace: FONT, bold: true,
  color: C.red, align: "center", valign: "middle",
});
```

## Table of Contents

```javascript
const s = deck.addSlide();
s.background = { color: C.white };
addBars(s);

s.addText("汇报内容", {
  x: 1.5, y: 0.5, w: 7, h: 0.8,
  fontSize: 30, fontFace: FONT, bold: true,
  color: C.red, align: "center", valign: "middle",
});

s.addShape(deck.shapes.LINE, {
  x: 3.5, y: 1.3, w: 3, h: 0, line: { color: C.red, width: 1.5 },
});

const tocItems = ["一、第一章标题", "二、第二章标题", "三、第三章标题"];
tocItems.forEach((item, i) => {
  s.addText(item, {
    x: 2, y: 1.8 + i * 1.0, w: 6, h: 0.7,
    fontSize: 24, fontFace: FONT, bold: true,
    color: C.red, align: "left", valign: "middle",
  });
});
```

## Section Divider

```javascript
const s = deck.addSlide();
s.background = { color: C.white };
addBars(s);

// Adjust underline width to match heading text length:
// ~3.5" for 5 Chinese chars, ~5" for 7 chars, ~6" for 8+ chars
s.addText("一、章节标题", {
  x: 1, y: 2.0, w: 8, h: 1.2,
  fontSize: 40, fontFace: FONT, bold: true,
  color: C.red, align: "left", valign: "middle",
});

s.addShape(deck.shapes.LINE, {
  x: 1, y: 3.3, w: 3.5, h: 0, line: { color: C.red, width: 2 },
});
```

## Content — Bordered Boxes

```javascript
const s = deck.addSlide();
s.background = { color: C.white };
addBars(s);

// Section label
s.addText("一、章节标题", {
  x: 0.5, y: 0.2, w: 9, h: 0.6,
  fontSize: 24, fontFace: FONT, bold: true,
  color: C.red, align: "left", valign: "middle", margin: 0,
});

// Bordered box (repeat for each content block)
s.addShape(deck.shapes.RECTANGLE, {
  x: 0.5, y: 0.9, w: 9, h: 1.55,
  fill: { color: C.bodyBg },
  line: { color: C.red, width: 1.5 },
});

s.addText("小标题", {
  x: 0.7, y: 0.95, w: 1.2, h: 0.35,
  fontSize: 14, fontFace: FONT, bold: true,
  color: C.red, margin: 0,
});

s.addText([
  { text: "要点一", options: { bullet: true, breakLine: true } },
  { text: "要点二", options: { bullet: true } },
], {
  x: 0.7, y: 1.3, w: 8.6, h: 1.1,
  fontSize: 13, fontFace: FONT, color: C.black,
  paraSpaceAfter: 4,
});
```

## Content — Flow Cards

```javascript
const s = deck.addSlide();
s.background = { color: C.white };
addBars(s);

s.addText("二、操作流程", {
  x: 0.5, y: 0.2, w: 9, h: 0.6,
  fontSize: 24, fontFace: FONT, bold: true,
  color: C.red, align: "left", valign: "middle", margin: 0,
});

const steps = [
  { num: "\u2460", title: "步骤一", desc: "说明文字" },
  { num: "\u2461", title: "步骤二", desc: "" },
  // ...
];

const flowStartX = 0.5, flowW = 1.6, flowGap = 0.2, flowY = 0.95;

steps.forEach((step, i) => {
  const x = flowStartX + i * (flowW + flowGap);

  s.addShape(deck.shapes.RECTANGLE, {
    x, y: flowY, w: flowW, h: 2.0,
    fill: { color: C.white },
    line: { color: C.red, width: 1.2 },
    shadow: shadowFn(),
  });

  s.addShape(deck.shapes.OVAL, {
    x: x + (flowW - 0.5) / 2, y: flowY + 0.15, w: 0.5, h: 0.5,
    fill: { color: C.red },
  });

  s.addText(step.num, {
    x: x + (flowW - 0.5) / 2, y: flowY + 0.15, w: 0.5, h: 0.5,
    fontSize: 18, fontFace: FONT, bold: true,
    color: C.white, align: "center", valign: "middle", margin: 0,
  });

  s.addText(step.title, {
    x: x + 0.05, y: flowY + 0.75, w: flowW - 0.1, h: 0.5,
    fontSize: 12, fontFace: FONT, bold: true,
    color: C.dark, align: "center", valign: "middle", margin: 0,
  });

  if (step.desc) {
    s.addText(step.desc, {
      x: x + 0.05, y: flowY + 1.3, w: flowW - 0.1, h: 0.7,
      fontSize: 10, fontFace: FONT,
      color: "666666", align: "center", valign: "top", margin: 0,
    });
  }

  if (i < steps.length - 1) {
    s.addText("\u25B6", {
      x: x + flowW, y: flowY + 0.85, w: flowGap, h: 0.5,
      fontSize: 14, fontFace: FONT,
      color: C.red, align: "center", valign: "middle", margin: 0,
    });
  }
});
```

## Content — Table

```javascript
const rows = [
  [
    { text: "列1", options: { fill: { color: C.red }, color: C.white, bold: true, fontSize: 12, fontFace: FONT, align: "center" } },
    { text: "列2", options: { fill: { color: C.red }, color: C.white, bold: true, fontSize: 12, fontFace: FONT, align: "center" } },
  ],
  [
    { text: "数据1", options: { fontSize: 11, fontFace: FONT, align: "center" } },
    { text: "数据2", options: { fontSize: 11, fontFace: FONT } },
  ],
];

s.addTable(rows, {
  x: 0.5, y: 1.3, w: 9, h: 1.6,
  colW: [2.5, 6.5],
  border: { pt: 0.8, color: C.medGray },
  rowH: [0.35, 0.38],
  autoPage: false,
});
```

## Content — Value Cards

```javascript
const values = [
  { num: "01", title: "价值一", desc: "描述文字" },
  { num: "02", title: "价值二", desc: "描述文字" },
  { num: "03", title: "价值三", desc: "描述文字" },
];

const cardW = 2.7, cardGap = 0.45, cardStartX = 0.5, cardY = 3.5;

values.forEach((v, i) => {
  const x = cardStartX + i * (cardW + cardGap);

  s.addShape(deck.shapes.RECTANGLE, {
    x, y: cardY, w: cardW, h: 1.7,
    fill: { color: C.white },
    line: { color: C.red, width: 1 },
    shadow: shadowFn(),
  });

  s.addText(v.num, {
    x: x + 0.15, y: cardY + 0.1, w: 0.6, h: 0.35,
    fontSize: 16, fontFace: FONT, bold: true, color: C.red, margin: 0,
  });

  s.addText(v.title, {
    x: x + 0.15, y: cardY + 0.45, w: cardW - 0.3, h: 0.35,
    fontSize: 14, fontFace: FONT, bold: true, color: C.dark, margin: 0,
  });

  s.addText(v.desc, {
    x: x + 0.15, y: cardY + 0.85, w: cardW - 0.3, h: 0.7,
    fontSize: 11, fontFace: FONT, color: "666666", margin: 0,
  });
});
```

## Thank You Slide

```javascript
const s = deck.addSlide();
s.background = { color: C.white };
addBars(s);

s.addText("感谢聆听", {
  x: 1, y: 1.5, w: 8, h: 1.2,
  fontSize: 48, fontFace: FONT, bold: true,
  color: C.red, align: "center", valign: "middle",
});

s.addText("THANK YOU", {
  x: 1, y: 3.2, w: 8, h: 0.6,
  fontSize: 18, fontFace: FONT, bold: true,
  color: C.dark, align: "center", valign: "middle",
  charSpacing: 6,
});
```

## Write Output

```javascript
deck.writeFile({ fileName: outputPath }).then(() => {
  console.log("PPT created: " + outputPath);
}).catch(err => console.error("Error:", err));
```

## Gotchas

- Chinese quotation marks `"` `"` inside JS strings: use single-quoted strings or unicode escapes `\u201C` / `\u201D`
- Circled numbers: use unicode `\u2460` `\u2461` etc. or full-width chars
- Always `autoPage: false` on tables to prevent unwanted page breaks
- Table `border` takes `{ pt, color }`, not `line`
- Colors are hex strings **without** `#` prefix
