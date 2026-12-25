/**
 * 人人都是 FDE — Liquid Glass 风格 PPT 生成器（可复现）
 * 用法：bun add pptxgenjs && node build.cjs （在 docs/ppt-build/ 内执行）
 * 产物：docs/人人都是FDE-宣贯.pptx
 * Style B: near-black canvas + frosted glass cards + emerald accent
 * 用法: node build_fde_deck.cjs
 */
const pptxgen = require("pptxgenjs");

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9";
pres.author = "FDE 方法论分享";
pres.company = "";
pres.title = "人人都是 FDE";
pres.subject = "AI 时代的软件交付流程";

/* ---------------- Tokens ---------------- */
const C = {
  canvas: "0E0E11",
  glass: "1B1B1E",
  glassHigh: "2A2A2D",
  text: "E4E1E6",
  textDim: "BCCBB9",
  textMuted: "869585",
  primary: "22C55E",
  glow: "4AE176",
  secondary: "D0BCFF",
  tertiary: "8BCFFF",
  danger: "FFB4AB",
  white: "FFFFFF",
};
const F = { h: "微软雅黑", b: "微软雅黑", m: "Consolas" };
const RAD = { card: 0.08, pill: 0.5, box: 0.04 };

let PAGE = 1; // 封面计为第1页（不调 footer）；footer 每次自增
const SW = 10, SH = 5.625;
const ML = 0.7, MR = 9.3, CW = MR - ML; // 8.6
const BOTTOM = 4.95; // 内容底边

const path = require("node:path");
const fs = require("node:fs");
// 图片以 base64 data URI 传入：pptxgenjs 只在 path 模式下把文件路径写进图片 descr（alt 文本），
// 用 data 可避免成品 PPTX 内部残留本机绝对路径。图片本身仍是嵌入的，离线可打开。
const imgData = (name) => {
  const buf = fs.readFileSync(path.join(__dirname, "images", name + ".png"));
  return "data:image/png;base64," + buf.toString("base64");
};
const IMG = {
  cover: imgData("cover"),
  solo: imgData("solo"),
  pipe: imgData("pipe"),
  gates: imgData("gates"),
  duo: imgData("duo"),
  hour: imgData("hour"),
  end: imgData("end"),
};

/* ---------------- Shape compat ---------------- */
const _s = pres.shapes || pres.ShapeType || {};
const SHAPE = {
  rect: _s.RECTANGLE ?? _s.rect ?? "rect",
  oval: _s.OVAL ?? _s.oval ?? "ellipse",
  rounded: _s.ROUNDED_RECTANGLE ?? _s.roundRect ?? "roundRect",
};
const NO_LINE = (c = C.white) => ({ color: c, transparency: 100, width: 0 });

/* ---------------- Factories ---------------- */
const glassFill = (high = false) => ({ color: high ? C.glassHigh : C.glass, transparency: 12 });
const glassLine = () => ({ color: C.white, transparency: 88, width: 0.75 });
const softShadow = () => ({ type: "outer", blur: 12, offset: 4, angle: 90, color: "000000", opacity: 0.35 });

function addGlow(s, { x, y, w, color = C.primary, transparency = 94, h }) {
  s.addShape(SHAPE.oval, {
    x, y, w, h: h ?? w * 0.6,
    fill: { color, transparency },
    line: NO_LINE(color),
  });
}

function glass(s, { x, y, w, h, high = false, radius = RAD.card, border }) {
  s.addShape(SHAPE.rounded, {
    x, y, w, h, rectRadius: radius,
    fill: glassFill(high),
    line: border ? { color: border, transparency: 55, width: 1 } : glassLine(),
    shadow: softShadow(),
  });
  // 顶部反光细线
  s.addShape(SHAPE.rect, {
    x: x + 0.12, y: y + 0.022, w: Math.max(0.2, w - 0.24), h: 0.012,
    fill: { color: C.white, transparency: 82 },
    line: NO_LINE(),
  });
}

function bg(s, glows = []) {
  s.background = { color: C.canvas };
  glows.forEach((g) => addGlow(s, g));
}

function footer(s, n, label) {
  PAGE++; // 自动页码，插入新页无需重编号
  s.addShape(SHAPE.rect, {
    x: ML, y: 4.99, w: CW, h: 0.007,
    fill: { color: C.white, transparency: 92 }, line: NO_LINE(),
  });
  s.addText(label, {
    x: ML, y: 5.03, w: 6.2, h: 0.2,
    fontFace: F.m, fontSize: 8.5, color: C.textMuted, charSpacing: 1.5, valign: "top",
  });
  s.addText(String(PAGE).padStart(2, "0"), {
    x: MR - 0.6, y: 5.03, w: 0.6, h: 0.2,
    fontFace: F.m, fontSize: 8.5, color: C.textMuted, align: "right", valign: "top",
  });
}

// 页头：kicker + 标题 + 可选副标题
function head(s, { kicker, title, sub, tw }) {
  s.addText(kicker, {
    x: ML, y: 0.40, w: tw ?? 7.2, h: 0.22,
    fontFace: F.m, fontSize: 9.5, color: C.primary, charSpacing: 3, valign: "top",
  });
  s.addText(title, {
    x: ML, y: 0.62, w: tw ?? 8.6, h: 0.46,
    fontFace: F.h, fontSize: 26, bold: true, color: C.text, charSpacing: -0.5, valign: "top",
  });
  if (sub) s.addText(sub, {
    x: ML, y: 1.10, w: tw ?? 8.6, h: 0.30,
    fontFace: F.b, fontSize: 12, color: C.textDim, valign: "top",
  });
}

// 小胶囊标签
function pill(s, { x, y, w, h = 0.26, text, color = C.primary, fill = C.primary, fs = 9 }) {
  s.addShape(SHAPE.rounded, {
    x, y, w, h, rectRadius: RAD.pill,
    fill: { color: fill, transparency: 82 }, line: { color: fill, transparency: 62, width: 0.75 },
  });
  s.addText(text, {
    x, y, w, h,
    fontFace: F.m, fontSize: fs, color, align: "center", valign: "middle", charSpacing: 1,
  });
}

// 编号方块
function numBox(s, { x, y, d = 0.36, text, color = C.primary, fs = 13 }) {
  s.addShape(SHAPE.rounded, {
    x, y, w: d, h: d, rectRadius: 0.22,
    fill: { color, transparency: 84 }, line: { color, transparency: 55, width: 1 },
  });
  s.addText(text, {
    x, y, w: d, h: d, margin: 0,
    fontFace: F.m, fontSize: fs, bold: true, color, align: "center", valign: "middle",
  });
}

/* ================= 1. Cover ================= */
{
  const s = pres.addSlide();
  s.background = { color: C.canvas };
  s.addImage({ data: IMG.cover, x: 0, y: 0, w: SW, h: SH, sizing: { type: "cover", w: SW, h: SH } });

  s.addText("FRONT DEPLOYED ENGINEER", {
    x: 0.85, y: 1.28, w: 5.4, h: 0.24,
    fontFace: F.m, fontSize: 10.5, color: C.primary, charSpacing: 4, valign: "top",
  });
  s.addText("人人都是 FDE", {
    x: 0.82, y: 1.56, w: 6.2, h: 0.92,
    fontFace: F.h, fontSize: 52, bold: true, color: C.white, charSpacing: -1.5, valign: "top",
  });
  s.addText("一个人，交付出整套可验收的软件", {
    x: 0.85, y: 2.50, w: 5.6, h: 0.40,
    fontFace: F.b, fontSize: 19, color: C.textDim, valign: "top",
  });
  s.addShape(SHAPE.rect, {
    x: 0.85, y: 3.02, w: 1.15, h: 0.032,
    fill: { color: C.primary }, line: NO_LINE(),
  });
  s.addText(
    [
      { text: "AI 干重活：写文档、写代码、写测试、跑验收、做复盘。", options: { breakLine: true } },
      { text: "人做三个决定：拍板、走查、验收签字。", options: {} },
    ],
    {
      x: 0.85, y: 3.22, w: 5.2, h: 0.62,
      fontFace: F.b, fontSize: 12, color: C.textMuted, lineSpacing: 18, valign: "top",
    }
  );
  s.addText("方法论分享 · 2026", {
    x: 0.85, y: 4.62, w: 4.0, h: 0.24,
    fontFace: F.m, fontSize: 10, color: C.textMuted, charSpacing: 2, valign: "top",
  });
}

/* ================= 2. TOC ================= */
{
  const s = pres.addSlide();
  bg(s, [
    { x: 7.0, y: -1.9, w: 4.2, color: C.tertiary, transparency: 95 },
    { x: -1.2, y: 2.9, w: 3.0, color: C.primary, transparency: 96 },
  ]);
  head(s, { kicker: "CONTENTS", title: "今天讲七件事" });

  const items = [
    ["01", "为什么是 FDE", "一人交付软件的门槛在下降"],
    ["02", "前置准备", "电脑、工作台、模型、脚手架"],
    ["03", "六个工作习惯", "决定体系，也就决定了结果"],
    ["04", "十二步开发流程", "一步一件事，每步都有出口"],
    ["05", "关卡与人的边界", "谁在什么时候签字"],
    ["06", "工程保障", "测试体系、规格文档、前端风格"],
    ["07", "调研、知识库与文档", "搜索调研、知识沉淀、严谨文档输出"],
  ];
  const startY = 1.40, h = 0.44, gap = 0.062;
  items.forEach((it, i) => {
    const y = startY + i * (h + gap);
    glass(s, { x: ML, y, w: CW, h, high: i === 0 });
    s.addText(it[0], {
      x: ML + 0.22, y: y + 0.07, w: 0.55, h: 0.30,
      fontFace: F.m, fontSize: 15, bold: true, color: C.primary, valign: "middle",
    });
    s.addText(it[1], {
      x: ML + 0.90, y: y + 0.07, w: 3.9, h: 0.30,
      fontFace: F.h, fontSize: 14, bold: true, color: C.text, valign: "middle",
    });
    s.addText(it[2], {
      x: ML + 4.55, y: y + 0.09, w: 3.9, h: 0.26,
      fontFace: F.b, fontSize: 10, color: C.textMuted, align: "right", valign: "middle",
    });
  });
  footer(s, 2, "人人都是 FDE");
}

