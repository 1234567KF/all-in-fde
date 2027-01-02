"use strict";

// Complete eight-slide Style F example. Copy this file into a project that has
// pptxgenjs@4.0.1 installed, then run: node luminous-demo.cjs [output.pptx]
// The reusable theme ships with the installed pptx-crimson-formal skill.
const fs = require("fs");
const path = require("path");
const os = require("os");
const PptxGenJS = require("pptxgenjs");

function resolveThemePath() {
  const candidates = [
    process.env.PPTX_SKILL_DIR && path.join(process.env.PPTX_SKILL_DIR, "assets", "luminous-pptx.cjs"),
    path.join(__dirname, "..", "assets", "luminous-pptx.cjs"),
    path.join(os.homedir(), ".qoder-cn", "skills", "pptx-crimson-formal", "assets", "luminous-pptx.cjs"),
    path.join(os.homedir(), ".dsh", "skills", "pptx-crimson-formal", "assets", "luminous-pptx.cjs"),
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error("找不到 luminous-pptx.cjs；请设置 PPTX_SKILL_DIR 指向 pptx-crimson-formal 技能目录");
}

const { createLuminous, THEME } = require(resolveThemePath());

function pptxgenjsVersion() {
  let dir = path.dirname(require.resolve("pptxgenjs"));
  for (let i = 0; i < 4; i += 1) {
    const pkg = path.join(dir, "package.json");
    if (fs.existsSync(pkg)) return JSON.parse(fs.readFileSync(pkg, "utf8")).version;
    dir = path.dirname(dir);
  }
  return "unknown";
}

async function main() {
  const L = createLuminous(PptxGenJS);
  const total = 8;

  // 01 · Cover — light material study, no raster assets needed.
  L.cover({ page: 1, total });

  // 02 · Contents — one active row, generous rhythm.
  L.toc({
    page: 2, total,
    items: [
      { title: "先让重点发光", desc: "建立层级 · 01", active: true },
      { title: "把进展交给数字", desc: "度量变化 · 02" },
      { title: "把差距放到尺上", desc: "校准基线 · 03" },
      { title: "让判断有据可依", desc: "形成判断 · 04" },
    ],
  });

  // 03 · Chapter divider — frosted numeral on a soft orbit.
  L.divider({
    page: 3, total, number: "01",
    eyebrow: "CHAPTER 01  /  BUILDING HIERARCHY",
    title: "先让重点发光。",
    subtitle: "信息从来不缺。\n缺的是一个被看见的顺序。",
    meta: "FOCUS IS A DESIGN DECISION.",
  });

  // 04 · Three editorial cards.
  L.cards({
    page: 4, total,
    eyebrow: "01  /  BUILDING HIERARCHY",
    title: "清晰，不来自更多，而来自取舍。",
    subtitle: "同一页只回答一个问题，其余的信息才有地方安放。",
    items: [
      { tag: "删减", title: "先删掉\n不重要的", body: "每页只留一个主角。\n标题先说结论，\n正文退到第二层。", footer: "STEP 01  /  LESS, BUT CLEARER" },
      { tag: "排序", title: "再排好\n阅读顺序", body: "先给结论，再给依据。\n蓝色只指向主线，\n其余退成低对比。", footer: "STEP 02  /  ONE READING PATH" },
      { tag: "收束", title: "最后只留\n一句结论", body: "把细节放进备注，\n把行动写进结尾。\n让离开的人记得住。", footer: "STEP 03  /  ARRIVE AT ONE POINT" },
    ],
    footnote: "编辑原则 · 每多一个重点，就多一次分心。",
  });

  // 05 · KPI cards. All numbers below are illustrative layout data only.
  L.metrics({
    page: 5, total,
    eyebrow: "02  /  MEASURING CHANGE",
    title: "把进展，交给数字。",
    metrics: [
      { value: "72%", label: "关键信息识别率", desc: "受众能复述的核心观点", delta: "较基线 +18 pts", tone: "success", kicker: "RECOGNITION" },
      { value: "3.4×", label: "重点定位速度", desc: "找到主线的相对耗时", delta: "优于目标 +0.4×", tone: "success", kicker: "MOMENTUM" },
      { value: "68%", label: "证据链完整度", desc: "关键结论均有材料支撑", delta: "目标 80% · 待补齐", tone: "warning", kicker: "COMPLETENESS" },
    ],
    footnote: "演示数据 · 仅用于呈现版式与语义色，不代表真实评估结果。",
  });

  // 06 · Before/after bars + one semantic warning.
  L.bars({
    page: 6, total,
    eyebrow: "03  /  CALIBRATING THE BASELINE",
    title: "差距，要放在同一把尺上。",
    rows: [
      { label: "结论先行", before: 46, after: 86 },
      { label: "层级清晰", before: 52, after: 78 },
      { label: "证据可查", before: 44, after: 69 },
    ],
    insight: {
      tone: "warning", tag: "待提升", value: "31%", label: "信息噪声占比",
      body: "约三成篇幅在重复已知信息。\n下一次改版，先从删减开始。", kicker: "INSIGHT  /  01",
    },
    footnote: "演示数据 · 仅用于呈现进度条、对比与警示色的用法。",
  });

  // 07 · Evidence and judgment. Green = supported, red = risk only.
  L.evidence({
    page: 7, total,
    eyebrow: "04  /  FROM EVIDENCE TO JUDGMENT",
    title: "让判断，有据可依。",
    quote: "先分清，\n哪些已经成立，\n哪些还需要证据。",
    lead: "把结论和不确定性，放在同一页。",
    verdicts: [
      { status: "已成立", title: "多源证据相互印证", body: "两组独立样本给出相同方向。", tone: "success" },
      { status: "有风险", title: "样本覆盖仍有缺口", body: "对外引用前，先补充边界说明。", tone: "danger" },
    ],
    footnote: "语义色纪律 · 绿色只标记成立与正常，红色只标记风险与错误。",
  });

  // 08 · Closing — generous whitespace, a quiet afterglow.
  L.closing({ page: 8, total });

  const out = process.argv[2] || path.join(__dirname, "luminous-clean-tech-demo.pptx");
  await L.writeFile(out);
  console.log(JSON.stringify({ out, slides: total, canvas: THEME.slide, pptxgenjs: pptxgenjsVersion() }, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
