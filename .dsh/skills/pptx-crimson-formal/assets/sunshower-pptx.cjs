"use strict";

/**
 * Style G · Sunshower Harbor（晴雨渔港）— candidate style, v0.1.0
 * A token-driven, pure-vector PptxGenJS theme extracted from SunshowerHarbor.
 * Tested with pptxgenjs 4.0.1. Canvas: 10 × 5.625 in (LAYOUT_16x9).
 * Original vector artwork only; no upstream images, models or code are bundled.
 */

const THEME = Object.freeze({
  color: Object.freeze({
    ink: "0B2838", inkSoft: "173F48", body: "526E70", muted: "70857F", faint: "9FB3AE",
    line: "BDCFC8", paper: "FAF9F1", ivory: "FFFBDF", white: "FFFFFF", canvas: "F6FFFD",
    sky: "B4F1FC", skySoft: "E3F8FB", aqua: "61CBCA", aquaSoft: "D9F4F2", lagoon: "308B96",
    sea: "0F7E9E", deepSea: "067D94", teal: "196963", tealActive: "00605C", lantern: "367891",
    vermilion: "E93923", vermilionRim: "B62620", sun: "C84528", brass: "E8B965",
    lamp: "FFDF8D", lampCore: "FFCB66", terracotta: "C07449", terracottaLight: "DD875C",
    leaf: "34734F", leafLight: "5F9641", hydrangeaBlue: "5875E4", hydrangeaViolet: "7F58DC",
    hydrangeaRose: "D375A7", shadow: "245853", blush: "FDEBE4", mist: "F1FAF8",
  }),
  font: Object.freeze({ heading: "Noto Serif SC", body: "Noto Sans SC", mono: "Consolas" }),
  radius: Object.freeze({ card: 0.22, panel: 0.28, pill: 0.50, sm: 0.12, md: 0.18, lg: 0.26, xl: 0.34 }),
  slide: Object.freeze({ w: 10, h: 5.625, margin: 0.58, railY: 5.243 }),
});

/**
 * @param {typeof import("pptxgenjs")} PptxGenJS
 * @returns the Sunshower Harbor deck builder; all methods return the builder except slide factories.
 */