/* ================= 3. Divider 01 ================= */
function divider(num, title, sub, points, pageNo) {
  const s = pres.addSlide();
  bg(s, [
    { x: 6.0, y: -1.3, w: 5.4, color: C.primary, transparency: 93 },
    { x: -1.0, y: 3.6, w: 2.6, color: C.secondary, transparency: 96 },
  ]);
  s.addText(String(num).padStart(2, "0"), {
    x: 0.55, y: 0.55, w: 4.2, h: 2.6,
    fontFace: F.m, fontSize: 130, bold: true, color: C.primary, transparency: 84, valign: "top",
  });
  s.addText(title, {
    x: 0.85, y: 2.20, w: 7.6, h: 0.68,
    fontFace: F.h, fontSize: 34, bold: true, color: C.text, charSpacing: -0.8, valign: "top",
  });
  s.addText(sub, {
    x: 0.85, y: 2.92, w: 7.6, h: 0.32,
    fontFace: F.b, fontSize: 13, color: C.textDim, valign: "top",
  });
  s.addShape(SHAPE.rect, {
    x: 0.85, y: 3.38, w: 1.5, h: 0.03, fill: { color: C.primary }, line: NO_LINE(),
  });
  if (points) {
    const n = points.length, gap = 0.14;
    const w = (CW - gap * (n - 1)) / n;
    points.forEach((p, i) => {
      const x = ML + i * (w + gap);
      glass(s, { x, y: 3.68, w, h: 0.58 });
      s.addText(p, {
        x: x + 0.16, y: 3.68, w: w - 0.32, h: 0.58,
        fontFace: F.b, fontSize: 11, color: C.textDim, valign: "middle",
      });
    });
  }
  footer(s, pageNo, "人人都是 FDE · " + title);
  return s;
}

divider(1, "为什么是 FDE", "一个称呼，背后是一种新的交付方式", ["不再是一个人的手艺", "而是可以复制的流程", "谁都按图施工"], 3);

/* ================= 4. 什么是 FDE ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 0.2, y: 3.5, w: 3.4, color: C.secondary, transparency: 96 }]);
  head(s, {
    kicker: "01 · 前言",
    title: "一个人，交付出整套软件",
    sub: "FDE 是前沿部署工程师；这份材料要说的是：这件事现在人人可做。",
    tw: 5.9,
  });

  const rows = [
    ["FDE 是什么", "Front Deployed Engineer：驻在企业现场，一头对接业务，一头交付代码，从需求走到上线。"],
    ["为什么现在提", "门槛正在被 AI 拉平——它不再是少数人的手艺，而是一套能拆开讲的流程。"],
    ["这份材料想说", "人人都是 FDE：方法公开，谁都能按图施工，不必依赖天才，也不必赌运气。"],
  ];
  rows.forEach((r, i) => {
    const y = 1.62 + i * 1.06;
    glass(s, { x: ML, y, w: 5.6, h: 0.94 });
    numBox(s, { x: ML + 0.18, y: y + 0.18, d: 0.34, text: String(i + 1), fs: 12 });
    s.addText(r[0], {
      x: ML + 0.66, y: y + 0.12, w: 4.7, h: 0.28,
      fontFace: F.h, fontSize: 14, bold: true, color: C.text, valign: "middle",
    });
    s.addText(r[1], {
      x: ML + 0.66, y: y + 0.40, w: 4.74, h: 0.48,
      fontFace: F.b, fontSize: 10.5, color: C.textDim, lineSpacing: 14, valign: "top",
    });
  });

  s.addImage({ data: IMG.solo, x: 6.55, y: 1.52, w: 2.7, h: 2.7, sizing: { type: "cover", w: 2.7, h: 2.7 } });
  s.addText(
    [
      { text: "抛砖引玉", options: { color: C.primary, fontSize: 9.5, bold: true, breakLine: true } },
      { text: "方法可拆、可改，不追求唯一答案。", options: { color: C.textMuted, fontSize: 9.5 } },
    ],
    {
      x: 6.55, y: 4.30, w: 2.75, h: 0.50,
      fontFace: F.b, lineSpacing: 13, valign: "top", align: "center",
    }
  );
  footer(s, 4, "01 · 前言");
}

/* ================= 5. Divider 02 ================= */
divider(2, "前置准备", "先把工装穿上，再谈干活", ["硬件与网络", "工作台与模型", "脚手架与技能"], 5);

/* ================= 6. 前置准备清单 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: -1.0, y: -1.5, w: 4.4, color: C.primary, transparency: 95 }]);
  head(s, {
    kicker: "02 · 前置准备",
    title: "开工前，这些得有",
    sub: "打星号的是可选件：没有也能开工，只是打字会慢一点。",
  });

  const items = [
    ["必需", "电脑", "Windows / Linux / macOS 都行，能开浏览器。"],
    ["必需", "网络", "稳定联网，模型和工作台都在线上。"],
    ["必需", "AI 工作台", "有条件用 Antigravity（AGY），没有就用 DeepSeek Harness（DSH）兜底。"],
    ["必需", "模型", "有条件自建本地模型；没条件用 Command Code 加少量顶级模型订阅。"],
    ["必需", "协作流程", "人和 AI 各做哪几步，开工前先定下来。"],
    ["必需", "常备工具", "沉淀自己的脚手架：前端一致性、后端、发布、联调、安全越用越稳。"],
    ["必需", "技能框架", "一个技能做触发点，把需求描述变成可执行的任务 SOP。"],
    ["可选", "输入法", "设快捷键录音，比如按住 Ctrl 说话，打字慢的人效率翻倍。"],
  ];
  const gap = 0.16;
  const cw = (CW - gap * 3) / 4;
  const ch = 1.58;
  items.forEach((it, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = ML + col * (cw + gap);
    const y = 1.62 + row * (ch + 0.15);
    const optional = it[0] === "可选";
    const col2 = optional ? C.tertiary : C.primary;
    glass(s, { x, y, w: cw, h: ch });
    pill(s, { x: x + 0.18, y: y + 0.17, w: 0.52, h: 0.22, text: it[0], color: col2, fill: col2, fs: 8 });
    s.addText(it[1], {
      x: x + 0.18, y: y + 0.44, w: cw - 0.36, h: 0.30,
      fontFace: F.h, fontSize: 14, bold: true, color: C.text, valign: "middle",
    });
    s.addText(it[2], {
      x: x + 0.18, y: y + 0.76, w: cw - 0.36, h: 0.74,
      fontFace: F.b, fontSize: 9.5, color: C.textDim, lineSpacing: 13, valign: "top",
    });
  });
  footer(s, 6, "02 · 前置准备");
}

/* ================= 7. Divider 03 ================= */
divider(3, "六个工作习惯", "好习惯决定体系，体系决定结果", ["归档 · 选模型 · 清理", "借鉴 · 认术语 · 省钱", "AI 时代必须换习惯"], 7);

