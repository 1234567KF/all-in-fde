"use strict";

/**
 * Style G · Sunshower Harbor（晴雨渔港）— 8-slide demo generator.
 * Usage: node sunshower-demo.cjs [out.pptx]
 * Requires pptxgenjs@4.0.1 in the project (or NODE_PATH pointing to its node_modules).
 */

const path = require("path");
const PptxGenJS = require("pptxgenjs");
const { createSunshower } = require("../assets/sunshower-pptx.cjs");

const out = process.argv[2] || path.join(__dirname, "sunshower-harbor-demo.pptx");
const d = createSunshower(PptxGenJS);
const total = 8;

d.cover({
  eyebrow: "A RAINY-SUMMER HARBOR  /  CANDIDATE STYLE G",
  title: "把一场太阳雨，\n装进渔港。",
  subtitle: "青绿海水、朱红灯塔、奶油纸感。\n把微缩手作的温度，带进每一次讲述。",
  meta: "SUNSHOWER HARBOR   /   CANDIDATE STYLE G   /   v0.1.0",
  page: 1, total, section: "FIELD NOTES",
});

d.toc({
  eyebrow: "CONTENTS  /  目录",
  title: "从一场雨，\n到一座港。",
  lead: "先看色彩与光，\n再看它如何落到版面上。",
  items: [
    { title: "色彩与光", desc: "COLOR & LIGHT" },
    { title: "版式语法", desc: "LAYOUT" },
    { title: "量化 token", desc: "TOKENS" },
    { title: "场景与边界", desc: "BOUNDARY" },
  ],
  page: 2, total, section: "FIELD NOTES",
});

d.divider({
  number: "01",
  eyebrow: "CHAPTER 01  /  COLOR & LIGHT",
  title: "先让海风，吹进来。",
  subtitle: "高明度的青绿铺开空气，\n朱红只留给最想被看见的那一处。",
  meta: "BRIGHT WATER. SMALL VERMILION.",
  page: 3, total, section: "FIELD NOTES",
});

d.cards({
  eyebrow: "VISUAL GRAMMAR  /  版式语法",
  title: "三件事，决定它像不像。",
  subtitle: "不是把颜色堆上去，而是让每一页都有海风、纸感和一个焦点。",
  items: [
    {
      tag: "底色", title: "青绿铺开，\n奶油留白。",
      body: "天空与海水占大面积，纸底用暖白而不是纯白；深青墨线只负责勾边和收口。",
      footer: "SKY + SEA + PAPER",
    },
    {
      tag: "焦点", title: "朱红很小，\n但一定被看见。",
      body: "灯塔、浮标、印章和关键数字共用朱红；每页不超过两处，面积不超过一成。",
      footer: "VERMILION ≤ 10%",
    },
    {
      tag: "光", title: "三阶手绘光，\n暖高光冷影。",
      body: "受光面偏暖、阴影偏青；高光只点在灯塔、窗灯和水面，不铺满整页。",
      footer: "WARM LIGHT / COOL SHADE",
    },
  ],
  footnote: "注：以上为风格规则，不是上游原图的像素级复刻。",
  page: 4, total, section: "FIELD NOTES",
});

d.metrics({
  eyebrow: "MEASURED  /  量化 token",
  title: "从 28 张截图里，量出它的比例。",
  metrics: [
    { kicker: "OVERALL LIGHTNESS", value: "0.71", label: "平均 OKLab 明度", desc: "高明度，但不是纯白刺眼", delta: "高调 · 34% 亮部", deltaW: 1.55, tone: "sea" },
    { kicker: "CHROMA", value: "0.064", label: "平均 OKLab 彩度", desc: "清透水色，低到中等饱和", delta: "青绿主导 · 37% 色相", tone: "vermilion" },
    { kicker: "PALETTE", value: "217", label: "个 --sh-* 设计 token", desc: "颜色 / 光 / 字体 / 间距 / 动效", delta: "10 组 · 可重建", tone: "lamp" },
  ],
  footnote: "测量口径：28 张官方预览图，sRGB → OKLab；数值为风格画像，不是上游官方设计规范。",
  page: 5, total, section: "FIELD NOTES",
});

d.bars({
  eyebrow: "BOUNDARY  /  场景与边界",
  title: "先问一句：这页该不该用晴雨渔港？",
  rows: [
    { label: "夏日海边 / 旅行", before: 38, after: 92 },
    { label: "治愈手作 / 轻科普", before: 45, after: 86 },
    { label: "严肃年报 / 审计", before: 72, after: 18, afterTone: "warning" },
  ],
  insight: {
    tag: "判断", value: "先看题材", label: "风格服务内容，不反过来",
    body: "用户点名晴雨渔港时直接选 G；否则先看题材是否契合。拿不准，保持澄光或先问一句。",
    kicker: "CANDIDATE, NOT DEFAULT",
  },
  footnote: "注：条形长度为示意，用于说明适配倾向，不是实测统计。",
  page: 6, total, section: "FIELD NOTES",
});

d.evidence({
  eyebrow: "PROVENANCE  /  来源与边界",
  title: "喜欢它的气质，也尊重它的来源。",
  quote: "“把一场太阳雨，\n留在讲述的最后一页。”",
  lead: "风格可以学习，素材不能想当然。",
  verdicts: [
    { status: "已确认", tone: "success", title: "上游仓库未发现 LICENSE", body: "不打包上游截图、模型或代码；本技能只带原创矢量图元与数值 token。" },
    { status: "已做到", tone: "warning", title: "数值 token + 原创重绘", body: "颜色、光、字体、间距、动效可追溯；插画与 PPTX 图元为本技能原创。" },
  ],
  footnote: "来源：github.com/loaff123/SunshowerHarbor @ 33729ef · 详见 sunshower-harbor/references/provenance.md",
  page: 7, total, section: "FIELD NOTES",
});

d.closing({
  title: "雨停之前，灯塔先亮。",
  tagline: "THANK YOU   /   SUNSHOWER HARBOR",
  note: "把一场太阳雨，留在讲述的最后一页。",
  page: 8, total, section: "FIELD NOTES",
});

d.writeFile(out).then(() => {
  console.log("Wrote " + out);
}).catch((err) => {
  console.error(err);
  process.exit(1);
});