function createSunshower(PptxGenJS) {
  const p = new PptxGenJS();
  p.layout = "LAYOUT_16x9";
  p.author = "Sunshower Harbor / Open Design System";
  p.subject = "晴雨渔港 · 太阳雨微缩手作绘本风（候选风格）";
  p.title = "晴雨渔港演示文稿";
  p.company = "Sunshower Harbor";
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
  const softShadow = ({ opacity = 0.14, blur = 16, offset = 4, angle = 90, color = C.shadow } = {}) =>
    ({ type: "outer", color, opacity, blur, offset, angle });
  const glowShadow = ({ opacity = 0.22, blur = 14, offset = 3, angle = 90, color = C.lampCore } = {}) =>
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

  function rect(s, { x, y, w, h, fill, radius = 0, line, shadow, rotate = 0, transparency }) {
    const f = typeof fill === "string" ? { color: fill } : (fill || { color: C.white, transparency: 100 });
    if (transparency !== undefined && f.transparency === undefined) f.transparency = transparency;
    const o = {
      x, y, w, h, radius,
      fill: f,
      line: line || { color: C.line, transparency: 100, width: 0 },
    };
    if (radius > 0) o.rectRadius = radius;
    if (shadow) o.shadow = shadow;
    if (rotate) o.rotate = rotate;
    return s.addShape(radius > 0 ? SHAPE.rounded : SHAPE.rect, o);
  }

  function oval(s, { x, y, w, h = w, fill, line, shadow, rotate = 0, transparency }) {
    const f = typeof fill === "string" ? { color: fill } : (fill || { color: C.white, transparency: 100 });
    if (transparency !== undefined && f.transparency === undefined) f.transparency = transparency;
    const o = {
      x, y, w, h,
      fill: f,
      line: line || { color: C.line, transparency: 100, width: 0 },
    };
    if (shadow) o.shadow = shadow;
    if (rotate) o.rotate = rotate;
    return s.addShape(SHAPE.oval, o);
  }

  /** Soft watercolor-like wash built from nested translucent ovals. */
  function aura(s, { x, y, w, h = w, color = C.sky, opacity = 0.55, steps = 9, spread = 0.42 }) {
    const n = Math.max(4, Math.min(14, steps));
    const unit = 1 - Math.pow(1 - opacity, 1 / n);
    for (let i = n - 1; i >= 0; i--) {
      const grow = spread * (i / (n - 1));
      oval(s, {
        x: x - grow, y: y - grow, w: w + grow * 2, h: h + grow * 2,
        fill: { color, transparency: 100 - 100 * unit },
      });
    }
  }

  function ring(s, { x, y, w, h = w, rotate = 0, color = C.aqua, transparency = 45, width = 0.9 }) {
    oval(s, { x, y, w, h, rotate, line: { color, transparency, width }, fill: { color: C.white, transparency: 100 } });
  }

  function card(s, { x, y, w, h, radius = R.card, fill = C.white, line = C.line, lineTransparency = 30, shadow = softShadow(), accent = null }) {
    rect(s, {
      x, y, w, h, radius, fill,
      line: accent
        ? { color: accent, transparency: 18, width: 1.15 }
        : { color: line, transparency: lineTransparency, width: 0.65 },
      shadow,
    });
  }

  function pill(s, { x, y, w, h = 0.27, text, fill = C.aquaSoft, color = C.teal, size = 8.2, lineColor = null }) {
    rect(s, {
      x, y, w, h, radius: h / 2, fill,
      line: lineColor ? { color: lineColor, transparency: 35, width: 0.6 } : { color: fill, transparency: 100, width: 0 },
    });
    txt(s, text, { x, y, w, h, size, bold: true, color, align: "center", valign: "middle" });
  }

  // ---------- signature motifs ----------
  /** Small original lighthouse mark used in the running header. */
  function lighthouseMark(s, { x, y, scale = 1 }) {
    const k = scale;
    rect(s, { x: x + 0.035 * k, y: y + 0.045 * k, w: 0.11 * k, h: 0.20 * k, radius: 0.025 * k, fill: C.ivory, line: { color: C.inkSoft, transparency: 55, width: 0.5 } });
    rect(s, { x: x + 0.035 * k, y: y + 0.105 * k, w: 0.11 * k, h: 0.045 * k, radius: 0.012 * k, fill: C.vermilion });
    rect(s, { x: x + 0.035 * k, y: y + 0.185 * k, w: 0.11 * k, h: 0.045 * k, radius: 0.012 * k, fill: C.vermilion });
    rect(s, { x: x + 0.022 * k, y: y + 0.035 * k, w: 0.136 * k, h: 0.028 * k, radius: 0.012 * k, fill: C.vermilionRim });
    rect(s, { x: x + 0.05 * k, y: y + 0.005 * k, w: 0.08 * k, h: 0.04 * k, radius: 0.012 * k, fill: C.lantern });
    oval(s, { x: x + 0.075 * k, y: y - 0.012 * k, w: 0.03 * k, h: 0.03 * k, fill: C.lampCore });
    oval(s, { x: x + 0.045 * k, y: y - 0.035 * k, w: 0.09 * k, h: 0.045 * k, fill: C.vermilion });
  }

  /** Hydrangea cluster: four-petal florets in blue / violet / rose. */
  function hydrangea(s, { cx, cy, scale = 1, colors = [C.hydrangeaBlue, C.hydrangeaViolet, C.hydrangeaRose] }) {
    const k = scale;
    oval(s, { x: cx - 0.34 * k, y: cy + 0.02 * k, w: 0.30 * k, h: 0.15 * k, fill: C.leaf, rotate: -24 });
    oval(s, { x: cx + 0.04 * k, y: cy + 0.04 * k, w: 0.30 * k, h: 0.15 * k, fill: C.leafLight, rotate: 22 });
    const dots = [
      [-0.20, -0.10, 0], [-0.02, -0.20, 1], [0.16, -0.08, 0], [-0.10, 0.08, 2],
      [0.10, 0.10, 1], [0.24, 0.06, 2], [-0.26, 0.06, 1], [0.02, -0.02, 0],
    ];
    dots.forEach(([dx, dy, ci]) => {
      oval(s, { x: cx + dx * k - 0.075 * k, y: cy + dy * k - 0.065 * k, w: 0.15 * k, h: 0.13 * k, fill: colors[ci % colors.length], line: { color: C.white, transparency: 55, width: 0.5 } });
      oval(s, { x: cx + dx * k - 0.018 * k, y: cy + dy * k - 0.018 * k, w: 0.036 * k, h: 0.036 * k, fill: C.ivory });
    });
  }

  /**
   * Original vector harbor postcard: sky, sun, clouds, rainbow, sea, breakwater,
   * lighthouse, boathouse, pier, two boats, hydrangeas and rain.
   */
  function harborPostcard(s, { x, y, w, h }) {
    const u = w / 4.4;
    const X = (v) => x + v * u;
    const Y = (v) => y + v * u;
    const S = (v) => v * u;
    // frame + sky
    rect(s, { x, y, w, h, radius: R.lg, fill: C.skySoft, line: { color: C.white, transparency: 8, width: 2.2 }, shadow: softShadow({ opacity: 0.18, blur: 22, offset: 7 }) });
    // sun + halo
    oval(s, { x: X(3.18), y: Y(0.30), w: S(0.78), h: S(0.78), fill: C.lamp, transparency: 72 });
    oval(s, { x: X(3.34), y: Y(0.46), w: S(0.46), h: S(0.46), fill: C.lamp, shadow: glowShadow({ opacity: 0.35, blur: 16, offset: 0 }) });
    // clouds
    [[0.42, 0.42, 0.52], [0.78, 0.34, 0.62], [1.12, 0.46, 0.44], [2.48, 0.72, 0.40], [2.78, 0.64, 0.52], [3.10, 0.76, 0.36]].forEach(([cx, cy, d]) => {
      oval(s, { x: X(cx), y: Y(cy), w: S(d), h: S(d * 0.56), fill: C.white, transparency: 18 });
    });
    // rainbow arcs (lower half hidden by sea)
    [[2.55, 1.95, C.vermilion], [2.28, 1.78, C.brass], [2.01, 1.61, C.hydrangeaBlue]].forEach(([d, hh, col]) => {
      oval(s, { x: X(1.42 - d / 2), y: Y(1.98 - hh), w: S(d), h: S(hh), line: { color: col, transparency: 62, width: 1.5 }, fill: { color: C.white, transparency: 100 } });
    });
    // distant hills
    oval(s, { x: X(0.10), y: Y(1.62), w: S(1.30), h: S(0.62), fill: C.aqua, transparency: 62 });
    oval(s, { x: X(1.05), y: Y(1.72), w: S(1.10), h: S(0.48), fill: C.lagoon, transparency: 72 });
    // sea
    rect(s, { x: X(0.02), y: Y(1.98), w: S(4.36), h: S(1.50), radius: R.md, fill: C.aqua });
    rect(s, { x: X(0.02), y: Y(2.62), w: S(4.36), h: S(0.86), radius: R.md, fill: C.lagoon, transparency: 28 });
    rect(s, { x: X(0.02), y: Y(3.08), w: S(4.36), h: S(0.40), radius: R.md, fill: C.sea, transparency: 38 });
    // wave strokes
    [[0.28, 2.22, 0.62], [1.02, 2.38, 0.48], [2.28, 2.20, 0.70], [3.02, 2.48, 0.52], [0.62, 2.86, 0.74], [1.78, 3.02, 0.58], [2.86, 3.18, 0.66], [3.42, 2.86, 0.42]].forEach(([cx, cy, ww]) => {
      rect(s, { x: X(cx), y: Y(cy), w: S(ww), h: S(0.035), radius: S(0.0175), fill: C.white, transparency: 58 });
    });
    // breakwater
    rect(s, { x: X(2.52), y: Y(1.94), w: S(1.78), h: S(0.24), radius: S(0.07), fill: C.line, line: { color: C.white, transparency: 40, width: 0.8 } });
    rect(s, { x: X(2.52), y: Y(2.10), w: S(1.78), h: S(0.10), radius: S(0.04), fill: C.muted, transparency: 35 });
    // boathouse
    rect(s, { x: X(0.30), y: Y(1.50), w: S(0.92), h: S(0.46), radius: S(0.05), fill: C.ivory, line: { color: C.inkSoft, transparency: 70, width: 0.6 } });
    rect(s, { x: X(0.22), y: Y(1.40), w: S(1.08), h: S(0.17), radius: S(0.06), fill: C.terracotta });
    rect(s, { x: X(0.22), y: Y(1.40), w: S(1.08), h: S(0.06), radius: S(0.03), fill: C.terracottaLight });
    rect(s, { x: X(0.46), y: Y(1.68), w: S(0.20), h: S(0.28), radius: S(0.04), fill: C.lantern });
    oval(s, { x: X(0.92), y: Y(1.64), w: S(0.16), h: S(0.16), fill: C.lamp, line: { color: C.terracotta, width: 0.8, transparency: 20 } });
    // lighthouse
    const lx = 3.62;
    rect(s, { x: X(lx - 0.20), y: Y(0.86), w: S(0.40), h: S(1.10), radius: S(0.07), fill: C.ivory, line: { color: C.inkSoft, transparency: 62, width: 0.7 } });
    rect(s, { x: X(lx - 0.185), y: Y(1.08), w: S(0.37), h: S(0.17), radius: S(0.03), fill: C.vermilion });
    rect(s, { x: X(lx - 0.17), y: Y(1.42), w: S(0.34), h: S(0.17), radius: S(0.03), fill: C.vermilion });
    rect(s, { x: X(lx - 0.25), y: Y(0.80), w: S(0.50), h: S(0.075), radius: S(0.03), fill: C.vermilionRim });
    rect(s, { x: X(lx - 0.14), y: Y(0.60), w: S(0.28), h: S(0.21), radius: S(0.04), fill: C.lantern });
    oval(s, { x: X(lx - 0.075), y: Y(0.635), w: S(0.15), h: S(0.15), fill: C.lampCore, shadow: glowShadow({ opacity: 0.4, blur: 12, offset: 0 }) });
    oval(s, { x: X(lx - 0.18), y: Y(0.49), w: S(0.36), h: S(0.20), fill: C.vermilion });
    oval(s, { x: X(lx - 0.035), y: Y(0.44), w: S(0.07), h: S(0.07), fill: C.brass });
    // light rays
    rect(s, { x: X(lx - 0.62), y: Y(0.66), w: S(0.50), h: S(0.045), radius: S(0.022), fill: C.lamp, transparency: 55, rotate: 24 });
    rect(s, { x: X(lx + 0.12), y: Y(0.66), w: S(0.50), h: S(0.045), radius: S(0.022), fill: C.lamp, transparency: 55, rotate: -24 });
    // pier
    rect(s, { x: X(0.06), y: Y(2.16), w: S(1.42), h: S(0.085), radius: S(0.03), fill: C.terracottaLight });
    [0.18, 0.52, 0.86, 1.20].forEach((px) => rect(s, { x: X(px), y: Y(2.22), w: S(0.055), h: S(0.26), radius: S(0.02), fill: C.terracotta }));
    // boats
    function boat(bx, by, k) {
      rect(s, { x: X(bx), y: Y(by), w: S(0.62 * k), h: S(0.16 * k), radius: S(0.07 * k), fill: C.white, line: { color: C.inkSoft, transparency: 55, width: 0.6 } });
      rect(s, { x: X(bx + 0.02), y: Y(by + 0.095 * k), w: S(0.58 * k), h: S(0.045 * k), radius: S(0.02 * k), fill: C.vermilion });
      rect(s, { x: X(bx + 0.20), y: Y(by - 0.15 * k), w: S(0.24 * k), h: S(0.17 * k), radius: S(0.04 * k), fill: C.aquaSoft, line: { color: C.lantern, transparency: 30, width: 0.6 } });
      rect(s, { x: X(bx + 0.30), y: Y(by - 0.34 * k), w: S(0.03 * k), h: S(0.22 * k), radius: S(0.015 * k), fill: C.inkSoft });
      oval(s, { x: X(bx + 0.24), y: Y(by - 0.10 * k), w: S(0.07 * k), h: S(0.07 * k), fill: C.lamp });
    }
    boat(1.28, 2.48, 1.0);
    boat(2.18, 2.78, 0.86);
    // hydrangeas foreground
    hydrangea(s, { cx: X(0.42), cy: Y(3.18), scale: S(0.92) });
    hydrangea(s, { cx: X(0.92), cy: Y(3.34), scale: S(0.62), colors: [C.hydrangeaRose, C.hydrangeaBlue, C.hydrangeaViolet] });
    // rain strokes
    [[0.55, 0.95, 0.16], [0.92, 1.18, 0.13], [1.42, 0.82, 0.15], [1.78, 1.22, 0.12], [2.22, 0.98, 0.16], [2.62, 1.30, 0.12], [3.02, 1.02, 0.14], [3.34, 1.34, 0.12], [0.30, 1.32, 0.12], [1.10, 1.48, 0.11]].forEach(([rx, ry, len]) => {
      rect(s, { x: X(rx), y: Y(ry), w: S(0.028), h: S(len), radius: S(0.014), fill: C.white, transparency: 42, rotate: 22 });
    });
    // caption pill
    pill(s, { x: X(0.18), y: Y(0.16), w: S(1.22), h: S(0.25), text: "NAGIURA  ·  16:27", fill: C.white, color: C.teal, size: 7.2 });
  }

  function chrome(s, section, page, total) {
    lighthouseMark(s, { x: M, y: 0.305, scale: 1.0 });
    txt(s, "SUNSHOWER HARBOR  /  " + section, { x: M + 0.24, y: 0.302, w: 5.6, h: 0.18, face: FONT.mono, size: 7.3, bold: true, color: C.teal, spacing: 0.95 });
    txt(s, String(page).padStart(2, "0") + "  /  " + String(total).padStart(2, "0"), { x: W - M - 1.5, y: 0.302, w: 1.5, h: 0.18, face: FONT.mono, size: 7.3, color: C.muted, align: "right", spacing: 0.55 });
    rect(s, { x: M, y: THEME.slide.railY, w: CW, h: 0.032, radius: 0.016, fill: C.aquaSoft });
    const fillW = CW * Math.min(page, total) / total;
    rect(s, { x: M, y: THEME.slide.railY, w: fillW, h: 0.032, radius: 0.016, fill: C.aqua });
    oval(s, { x: M + fillW - 0.055, y: THEME.slide.railY - 0.039, w: 0.11, h: 0.11, fill: C.vermilion, line: { color: C.white, width: 1.0, transparency: 0 } });
  }

  function header(s, { eyebrow, title, subtitle, titleSize = 28, titleW = 8.7 }) {
    txt(s, eyebrow, { x: M + 0.01, y: 0.696, w: 8.3, h: 0.18, face: FONT.mono, size: 8.1, bold: true, color: C.teal, spacing: 1.05 });
    txt(s, title, { x: M - 0.014, y: 0.912, w: titleW, h: 0.52, face: FONT.heading, size: titleSize, bold: true, color: C.ink, lineSpacing: 36 });
    if (subtitle) txt(s, subtitle, { x: M, y: 1.445, w: titleW, h: 0.27, size: 11.1, color: C.body, lineSpacing: 16 });
  }

  function note(s, text) {
    txt(s, text, { x: M, y: 4.806, w: CW, h: 0.22, size: 8.5, color: C.muted, spacing: 0.12 });
  }

  function chapterMark(s, { cx, cy, number, scale = 1 }) {
    const k = scale;
    aura(s, { x: cx - 1.55 * k, y: cy - 1.55 * k, w: 3.1 * k, h: 3.1 * k, color: C.sky, opacity: 0.62 });
    aura(s, { x: cx - 0.95 * k, y: cy + 0.10 * k, w: 1.9 * k, h: 1.9 * k, color: C.lamp, opacity: 0.42 });
    ring(s, { x: cx - 1.52 * k, y: cy - 0.80 * k, w: 3.04 * k, h: 1.60 * k, rotate: -22, color: C.aqua, transparency: 35, width: 1.0 });
    ring(s, { x: cx - 0.90 * k, y: cy - 1.50 * k, w: 1.80 * k, h: 3.0 * k, rotate: 24, color: C.lagoon, transparency: 62, width: 0.8 });
    oval(s, {
      x: cx - 1.02 * k, y: cy - 1.02 * k, w: 2.04 * k, h: 2.04 * k,
      fill: { color: C.ivory }, line: { color: C.white, transparency: 5, width: 1.6 },
      shadow: softShadow({ opacity: 0.16, blur: 22, offset: 7 }),
    });
    oval(s, { x: cx - 0.86 * k, y: cy - 0.86 * k, w: 1.72 * k, h: 1.72 * k, line: { color: C.aqua, transparency: 55, width: 1.0 }, fill: { color: C.white, transparency: 100 } });
    txt(s, number, { x: cx - 1.0 * k, y: cy - 0.50 * k, w: 2.0 * k, h: 1.0 * k, face: FONT.heading, size: 66 * k, bold: true, color: C.sea, align: "center", valign: "middle", spacing: -1.5 });
    hydrangea(s, { cx: cx + 1.28 * k, cy: cy + 0.62 * k, scale: 0.62 * k });
    oval(s, { x: cx + 1.30 * k, y: cy - 0.42 * k, w: 0.15 * k, h: 0.15 * k, fill: C.vermilion });
    oval(s, { x: cx - 1.42 * k, y: cy + 0.36 * k, w: 0.10 * k, h: 0.10 * k, fill: C.brass });
  }

  // ---------- slide templates ----------
  function cover({
    eyebrow = "A RAINY-SUMMER HARBOR  /  2026",
    title = "把一场太阳雨，\n装进渔港。",
    subtitle = "青绿海水、朱红灯塔、奶油纸感。\n把微缩手作的温度，带进每一次讲述。",
    meta = "SUNSHOWER HARBOR   /   CANDIDATE STYLE  G",
    page = 1, total = 8, section = "FIELD NOTES",
  } = {}) {
    const s = p.addSlide();
    s.background = { color: C.paper };
    aura(s, { x: 6.10, y: 0.30, w: 3.2, h: 3.2, color: C.sky, opacity: 0.55 });
    aura(s, { x: 8.20, y: 2.70, w: 1.8, h: 1.8, color: C.lamp, opacity: 0.55 });
    aura(s, { x: -0.55, y: 3.55, w: 2.4, h: 2.4, color: C.aquaSoft, opacity: 0.75 });
    chrome(s, section, page, total);
    harborPostcard(s, { x: 5.02, y: 0.98, w: 4.40, h: 3.62 });
    txt(s, eyebrow, { x: M + 0.045, y: 1.095, w: 4.8, h: 0.20, face: FONT.mono, size: 8.5, bold: true, color: C.teal, spacing: 1.3 });
    txt(s, title, { x: M - 0.014, y: 1.452, w: 4.55, h: 1.47, face: FONT.heading, size: 40, bold: true, color: C.ink, lineSpacing: 50, spacing: -0.4 });
    txt(s, subtitle, { x: M + 0.025, y: 3.085, w: 4.35, h: 0.72, size: 13.2, color: C.body, lineSpacing: 22.5 });
    rect(s, { x: M + 0.025, y: 4.02, w: 0.58, h: 0.055, radius: 0.0275, fill: C.vermilion });
    txt(s, meta, { x: M + 0.025, y: 4.242, w: 4.6, h: 0.2, face: FONT.mono, size: 7.3, bold: true, color: C.muted, spacing: 1.07 });
    return s;
  }

  function toc({
    eyebrow = "CONTENTS  /  目录", title = "从一场雨，\n到一座港。", lead = "先看色彩与光，\n再看它如何落到版面上。",
    items = [], page = 2, total = 8, section = "FIELD NOTES",
  } = {}) {
    const s = p.addSlide();
    s.background = { color: C.paper };
    aura(s, { x: 7.17, y: 0.29, w: 2.72, h: 2.72, color: C.sky, opacity: 0.55 });
    aura(s, { x: 8.74, y: 3.54, w: 1.74, h: 1.74, color: C.lamp, opacity: 0.55 });
    chrome(s, section, page, total);
    txt(s, eyebrow, { x: M + 0.035, y: 1.065, w: 3.15, h: 0.20, face: FONT.mono, size: 8.4, bold: true, color: C.teal, spacing: 1.05 });
    txt(s, title, { x: M - 0.012, y: 1.438, w: 3.25, h: 1.28, face: FONT.heading, size: 32.5, bold: true, color: C.ink, lineSpacing: 42, spacing: -0.35 });
    txt(s, lead, { x: M + 0.02, y: 3.082, w: 3.22, h: 0.73, size: 12.0, color: C.body, lineSpacing: 19.5 });
    rect(s, { x: M + 0.02, y: 4.323, w: 0.55, h: 0.052, radius: 0.026, fill: C.vermilion });
    card(s, { x: 3.91, y: 0.946, w: 5.51, h: 3.99, radius: R.xl, shadow: softShadow({ opacity: 0.14, blur: 21, offset: 6 }), lineTransparency: 48 });
    const startY = 1.178;
    const rowH = 0.887;
    const shown = items.slice(0, 4);
    shown.forEach((it, i) => {
      const y = startY + i * rowH;
      const active = it.active === true || (it.active === undefined && i === 0);
      rect(s, { x: 4.23, y: y + 0.048, w: 0.445, h: 0.302, radius: 0.105, fill: active ? C.aquaSoft : C.mist });
      txt(s, String(i + 1).padStart(2, "0"), { x: 4.23, y: y + 0.066, w: 0.445, h: 0.25, face: FONT.mono, size: 8.7, bold: active, color: active ? C.vermilion : C.muted, align: "center", valign: "middle", spacing: 0.45 });
      txt(s, it.title, { x: 4.91, y: y + 0.035, w: 2.72, h: 0.31, size: 15.0, bold: true, color: C.ink, lineSpacing: 20 });
      if (it.desc) txt(s, it.desc, { x: 7.40, y: y + 0.083, w: 1.68, h: 0.24, size: 9.0, color: C.muted, align: "right" });
      if (i < shown.length - 1) rect(s, { x: 4.23, y: y + rowH - 0.123, w: 4.87, h: 0.009, radius: 0.0045, fill: C.line });
    });
    return s;
  }

  function divider({
    number = "01", eyebrow = "CHAPTER 01  /  COLOR & LIGHT", title = "先让海风，吹进来。",
    subtitle = "高明度的青绿铺开空气，\n朱红只留给最想被看见的那一处。", meta = "BRIGHT WATER. SMALL VERMILION.",
    page = 3, total = 8, section = "FIELD NOTES",
  } = {}) {
    const s = p.addSlide();
    s.background = { color: C.paper };
    aura(s, { x: -0.52, y: 3.86, w: 2.45, h: 2.45, color: C.aquaSoft, opacity: 0.75 });
    aura(s, { x: 4.17, y: 0.24, w: 2.2, h: 2.2, color: C.sky, opacity: 0.45 });
    chrome(s, section, page, total);
    chapterMark(s, { cx: 7.84, cy: 2.54, number, scale: 1.0 });
    txt(s, eyebrow, { x: M + 0.035, y: 1.194, w: 5.62, h: 0.20, face: FONT.mono, size: 8.45, bold: true, color: C.teal, spacing: 1.04 });
    txt(s, title, { x: M - 0.015, y: 1.584, w: 5.82, h: 0.73, face: FONT.heading, size: 37.5, bold: true, color: C.ink, lineSpacing: 46, spacing: -0.4 });
    rect(s, { x: M + 0.025, y: 2.512, w: 0.58, h: 0.056, radius: 0.028, fill: C.vermilion });
    txt(s, subtitle, { x: M + 0.021, y: 2.844, w: 4.85, h: 0.90, size: 15.0, color: C.body, lineSpacing: 25.5 });
    txt(s, meta, { x: M + 0.029, y: 4.215, w: 4.8, h: 0.2, face: FONT.mono, size: 7.45, bold: true, color: C.muted, spacing: 1.04 });
    return s;
  }

  function cards({ eyebrow, title, subtitle = null, items = [], footnote = null, page = 4, total = 8, section = "FIELD NOTES" } = {}) {
    const s = p.addSlide();
    s.background = { color: C.paper };
    aura(s, { x: 7.48, y: 0.21, w: 2.22, h: 2.22, color: C.sky, opacity: 0.50 });
    aura(s, { x: 2.72, y: -0.36, w: 2.72, h: 2.72, color: C.aquaSoft, opacity: 0.55 });
    chrome(s, section, page, total);
    header(s, { eyebrow, title, subtitle });
    const gap = 0.19;
    const cw = (CW - gap * 2) / 3;
    const y = subtitle ? 1.885 : 1.80;
    const ch = 2.84;
    const accents = [C.vermilion, C.aqua, C.teal];
    items.slice(0, 3).forEach((it, i) => {
      const x = M + i * (cw + gap);
      const hot = i === 0;
      card(s, { x, y, w: cw, h: ch, accent: accents[i % accents.length], shadow: softShadow({ opacity: hot ? 0.16 : 0.11, blur: hot ? 19 : 15, offset: hot ? 6 : 4 }) });
      rect(s, { x: x + 0.26, y: y + 0.235, w: 0.42, h: 0.055, radius: 0.0275, fill: accents[i % accents.length] });
      txt(s, String(i + 1).padStart(2, "0"), { x: x + 0.265, y: y + 0.335, w: 0.48, h: 0.20, face: FONT.mono, size: 8.4, bold: true, color: hot ? C.vermilion : C.muted, spacing: 0.85 });
      if (it.tag) {
        const tw = it.tagW || Math.max(0.62, 0.172 * it.tag.length + 0.24);
        pill(s, { x: x + 0.262, y: y + 0.585, w: tw, text: it.tag, fill: hot ? C.blush : C.aquaSoft, color: hot ? C.vermilionRim : C.teal, size: 7.7 });
      }
      txt(s, it.title, { x: x + 0.242, y: y + 0.945, w: cw - 0.484, h: 0.72, face: FONT.heading, size: 18.5, bold: true, color: C.ink, lineSpacing: 25.5, spacing: -0.2 });
      txt(s, it.body, { x: x + 0.258, y: y + 1.705, w: cw - 0.516, h: 0.86, size: 11.15, color: C.body, lineSpacing: 17.8 });
      if (it.footer) txt(s, it.footer, { x: x + 0.262, y: y + ch - 0.325, w: cw - 0.524, h: 0.17, face: FONT.mono, size: 6.9, bold: true, color: C.faint, spacing: 0.95 });
    });
    if (footnote) note(s, footnote);
    return s;
  }

  function metrics({ eyebrow, title, metrics = [], footnote = null, page = 5, total = 8, section = "FIELD NOTES" } = {}) {
    const s = p.addSlide();
    s.background = { color: C.paper };
    aura(s, { x: 6.69, y: 0.20, w: 2.72, h: 2.72, color: C.sky, opacity: 0.50 });
    aura(s, { x: -0.48, y: 3.69, w: 2.72, h: 2.72, color: C.aquaSoft, opacity: 0.60 });
    chrome(s, section, page, total);
    header(s, { eyebrow, title });
    const tones = {
      sea: { fill: C.aquaSoft, color: C.teal, line: null },
      vermilion: { fill: C.blush, color: C.vermilionRim, line: null },
      lamp: { fill: C.ivory, color: C.terracotta, line: C.brass },
    };
    const gap = 0.19;
    const cw = (CW - gap * 2) / 3;
    const y = 1.77;
    const ch = 2.86;
    metrics.slice(0, 3).forEach((m, i) => {
      const x = M + i * (cw + gap);
      const hot = i === 0;
      const tn = tones[m.tone || "sea"] || tones.sea;
      card(s, { x, y, w: cw, h: ch, accent: hot ? C.aqua : null, shadow: softShadow({ opacity: hot ? 0.16 : 0.11, blur: hot ? 19 : 16, offset: hot ? 6 : 4 }) });
      txt(s, m.kicker || ["SKY & SEA", "VERMILION", "PAPER & LIGHT"][i] || "METRIC", { x: x + 0.272, y: y + 0.267, w: cw - 0.544, h: 0.18, face: FONT.mono, size: 7.25, bold: true, color: hot ? C.teal : C.muted, spacing: 1.02 });
      txt(s, m.value, { x: x + 0.242, y: y + 0.587, w: cw - 0.484, h: 0.80, face: FONT.heading, size: m.valueSize || 44, bold: true, color: m.valueColor || (hot ? C.sea : C.ink), spacing: -1.0, lineSpacing: 53 });
      txt(s, m.label, { x: x + 0.266, y: y + 1.387, w: cw - 0.532, h: 0.30, size: 11.45, bold: true, color: C.inkSoft });
      if (m.desc) txt(s, m.desc, { x: x + 0.266, y: y + 1.697, w: cw - 0.532, h: 0.25, size: 9.3, color: C.muted });
      if (m.delta) {
        const dw = m.deltaW || Math.max(0.98, 0.151 * String(m.delta).length + 0.19);
        pill(s, { x: x + 0.263, y: y + 2.205, w: dw, text: m.delta, fill: tn.fill, color: tn.color, size: 7.5, lineColor: tn.line });
      }
      // small wave motif
      rect(s, { x: x + cw - 0.92, y: y + ch - 0.30, w: 0.56, h: 0.045, radius: 0.0225, fill: C.aqua, transparency: 45 });
      rect(s, { x: x + cw - 0.78, y: y + ch - 0.20, w: 0.42, h: 0.045, radius: 0.0225, fill: C.aqua, transparency: 65 });
    });
    if (footnote) note(s, footnote);
    return s;
  }

  function bars({ eyebrow, title, rows = [], insight = {}, footnote = null, page = 6, total = 8, section = "FIELD NOTES" } = {}) {
    const s = p.addSlide();
    s.background = { color: C.paper };
    aura(s, { x: 8.03, y: 0.31, w: 1.9, h: 1.9, color: C.sky, opacity: 0.50 });
    aura(s, { x: 6.04, y: 3.99, w: 2.20, h: 2.20, color: C.aquaSoft, opacity: 0.60 });
    aura(s, { x: 8.62, y: 3.0, w: 1.44, h: 1.44, color: C.lamp, opacity: 0.45 });
    chrome(s, section, page, total);
    header(s, { eyebrow, title });
    const y = 1.77;
    const h = 2.86;
    const xL = M;
    const wL = 5.66;
    card(s, { x: xL, y, w: wL, h, radius: R.card, shadow: softShadow({ opacity: 0.13, blur: 18, offset: 5 }), lineTransparency: 38 });
    txt(s, "改版前后 · 示意对比", { x: xL + 0.313, y: y + 0.237, w: 2.9, h: 0.23, size: 10.3, bold: true, color: C.inkSoft });
    rect(s, { x: xL + 3.988, y: y + 0.302, w: 0.18, h: 0.062, radius: 0.031, fill: C.line });
    txt(s, "之前", { x: xL + 4.207, y: y + 0.257, w: 0.43, h: 0.18, size: 8.0, color: C.muted });
    rect(s, { x: xL + 4.753, y: y + 0.302, w: 0.18, h: 0.062, radius: 0.031, fill: C.sea });
    txt(s, "之后", { x: xL + 4.972, y: y + 0.257, w: 0.43, h: 0.18, size: 8.0, color: C.body });
    const rowX = xL + 0.314;
    const rowW = wL - 0.628;
    rows.slice(0, 3).forEach((r, i) => {
      const ry = y + 0.655 + i * 0.666;
      txt(s, r.label, { x: rowX, y: ry, w: 2.65, h: 0.22, size: 10.6, bold: true, color: C.inkSoft });
      txt(s, String(r.before) + "%", { x: rowX + rowW - 1.11, y: ry - 0.016, w: 0.45, h: 0.22, face: FONT.mono, size: 9.1, bold: true, color: C.muted, align: "right" });
      txt(s, String(r.after) + "%", { x: rowX + rowW - 0.48, y: ry - 0.03, w: 0.48, h: 0.26, face: FONT.mono, size: 11.2, bold: true, color: C.sea, align: "right" });
      rect(s, { x: rowX, y: ry + 0.272, w: rowW, h: 0.071, radius: 0.0355, fill: C.aquaSoft });
      rect(s, { x: rowX, y: ry + 0.272, w: rowW * Math.max(0, Math.min(100, r.before)) / 100, h: 0.071, radius: 0.0355, fill: C.line });
      rect(s, { x: rowX, y: ry + 0.366, w: rowW, h: 0.083, radius: 0.0415, fill: C.aquaSoft });
      rect(s, { x: rowX, y: ry + 0.366, w: rowW * Math.max(0, Math.min(100, r.after)) / 100, h: 0.083, radius: 0.0415, fill: r.afterTone === "warning" ? C.vermilion : C.sea });
    });
    const tone = insight.tone || "warning";
    const xR = xL + wL + 0.20;
    const wR = W - M - xR;
    card(s, { x: xR, y, w: wR, h, accent: tone === "warning" ? C.vermilion : tone === "danger" ? C.vermilionRim : C.aqua, shadow: softShadow({ opacity: 0.12, blur: 18, offset: 5 }) });
    pill(s, { x: xR + 0.265, y: y + 0.242, w: insight.tagW || 0.80, text: insight.tag || "需关注", fill: tone === "warning" ? C.blush : tone === "success" ? C.aquaSoft : C.blush, color: tone === "warning" ? C.vermilionRim : tone === "success" ? C.teal : C.vermilionRim, size: 7.7, lineColor: tone === "warning" ? C.vermilion : null });
    txt(s, insight.value || "", { x: xR + 0.235, y: y + 0.655, w: wR - 0.47, h: 0.68, face: FONT.heading, size: insight.valueSize || 38, bold: true, color: tone === "danger" ? C.vermilionRim : tone === "success" ? C.teal : C.vermilion, spacing: -0.8, lineSpacing: 46 });
    txt(s, insight.label || "", { x: xR + 0.265, y: y + 1.407, w: wR - 0.53, h: 0.24, size: 11.1, bold: true, color: C.inkSoft });
    txt(s, insight.body || "", { x: xR + 0.265, y: y + 1.789, w: wR - 0.53, h: 0.68, size: 10.45, color: C.body, lineSpacing: 17.4 });
    txt(s, insight.kicker || "INSIGHT  /  01", { x: xR + 0.265, y: y + h - 0.334, w: wR - 0.53, h: 0.16, face: FONT.mono, size: 6.9, bold: true, color: C.muted, spacing: 0.94 });
    if (footnote) note(s, footnote);
    return s;
  }

  function evidence({ eyebrow, title, quote = "", lead = "", verdicts = [], footnote = null, page = 7, total = 8, section = "FIELD NOTES" } = {}) {
    const s = p.addSlide();
    s.background = { color: C.paper };
    aura(s, { x: 7.35, y: 0.23, w: 2.30, h: 2.30, color: C.sky, opacity: 0.50 });
    aura(s, { x: 4.92, y: 3.19, w: 2.82, h: 2.82, color: C.aquaSoft, opacity: 0.60 });
    aura(s, { x: 8.70, y: 3.51, w: 1.78, h: 1.78, color: C.lamp, opacity: 0.45 });
    chrome(s, section, page, total);
    header(s, { eyebrow, title });
    const y = 1.77;
    txt(s, quote, { x: M - 0.009, y: y + 0.09, w: 4.52, h: 1.90, face: FONT.heading, size: 26.5, bold: true, color: C.ink, lineSpacing: 36.5, spacing: -0.3 });
    if (lead) txt(s, lead, { x: M + 0.022, y: y + 2.095, w: 4.28, h: 0.33, size: 11.35, color: C.body, lineSpacing: 17 });
    rect(s, { x: M + 0.022, y: y + 2.515, w: 0.51, h: 0.052, radius: 0.026, fill: C.vermilion });
    const xR = 5.42;
    const wR = W - M - xR;
    const ch = 1.40;
    const gap = 0.14;
    const tones = {
      success: { soft: C.aquaSoft, line: C.aqua, ink: C.teal },
      danger: { soft: C.blush, line: C.vermilion, ink: C.vermilionRim },
      warning: { soft: C.ivory, line: C.brass, ink: C.terracotta },
    };
    verdicts.slice(0, 2).forEach((v, i) => {
      const yy = y + i * (ch + gap);
      const tn = tones[v.tone || (i === 0 ? "success" : "danger")] || tones.success;
      card(s, { x: xR, y: yy, w: wR, h: ch, accent: tn.line, lineTransparency: 0, shadow: softShadow({ opacity: 0.12, blur: 16, offset: 4 }) });
      pill(s, { x: xR + 0.272, y: yy + 0.19, w: v.tagW || 0.83, h: 0.264, text: v.status || "", fill: tn.soft, color: tn.ink, size: 7.65, lineColor: tn.line });
      txt(s, v.title || "", { x: xR + 0.272, y: yy + 0.535, w: wR - 0.544, h: 0.28, size: 15.0, bold: true, color: C.ink, spacing: -0.15 });
      txt(s, v.body || "", { x: xR + 0.272, y: yy + 0.855, w: wR - 0.544, h: 0.46, size: 9.9, color: C.body, lineSpacing: 14.8 });
    });
    if (footnote) note(s, footnote);
    return s;
  }

  function closing({
    title = "雨停之前，灯塔先亮。", tagline = "THANK YOU   /   SUNSHOWER HARBOR", note: sub = "把一场太阳雨，留在讲述的最后一页。",
    page = 8, total = 8, section = "FIELD NOTES",
  } = {}) {
    const s = p.addSlide();
    s.background = { color: C.paper };
    aura(s, { x: 3.54, y: 1.56, w: 3.05, h: 2.2, color: C.sky, opacity: 0.55 });
    aura(s, { x: 5.47, y: 1.24, w: 2.0, h: 2.0, color: C.lamp, opacity: 0.55 });
    aura(s, { x: 1.33, y: 2.62, w: 1.83, h: 1.83, color: C.aquaSoft, opacity: 0.70 });
    aura(s, { x: 8.10, y: -0.40, w: 2.15, h: 2.15, color: C.sky, opacity: 0.40 });
    ring(s, { x: 1.48, y: 0.955, w: 7.04, h: 3.74, rotate: -10, color: C.aqua, transparency: 45, width: 0.8 });
    ring(s, { x: 2.19, y: 1.235, w: 5.66, h: 3.22, rotate: 14, color: C.lamp, transparency: 45, width: 0.8 });
    chrome(s, section, page, total);
    lighthouseMark(s, { x: 4.86, y: 1.10, scale: 1.35 });
    txt(s, "CLOSING  /  SUNSHOWER HARBOR", { x: 1.0, y: 1.50, w: 8.0, h: 0.20, face: FONT.mono, size: 8.15, bold: true, color: C.teal, align: "center", spacing: 1.42 });
    txt(s, title, { x: 0.62, y: 1.926, w: 8.76, h: 0.72, face: FONT.heading, size: 35.5, bold: true, color: C.ink, align: "center", lineSpacing: 45, spacing: -0.35 });
    rect(s, { x: 4.725, y: 2.948, w: 0.55, h: 0.052, radius: 0.026, fill: C.vermilion });
    txt(s, tagline, { x: 1.0, y: 3.208, w: 8.0, h: 0.20, face: FONT.mono, size: 8.2, bold: true, color: C.muted, align: "center", spacing: 2.4 });
    txt(s, sub, { x: 1.15, y: 3.734, w: 7.7, h: 0.32, size: 12.8, color: C.body, align: "center", lineSpacing: 19 });
    hydrangea(s, { cx: 1.05, cy: 4.42, scale: 0.72 });
    hydrangea(s, { cx: 8.95, cy: 4.42, scale: 0.72, colors: [C.hydrangeaRose, C.hydrangeaBlue, C.hydrangeaViolet] });
    return s;
  }

  return {
    p, theme: THEME, shapes: SHAPE, softShadow, glowShadow,
    txt, rect, oval, aura, ring, card, pill, chrome, header, note,
    lighthouseMark, hydrangea, harborPostcard, chapterMark,
    cover, toc, divider, cards, metrics, bars, evidence, closing,
    async writeFile(path) { return p.writeFile({ fileName: path }); },
  };
}

module.exports = { THEME, createSunshower };
