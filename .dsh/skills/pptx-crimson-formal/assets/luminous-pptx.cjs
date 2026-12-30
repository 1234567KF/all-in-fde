"use strict";

/**
 * Style F · Luminous Clean Tech（澄光）
 * A token-driven, pure-vector PptxGenJS theme adapted from luminous-clean-tech.
 * Tested with pptxgenjs 4.0.1. Canvas: 10 × 5.625 in (LAYOUT_16x9).
 */

const THEME = Object.freeze({
  color: Object.freeze({
    ink: "141518", inkDeep: "0B0D11", inkSoft: "30343C",
    body: "68717F", muted: "8D95A3", faint: "B3B9C5",
    line: "E8E7ED", lineStrong: "DAD9E2",
    paper: "FFFFFF", canvas: "FCFBFE", canvasMid: "F6F6F9", panel: "F5F4F7",
    primary: "126BCB", primarySoft: "EAF4FD",
    success: "0F7E3D", successSoft: "EEFAF2", successLine: "BFE6CC",
    danger: "E22B1D", dangerText: "C65360", dangerSoft: "FDEEEF", dangerLine: "F3C3C8",
    warning: "B05A24", warningSoft: "FBF3EB", warningLine: "EAD1B9",
    track: "E7E6EB", railActive: "B5B4BB", highlight: "EEFCF2",
    ice50: "F7FBFF", ice100: "EAF4FD", ice200: "D5EAF9", ice300: "B9DCF5", ice400: "83BCEB", ice500: "4A9BDD",
    auraLilac: "F3E9F5", auraBlue: "E7F0FB", auraPeach: "FCF0EA",
    shadowInk: "303A5C", shadowDeep: "354264", shadowBlue: "4A8FD4", // cool ambient shadows, never text colors
  }),
  font: Object.freeze({
    heading: "Noto Sans SC", body: "Noto Sans SC", mono: "Consolas",
  }),
  radius: Object.freeze({ card: 0.30, xl: 0.36, md: 0.22, sm: 0.16, pill: 0.50 }),
  slide: Object.freeze({ w: 10, h: 5.625, margin: 0.58, railY: 5.243 }),
});

/**
 * @param {typeof import("pptxgenjs")} PptxGenJS
 * @returns the Luminous deck builder; all methods return the builder except slide factories.
 */