/* ================= 8. 六个习惯 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 7.4, y: 2.4, w: 4.0, color: C.primary, transparency: 96 }]);
  head(s, {
    kicker: "03 · 工作习惯",
    title: "先把习惯换掉，再谈效率",
    sub: "重要的事情说三遍：好习惯决定体系，体系决定结果。",
  });

  const habits = [
    ["归档清晰", "一个项目一个工作空间，一个会话只聊一个专题。"],
    ["用对模型", "谁擅长用谁，不迷信单一模型。"],
    ["及时清理", "上下文一多就压缩，或者干脆开一个新会话。"],
    ["万物借鉴", "博采众长，别只做加法，该精简就精简。"],
    ["熟悉术语", "口径、门控、落盘，认一次就不再被吓住。"],
    ["能省则省", "比渠道、比套餐、比缓存命中，把省钱变默认。"],
  ];
  const gap = 0.16;
  const cw = (CW - gap * 2) / 3;
  const ch = 1.60;
  habits.forEach((h, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = ML + col * (cw + gap);
    const y = 1.62 + row * (ch + 0.13);
    glass(s, { x, y, w: cw, h: ch });
    s.addText(String(i + 1).padStart(2, "0"), {
      x: x + 0.22, y: y + 0.18, w: 0.7, h: 0.26,
      fontFace: F.m, fontSize: 13, bold: true, color: C.primary, charSpacing: 1.5, valign: "middle",
    });
    s.addText(h[0], {
      x: x + 0.22, y: y + 0.48, w: cw - 0.44, h: 0.34,
      fontFace: F.h, fontSize: 16, bold: true, color: C.text, valign: "middle",
    });
    s.addText(h[1], {
      x: x + 0.22, y: y + 0.86, w: cw - 0.40, h: 0.60,
      fontFace: F.b, fontSize: 10.5, color: C.textDim, lineSpacing: 14, valign: "top",
    });
  });
  footer(s, 8, "03 · 工作习惯");
}

/* ================= 9. 习惯① 归档清晰 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 7.6, y: -1.6, w: 4.2, color: C.tertiary, transparency: 96 }]);
  head(s, {
    kicker: "习惯 01 · 归档清晰",
    title: "一个工作空间，就是一个项目",
    sub: "空间里可以开很多次会话，每次会话只负责一个专题，互不污染。",
    tw: 6.0,
  });

  // 左：结构图
  const px = ML, pw = 4.25;
  glass(s, { x: px, y: 1.62, w: pw, h: 0.62, high: true, border: C.primary });
  s.addText("1 个项目 ＝ 1 个工作空间", {
    x: px + 0.18, y: 1.62, w: pw - 0.36, h: 0.62,
    fontFace: F.h, fontSize: 13, bold: true, color: C.text, valign: "middle",
  });
  s.addShape(SHAPE.rect, {
    x: px + pw / 2 - 0.01, y: 2.24, w: 0.02, h: 0.22,
    fill: { color: C.primary, transparency: 40 }, line: NO_LINE(),
  });
  const sess = [["会话 A", "研究 XX"], ["会话 B", "装环境"], ["会话 C", "需求扩展"]];
  const gw = (pw - 0.2 * 2) / 3;
  sess.forEach((t, i) => {
    const x = px + i * (gw + 0.2);
    glass(s, { x, y: 2.46, w: gw, h: 0.72 });
    s.addText(t[0], {
      x: x + 0.08, y: 2.56, w: gw - 0.16, h: 0.22, margin: 0,
      fontFace: F.m, fontSize: 8.5, color: C.primary, align: "center", charSpacing: 1,
    });
    s.addText(t[1], {
      x: x + 0.08, y: 2.78, w: gw - 0.16, h: 0.28, margin: 0,
      fontFace: F.b, fontSize: 10.5, color: C.text, align: "center", valign: "middle",
    });
  });
  glass(s, { x: px, y: 3.36, w: pw, h: 1.5 });
  s.addText(
    [
      { text: "为什么这样分", options: { fontSize: 11, bold: true, color: C.primary, breakLine: true } },
      { text: "会话越长，上下文越容易过大、越碎片化。\n把话题切开，AI 才抓得住重点；同一个专题里来回改，也不会互相污染。", options: { fontSize: 10.5, color: C.textDim } },
    ],
    {
      x: px + 0.2, y: 3.48, w: pw - 0.4, h: 1.26,
      fontFace: F.b, lineSpacing: 15, valign: "top",
    }
  );

  // 右：三条用法
  const rx = 5.45, rw = MR - rx;
  const rules = [
    ["先立原点", "新开一个空间，给它一个任务：研究 XX、下载安装、部署环境。"],
    ["再谈扩展", "在同一空间开新对话，提基于这个原点的改造与应用需求。"],
    ["换个项目就换空间", "硬盘路径一换，历史与上下文自然隔离，不会串味。"],
  ];
  rules.forEach((r, i) => {
    const y = 1.62 + i * 1.13;
    glass(s, { x: rx, y, w: rw, h: 1.0 });
    numBox(s, { x: rx + 0.16, y: y + 0.17, d: 0.32, text: String(i + 1), fs: 11 });
    s.addText(r[0], {
      x: rx + 0.60, y: y + 0.13, w: rw - 0.76, h: 0.28,
      fontFace: F.h, fontSize: 12.5, bold: true, color: C.text, valign: "middle",
    });
    s.addText(r[1], {
      x: rx + 0.60, y: y + 0.42, w: rw - 0.74, h: 0.50,
      fontFace: F.b, fontSize: 10, color: C.textDim, lineSpacing: 13.5, valign: "top",
    });
  });
  footer(s, 9, "03 · 工作习惯");
}

/* ================= 10. 习惯② 用对模型 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: -1.2, y: 2.6, w: 3.6, color: C.secondary, transparency: 96 }]);
  head(s, {
    kicker: "习惯 02 · 用对模型",
    title: "谁擅长，就让它干那一件",
    sub: "同一个模型打不了全场，同一份活也别指望同一个模型一直最好。",
  });

  const scenes = ["方案设计", "审阅复核", "编码实现", "执行脚本", "自动化测试", "发散协作"];
  const gap = 0.13;
  const w = (CW - gap * 5) / 6;
  scenes.forEach((t, i) => {
    const x = ML + i * (w + gap);
    glass(s, { x, y: 1.62, w, h: 0.86 });
    s.addText(t, {
      x, y: 1.62, w, h: 0.86,
      fontFace: F.b, fontSize: 11, color: C.textDim, align: "center", valign: "middle", lineSpacing: 14,
    });
  });

  glass(s, { x: ML, y: 2.66, w: CW, h: 0.78, high: true });
  s.addText(
    [
      { text: "一句话：", options: { color: C.primary, bold: true, fontSize: 13 } },
      { text: "不同场景换不同模型，哪套组合好用只能自己试、自己总结。", options: { color: C.text, fontSize: 13 } },
    ],
    { x: ML + 0.24, y: 2.66, w: CW - 0.48, h: 0.78, fontFace: F.b, valign: "middle" }
  );

  const notes = [
    ["持续探索", "各模型的长处在变，别拿半年前的经验当结论。"],
    ["成本也要算", "渠道、套餐、缓存命中，三处都能把单价压下来。"],
  ];
  const nw = (CW - 0.18) / 2;
  notes.forEach((n, i) => {
    const x = ML + i * (nw + 0.18);
    glass(s, { x, y: 3.72, w: nw, h: 1.05 });
    s.addText(n[0], {
      x: x + 0.22, y: 3.84, w: nw - 0.44, h: 0.28,
      fontFace: F.h, fontSize: 12.5, bold: true, color: C.text, valign: "middle",
    });
    s.addText(n[1], {
      x: x + 0.22, y: 4.14, w: nw - 0.42, h: 0.50,
      fontFace: F.b, fontSize: 10.5, color: C.textDim, lineSpacing: 14, valign: "top",
    });
  });
  footer(s, 10, "03 · 工作习惯");
}

/* ================= 11. 习惯③④⑤⑥ ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 2.4, y: -1.8, w: 6.0, color: C.primary, transparency: 96 }]);
  head(s, {
    kicker: "习惯 03 — 06",
    title: "另外四件小事，长期看最值钱",
    sub: "它们不提高单次速度，但决定一个月后你还想不想用这套办法。",
  });

  const cards = [
    ["03", "及时清理", "一个问题聊长了就压缩，或换新会话；不同复杂度用不同档位。", C.primary],
    ["04", "万物借鉴", "让 AI 持续借鉴优化，但别一味做加法：该精简精简，该对齐对齐。", C.tertiary],
    ["05", "熟悉术语", "口径、门控、落盘……像学单词，认一次以后审 AI 的方案就不犯难。", C.secondary],
    ["06", "能省则省", "对比性价比高的渠道与套餐，再靠缓存命中把「自动节省」沉淀下来。", C.glow],
  ];
  const gap = 0.2;
  const cw = (CW - gap) / 2;
  const ch = 1.55;
  cards.forEach((c2, i) => {
    const x = ML + (i % 2) * (cw + gap);
    const y = 1.62 + Math.floor(i / 2) * (ch + 0.15);
    glass(s, { x, y, w: cw, h: ch });
    s.addText(c2[0], {
      x: x + 0.22, y: y + 0.18, w: 0.6, h: 0.26,
      fontFace: F.m, fontSize: 12, bold: true, color: c2[3], charSpacing: 1.5, valign: "middle",
    });
    s.addText(c2[1], {
      x: x + 0.80, y: y + 0.16, w: cw - 1.0, h: 0.30,
      fontFace: F.h, fontSize: 15, bold: true, color: C.text, valign: "middle",
    });
    s.addText(c2[2], {
      x: x + 0.22, y: y + 0.56, w: cw - 0.44, h: 0.86,
      fontFace: F.b, fontSize: 10.5, color: C.textDim, lineSpacing: 15, valign: "top",
    });
  });
  footer(s, 11, "03 · 工作习惯");
}

/* ================= 12. 时间花在哪 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 7.8, y: -1.6, w: 3.8, color: C.primary, transparency: 95 }]);
  head(s, {
    kicker: "习惯的核心 · 时间账",
    title: "时间真正的去处",
    sub: "方案对不上、验证找问题，这两头最花时间；中间的编码反而最快。",
    tw: 5.8,
  });

  const bands = [
    ["头", "需求对齐 + 规格设计", "最值得投入：返工成本在这里最低。", C.primary],
    ["中", "AI 编码 + 自测", "最轻松也最快的一段。", C.tertiary],
    ["尾", "人工验证 + 修复兜底", "漫长且难以避免，只能靠前面少挖坑。", C.danger],
  ];
  bands.forEach((b, i) => {
    const y = 1.62 + i * 0.99;
    glass(s, { x: ML, y, w: 5.5, h: 0.86 });
    s.addText(b[0], {
      x: ML + 0.16, y: y + 0.10, w: 0.42, h: 0.66,
      fontFace: F.h, fontSize: 22, bold: true, color: b[3], align: "center", valign: "middle",
    });
    s.addText(b[1], {
      x: ML + 0.66, y: y + 0.12, w: 4.6, h: 0.26,
      fontFace: F.h, fontSize: 12, bold: true, color: C.text, valign: "middle",
    });
    s.addText(b[2], {
      x: ML + 0.66, y: y + 0.40, w: 4.62, h: 0.34,
      fontFace: F.b, fontSize: 10, color: C.textDim, lineSpacing: 13, valign: "top",
    });
  });

  glass(s, { x: ML, y: 4.62, w: 5.5, h: 0.32 });
  s.addText("所以：早对齐，比晚补救便宜得多。", {
    x: ML + 0.16, y: 4.62, w: 5.2, h: 0.32,
    fontFace: F.b, fontSize: 11, bold: true, color: C.primary, valign: "middle",
  });

  s.addImage({ data: IMG.hour, x: 6.55, y: 1.55, w: 2.6, h: 2.6, sizing: { type: "cover", w: 2.6, h: 2.6 } });
  s.addText("头尾重、中间轻", {
    x: 6.55, y: 4.22, w: 2.6, h: 0.24,
    fontFace: F.m, fontSize: 9.5, color: C.textMuted, align: "center", charSpacing: 2,
  });
  footer(s, 12, "03 · 工作习惯");
}

/* ================= 13. Divider 04 (with pipeline image) ================= */
{
  const s = pres.addSlide();
  s.background = { color: C.canvas };
  s.addImage({ data: IMG.pipe, x: 0, y: 0, w: SW, h: SH, sizing: { type: "cover", w: SW, h: SH } });


  s.addText("04", {
    x: 0.55, y: 0.42, w: 3.6, h: 2.0,
    fontFace: F.m, fontSize: 120, bold: true, color: C.primary, transparency: 80, valign: "top",
  });
  s.addText("十二步开发流程", {
    x: 0.85, y: 1.95, w: 7.8, h: 0.70,
    fontFace: F.h, fontSize: 34, bold: true, color: C.white, charSpacing: -0.8, valign: "top",
  });
  s.addText("四段、十二步：一步只做一件事，做完什么样写在「出口」里。", {
    x: 0.85, y: 2.68, w: 7.6, h: 0.32,
    fontFace: F.b, fontSize: 13, color: C.textDim, valign: "top",
  });
  s.addShape(SHAPE.rect, {
    x: 0.85, y: 3.14, w: 1.5, h: 0.03, fill: { color: C.primary }, line: NO_LINE(),
  });
  s.addText("没到出口，就不进下一步。", {
    x: 0.85, y: 3.34, w: 6.0, h: 0.30,
    fontFace: F.h, fontSize: 15, bold: true, color: C.glow, valign: "top",
  });
  footer(s, 13, "04 · 十二步开发流程");
}

/* ================= 14. 全景 12 步 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: -1.4, y: -1.6, w: 5.0, color: C.primary, transparency: 96 }]);
  head(s, {
    kicker: "04 · 全景",
    title: "四段 12 步，一步一件事",
    sub: "绿色＝AI 主执行、人抽查；紫色＝必须由人决定，AI 只准备材料。",
  });

  const segs = [
    { name: "需求对齐", range: "1 – 6", steps: [["1", "理解", 0], ["2", "提案", 0], ["3", "需求采集表", 1], ["4", "产品需求书", 1], ["5", "原型", 1], ["6", "全局约定", 1]] },
    { name: "计划分工", range: "7", steps: [["7", "切任务", 1]], note: "拆票、排批次、标依赖" },
    { name: "逐任务实现", range: "8 – 10", steps: [["8", "规格约定层", 1], ["9", "搭骨架", 0], ["10", "逐任务实现", 1]], note: "一个实现者只领一张票" },
    { name: "验收交付", range: "11 – 12", steps: [["11", "验收", 1], ["12", "交付", 1]], note: "复核、从零启动、签字" },
  ];
  const gap = 0.15;
  const cw = (CW - gap * 3) / 4;
  segs.forEach((seg, i) => {
    const x = ML + i * (cw + gap);
    s.addShape(SHAPE.rounded, {
      x, y: 1.60, w: cw, h: 0.40, rectRadius: RAD.pill,
      fill: { color: C.glassHigh, transparency: 10 }, line: glassLine(),
    });
    s.addText(
      [
        { text: seg.name, options: { fontSize: 11.5, bold: true, color: C.text } },
        { text: "  " + seg.range, options: { fontSize: 9, color: C.textMuted } },
      ],
      { x: x + 0.14, y: 1.60, w: cw - 0.28, h: 0.40, fontFace: F.b, valign: "middle" }
    );

    seg.steps.forEach((st, j) => {
      const y = 2.10 + j * 0.387;
      glass(s, { x, y, w: cw, h: 0.32, radius: RAD.box });
      const dot = st[2] ? C.secondary : C.primary;
      s.addShape(SHAPE.oval, {
        x: x + 0.12, y: y + 0.075, w: 0.17, h: 0.17,
        fill: { color: dot, transparency: 15 }, line: NO_LINE(dot),
      });
      s.addText(st[0], {
        x: x + 0.28, y, w: 0.30, h: 0.32, margin: 0,
        fontFace: F.m, fontSize: 8.5, color: dot, align: "center", valign: "middle",
      });
      s.addText(st[1], {
        x: x + 0.60, y, w: cw - 0.70, h: 0.32, margin: 0,
        fontFace: F.b, fontSize: 10.5, color: C.text, valign: "middle",
      });
    });

    if (seg.note) {
      s.addText(seg.note, {
        x, y: 2.10 + seg.steps.length * 0.387 + 0.04, w: cw, h: 0.5,
        fontFace: F.b, fontSize: 9, color: C.textMuted, lineSpacing: 12, valign: "top",
      });
    }
  });

  glass(s, { x: ML, y: 4.56, w: CW, h: 0.38 });
  s.addText(
    [
      { text: "出口规则  ", options: { color: C.primary, bold: true, fontSize: 10.5 } },
      { text: "每一步都写清「算做完的标志」。没到出口不进下一步——这是整条流程唯一的刹车。", options: { color: C.textDim, fontSize: 10.5 } },
    ],
    { x: ML + 0.22, y: 4.56, w: CW - 0.44, h: 0.38, fontFace: F.b, valign: "middle" }
  );
  footer(s, 14, "04 · 十二步开发流程");
}

/* ================= 15. 第一步段 1–3 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 7.2, y: 2.8, w: 4.0, color: C.secondary, transparency: 96 }]);
  head(s, {
    kicker: "04 · 第一段 · 需求对齐（1–6）",
    title: "先做对的事，再谈做得好",
    sub: "返工成本在这一段最低，所以人在这里投入最多。",
  });

  const rows = [
    ["1", "理解卡", "把一句话需求拆成目标、范围、涉及端、关键疑问；每条疑问都带一个推荐答案，人答「是」就过，不同意才打字。", "理解卡已出，人点确认", "人审"],
    ["2", "提案卡", "给技术方向：技术栈、模块草图、核心链路、风险与缓解，附按人工产能换算的报价参考。", "提案已审，方向锁定", "人审"],
    ["3", "需求采集表", "把口头需求变成可核对的事实：角色、流程、状态、页面、字段、接口、验收标准。没说清的写待确认，AI 推断只进建议列。", "关键页审定 + 脚本核验通过", "人审"],
  ];
  rows.forEach((r, i) => {
    const y = 1.62 + i * 1.15;
    glass(s, { x: ML, y, w: CW, h: 1.02 });
    numBox(s, { x: ML + 0.20, y: y + 0.20, d: 0.40, text: r[0], fs: 14 });
    s.addText(r[1], {
      x: ML + 0.76, y: y + 0.12, w: 1.55, h: 0.34,
      fontFace: F.h, fontSize: 14, bold: true, color: C.text, valign: "middle",
    });
    s.addText(r[2], {
      x: ML + 2.42, y: y + 0.12, w: 6.05, h: 0.52,
      fontFace: F.b, fontSize: 10, color: C.textDim, lineSpacing: 13.5, valign: "top",
    });
    s.addText(
      [
        { text: "出口  ", options: { color: C.primary, bold: true, fontSize: 9 } },
        { text: r[3], options: { color: C.text, fontSize: 10 } },
      ],
      { x: ML + 2.42, y: y + 0.68, w: 6.1, h: 0.26, fontFace: F.b, valign: "middle" }
    );
  });
  footer(s, 15, "04 · 十二步开发流程");
}

/* ================= 16. 第一步段 4–6 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: -1.2, y: 2.4, w: 3.6, color: C.tertiary, transparency: 96 }]);
  head(s, {
    kicker: "04 · 第一段 · 需求对齐（1–6）",
    title: "留下可追溯的纸面，才敢往下走",
    sub: "采集表每张表，在需求书里只能有一个主落点，由脚本求差集核对。",
  });
  const rows = [
    ["4", "产品需求书", "后面所有环节的唯一验收依据；按业务逻辑组织，不是采集表的转写。冲突时以采集表审定版为准。", "需求书审定，编号对齐"],
    ["5", "原型", "生成网页原型，每页标编号与来源，用来让人快速看懂并提修改；不作为验收标准，也不发明字段。", "页面与需求书一致，人确认"],
    ["6", "全局约定", "数据、接口、权限、术语四份约定一次定死，跨模块打架的根源都在这里。", "四份都标「已定稿」并签字"],
  ];
  rows.forEach((r, i) => {
    const y = 1.62 + i * 1.15;
    glass(s, { x: ML, y, w: CW, h: 1.02 });
    numBox(s, { x: ML + 0.20, y: y + 0.20, d: 0.40, text: r[0], fs: 14 });
    s.addText(r[1], {
      x: ML + 0.76, y: y + 0.12, w: 1.75, h: 0.34,
      fontFace: F.h, fontSize: 14, bold: true, color: C.text, valign: "middle",
    });
    s.addText(r[2], {
      x: ML + 2.62, y: y + 0.12, w: 5.85, h: 0.52,
      fontFace: F.b, fontSize: 10, color: C.textDim, lineSpacing: 13.5, valign: "top",
    });
    s.addText(
      [
        { text: "出口  ", options: { color: C.primary, bold: true, fontSize: 9 } },
        { text: r[3], options: { color: C.text, fontSize: 10 } },
      ],
      { x: ML + 2.62, y: y + 0.68, w: 5.9, h: 0.26, fontFace: F.b, valign: "middle" }
    );
  });
  footer(s, 16, "04 · 十二步开发流程");
}

/* ================= 17. 全局约定四份 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 2.6, y: -1.9, w: 5.6, color: C.primary, transparency: 96 }]);
  head(s, {
    kicker: "04 · 第 6 步 展开",
    title: "四份约定，必须一次定死",
    sub: "没定稿不许切任务——否则切出来的任务随时作废。",
  });
  const cards = [
    ["数据模型", "实体落到哪张表、逐列类型与约束、唯一键外键、索引、迁移计划。", "两人各造各表，字段名与类型必然对不上。"],
    ["接口总览", "接口 × 权限 × 请求/响应结构 × 归属模块、错误语义。", "同一能力被两处实现，或错误码各写一套。"],
    ["术语对照", "易混业务词，以及编号家族：谁产生、在哪消费。", "同一个词在不同模块指不同东西。"],
    ["端 × 角色 × 菜单", "每端每角色应见的菜单、应被拦的入口、职责链第一个动作。", "权限不分端，门户角色能打开管理端台账。"],
  ];
  const gap = 0.18;
  const cw = (CW - gap) / 2;
  const ch = 1.50;
  cards.forEach((c2, i) => {
    const x = ML + (i % 2) * (cw + gap);
    const y = 1.62 + Math.floor(i / 2) * (ch + 0.16);
    glass(s, { x, y, w: cw, h: ch });
    s.addText(String(i + 1).padStart(2, "0"), {
      x: x + 0.22, y: y + 0.16, w: 0.5, h: 0.24,
      fontFace: F.m, fontSize: 10, bold: true, color: C.primary, charSpacing: 1.5, valign: "middle",
    });
    s.addText(c2[0], {
      x: x + 0.72, y: y + 0.13, w: cw - 0.95, h: 0.30,
      fontFace: F.h, fontSize: 14, bold: true, color: C.text, valign: "middle",
    });
    s.addText(c2[1], {
      x: x + 0.22, y: y + 0.48, w: cw - 0.44, h: 0.46,
      fontFace: F.b, fontSize: 10, color: C.textDim, lineSpacing: 13.5, valign: "top",
    });
    s.addText(
      [
        { text: "不定会怎样  ", options: { color: C.danger, bold: true, fontSize: 9 } },
        { text: c2[2], options: { color: C.textMuted, fontSize: 9.5 } },
      ],
      { x: x + 0.22, y: y + 0.98, w: cw - 0.44, h: 0.42, fontFace: F.b, lineSpacing: 12.5, valign: "top" }
    );
  });
  footer(s, 17, "04 · 十二步开发流程");
}

/* ================= 18. 第 7 步 切任务 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 7.4, y: -1.4, w: 4.0, color: C.secondary, transparency: 96 }]);
  head(s, {
    kicker: "04 · 第二段 · 计划分工（第 7 步）",
    title: "怎么切任务：三条同时满足",
    sub: "切任务只看需求书与全局约定，分工先行，这一步不做实现设计。",
    tw: 6.2,
  });

  const judge = [
    ["竖切", "一张票做完，能当着人从头到尾演示一遍。一票一条演示路径。"],
    ["一次装得下", "单张票改动不超过 6 个文件；塞三个以上业务模块，宁可多开几张票。"],
    ["依赖真实", "确实要等另一张票的东西，不是硬凑出来的依赖。"],
  ];
  const lw = 5.15;
  judge.forEach((j, i) => {
    const y = 1.62 + i * 1.13;
    glass(s, { x: ML, y, w: lw, h: 1.0 });
    numBox(s, { x: ML + 0.18, y: y + 0.20, d: 0.36, text: String(i + 1), fs: 12 });
    s.addText(j[0], {
      x: ML + 0.66, y: y + 0.13, w: lw - 0.86, h: 0.30,
      fontFace: F.h, fontSize: 14, bold: true, color: C.text, valign: "middle",
    });
    s.addText(j[1], {
      x: ML + 0.66, y: y + 0.44, w: lw - 0.84, h: 0.46,
      fontFace: F.b, fontSize: 10, color: C.textDim, lineSpacing: 13.5, valign: "top",
    });
  });

  const rx = 6.05, rw = MR - rx;
  glass(s, { x: rx, y: 1.62, w: rw, h: 1.52 });
  s.addText("批次与派发", {
    x: rx + 0.20, y: 1.74, w: rw - 0.4, h: 0.28,
    fontFace: F.h, fontSize: 12.5, bold: true, color: C.primary, valign: "middle",
  });
  s.addText("第 0 批是底座：账号、状态、编号、共享组件；之后按业务域分批。", {
    x: rx + 0.20, y: 2.04, w: rw - 0.40, h: 0.46,
    fontFace: F.b, fontSize: 9.5, color: C.textDim, lineSpacing: 13, valign: "top",
  });
  s.addText(
    [
      { text: "每张票写清四件事  ", options: { color: C.text, bold: true, fontSize: 9 } },
      { text: "阻塞、串并、授权范围、验收标准。", options: { color: C.textMuted, fontSize: 9 } },
    ],
    { x: rx + 0.20, y: 2.56, w: rw - 0.38, h: 0.50, fontFace: F.b, lineSpacing: 12.5, valign: "top" }
  );

  glass(s, { x: rx, y: 3.28, w: rw, h: 1.64 });
  s.addText("大范围改动，按三段排", {
    x: rx + 0.20, y: 3.40, w: rw - 0.4, h: 0.28,
    fontFace: F.h, fontSize: 12.5, bold: true, color: C.tertiary, valign: "middle",
  });
  s.addText(
    [
      { text: "① 先加新形态（新旧并存）\n② 分批迁移调用点\n③ 最后删旧形态，单独一张票承诺全绿", options: { fontSize: 9.5, color: C.textDim } },
    ],
    { x: rx + 0.20, y: 3.72, w: rw - 0.38, h: 0.98, fontFace: F.b, lineSpacing: 15, valign: "top" }
  );
  footer(s, 18, "04 · 十二步开发流程");
}

/* ================= 19. 第 8–10 步 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: -1.0, y: -1.4, w: 4.2, color: C.primary, transparency: 96 }]);
  head(s, {
    kicker: "04 · 第三段 · 逐任务实现（8–10）",
    title: "AI 干活最重的一段",
    sub: "人的介入被压缩到两个短动作：批准批次、走查界面。",
  });
  const rows = [
    ["8", "规格约定层", "本批模块规格里「对外约定」的部分先定稿：模块边界、接口签名、表归属。", "约定层定稿确认"],
    ["9", "搭骨架", "用脚手架生成项目，不自建；拿不到坐标就停下来问。空项目检查全绿才继续。", "空项目检查通过"],
    ["10", "逐任务实现", "一个实现者只领一张票：读票、读规格约定层、读依赖票的交付说明，再细化内部实现、写代码、自测、回写规格。", "验收标准逐条有证据"],
  ];
  rows.forEach((r, i) => {
    const y = 1.62 + i * 1.15;
    glass(s, { x: ML, y, w: CW, h: 1.02 });
    numBox(s, { x: ML + 0.20, y: y + 0.20, d: 0.40, text: r[0], fs: 14 });
    s.addText(r[1], {
      x: ML + 0.76, y: y + 0.12, w: 1.95, h: 0.34,
      fontFace: F.h, fontSize: 14, bold: true, color: C.text, valign: "middle",
    });
    s.addText(r[2], {
      x: ML + 2.80, y: y + 0.12, w: 5.65, h: 0.52,
      fontFace: F.b, fontSize: 10, color: C.textDim, lineSpacing: 13.5, valign: "top",
    });
    s.addText(
      [
        { text: "出口  ", options: { color: C.primary, bold: true, fontSize: 9 } },
        { text: r[3], options: { color: C.text, fontSize: 10 } },
      ],
      { x: ML + 2.80, y: y + 0.68, w: 5.7, h: 0.26, fontFace: F.b, valign: "middle" }
    );
  });
  footer(s, 19, "04 · 十二步开发流程");
}

/* ================= 20. 规格书两层 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 3.0, y: 3.2, w: 4.6, color: C.tertiary, transparency: 96 }]);
  head(s, {
    kicker: "04 · 第 10 步 展开",
    title: "规格书分两层，两个时机",
    sub: "坐在需求书后面想不全实现细节；但有两样东西不能往后挪。",
  });

  const cols = [
    ["对外约定", "派发前定稿", C.primary, "模块边界、对外接口签名、表归属、验收标准、四种页面状态的意图、复杂模块的关键设计决策。", "人审 + 定稿"],
    ["内部实现", "领任务时细化", C.tertiary, "内部规则细化、页面状态文案与跳转、组件拆分、自测中发现的边界。", "实现者写，随自测收敛"],
  ];
  const gap = 0.2;
  const cw = (CW - gap) / 2;
  cols.forEach((c2, i) => {
    const x = ML + i * (cw + gap);
    glass(s, { x, y: 1.62, w: cw, h: 2.05 });
    s.addText(c2[0], {
      x: x + 0.24, y: 1.76, w: cw - 0.48, h: 0.32,
      fontFace: F.h, fontSize: 16, bold: true, color: c2[2], valign: "middle",
    });
    s.addText(c2[1], {
      x: x + 0.24, y: 2.10, w: cw - 0.48, h: 0.26,
      fontFace: F.m, fontSize: 9, color: C.textMuted, charSpacing: 1.5, valign: "middle",
    });
    s.addText(c2[3], {
      x: x + 0.24, y: 2.42, w: cw - 0.46, h: 0.86,
      fontFace: F.b, fontSize: 10.5, color: C.textDim, lineSpacing: 14.5, valign: "top",
    });
    s.addText(
      [
        { text: "谁定  ", options: { color: C.textMuted, fontSize: 9 } },
        { text: c2[4], options: { color: C.text, fontSize: 9.5, bold: true } },
      ],
      { x: x + 0.24, y: 3.26, w: cw - 0.46, h: 0.28, fontFace: F.b, valign: "middle" }
    );
  });

  glass(s, { x: ML, y: 3.82, w: CW, h: 0.50 });
  s.addText(
    [
      { text: "为什么这样分  ", options: { color: C.primary, bold: true, fontSize: 10 } },
      { text: "库的真实行为、边界条件、并发下的状态，只有碰到代码才知道。", options: { color: C.textDim, fontSize: 10 } },
    ],
    { x: ML + 0.22, y: 3.82, w: CW - 0.44, h: 0.50, fontFace: F.b, valign: "middle" }
  );
  glass(s, { x: ML, y: 4.42, w: CW, h: 0.50, high: true });
  s.addText(
    [
      { text: "但不能后挪的两条  ", options: { color: C.danger, bold: true, fontSize: 10 } },
      { text: "跨模块约定（实现者只能消费）、验收标准（必须来自人审过的需求书）。", options: { color: C.textDim, fontSize: 10 } },
    ],
    { x: ML + 0.22, y: 4.42, w: CW - 0.44, h: 0.50, fontFace: F.b, valign: "middle" }
  );
  footer(s, 20, "04 · 十二步开发流程");
}

/* ================= 21. 硬约束 + 自测 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 6.6, y: -1.6, w: 4.4, color: C.danger, transparency: 97 }]);
  head(s, {
    kicker: "04 · 第 10 步 展开",
    title: "实现者的四条硬约束，和自测的规矩",
    sub: "这些是「票收口」时的判据：证据不够，这张票就判不过。",
    tw: 8.0,
  });

  const gap = 0.2;
  const cw = (CW - gap) / 2;

  // 左：硬约束
  glass(s, { x: ML, y: 1.62, w: cw, h: 3.22 });
  s.addText("不许做的事", {
    x: ML + 0.24, y: 1.74, w: cw - 0.48, h: 0.30,
    fontFace: F.h, fontSize: 14, bold: true, color: C.danger, valign: "middle",
  });
  const donts = [
    "不许越出授权范围：改到范围外、动公共接口、改动超限，都停下报告。",
    "不许手写证据：证据只能由脚本产出，AI 只读。",
    "不许自己宣布完成：完成由证据推导，不由 AI 声明。",
    "不许改业务语义：只能按规格实现，偏差回写规格。",
  ];
  donts.forEach((t, i) => {
    const y = 2.14 + i * 0.66;
    s.addShape(SHAPE.oval, {
      x: ML + 0.26, y: y + 0.07, w: 0.10, h: 0.10,
      fill: { color: C.danger, transparency: 30 }, line: NO_LINE(),
    });
    s.addText(t, {
      x: ML + 0.46, y, w: cw - 0.72, h: 0.60,
      fontFace: F.b, fontSize: 9.5, color: C.textDim, lineSpacing: 13, valign: "top",
    });
  });

  // 右：自测
  const rx = ML + cw + gap;
  glass(s, { x: rx, y: 1.62, w: cw, h: 3.22 });
  s.addText("自测怎么算合格", {
    x: rx + 0.24, y: 1.74, w: cw - 0.48, h: 0.30,
    fontFace: F.h, fontSize: 14, bold: true, color: C.primary, valign: "middle",
  });
  const dos = [
    ["每条断言落在接口或库上", "不验界面，每票至少一条数值或状态断言。"],
    ["金额按分比较", "期望值来自独立算例，不许用被测函数自己算。"],
    ["守恒断言优先", "汇总 ＝ 明细之和，这类断言最便宜也最有效。"],
    ["覆盖时间与边界", "同月、跨月、跨年、金额边界各来一次。"],
  ];
  dos.forEach((d, i) => {
    const y = 2.14 + i * 0.66;
    s.addText(d[0], {
      x: rx + 0.26, y, w: cw - 0.50, h: 0.24,
      fontFace: F.b, fontSize: 10.5, bold: true, color: C.text, valign: "middle",
    });
    s.addText(d[1], {
      x: rx + 0.26, y: y + 0.24, w: cw - 0.52, h: 0.34,
      fontFace: F.b, fontSize: 9, color: C.textMuted, lineSpacing: 12, valign: "top",
    });
  });
  footer(s, 21, "04 · 十二步开发流程");
}

/* ================= 22. 第 11–12 步 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 7.2, y: 2.8, w: 4.2, color: C.primary, transparency: 96 }]);
  head(s, {
    kicker: "04 · 第四段 · 验收与交付（11–12）",
    title: "验收靠证据，交付靠复跑",
    sub: "AI 跑通同一条链路，不等于人确认可用。",
  });

  const blocks = [
    {
      n: "11", t: "验收", y: 1.62, h: 1.52, accent: C.primary,
      items: [
        ["独立复核", "另一个只读的人或代理，只拿票、规格片段和证据，不拿实现过程的推理。"],
        ["从零启动", "删库重建、后端新进程、前端端口不漂、逐角色登录——删库这步不能跳。"],
        ["真实浏览器", "至少一条链路从登录页第一个输入框开始，逐步截图。"],
      ],
      gate: "出口：验收签字",
    },
    {
      n: "12", t: "交付", y: 3.28, h: 1.62, accent: C.tertiary,
      items: [
        ["三件套", "说明、部署、回滚三份文档，写清装、起、端口、账号、回滚。"],
        ["干净目录复跑", "复制到项目外的新目录，不带依赖、不带数据库、不带版本库，照说明起一遍。"],
        ["扫一遍再复盘", "扫内网地址与本机路径；复盘只写判据，不写感想。"],
      ],
      gate: "出口：干净目录能起、能回滚",
    },
  ];
  blocks.forEach((b) => {
    glass(s, { x: ML, y: b.y, w: CW, h: b.h });
    numBox(s, { x: ML + 0.20, y: b.y + 0.18, d: 0.40, text: b.n, fs: 13, color: b.accent });
    s.addText(b.t, {
      x: ML + 0.74, y: b.y + 0.14, w: 1.0, h: 0.30,
      fontFace: F.h, fontSize: 15, bold: true, color: C.text, valign: "middle",
    });
    s.addText(b.gate, {
      x: ML + 1.60, y: b.y + 0.16, w: 2.2, h: 0.26,
      fontFace: F.m, fontSize: 8.5, color: b.accent, valign: "middle",
    });
    const iw = (CW - 2.0 - 0.3 * 2) / 3;
    b.items.forEach((it, i) => {
      const x = ML + 1.86 + i * (iw + 0.30);
      s.addText(it[0], {
        x, y: b.y + 0.50, w: iw, h: 0.24,
        fontFace: F.b, fontSize: 10.5, bold: true, color: C.text, valign: "middle",
      });
      s.addText(it[1], {
        x, y: b.y + 0.74, w: iw, h: b.h - 0.84,
        fontFace: F.b, fontSize: 9, color: C.textMuted, lineSpacing: 12, valign: "top",
      });
    });
  });
  footer(s, 22, "04 · 十二步开发流程");
}

/* ================= 23. 从零启动 + 四态 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: -1.2, y: 2.2, w: 3.8, color: C.secondary, transparency: 96 }]);
  head(s, {
    kicker: "04 · 第 11 步 展开",
    title: "从零启动要逐项留证据",
    sub: "先确认跑的是最新代码：端口进程的启动时间要晚于最近一次提交。",
    tw: 6.4,
  });

  const lw = 4.55;
  const checks = [
    "删库重建", "后端新进程起", "前端端口不漂", "逐端逐角色登录",
    "禁用与改密生效", "主流程走通", "异常分支各一次", "控制台无报错",
  ];
  glass(s, { x: ML, y: 1.62, w: lw, h: 2.28 });
  checks.forEach((c2, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = ML + 0.24 + col * (lw / 2 - 0.1);
    const y = 1.78 + row * 0.50;
    s.addShape(SHAPE.oval, {
      x: x + 0.04, y: y + 0.11, w: 0.10, h: 0.10,
      fill: { color: C.primary, transparency: 20 }, line: NO_LINE(),
    });
    s.addText(c2, {
      x: x + 0.24, y, w: lw / 2 - 0.42, h: 0.32,
      fontFace: F.b, fontSize: 10, color: C.textDim, valign: "middle",
    });
  });
  glass(s, { x: ML, y: 4.02, w: lw, h: 0.90 });
  s.addText(
    [
      { text: "种子数据要能作业  ", options: { color: C.primary, bold: true, fontSize: 9.5 } },
      { text: "每个角色至少有一条它可以处理的业务数据，否则作业端永远显示「没有任务」。", options: { color: C.textDim, fontSize: 9.5 } },
    ],
    { x: ML + 0.22, y: 4.10, w: lw - 0.44, h: 0.76, fontFace: F.b, lineSpacing: 13, valign: "top" }
  );

  const rx = 5.60, rw = MR - rx;
  s.addText("每个工作台页面，四种状态都要验", {
    x: rx, y: 1.62, w: rw, h: 0.28,
    fontFace: F.h, fontSize: 12.5, bold: true, color: C.text, valign: "middle",
  });
  const states = [
    ["空", "还没有数据时，说清楚怎么开始。"],
    ["进行中", "卡在中间时，告诉人下一步做什么。"],
    ["完整", "数据齐了，一眼能读懂全貌。"],
    ["出错", "出错时说人话，不甩一串代码。"],
  ];
  const sg = 0.12;
  const sw = (rw - sg) / 2;
  states.forEach((st, i) => {
    const x = rx + (i % 2) * (sw + sg);
    const y = 1.98 + Math.floor(i / 2) * 1.24;
    glass(s, { x, y, w: sw, h: 1.12 });
    s.addText(st[0], {
      x: x + 0.16, y: y + 0.12, w: sw - 0.32, h: 0.28,
      fontFace: F.h, fontSize: 13, bold: true, color: C.primary, valign: "middle",
    });
    s.addText(st[1], {
      x: x + 0.16, y: y + 0.42, w: sw - 0.30, h: 0.62,
      fontFace: F.b, fontSize: 9, color: C.textDim, lineSpacing: 12, valign: "top",
    });
  });
  s.addText("按钮不能只看能不能点：禁用要和缺项一致，并且写出缺什么。", {
    x: rx, y: 4.52, w: rw, h: 0.42,
    fontFace: F.b, fontSize: 9, color: C.textMuted, lineSpacing: 12, valign: "top",
  });
  footer(s, 23, "04 · 十二步开发流程");
}

/* ================= 24. Divider 05 (with gates image) ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: -1.4, y: 3.2, w: 3.8, color: C.primary, transparency: 95 }]);
  s.addText("05", {
    x: 0.55, y: 0.55, w: 4.2, h: 2.6,
    fontFace: F.m, fontSize: 130, bold: true, color: C.primary, transparency: 84, valign: "top",
  });
  s.addText("关卡与人的边界", {
    x: 0.85, y: 2.20, w: 5.2, h: 0.68,
    fontFace: F.h, fontSize: 34, bold: true, color: C.text, charSpacing: -0.8, valign: "top",
  });
  s.addText("不过不许往下走；签字只能由人签。", {
    x: 0.85, y: 2.92, w: 5.2, h: 0.32,
    fontFace: F.b, fontSize: 13, color: C.textDim, valign: "top",
  });
  s.addShape(SHAPE.rect, {
    x: 0.85, y: 3.38, w: 1.5, h: 0.03, fill: { color: C.primary }, line: NO_LINE(),
  });
  s.addImage({ data: IMG.gates, x: 6.10, y: 1.00, w: 3.20, h: 3.20, sizing: { type: "cover", w: 3.2, h: 3.2 } });
  footer(s, 24, "05 · 关卡与人的边界");
}

/* ================= 25. 关卡清单 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 7.6, y: -1.8, w: 4.0, color: C.primary, transparency: 96 }]);
  head(s, {
    kicker: "05 · 关卡",
    title: "七道关卡，谁在什么时候签字",
    sub: "E0 / E2.5 / E2.6 / E3 / E5 / E6 / E7；不过不许往下走，签字只能由人签。",
  });

  const gates = [
    ["环境检查", "脚本", "运行时、依赖、端口、磁盘、脚手架可达、能力探测", "缺东西时补装"],
    ["规格定稿·两级", "人工 + 脚本", "全局：需求书+四约定+能力清单定稿；波次：规格壳定稿、验收追溯需求书", "签定稿"],
    ["能力矩阵", "脚本 + 人签", "清单↔实现双向差集空、关系落地、反向操作覆盖；进验收的前置", "确认清单完整"],
    ["开工决策", "脚本 + 人签", "脚手架坐标已解析、空项目检查通过；换栈须具名签字", "换栈时签字"],
    ["实现检查", "脚本 + 复核", "每票有证据、数据断言不为零、规格已回写且与代码一致", "约 2 分钟走查"],
    ["人工验收", "脚本 + 人", "从零启动、四种状态、真实浏览器串跑、覆盖表+场景契约、验收单点选", "点选验收单"],
    ["交付检查", "脚本", "干净目录能起、能回滚、无未登记问题", "签收"],
  ];
  const startY = 1.60, h = 0.40, gap = 0.062;
  gates.forEach((g, i) => {
    const y = startY + i * (h + gap);
    glass(s, { x: ML, y, w: CW, h, radius: RAD.box });
    s.addShape(SHAPE.rounded, {
      x: ML + 0.10, y: y + 0.09, w: 0.13, h: 0.22, rectRadius: 0.5,
      fill: { color: i >= 4 ? C.primary : C.tertiary, transparency: 20 }, line: NO_LINE(),
    });
    s.addText(g[0], {
      x: ML + 0.34, y, w: 1.20, h,
      fontFace: F.h, fontSize: 11, bold: true, color: C.text, valign: "middle",
    });
    s.addText(g[1], {
      x: ML + 1.60, y, w: 1.10, h,
      fontFace: F.b, fontSize: 9, color: C.tertiary, valign: "middle",
    });
    s.addText(g[2], {
      x: ML + 2.76, y, w: 3.62, h,
      fontFace: F.b, fontSize: 9, color: C.textDim, valign: "middle",
    });
    s.addText(g[3], {
      x: ML + 6.44, y, w: 2.06, h,
      fontFace: F.b, fontSize: 9.5, bold: true, color: C.primary, align: "right", valign: "middle",
    });
  });
  footer(s, 25, "05 · 关卡与人的边界");
}

/* ================= 26. 谁做什么 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: -1.4, y: -1.6, w: 4.6, color: C.secondary, transparency: 96 }]);
  head(s, {
    kicker: "05 · 分工",
    title: "只有人能做的三个动作",
    sub: "AI 可以勾第一格，第二格走查、第三格验收，必须人来。",
    tw: 5.9,
  });

  const acts = [
    ["拍板", "所有审定与定稿：理解卡、提案、采集表、需求书、原型、规格，以及两级定稿。每处都可答「是」接受推荐，不同意才打字。"],
    ["走查", "每票实现后约 2 分钟，对照原型点一遍。这是人最省力也最有效的介入点——界面的错，测试断言抓不到。"],
    ["验收签字", "验收单点选，其中固定一项是抽 1–2 笔数据手工验算。"],
  ];
  acts.forEach((a, i) => {
    const y = 1.62 + i * 1.13;
    glass(s, { x: ML, y, w: 5.35, h: 1.0 });
    numBox(s, { x: ML + 0.18, y: y + 0.18, d: 0.34, text: String(i + 1), fs: 11 });
    s.addText(a[0], {
      x: ML + 0.64, y: y + 0.12, w: 1.4, h: 0.28,
      fontFace: F.h, fontSize: 13.5, bold: true, color: C.text, valign: "middle",
    });
    s.addText(a[1], {
      x: ML + 0.64, y: y + 0.42, w: 5.35 - 0.84, h: 0.50,
      fontFace: F.b, fontSize: 9.5, color: C.textDim, lineSpacing: 12.5, valign: "top",
    });
  });

  s.addImage({ data: IMG.duo, x: 6.35, y: 1.52, w: 2.55, h: 2.55, sizing: { type: "cover", w: 2.55, h: 2.55 } });
  s.addText(
    [
      { text: "三条边界  ", options: { color: C.danger, bold: true, fontSize: 9.5, breakLine: true } },
      { text: "① AI 不许手写证据\n② AI 不许自宣完成\n③ AI 不许改业务语义", options: { color: C.textDim, fontSize: 9.5 } },
    ],
    {
      x: 6.35, y: 4.18, w: 2.60, h: 0.76,
      fontFace: F.b, lineSpacing: 13, valign: "top",
    }
  );
  footer(s, 26, "05 · 关卡与人的边界");
}

/* ================= 27. Divider 06 · 工程保障 ================= */
divider(6, "工程保障", "测试有据可查、规格测试同源、风格可选一致", ["测试体系", "规格与测试文档", "前端风格"], 0);