function createLuminous(PptxGenJS) {
  const p = new PptxGenJS();
  p.layout = "LAYOUT_16x9";
  p.author = "Luminous / Open Design System";
  p.subject = "澄光 · 清透软白科技编辑风";
  p.title = "澄光演示文稿";
  p.company = "Luminous";
  p.theme = { headFontFace: THEME.font.heading, bodyFontFace: THEME.font.body, lang: "zh-CN" };

  const C = THEME.color;
  const FONT = THEME.font;
  const R = THEME.radius;
  const W = THEME.slide.w;
  const H = THEME.slide.h;
  const M = THEME.slide.margin;
  const CW = W - M * 2;
  const _s = p.shapes || p.ShapeType || {};
  const SHAPE = {
    rect: _s.RECTANGLE ?? _s.rect ?? "rect",
    rounded: _s.ROUNDED_RECTANGLE ?? _s.roundRect ?? "roundRect",
    oval: _s.OVAL ?? _s.oval ?? "ellipse",
  };

  // ---------- primitives ----------
  const softShadow = ({ opacity = 0.13, blur = 16, offset = 4, angle = 90, color = C.shadowInk } = {}) =>
    ({ type: "outer", color, opacity, blur, offset, angle });
  const glowShadow = ({ opacity = 0.19, blur = 14, offset = 5, angle = 90, color = C.shadowBlue } = {}) =>
    ({ type: "outer", color, opacity, blur, offset, angle, rotateWithShape: false });

  function txt(s, text, o = {}) {
    s.addText(String(text), {
      x: o.x, y: o.y, w: o.w, h: o.h,
      fontFace: o.face || FONT.body, fontSize: o.size ?? 12, bold: o.bold ?? false,
      color: o.color || C.body, align: o.align || "left", valign: o.valign || "top",
      margin: o.margin ?? 0, breakLine: false, charSpacing: o.spacing ?? 0,
      lineSpacing: o.lineSpacing, rotate: o.rotate ?? 0,
      isTextBox: true, ...(o.extra || {}),
    });
  }

  function rect(s, { x, y, w, h, fill, radius = 0, line, shadow, rotate = 0 }) {
    const o = {
      x, y, w, h, radius,
      fill: typeof fill === "string" ? { color: fill } : fill,
      line: line || { color: C.line, transparency: 100, width: 0 },
    };
    if (radius > 0) o.rectRadius = radius;
    if (shadow) o.shadow = shadow;
    if (rotate) o.rotate = rotate;
    return s.addShape(radius > 0 ? SHAPE.rounded : SHAPE.rect, o);
  }

  function oval(s, { x, y, w, h = w, fill, line, shadow, rotate = 0 }) {
    const o = {
      x, y, w, h,
      fill: typeof fill === "string" ? { color: fill } : fill || { color: C.paper, transparency: 100 },
      line: line || { color: C.line, transparency: 100, width: 0 },
    };
    if (shadow) o.shadow = shadow;
    if (rotate) o.rotate = rotate;
    return s.addShape(SHAPE.oval, o);
  }

  /**
   * Ultra-pale radial aura, built from nested translucent vector ovals.
   * Ten small alpha steps avoid the hard concentric bands of a 3-layer blur.
   * `opacity` is the cumulative tint at the centre (0..1); pastel hue comes from the token.
   */
  function aura(s, { x, y, w, h = w, color = C.auraBlue, opacity = 0.60, steps = 10, spread = 0.46 }) {
    const n = Math.max(4, Math.min(16, steps));
    const unit = 1 - Math.pow(1 - opacity, 1 / n); // each nested layer's contribution
    for (let i = n - 1; i >= 0; i--) {
      const grow = spread * (i / (n - 1));
      oval(s, {
        x: x - grow, y: y - grow, w: w + grow * 2, h: h + grow * 2,
        fill: { color, transparency: 100 - 100 * unit },
      });
    }
  }

  function ring(s, { x, y, w, h = w, rotate = 0, color = C.lineStrong, transparency = 45, width = 0.75 }) {
    oval(s, { x, y, w, h, rotate, line: { color, transparency, width }, fill: { color: C.paper, transparency: 100 } });
  }

  function card(s, { x, y, w, h, radius = R.card, fill = C.paper, line = C.line, lineTransparency = 28, shadow = softShadow(), accent = null }) {
    rect(s, {
      x, y, w, h, radius, fill,
      line: accent
        ? { color: accent, transparency: 58, width: 1.05 }
        : { color: line, transparency: lineTransparency, width: 0.65 },
      shadow,
    });
  }

  function pill(s, { x, y, w, h = 0.27, text, fill = C.primarySoft, color = C.primary, size = 8.2, lineColor = null }) {
    rect(s, {
      x, y, w, h, radius: h / 2, fill,
      line: lineColor ? { color: lineColor, transparency: 35, width: 0.6 } : { color: fill, transparency: 100, width: 0 },
    });
    txt(s, text, { x, y, w, h, size, bold: true, color, align: "center", valign: "middle" });
  }

  function chrome(s, section, page, total) {
    oval(s, { x: M + 0.008, y: 0.354, w: 0.068, h: 0.068, fill: C.primary });
    txt(s, "LUMINOUS  /  " + section, { x: M + 0.108, y: 0.302, w: 5.2, h: 0.18, face: FONT.mono, size: 7.3, bold: true, color: C.muted, spacing: 0.95 });
    txt(s, String(page).padStart(2, "0") + "  /  " + String(total).padStart(2, "0"), { x: W - M - 1.5, y: 0.302, w: 1.5, h: 0.18, face: FONT.mono, size: 7.3, color: C.muted, align: "right", spacing: 0.55 });
    rect(s, { x: M, y: THEME.slide.railY, w: CW, h: 0.027, radius: 0.0135, fill: C.track });
    rect(s, { x: M, y: THEME.slide.railY, w: CW * Math.min(page, total) / total, h: 0.027, radius: 0.0135, fill: C.primary });
  }

  function header(s, { eyebrow, title, subtitle, titleSize = 29, titleW = 8.7 }) {
    txt(s, eyebrow, { x: M + 0.01, y: 0.696, w: 8.3, h: 0.18, face: FONT.mono, size: 8.1, bold: true, color: C.primary, spacing: 1.05 });
    txt(s, title, { x: M - 0.014, y: 0.912, w: titleW, h: 0.52, face: FONT.heading, size: titleSize, bold: true, color: C.ink, lineSpacing: 36 });
    if (subtitle) txt(s, subtitle, { x: M, y: 1.445, w: titleW, h: 0.27, size: 11.1, color: C.body, lineSpacing: 16 });
  }

  function note(s, text) {
    txt(s, text, { x: M, y: 4.806, w: CW, h: 0.22, size: 8.5, color: C.muted, spacing: 0.12 });
  }

  // ---------- signature material motif ----------
  function focusOrb(s, { cx, cy, scale = 1 }) {
    const k = scale;
    aura(s, { x: cx - 0.83 * k, y: cy - 0.83 * k, w: 1.66 * k, h: 1.66 * k, color: C.ice200, opacity: 0.72 });
    ring(s, { x: cx - 1.09 * k, y: cy - 0.63 * k, w: 2.18 * k, h: 1.26 * k, rotate: -24, color: C.ice500, transparency: 42, width: 0.95 });
    oval(s, {
      x: cx - 0.67 * k, y: cy - 0.67 * k, w: 1.34 * k, h: 1.34 * k,
      fill: { color: C.ice100 }, line: { color: C.paper, transparency: 5, width: 1.4 },
      shadow: glowShadow({ opacity: 0.19, blur: 15, offset: 5 }),
    });
    oval(s, {
      x: cx - 0.45 * k, y: cy - 0.50 * k, w: 0.98 * k, h: 0.98 * k,
      fill: { color: C.paper, transparency: 24 }, line: { color: C.paper, transparency: 24, width: 1.05 },
    });
    oval(s, {
      x: cx + 0.095 * k, y: cy - 0.01 * k, w: 0.54 * k, h: 0.54 * k,
      fill: { color: C.auraLilac, transparency: 6 }, line: { color: C.auraLilac, transparency: 45, width: 0.7 },
    });
    oval(s, { x: cx - 0.31 * k, y: cy - 0.35 * k, w: 0.17 * k, h: 0.17 * k, fill: C.paper });
    ring(s, { x: cx - 0.608 * k, y: cy - 1.00 * k, w: 1.216 * k, h: 2.0 * k, rotate: 28, color: C.primary, transparency: 78, width: 0.7 });
  }

  function chapterMark(s, { cx, cy, number, scale = 1 }) {
    const k = scale;
    aura(s, { x: cx - 1.50 * k, y: cy - 1.50 * k, w: 3.0 * k, h: 3.0 * k, color: C.auraBlue, opacity: 0.56 });
    aura(s, { x: cx - 0.94 * k, y: cy + 0.14 * k, w: 1.88 * k, h: 1.88 * k, color: C.auraLilac, opacity: 0.38 });
    ring(s, { x: cx - 1.53 * k, y: cy - 0.80 * k, w: 3.06 * k, h: 1.60 * k, rotate: -23, color: C.ice500, transparency: 38, width: 0.95 });
    ring(s, { x: cx - 0.88 * k, y: cy - 1.49 * k, w: 1.76 * k, h: 2.98 * k, rotate: 25, color: C.primary, transparency: 77, width: 0.72 });
    oval(s, {
      x: cx - 1.00 * k, y: cy - 1.00 * k, w: 2.00 * k, h: 2.00 * k,
      fill: { color: C.paper, transparency: 10 }, line: { color: C.paper, transparency: 5, width: 1.45 },
      shadow: softShadow({ opacity: 0.14, blur: 22, offset: 7, color: C.shadowDeep }),
    });
    txt(s, number, { x: cx - 1.00 * k, y: cy - 0.50 * k, w: 2.00 * k, h: 1.00 * k, face: FONT.mono, size: 68 * k, bold: true, color: C.primary, align: "center", valign: "middle", spacing: -2.2 });
    oval(s, { x: cx + 1.285 * k, y: cy - 0.265 * k, w: 0.165 * k, h: 0.165 * k, fill: C.primary, shadow: glowShadow({ opacity: 0.20, blur: 7, offset: 1 }) });
    oval(s, { x: cx - 1.33 * k, y: cy + 0.455 * k, w: 0.10 * k, h: 0.10 * k, fill: C.ice400, line: { color: C.paper, width: 1.0, transparency: 0 } });
  }

  // ---------- slide templates ----------
  function cover({
    eyebrow = "PRODUCT STORY  /  2026",
    title = "让复杂，\n变得清晰。",
    subtitle = "把信息做成看得见的层次，\n让每一次表达都有焦点。",
    meta = "STRATEGY NOTE   /   LUMINOUS REPORT",
    page = 1, total = 8, section = "FIELD NOTES",
  } = {}) {
    const s = p.addSlide();
    s.background = { color: C.canvas };
    aura(s, { x: 6.03, y: 0.62, w: 3.0, h: 3.0, color: C.auraLilac, opacity: 0.74 });
    aura(s, { x: 8.19, y: 2.47, w: 1.70, h: 1.70, color: C.auraPeach, opacity: 0.86 });
    aura(s, { x: 6.55, y: 3.24, w: 2.20, h: 2.20, color: C.auraBlue, opacity: 0.50 });
    ring(s, { x: 5.74, y: 1.72, w: 4.45, h: 2.50, rotate: -19, color: C.ice400, transparency: 49, width: 0.8 });
    ring(s, { x: 6.10, y: 0.78, w: 3.70, h: 3.92, rotate: 21, color: C.lineStrong, transparency: 28, width: 0.7 });
    chrome(s, section, page, total);
    card(s, { x: 6.52, y: 0.94, w: 2.94, h: 3.69, radius: R.xl, shadow: softShadow({ opacity: 0.15, blur: 23, offset: 7, color: C.shadowDeep }), lineTransparency: 46 });
    txt(s, "MATERIAL STUDY", { x: 6.81, y: 1.188, w: 1.65, h: 0.18, face: FONT.mono, size: 7.2, bold: true, color: C.muted, spacing: 0.95 });
    txt(s, "01", { x: 8.77, y: 1.188, w: 0.40, h: 0.18, face: FONT.mono, size: 7.2, bold: true, color: C.primary, align: "right", spacing: 0.65 });
    focusOrb(s, { cx: 7.99, cy: 2.555, scale: 1.0 });
    rect(s, { x: 6.81, y: 3.608, w: 2.36, h: 0.012, radius: 0.006, fill: C.line });
    oval(s, { x: 6.848, y: 3.875, w: 0.088, h: 0.088, fill: C.ice400 });
    txt(s, "LIGHT", { x: 7.00, y: 3.842, w: 0.7, h: 0.17, face: FONT.mono, size: 7.1, bold: true, color: C.muted, spacing: 1.05 });
    oval(s, { x: 7.805, y: 3.875, w: 0.088, h: 0.088, fill: C.primary });
    txt(s, "LAYER", { x: 7.957, y: 3.842, w: 0.7, h: 0.17, face: FONT.mono, size: 7.1, bold: true, color: C.muted, spacing: 1.05 });
    oval(s, { x: 8.57, y: 3.875, w: 0.088, h: 0.088, fill: C.faint });
    txt(s, "FOCUS", { x: 8.722, y: 3.842, w: 0.55, h: 0.17, face: FONT.mono, size: 7.1, bold: true, color: C.muted, spacing: 1.05 });
    txt(s, eyebrow, { x: M + 0.045, y: 1.095, w: 4.8, h: 0.20, face: FONT.mono, size: 8.5, bold: true, color: C.primary, spacing: 1.3 });
    txt(s, title, { x: M - 0.014, y: 1.452, w: 5.3, h: 1.47, face: FONT.heading, size: 41, bold: true, color: C.ink, lineSpacing: 50, spacing: -0.6 });
    txt(s, subtitle, { x: M + 0.025, y: 3.085, w: 4.68, h: 0.72, size: 13.4, color: C.body, lineSpacing: 22.5 });
    rect(s, { x: M + 0.025, y: 4.02, w: 0.58, h: 0.055, radius: 0.0275, fill: C.primary });
    txt(s, meta, { x: M + 0.025, y: 4.242, w: 4.9, h: 0.2, face: FONT.mono, size: 7.3, bold: true, color: C.muted, spacing: 1.07 });
    return s;
  }

  function toc({
    eyebrow = "CONTENTS  /  目录", title = "从注意到\n记住的四步。", lead = "先安排顺序，\n再决定每一页说什么。",
    items = [], page = 2, total = 8, section = "FIELD NOTES",
  } = {}) {
    const s = p.addSlide();
    s.background = { color: C.canvas };
    aura(s, { x: 7.17, y: 0.29, w: 2.72, h: 2.72, color: C.auraLilac, opacity: 0.73 });
    aura(s, { x: 8.74, y: 3.54, w: 1.74, h: 1.74, color: C.auraPeach, opacity: 0.87 });
    chrome(s, section, page, total);
    txt(s, eyebrow, { x: M + 0.035, y: 1.065, w: 3.15, h: 0.20, face: FONT.mono, size: 8.4, bold: true, color: C.primary, spacing: 1.05 });
    txt(s, title, { x: M - 0.012, y: 1.438, w: 3.25, h: 1.28, face: FONT.heading, size: 32.5, bold: true, color: C.ink, lineSpacing: 42, spacing: -0.45 });
    txt(s, lead, { x: M + 0.02, y: 3.082, w: 3.22, h: 0.73, size: 12.0, color: C.body, lineSpacing: 19.5 });
    rect(s, { x: M + 0.02, y: 4.323, w: 0.55, h: 0.052, radius: 0.026, fill: C.primary });
    card(s, { x: 3.91, y: 0.946, w: 5.51, h: 3.99, radius: R.xl, shadow: softShadow({ opacity: 0.125, blur: 21, offset: 6, color: C.shadowDeep }), lineTransparency: 48 });
    const startY = 1.178;
    const rowH = 0.887;
    const shown = items.slice(0, 4);
    shown.forEach((it, i) => {
      const y = startY + i * rowH;
      const active = it.active === true || (it.active === undefined && i === 0);
      rect(s, { x: 4.23, y: y + 0.048, w: 0.445, h: 0.302, radius: 0.105, fill: active ? C.primarySoft : C.panel });
      txt(s, String(i + 1).padStart(2, "0"), { x: 4.23, y: y + 0.066, w: 0.445, h: 0.25, face: FONT.mono, size: 8.7, bold: active, color: active ? C.primary : C.muted, align: "center", valign: "middle", spacing: 0.45 });
      txt(s, it.title, { x: 4.91, y: y + 0.035, w: 2.72, h: 0.31, size: 15.0, bold: true, color: C.ink, lineSpacing: 20 });
      if (it.desc) txt(s, it.desc, { x: 7.40, y: y + 0.083, w: 1.68, h: 0.24, size: 9.0, color: C.muted, align: "right" });
      if (i < shown.length - 1) rect(s, { x: 4.23, y: y + rowH - 0.123, w: 4.87, h: 0.009, radius: 0.0045, fill: C.line });
    });
    return s;
  }

  function divider({
    number = "01", eyebrow = "CHAPTER 01  /  BUILDING HIERARCHY", title = "先让重点发光。",
    subtitle = "信息从来不缺。\n缺的是一个被看见的顺序。", meta = "FOCUS IS A DESIGN DECISION.",
    page = 3, total = 8, section = "FIELD NOTES",
  } = {}) {
    const s = p.addSlide();
    s.background = { color: C.canvas };
    aura(s, { x: -0.52, y: 3.86, w: 2.45, h: 2.45, color: C.auraPeach, opacity: 0.74 });
    aura(s, { x: 4.17, y: 0.24, w: 2.2, h: 2.2, color: C.auraBlue, opacity: 0.50 });
    chrome(s, section, page, total);
    chapterMark(s, { cx: 7.84, cy: 2.54, number, scale: 1.0 });
    txt(s, eyebrow, { x: M + 0.035, y: 1.194, w: 5.62, h: 0.20, face: FONT.mono, size: 8.45, bold: true, color: C.primary, spacing: 1.04 });
    txt(s, title, { x: M - 0.015, y: 1.584, w: 5.82, h: 0.73, face: FONT.heading, size: 37.5, bold: true, color: C.ink, lineSpacing: 46, spacing: -0.6 });
    rect(s, { x: M + 0.025, y: 2.512, w: 0.58, h: 0.056, radius: 0.028, fill: C.primary });
    txt(s, subtitle, { x: M + 0.021, y: 2.844, w: 4.85, h: 0.90, size: 15.0, color: C.body, lineSpacing: 25.5 });
    txt(s, meta, { x: M + 0.029, y: 4.215, w: 4.8, h: 0.2, face: FONT.mono, size: 7.45, bold: true, color: C.muted, spacing: 1.04 });
    return s;
  }

  function cards({ eyebrow, title, subtitle = null, items = [], footnote = null, page = 4, total = 8, section = "FIELD NOTES" } = {}) {
    const s = p.addSlide();
    s.background = { color: C.canvas };
    aura(s, { x: 7.48, y: 0.21, w: 2.22, h: 2.22, color: C.auraLilac, opacity: 0.67 });
    aura(s, { x: 2.72, y: -0.36, w: 2.72, h: 2.72, color: C.auraBlue, opacity: 0.38 });
    chrome(s, section, page, total);
    header(s, { eyebrow, title, subtitle });
    const gap = 0.19;
    const cw = (CW - gap * 2) / 3;
    const y = subtitle ? 1.885 : 1.80;
    const ch = 2.84;
    items.slice(0, 3).forEach((it, i) => {
      const x = M + i * (cw + gap);
      const hot = i === 0;
      card(s, { x, y, w: cw, h: ch, accent: hot ? C.primary : null, shadow: softShadow({ opacity: hot ? 0.14 : 0.105, blur: hot ? 19 : 15, offset: hot ? 6 : 4, color: C.shadowDeep }) });
      txt(s, String(i + 1).padStart(2, "0"), { x: x + 0.265, y: y + 0.255, w: 0.48, h: 0.20, face: FONT.mono, size: 8.4, bold: true, color: hot ? C.primary : C.muted, spacing: 0.85 });
      if (it.tag) {
        const tw = it.tagW || Math.max(0.62, 0.172 * it.tag.length + 0.24);
        pill(s, { x: x + 0.262, y: y + 0.543, w: tw, text: it.tag, fill: hot ? C.primarySoft : C.panel, color: hot ? C.primary : C.body, size: 7.7 });
      }
      txt(s, it.title, { x: x + 0.242, y: y + 0.915, w: cw - 0.484, h: 0.72, face: FONT.heading, size: 18.5, bold: true, color: C.ink, lineSpacing: 25.5, spacing: -0.22 });
      txt(s, it.body, { x: x + 0.258, y: y + 1.688, w: cw - 0.516, h: 0.86, size: 11.15, color: C.body, lineSpacing: 17.8 });
      if (it.footer) txt(s, it.footer, { x: x + 0.262, y: y + ch - 0.325, w: cw - 0.524, h: 0.17, face: FONT.mono, size: 6.9, bold: true, color: C.faint, spacing: 0.95 });
    });
    if (footnote) note(s, footnote);
    return s;
  }

  function metrics({ eyebrow, title, metrics = [], footnote = null, page = 5, total = 8, section = "FIELD NOTES" } = {}) {
    const s = p.addSlide();
    s.background = { color: C.canvas };
    aura(s, { x: 6.69, y: 0.20, w: 2.72, h: 2.72, color: C.auraLilac, opacity: 0.66 });
    aura(s, { x: -0.48, y: 3.69, w: 2.72, h: 2.72, color: C.auraBlue, opacity: 0.48 });
    chrome(s, section, page, total);
    header(s, { eyebrow, title });
    const tones = {
      primary: { fill: C.primarySoft, color: C.primary, line: null },
      success: { fill: C.successSoft, color: C.success, line: C.successLine },
      warning: { fill: C.warningSoft, color: C.warning, line: C.warningLine },
      danger: { fill: C.dangerSoft, color: C.dangerText, line: C.dangerLine },
    };
    const gap = 0.19;
    const cw = (CW - gap * 2) / 3;
    const y = 1.77;
    const ch = 2.86;
    metrics.slice(0, 3).forEach((m, i) => {
      const x = M + i * (cw + gap);
      const hot = i === 0;
      const tn = tones[m.tone || "success"] || tones.success;
      card(s, { x, y, w: cw, h: ch, accent: hot ? C.ice300 : null, shadow: softShadow({ opacity: hot ? 0.14 : 0.11, blur: hot ? 19 : 16, offset: hot ? 6 : 4, color: C.shadowDeep }) });
      txt(s, m.kicker || ["RECOGNITION", "MOMENTUM", "COMPLETENESS"][i] || "METRIC", { x: x + 0.272, y: y + 0.267, w: cw - 0.544, h: 0.18, face: FONT.mono, size: 7.25, bold: true, color: hot ? C.primary : C.muted, spacing: 1.02 });
      txt(s, m.value, { x: x + 0.242, y: y + 0.587, w: cw - 0.484, h: 0.80, face: FONT.mono, size: m.valueSize || 47, bold: true, color: m.valueColor || (hot ? C.primary : C.ink), spacing: -1.35, lineSpacing: 53 });
      txt(s, m.label, { x: x + 0.266, y: y + 1.387, w: cw - 0.532, h: 0.30, size: 11.45, bold: true, color: C.inkSoft });
      if (m.desc) txt(s, m.desc, { x: x + 0.266, y: y + 1.697, w: cw - 0.532, h: 0.25, size: 9.3, color: C.muted });
      if (m.delta) {
        const dw = m.deltaW || Math.max(0.98, 0.151 * String(m.delta).length + 0.19);
        pill(s, { x: x + 0.263, y: y + 2.205, w: dw, text: m.delta, fill: tn.fill, color: tn.color, size: 7.5, lineColor: tn.line });
      }
    });
    if (footnote) note(s, footnote);
    return s;
  }

  function bars({ eyebrow, title, rows = [], insight = {}, footnote = null, page = 6, total = 8, section = "FIELD NOTES" } = {}) {
    const s = p.addSlide();
    s.background = { color: C.canvas };
    aura(s, { x: 8.03, y: 0.31, w: 1.9, h: 1.9, color: C.auraLilac, opacity: 0.66 });
    aura(s, { x: 6.04, y: 3.99, w: 2.20, h: 2.20, color: C.auraBlue, opacity: 0.46 });
    aura(s, { x: 8.62, y: 3.0, w: 1.44, h: 1.44, color: C.auraPeach, opacity: 0.78 });
    chrome(s, section, page, total);
    header(s, { eyebrow, title });
    const y = 1.77;
    const h = 2.86;
    const xL = M;
    const wL = 5.66;
    card(s, { x: xL, y, w: wL, h, radius: R.card, shadow: softShadow({ opacity: 0.12, blur: 18, offset: 5, color: C.shadowDeep }), lineTransparency: 38 });
    txt(s, "改版前后 · 示意对比", { x: xL + 0.313, y: y + 0.237, w: 2.9, h: 0.23, size: 10.3, bold: true, color: C.inkSoft });
    // Legend: small markers stay subordinate to the data.
    rect(s, { x: xL + 3.988, y: y + 0.302, w: 0.18, h: 0.062, radius: 0.031, fill: C.railActive });
    txt(s, "之前", { x: xL + 4.207, y: y + 0.257, w: 0.43, h: 0.18, size: 8.0, color: C.muted });
    rect(s, { x: xL + 4.753, y: y + 0.302, w: 0.18, h: 0.062, radius: 0.031, fill: C.primary });
    txt(s, "之后", { x: xL + 4.972, y: y + 0.257, w: 0.43, h: 0.18, size: 8.0, color: C.body });
    const rowX = xL + 0.314;
    const rowW = wL - 0.628;
    rows.slice(0, 3).forEach((r, i) => {
      const ry = y + 0.655 + i * 0.666;
      txt(s, r.label, { x: rowX, y: ry, w: 2.65, h: 0.22, size: 10.6, bold: true, color: C.inkSoft });
      txt(s, String(r.before) + "%", { x: rowX + rowW - 1.11, y: ry - 0.016, w: 0.45, h: 0.22, face: FONT.mono, size: 9.1, bold: true, color: C.muted, align: "right" });
      txt(s, String(r.after) + "%", { x: rowX + rowW - 0.48, y: ry - 0.03, w: 0.48, h: 0.26, face: FONT.mono, size: 11.2, bold: true, color: C.primary, align: "right" });
      rect(s, { x: rowX, y: ry + 0.272, w: rowW, h: 0.071, radius: 0.0355, fill: C.panel });
      rect(s, { x: rowX, y: ry + 0.272, w: rowW * Math.max(0, Math.min(100, r.before)) / 100, h: 0.071, radius: 0.0355, fill: C.railActive });
      rect(s, { x: rowX, y: ry + 0.366, w: rowW, h: 0.083, radius: 0.0415, fill: C.panel });
      rect(s, { x: rowX, y: ry + 0.366, w: rowW * Math.max(0, Math.min(100, r.after)) / 100, h: 0.083, radius: 0.0415, fill: r.afterTone === "warning" ? C.warning : C.primary });
    });
    const tone = insight.tone || "warning";
    const xR = xL + wL + 0.20;
    const wR = W - M - xR;
    card(s, { x: xR, y, w: wR, h, accent: tone === "warning" ? C.warningLine : tone === "danger" ? C.dangerLine : C.successLine, shadow: softShadow({ opacity: 0.115, blur: 18, offset: 5, color: C.shadowDeep }) });
    pill(s, { x: xR + 0.265, y: y + 0.242, w: insight.tagW || 0.80, text: insight.tag || "需关注", fill: tone === "danger" ? C.dangerSoft : tone === "success" ? C.successSoft : C.warningSoft, color: tone === "danger" ? C.dangerText : tone === "success" ? C.success : C.warning, size: 7.7, lineColor: tone === "warning" ? C.warningLine : null });
    txt(s, insight.value || "", { x: xR + 0.235, y: y + 0.655, w: wR - 0.47, h: 0.68, face: FONT.mono, size: insight.valueSize || 39, bold: true, color: tone === "danger" ? C.danger : tone === "success" ? C.success : C.warning, spacing: -1.0, lineSpacing: 46 });
    txt(s, insight.label || "", { x: xR + 0.265, y: y + 1.407, w: wR - 0.53, h: 0.24, size: 11.1, bold: true, color: C.inkSoft });
    txt(s, insight.body || "", { x: xR + 0.265, y: y + 1.789, w: wR - 0.53, h: 0.68, size: 10.45, color: C.body, lineSpacing: 17.4 });
    txt(s, insight.kicker || "INSIGHT  /  01", { x: xR + 0.265, y: y + h - 0.334, w: wR - 0.53, h: 0.16, face: FONT.mono, size: 6.9, bold: true, color: C.muted, spacing: 0.94 });
    if (footnote) note(s, footnote);
    return s;
  }

  function evidence({ eyebrow, title, quote = "", lead = "", verdicts = [], footnote = null, page = 7, total = 8, section = "FIELD NOTES" } = {}) {
    const s = p.addSlide();
    s.background = { color: C.canvas };
    aura(s, { x: 7.35, y: 0.23, w: 2.30, h: 2.30, color: C.auraLilac, opacity: 0.66 });
    aura(s, { x: 4.92, y: 3.19, w: 2.82, h: 2.82, color: C.auraBlue, opacity: 0.46 });
    aura(s, { x: 8.70, y: 3.51, w: 1.78, h: 1.78, color: C.auraPeach, opacity: 0.69 });
    chrome(s, section, page, total);
    header(s, { eyebrow, title });
    const y = 1.77;
    txt(s, quote, { x: M - 0.009, y: y + 0.09, w: 4.52, h: 1.90, face: FONT.heading, size: 26.5, bold: true, color: C.ink, lineSpacing: 36.5, spacing: -0.35 });
    if (lead) txt(s, lead, { x: M + 0.022, y: y + 2.095, w: 4.28, h: 0.33, size: 11.35, color: C.body, lineSpacing: 17 });
    rect(s, { x: M + 0.022, y: y + 2.515, w: 0.51, h: 0.052, radius: 0.026, fill: C.primary });
    const xR = 5.42;
    const wR = W - M - xR;
    const ch = 1.335;
    const gap = 0.18;
    const tones = {
      success: { soft: C.successSoft, line: C.successLine, ink: C.success },
      danger: { soft: C.dangerSoft, line: C.dangerLine, ink: C.danger },
      warning: { soft: C.warningSoft, line: C.warningLine, ink: C.warning },
    };
    verdicts.slice(0, 2).forEach((v, i) => {
      const yy = y + i * (ch + gap);
      const tn = tones[v.tone || (i === 0 ? "success" : "danger")] || tones.success;
      card(s, { x: xR, y: yy, w: wR, h: ch, accent: tn.line, lineTransparency: 0, shadow: softShadow({ opacity: 0.115, blur: 16, offset: 4, color: C.shadowDeep }) });
      pill(s, { x: xR + 0.272, y: yy + 0.215, w: v.tagW || 0.83, h: 0.264, text: v.status || "", fill: tn.soft, color: tn.ink, size: 7.65, lineColor: tn.line });
      txt(s, v.title || "", { x: xR + 0.272, y: yy + 0.573, w: wR - 0.544, h: 0.28, size: 15.0, bold: true, color: C.ink, spacing: -0.15 });
      txt(s, v.body || "", { x: xR + 0.272, y: yy + 0.911, w: wR - 0.544, h: 0.25, size: 10.25, color: C.body, lineSpacing: 16 });
    });
    if (footnote) note(s, footnote);
    return s;
  }

  function closing({
    title = "清晰，是最有力的表达。", tagline = "THANK YOU   /   LUMINOUS", note: sub = "把注意力，还给真正重要的内容。",
    page = 8, total = 8, section = "FIELD NOTES",
  } = {}) {
    const s = p.addSlide();
    s.background = { color: C.canvas };
    aura(s, { x: 3.54, y: 1.56, w: 3.05, h: 2.2, color: C.auraBlue, opacity: 0.73 });
    aura(s, { x: 5.47, y: 1.24, w: 2.0, h: 2.0, color: C.auraLilac, opacity: 0.83 });
    aura(s, { x: 1.33, y: 2.62, w: 1.83, h: 1.83, color: C.auraPeach, opacity: 0.80 });
    aura(s, { x: 8.10, y: -0.40, w: 2.15, h: 2.15, color: C.auraBlue, opacity: 0.37 });
    ring(s, { x: 1.48, y: 0.955, w: 7.04, h: 3.74, rotate: -10, color: C.lineStrong, transparency: 24, width: 0.7 });
    ring(s, { x: 2.19, y: 1.235, w: 5.66, h: 3.22, rotate: 14, color: C.ice400, transparency: 66, width: 0.72 });
    chrome(s, section, page, total);
    txt(s, "CLOSING  /  LUMINOUS", { x: 1.0, y: 1.218, w: 8.0, h: 0.20, face: FONT.mono, size: 8.15, bold: true, color: C.primary, align: "center", spacing: 1.42 });
    txt(s, title, { x: 0.62, y: 1.926, w: 8.76, h: 0.72, face: FONT.heading, size: 35.5, bold: true, color: C.ink, align: "center", lineSpacing: 45, spacing: -0.45 });
    rect(s, { x: 4.725, y: 2.948, w: 0.55, h: 0.052, radius: 0.026, fill: C.primary });
    txt(s, tagline, { x: 1.0, y: 3.208, w: 8.0, h: 0.20, face: FONT.mono, size: 8.2, bold: true, color: C.muted, align: "center", spacing: 2.4 });
    txt(s, sub, { x: 1.15, y: 3.734, w: 7.7, h: 0.32, size: 12.8, color: C.body, align: "center", lineSpacing: 19 });
    return s;
  }

  return {
    p, theme: THEME, shapes: SHAPE, softShadow, glowShadow,
    txt, rect, oval, aura, ring, card, pill, chrome, header, note,
    focusOrb, chapterMark, cover, toc, divider, cards, metrics, bars, evidence, closing,
    async writeFile(path) { return p.writeFile({ fileName: path }); },
  };
}

module.exports = { THEME, createLuminous };