/* ================= 28. 测试体系 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 7.4, y: -1.7, w: 4.0, color: C.primary, transparency: 95 }]);
  head(s, { kicker: "06 · 测试体系", title: "测试不是跑通就算", sub: "覆盖看得见、契约对得上、数据可复跑——三件事都有脚本执法。" });
  const cards = [
    ["总分覆盖表", "总表＝场景×操作类型矩阵，前置状态驱动分支；分表＝组→子步骤，期望 vs 实际。字段按项目实际定义，不套电商。"],
    ["场景契约", "注册表是硬契约：每场景每步骤必须被脚本执行；能力矩阵每个已实现能力必须有对应场景。缺即 FAIL，需求→测试不断链。"],
    ["数据可复跑", "每次运行前重置隔离库、固定种子；场景自包含不依赖残留；串跑全绿才算数，单场景通过不算。"],
  ];
  const w = (CW - 0.4) / 3;
  cards.forEach((c, i) => {
    const x = ML + i * (w + 0.2);
    glass(s, { x, y: 1.55, w, h: 2.72, high: i === 0 });
    pill(s, { x: x + 0.2, y: 1.75, w: 0.62, text: "0" + (i + 1), fs: 9 });
    s.addText(c[0], { x: x + 0.2, y: 2.14, w: w - 0.4, h: 0.34, fontFace: F.h, fontSize: 15, bold: true, color: C.text, valign: "top" });
    s.addText(c[1], { x: x + 0.2, y: 2.54, w: w - 0.4, h: 1.6, fontFace: F.b, fontSize: 10.5, color: C.textDim, lineSpacing: 15, valign: "top" });
  });
  s.addText("能力矩阵↔注册表↔脚本由 scenario-check 机械核对；期望是否被正确断言属语义判断，由独立复核兜底。", { x: ML, y: 4.42, w: CW, h: 0.4, fontFace: F.b, fontSize: 10, color: C.textMuted, valign: "top" });
  footer(s, 0, "06 · 工程保障");
}

/* ================= 29. 规格与测试文档 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: -1.3, y: -1.6, w: 4.4, color: C.secondary, transparency: 96 }]);
  head(s, { kicker: "06 · 规格与测试文档", title: "规格分层，文档同源", sub: "需求变→代码变→规格同步→测试同步→文档更新，一条链不许断。" });
  const cards = [
    ["规格两层", "契约壳派发前定稿：边界、接口签名、表归属、验收谓词；实现体领任务时细化，随自测收敛。"],
    ["能力矩阵", "角色·页面·操作·前置·结果·来源。验收参照系是用户指南，不是实现者的票——漏项在自证闭环外。"],
    ["关系矩阵", "每个实体和谁有关系、几对几、谁依赖谁。两个实体各存各的、没有关联即判不过。"],
    ["测试表格", "scenarios.json 单一事实源，与验收手册同源。改需求即同步规格、测试与文档，不留两张皮。"],
  ];
  const w = (CW - 0.2) / 2, h = 1.32;
  cards.forEach((c, i) => {
    const x = ML + (i % 2) * (w + 0.2);
    const y = 1.55 + Math.floor(i / 2) * (h + 0.16);
    glass(s, { x, y, w, h });
    numBox(s, { x: x + 0.18, y: y + 0.18, d: 0.32, text: String(i + 1), fs: 11 });
    s.addText(c[0], { x: x + 0.62, y: y + 0.16, w: w - 0.8, h: 0.3, fontFace: F.h, fontSize: 14, bold: true, color: C.text, valign: "middle" });
    s.addText(c[1], { x: x + 0.62, y: y + 0.5, w: w - 0.82, h: 0.74, fontFace: F.b, fontSize: 10, color: C.textDim, lineSpacing: 14, valign: "top" });
  });
  footer(s, 0, "06 · 工程保障");
}

/* ================= 30. 前端风格 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 7.0, y: -1.6, w: 4.2, color: C.tertiary, transparency: 95 }]);
  head(s, { kicker: "06 · 前端风格", title: "前端主题风格可选", sub: "同一套组件，换 token 即换肤；默认 Liquid Glass，可选 Fluent 2。" });
  const themes = [
    ["Liquid Glass · 默认", "近黑画布 + 磨砂玻璃卡片 + 翡翠绿强调；圆角 12px；Manrope / Inter。科技产品、数据看板。", C.primary],
    ["Fluent 2 · 可选", "浅色 Mica + 实底卡片 + Fluent 蓝；圆角 4px；Segoe UI。一个环境变量切换，组件零改动。", C.tertiary],
  ];
  const w = (CW - 0.24) / 2;
  themes.forEach((t, i) => {
    const x = ML + i * (w + 0.24);
    glass(s, { x, y: 1.55, w, h: 2.0, border: t[2] });
    pill(s, { x: x + 0.2, y: 1.75, w: 0.9, text: i === 0 ? "默认" : "可选", color: t[2], fill: t[2], fs: 9 });
    s.addText(t[0], { x: x + 0.2, y: 2.14, w: w - 0.4, h: 0.34, fontFace: F.h, fontSize: 15, bold: true, color: C.text, valign: "top" });
    s.addText(t[1], { x: x + 0.2, y: 2.54, w: w - 0.4, h: 0.9, fontFace: F.b, fontSize: 10.5, color: C.textDim, lineSpacing: 15, valign: "top" });
  });
  glass(s, { x: ML, y: 3.75, w: CW, h: 0.95, high: true });
  s.addText(
    [
      { text: "两条纪律  ", options: { color: C.primary, bold: true, fontSize: 11, breakLine: true } },
      { text: "① 只用 token 与工具类，不写死颜色圆角——换肤自动跟随。\n② 数据区（表格/表单/列表）固定实底，玻璃只留导航外壳与 KPI 卡（小字对比度可访问性）。", options: { color: C.textDim, fontSize: 10.5 } },
    ],
    { x: ML + 0.24, y: 3.85, w: CW - 0.48, h: 0.78, fontFace: F.b, lineSpacing: 15, valign: "top" }
  );
  footer(s, 0, "06 · 工程保障");
}

/* ================= 31. Divider 07 · 调研、知识库与文档 ================= */
divider(7, "调研、知识库与文档", "查得准、沉淀得住、交得出规范的文档", ["搜索与调研", "知识库沉淀", "严谨文档输出"], 0);

/* ================= 32. 搜索与充分调研 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 7.4, y: -1.7, w: 4.0, color: C.tertiary, transparency: 95 }]);
  head(s, { kicker: "07 · 搜索与调研", title: "先查清楚，再下判断", sub: "一个入口按场景与深度路由；结论带证据账本，冲突摆出来。" });
  const cards = [
    ["按场景与深度路由", "通用议题 / 学术论文 / 专利 / 法律合规 / 金融 / 社媒舆情 / 事实核查 / 混合；quick / standard / deep / exhaustive 按深度定预算。"],
    ["证据账本与引用", "每条结论带来源编号；核心论断独立来源数：standard ≥2、deep ≥3；转载不算独立来源；交付前抽引用回溯原文。"],
    ["冲突与未决", "先分类再裁决：定义 / 时间 / 方法 / 样本 / 事实矛盾 / 利益相关。裁不了的并列主张与所需补证，单列未决问题。"],
  ];
  const w = (CW - 0.4) / 3;
  cards.forEach((c, i) => {
    const x = ML + i * (w + 0.2);
    glass(s, { x, y: 1.55, w, h: 2.72, high: i === 0 });
    pill(s, { x: x + 0.2, y: 1.75, w: 0.62, text: "0" + (i + 1), fs: 9 });
    s.addText(c[0], { x: x + 0.2, y: 2.14, w: w - 0.4, h: 0.34, fontFace: F.h, fontSize: 15, bold: true, color: C.text, valign: "top" });
    s.addText(c[1], { x: x + 0.2, y: 2.54, w: w - 0.4, h: 1.75, fontFace: F.b, fontSize: 10.5, color: C.textDim, lineSpacing: 15, valign: "top" });
  });
  s.addText("默认引擎 AnySearch；已装 paper-search、浏览器抓取等后端自动升级路径。1–2 次搜索能答的事实查询不走流水线。", { x: ML, y: 4.42, w: CW, h: 0.4, fontFace: F.b, fontSize: 10, color: C.textMuted, valign: "top" });
  footer(s, 0, "07 · 调研、知识库与文档");
}

/* ================= 33. 知识库沉淀 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: -1.3, y: -1.6, w: 4.4, color: C.primary, transparency: 96 }]);
  head(s, { kicker: "07 · 知识库沉淀", title: "raw 进、wiki 出，知识留在项目里", sub: "技能目录只有框架，知识库数据放在每个项目自己的 kb/。" });
  const cards = [
    ["摄入与沉淀", "raw/ 原件只增不改 → 级联更新 wiki/ 概念、实体、流程、规则、来源摘要 → 更新 index 与 log。"],
    ["冲突处理", "同一概念来源不一致：记录到 conflicts.md，按来源时间较新优先并保留「待人工审核」；时间不可信时并列。"],
    ["9 项 lint", "死链、孤立页、待审核冲突、过期断言、缺失来源、缺失概念、置信度衰退、index 同步、格式合规。"],
  ];
  const w = (CW - 0.4) / 3;
  cards.forEach((c, i) => {
    const x = ML + i * (w + 0.2);
    glass(s, { x, y: 1.55, w, h: 2.72, high: i === 0 });
    pill(s, { x: x + 0.2, y: 1.75, w: 0.62, text: "0" + (i + 1), fs: 9 });
    s.addText(c[0], { x: x + 0.2, y: 2.14, w: w - 0.4, h: 0.34, fontFace: F.h, fontSize: 15, bold: true, color: C.text, valign: "top" });
    s.addText(c[1], { x: x + 0.2, y: 2.54, w: w - 0.4, h: 1.75, fontFace: F.b, fontSize: 10.5, color: C.textDim, lineSpacing: 15, valign: "top" });
  });
  s.addText("知识库数据留在项目自己的 kb/ 目录，不进技能仓库；技能只分发清爽框架（SKILL.md / AGENTS.md / README.md）。", { x: ML, y: 4.42, w: CW, h: 0.4, fontFace: F.b, fontSize: 10, color: C.textMuted, valign: "top" });
  footer(s, 0, "07 · 调研、知识库与文档");
}

/* ================= 34. 基于知识库的严谨文档输出 ================= */
{
  const s = pres.addSlide();
  bg(s, [{ x: 7.0, y: -1.6, w: 4.2, color: C.secondary, transparency: 95 }]);
  head(s, { kicker: "07 · 严谨文档输出", title: "查得到来源，交得出规范", sub: "知识库给了标准、术语和规则；文档按格式导出，反馈走批注。" });
  const cards = [
    ["引用知识库", "审核或写作时先查 wiki/ + raw/：审查标准、术语规则、门禁条件带来源出处，不凭印象。"],
    ["多种输出形态", "Word（docx）/ PDF 规范文档；网页、原型页面；需要时导出表格（xlsx）。"],
    ["格式规则", "没特殊说明用标准文档模板（不自动编号）；给定模板、版式、规范或样例时严格遵循。"],
    ["批注与平实直叙", "给人类的反馈写成 Word 批注（{{批注: ...}}），像同事写的旁注；定稿前跑 ai-flavor-guard 去味，零 ERROR 才交付。"],
  ];
  const w = (CW - 0.2) / 2, h = 1.32;
  cards.forEach((c, i) => {
    const x = ML + (i % 2) * (w + 0.2);
    const y = 1.55 + Math.floor(i / 2) * (h + 0.16);
    glass(s, { x, y, w, h });
    numBox(s, { x: x + 0.18, y: y + 0.18, d: 0.32, text: String(i + 1), fs: 11 });
    s.addText(c[0], { x: x + 0.62, y: y + 0.16, w: w - 0.8, h: 0.3, fontFace: F.h, fontSize: 14, bold: true, color: C.text, valign: "middle" });
    s.addText(c[1], { x: x + 0.62, y: y + 0.5, w: w - 0.82, h: 0.74, fontFace: F.b, fontSize: 10, color: C.textDim, lineSpacing: 14, valign: "top" });
  });
  s.addText("all-in-fde 在合适时机自动调用这些技能；也可以单独显式调用：/kf-research-router、/kf-kb-envoy、/kf-markdown-to-docx、/ai-flavor-guard。", { x: ML, y: 4.42, w: CW, h: 0.4, fontFace: F.b, fontSize: 10, color: C.textMuted, valign: "top" });
  footer(s, 0, "07 · 调研、知识库与文档");
}

/* ================= 35. 一句话记住 ================= */
{
  const s = pres.addSlide();
  bg(s, [
    { x: 3.0, y: -1.4, w: 5.2, color: C.primary, transparency: 93 },
    { x: -1.4, y: 3.2, w: 3.4, color: C.secondary, transparency: 96 },
  ]);
  s.addText("一句话记住", {
    x: ML, y: 0.72, w: 6.0, h: 0.30,
    fontFace: F.m, fontSize: 10, color: C.primary, charSpacing: 3, valign: "top",
  });

  glass(s, { x: ML, y: 1.12, w: CW, h: 1.06, high: true });
  s.addText(
    [
      { text: "AI 干重活  ", options: { color: C.primary, bold: true, fontSize: 15 } },
      { text: "写文档、写代码、写测试、跑检查、跑验收、做复盘。", options: { color: C.text, fontSize: 15 } },
    ],
    { x: ML + 0.28, y: 1.12, w: CW - 0.56, h: 1.06, fontFace: F.b, valign: "middle" }
  );

  glass(s, { x: ML, y: 2.32, w: CW, h: 1.06, high: true });
  s.addText(
    [
      { text: "人做三个决定  ", options: { color: C.secondary, bold: true, fontSize: 15 } },
      { text: "拍板、走查、验收签字。", options: { color: C.text, fontSize: 15 } },
    ],
    { x: ML + 0.28, y: 2.32, w: CW - 0.56, h: 1.06, fontFace: F.b, valign: "middle" }
  );

  s.addText(
    "流程的作用不是让 AI 多干活，\n而是把「人必须做的三件事」卡在固定位置，其余时间不打扰人。",
    {
      x: ML, y: 3.58, w: CW, h: 0.86,
      fontFace: F.h, fontSize: 14, color: C.textDim, lineSpacing: 24, valign: "top",
    }
  );
  footer(s, 27, "人人都是 FDE");
}

/* ================= 28. Thank You ================= */
{
  const s = pres.addSlide();
  s.background = { color: C.canvas };
  s.addImage({ data: IMG.end, x: 0, y: 0, w: SW, h: SH, sizing: { type: "cover", w: SW, h: SH } });


  s.addText("谢谢", {
    x: 0.9, y: 1.90, w: 5.6, h: 0.95,
    fontFace: F.h, fontSize: 46, bold: true, color: C.white, charSpacing: -1, valign: "top",
  });
  s.addText("THANK YOU · 人人都是 FDE", {
    x: 0.9, y: 2.92, w: 5.6, h: 0.30,
    fontFace: F.m, fontSize: 10.5, color: C.textMuted, charSpacing: 4, valign: "top",
  });
  s.addShape(SHAPE.rect, {
    x: 0.9, y: 3.40, w: 1.2, h: 0.03, fill: { color: C.primary }, line: NO_LINE(),
  });
  s.addText("方法可以照抄，习惯只能自己养。", {
    x: 0.9, y: 3.60, w: 5.4, h: 0.34,
    fontFace: F.b, fontSize: 13, color: C.textDim, valign: "top",
  });
  footer(s, 28, "人人都是 FDE");
}

/* ---------------- Save ---------------- */
const out = path.join(__dirname, "..", "人人都是FDE-宣贯.pptx");
pres.writeFile({ fileName: out }).then(() => {
  console.log("OK ->", out);
  console.log("slides =", pres.slides.length);
});
