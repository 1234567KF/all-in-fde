/* 晴雨渔港 · Sunshower Harbor — deterministic Canvas 2D scene assets.
   Original code-drawn interpretation; no upstream images or code are bundled.
   Browser: window.SHAssets · Node: require("./sh-assets.js") for pure helpers. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SHAssets = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const TAU = Math.PI * 2;
  const DESIGN = Object.freeze({ w: 1120, h: 760 });

  // Palette mirrors assets/sunshower-tokens.json (validated by scripts/validate.py).
  const P = Object.freeze({
    skyTop: "#B4F1FC", skyMid: "#CFF4FA", skyHorizon: "#F6FFFD", sunGlow: "#FFF3C4",
    cloud: "#FFF7F0", cloudShade: "#D9F4F2",
    seaShallow: "#70E8E0", seaAqua: "#61CBCA", seaLagoon: "#308B96", seaMid: "#0F7E9E", seaDeep: "#067D94",
    foam: "#F6FFFD", seaLight: "#CEF2F6",
    ink: "#0B2838", inkSoft: "#173F48", ivory: "#FFFBDF", white: "#FFFFFF",
    vermilion: "#E93923", vermilionRim: "#B62620", vermilionRail: "#A33425",
    brass: "#E8B965", lamp: "#FFDF8D", lampCore: "#FFCB66", lampHot: "#FFFFEB",
    teal: "#196963", lantern: "#367891", door: "#2A7376", doorDeep: "#344E55", doorMid: "#245B65", doorLight: "#316E72",
    terracotta: "#C07449", terracottaLight: "#DD875C", terracottaDark: "#AD5F40",
    wood: "#C5AA62", woodDark: "#82563F", bamboo: "#AC9254",
    stone: "#ADC4BA", stoneLight: "#C7D6CE", stoneDark: "#70857F", stoneShadow: "#5E7C7A",
    leafDeep: "#34734F", leaf: "#41834E", leafOlive: "#629742", leafSun: "#709E40", leafFresh: "#4B934F", stem: "#426B35",
    hydrangea: ["#5875E4", "#6978E6", "#486AD1", "#7F58DC", "#6960CE", "#B356A9", "#D375A7", "#6358C9"],
    daisy: "#FFF6DD", daisyHeart: "#FFCE66", cat: "#E8A634", catLight: "#FFE0A3"
  });

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgba(hex, a) {
    const [r, g, b] = hexToRgb(hex);
    return "rgba(" + r + "," + g + "," + b + "," + a + ")";
  }
  function phase(t) { return ((t % 96) + 96) % 96; }
  function smooth(a, b, x) {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  /** Deterministic weather at any time t (seconds). Mirrors upstream src/motion.js. */
  function weatherAt(t) {
    const a = phase(t);
    const gust = 23 - 6.23 * (((t + 17) % 30 + 30) % 30);
    const b = phase(t + 16);
    const cloud = 30 - 3.83 * (b - 37.21);
    const light = smooth(15, 20, a) * smooth(37, 31, a);
    const rain = 0.702 + 0.094 * Math.sin(0.392 * t) + 0.059 * Math.sin(0.85 * t) - 0.424 * light + 0.081 * smooth(32, 38, a) * smooth(46, 39, a);
    const rainbow = smooth(21, 24, a) * smooth(28.5, 25, a);
    const flash = a > 33 && a < 35.5 ? Math.sin(((a - 33) / 2.5) * Math.PI) : 0;
    return { gust, cloud, light, rain: Math.max(0, Math.min(1, rain)), rainbow: Math.max(0, Math.min(1, rainbow)), flash: Math.max(0, flash) };
  }

  // ---------- low-level drawing helpers ----------
  function rr(ctx, x, y, w, h, r) {
    const k = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + k, y);
    ctx.lineTo(x + w - k, y); ctx.quadraticCurveTo(x + w, y, x + w, y + k);
    ctx.lineTo(x + w, y + h - k); ctx.quadraticCurveTo(x + w, y + h, x + w - k, y + h);
    ctx.lineTo(x + k, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - k);
    ctx.lineTo(x, y + k); ctx.quadraticCurveTo(x, y, x + k, y);
    ctx.closePath();
  }
  function fillRR(ctx, x, y, w, h, r, fill, stroke, lw) {
    rr(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }
  function ellipse(ctx, cx, cy, rx, ry, fill, stroke, lw, rot) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rot || 0, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }
  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }
  function line(ctx, x1, y1, x2, y2, color, lw, cap) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = color; ctx.lineWidth = lw || 2; ctx.lineCap = cap || "round"; ctx.stroke();
  }

  // ---------- sky ----------
  function drawSky(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 470);
    g.addColorStop(0, P.skyTop); g.addColorStop(0.46, P.skyMid); g.addColorStop(0.82, P.skyHorizon); g.addColorStop(1, P.skyHorizon);
    ctx.fillStyle = g; ctx.fillRect(0, 0, DESIGN.w, 470);
    const sun = ctx.createRadialGradient(190, 112, 8, 190, 112, 330);
    sun.addColorStop(0, "rgba(255,251,223,0.98)"); sun.addColorStop(0.22, "rgba(255,243,196,0.72)");
    sun.addColorStop(0.52, "rgba(255,223,141,0.24)"); sun.addColorStop(1, "rgba(255,223,141,0)");
    ctx.fillStyle = sun; ctx.fillRect(0, 0, 620, 520);
    drawCloud(ctx, 760, 118, 1.18, 0.86);
    drawCloud(ctx, 322, 168, 0.72, 0.62);
    drawCloud(ctx, 968, 214, 0.56, 0.55);
    drawCloud(ctx, 560, 86, 0.42, 0.42);
  }
  function drawCloud(ctx, cx, cy, s, alpha) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.globalAlpha = alpha;
    const blobs = [[-78, 12, 38], [-34, -6, 52], [22, -16, 60], [76, 2, 46], [112, 16, 30], [0, 20, 56]];
    ctx.fillStyle = P.cloudShade;
    blobs.forEach(function (b) { ellipse(ctx, b[0], b[1] + 12, b[2], b[2] * 0.72, P.cloudShade); });
    fillRR(ctx, -104, 20, 240, 30, 15, P.cloudShade);
    ctx.fillStyle = P.cloud;
    blobs.forEach(function (b) { ellipse(ctx, b[0], b[1], b[2], b[2] * 0.78, P.cloud); });
    fillRR(ctx, -104, 10, 240, 30, 15, P.cloud);
    ctx.restore();
  }
  function drawRainbow(ctx, opacity) {
    if (opacity <= 0.01) return;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, DESIGN.w, 438); ctx.clip();
    const colors = ["#FF8A8A", "#FFC078", "#FFF3AA", "#96E8BE", "#82D2FF", "#A096FF"];
    colors.forEach(function (c, i) {
      ctx.beginPath(); ctx.arc(560, 612, 506 - i * 9, Math.PI * 1.08, Math.PI * 1.92);
      ctx.strokeStyle = rgba(c, 0.26 * opacity); ctx.lineWidth = 8.5; ctx.lineCap = "round"; ctx.stroke();
    });
    ctx.restore();
  }
  function drawHills(ctx) {
    ctx.beginPath(); ctx.moveTo(0, 440); ctx.lineTo(0, 398);
    ctx.bezierCurveTo(110, 342, 220, 352, 330, 408);
    ctx.bezierCurveTo(430, 376, 520, 392, 620, 424);
    ctx.bezierCurveTo(760, 356, 910, 326, 1120, 386);
    ctx.lineTo(1120, 440); ctx.closePath(); ctx.fillStyle = "#A9DDE0"; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 440); ctx.lineTo(0, 420);
    ctx.bezierCurveTo(150, 392, 260, 414, 390, 432);
    ctx.bezierCurveTo(520, 404, 640, 414, 760, 432);
    ctx.bezierCurveTo(880, 398, 1010, 392, 1120, 414);
    ctx.lineTo(1120, 440); ctx.closePath(); ctx.fillStyle = "#8FD0D2"; ctx.fill();
    const mist = ctx.createLinearGradient(0, 400, 0, 452);
    mist.addColorStop(0, "rgba(246,255,253,0)"); mist.addColorStop(1, "rgba(246,255,253,0.72)");
    ctx.fillStyle = mist; ctx.fillRect(0, 400, DESIGN.w, 52);
  }

  // ---------- sea ----------
  function drawSea(ctx, t, rain) {
    const g = ctx.createLinearGradient(0, 430, 0, 760);
    g.addColorStop(0, P.seaShallow); g.addColorStop(0.12, P.seaAqua); g.addColorStop(0.36, P.seaLagoon);
    g.addColorStop(0.68, P.seaMid); g.addColorStop(1, P.seaDeep);
    ctx.fillStyle = g; ctx.fillRect(0, 430, DESIGN.w, 330);
    ctx.fillStyle = "rgba(246,255,253,0.55)"; ctx.fillRect(0, 430, DESIGN.w, 2.5);
    const rng = mulberry32(42);
    for (let i = 0; i < 120; i++) {
      const x = rng() * 1120, y = 440 + Math.pow(rng(), 1.55) * 316, len = 14 + rng() * 78;
      const warm = x < 430 && rng() < 0.55;
      ctx.strokeStyle = warm ? rgba(P.sunGlow, 0.18 + rng() * 0.42) : rgba(P.foam, 0.06 + rng() * 0.24);
      ctx.lineWidth = 1.2 + rng() * 2.2; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len * 0.5, y - 2 - rng() * 2, x + len, y); ctx.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const x = 40 + rng() * 1040, y = 462 + rng() * 250, w = 16 + rng() * 30;
      ctx.strokeStyle = rgba(P.foam, 0.42 + rng() * 0.3); ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(x, y, w, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    }
    drawRipples(ctx, t, rain);
  }
  function drawRipples(ctx, t, rain) {
    const strength = Math.min(1, rain * 1.7);
    if (strength <= 0.02) return;
    const rng = mulberry32(7);
    for (let i = 0; i < 18; i++) {
      const x = 40 + rng() * 1040, y = 468 + rng() * 262, period = 1.15 + rng() * 1.5, off = rng();
      for (let k = 0; k < 2; k++) {
        const ph = ((t / period + off + k * 0.5) % 1 + 1) % 1;
        const rad = 5 + ph * 24;
        ctx.strokeStyle = rgba(P.foam, (1 - ph) * 0.62 * strength); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(x, y, rad * 1.9, rad * 0.58, 0, 0, TAU); ctx.stroke();
      }
    }
  }

  // ---------- architecture ----------
  function drawBreakwater(ctx) {
    fillRR(ctx, 742, 506, 390, 36, 12, P.stoneLight, P.ink, 3.2);
    fillRR(ctx, 742, 532, 390, 52, 12, "#8FA9A3", P.ink, 3.2);
    for (let x = 790; x < 1120; x += 54) line(ctx, x, 544, x - 4, 578, rgba(P.ink, 0.28), 2);
    line(ctx, 752, 552, 1120, 548, rgba(P.ink, 0.22), 2);
    // foam where the quay meets the water
    for (let i = 0; i < 9; i++) {
      const x = 760 + i * 42;
      ctx.strokeStyle = rgba(P.foam, 0.72); ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(x, 586, 16 + (i % 3) * 4, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    }
  }

  function drawLighthouse(ctx, t, flash) {
    const cx = 900, baseY = 520, topY = 232, hwB = 58, hwT = 34;
    // warm lamp halo
    const haloR = 92 + flash * 90;
    const halo = ctx.createRadialGradient(cx, 196, 4, cx, 196, haloR);
    halo.addColorStop(0, rgba(P.lampHot, 0.9)); halo.addColorStop(0.28, rgba(P.lamp, 0.55 + flash * 0.25)); halo.addColorStop(1, rgba(P.lampCore, 0));
    ctx.save(); ctx.globalCompositeOperation = "screen"; ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, 196, haloR, 0, TAU); ctx.fill(); ctx.restore();

    // tower body clipped to a tapered silhouette
    ctx.save();
    ctx.beginPath(); ctx.moveTo(cx - hwB, baseY); ctx.lineTo(cx - hwT, topY); ctx.lineTo(cx + hwT, topY); ctx.lineTo(cx + hwB, baseY); ctx.closePath();
    ctx.fillStyle = P.ivory; ctx.fill(); ctx.clip();
    const bands = [[468, 520], [396, 448], [324, 376], [252, 304]];
    bands.forEach(function (b) { ctx.fillStyle = P.vermilion; ctx.fillRect(cx - 80, b[0], 160, b[1] - b[0]); });
    // cel shading: cool right face, warm left highlight
    ctx.fillStyle = "rgba(36,120,140,0.17)"; ctx.beginPath(); ctx.moveTo(cx + 2, topY); ctx.lineTo(cx + hwT, topY); ctx.lineTo(cx + hwB, baseY); ctx.lineTo(cx + 2, baseY); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.24)"; ctx.beginPath(); ctx.moveTo(cx - hwT, topY); ctx.lineTo(cx - hwT + 12, topY); ctx.lineTo(cx - hwB + 16, baseY); ctx.lineTo(cx - hwB, baseY); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(cx - hwB, baseY); ctx.lineTo(cx - hwT, topY); ctx.lineTo(cx + hwT, topY); ctx.lineTo(cx + hwB, baseY); ctx.closePath();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 3.6; ctx.lineJoin = "round"; ctx.stroke();

    // plinth and door
    fillRR(ctx, 828, 510, 144, 18, 7, "#D3D1BF", P.ink, 3.2);
    fillRR(ctx, 882, 472, 36, 48, 8, P.door, P.ink, 2.8);
    fillRR(ctx, 888, 480, 24, 34, 4, P.doorLight, null, 0);
    ellipse(ctx, 910, 500, 2.6, 2.6, P.brass, P.ink, 1.2);
    fillRR(ctx, 868, 450, 64, 17, 3, "#234556", P.ink, 2.2);
    for (let i = 0; i < 4; i++) fillRR(ctx, 877 + i * 12, 456, 7, 5, 1.5, "#FFF8DB", null, 0);
    // small tower windows
    fillRR(ctx, 895, 338, 11, 20, 5.5, P.lantern, P.ink, 2.2);
    fillRR(ctx, 893, 408, 14, 22, 6, P.lantern, P.ink, 2.2);

    // gallery deck and railing
    fillRR(ctx, 838, 222, 124, 14, 6, P.vermilionRim, P.ink, 3.2);
    for (let x = 846; x <= 954; x += 12) line(ctx, x, 198, x, 224, P.vermilionRail, 3);
    fillRR(ctx, 840, 194, 120, 6, 3, P.vermilionRail, P.ink, 2.2);

    // lantern room
    fillRR(ctx, 870, 168, 60, 54, 5, P.lantern, P.ink, 3.2);
    const glass = ctx.createLinearGradient(0, 172, 0, 218);
    glass.addColorStop(0, P.lampHot); glass.addColorStop(0.55, P.lamp); glass.addColorStop(1, P.lampCore);
    fillRR(ctx, 878, 176, 44, 38, 3, glass, null, 0);
    line(ctx, 892, 176, 892, 214, P.vermilionRim, 3);
    line(ctx, 908, 176, 908, 214, P.vermilionRim, 3);
    fillRR(ctx, 866, 164, 68, 9, 4, P.brass, P.ink, 2.4);
    fillRR(ctx, 866, 216, 68, 8, 4, P.brass, P.ink, 2.4);

    // dome and finial
    ctx.beginPath(); ctx.moveTo(860, 166); ctx.quadraticCurveTo(868, 132, 900, 128); ctx.quadraticCurveTo(932, 132, 940, 166); ctx.closePath();
    ctx.fillStyle = P.vermilion; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.moveTo(900, 128); ctx.quadraticCurveTo(932, 132, 940, 166); ctx.lineTo(900, 166); ctx.closePath(); ctx.fillStyle = "rgba(36,120,140,0.16)"; ctx.fill(); ctx.restore();
    fillRR(ctx, 856, 162, 88, 10, 5, P.vermilionRim, P.ink, 2.6);
    line(ctx, 900, 128, 900, 108, P.ink, 3.2);
    ellipse(ctx, 900, 105, 7, 7, P.brass, P.ink, 2.4);
    line(ctx, 900, 98, 900, 86, P.ink, 2.6);
    // tiny warm glints on the lantern
    ellipse(ctx, 884, 186, 3, 5, rgba(P.white, 0.75), null, 0, -0.4);
    ellipse(ctx, 918, 190, 2.2, 4, rgba(P.white, 0.55), null, 0, -0.4);
  }

  function drawBoathouse(ctx) {
    // small side shed
    fillRR(ctx, 58, 452, 112, 68, 4, P.ivory, P.ink, 3.2);
    poly(ctx, [[44, 456], [114, 408], [184, 456]], P.terracottaLight, P.ink, 3.2);
    fillRR(ctx, 92, 474, 38, 46, 4, P.door, P.ink, 2.6);
    fillRR(ctx, 100, 482, 22, 24, 3, P.lantern, null, 0);
    // main boathouse
    fillRR(ctx, 168, 400, 236, 120, 5, P.ivory, P.ink, 3.4);
    ctx.fillStyle = "rgba(36,120,140,0.11)"; ctx.fillRect(334, 402, 68, 116);
    poly(ctx, [[138, 404], [286, 316], [434, 404]], P.terracotta, P.ink, 3.4);
    ctx.save(); ctx.beginPath(); ctx.moveTo(138, 404); ctx.lineTo(286, 316); ctx.lineTo(434, 404); ctx.closePath(); ctx.clip();
    for (let y = 342; y < 404; y += 18) line(ctx, 130, y, 440, y, rgba(P.terracottaDark, 0.5), 2);
    for (let x = 160; x < 430; x += 26) line(ctx, x, 320, x + 8, 404, rgba(P.terracottaDark, 0.28), 1.6);
    ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.beginPath(); ctx.moveTo(138, 404); ctx.lineTo(286, 316); ctx.lineTo(286, 404); ctx.closePath(); ctx.fill();
    ctx.restore();
    line(ctx, 286, 316, 286, 404, rgba(P.terracottaDark, 0.55), 2.4);
    // attic round window
    ellipse(ctx, 286, 372, 13, 13, P.lantern, P.ink, 2.6);
    line(ctx, 273, 372, 299, 372, P.ink, 2); line(ctx, 286, 359, 286, 385, P.ink, 2);
    // door and sign
    fillRR(ctx, 218, 452, 56, 68, 5, P.door, P.ink, 3);
    fillRR(ctx, 226, 460, 40, 52, 3, P.doorLight, null, 0);
    ellipse(ctx, 258, 492, 2.8, 2.8, P.brass, P.ink, 1.2);
    fillRR(ctx, 212, 428, 68, 18, 3, "#234556", P.ink, 2.2);
    for (let i = 0; i < 4; i++) fillRR(ctx, 221 + i * 13, 434, 8, 5, 1.5, "#FFF8DB", null, 0);
    // right window with warm reflection
    fillRR(ctx, 330, 438, 54, 44, 5, P.lantern, P.ink, 3);
    fillRR(ctx, 336, 444, 42, 32, 3, "rgba(255,223,141,0.55)", null, 0);
    line(ctx, 357, 444, 357, 476, P.ink, 2.4); line(ctx, 336, 460, 378, 460, P.ink, 2.4);
    // left narrow window
    fillRR(ctx, 180, 440, 24, 38, 4, P.lantern, P.ink, 2.6);
    line(ctx, 192, 440, 192, 478, P.ink, 2);
    // eaves shadow
    line(ctx, 170, 406, 402, 406, rgba(P.ink, 0.35), 2.4);
  }

  function drawPier(ctx) {
    fillRR(ctx, 398, 538, 258, 16, 6, P.wood, P.ink, 3);
    fillRR(ctx, 398, 550, 258, 11, 4, P.terracottaDark, P.ink, 2.6);
    for (let x = 420; x < 650; x += 28) line(ctx, x, 541, x, 552, rgba(P.woodDark, 0.55), 2);
    [420, 500, 580, 636].forEach(function (x) {
      fillRR(ctx, x - 5, 552, 10, 58, 4, P.woodDark, P.ink, 2.6);
      ctx.strokeStyle = rgba(P.foam, 0.75); ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(x, 610, 15, 5, 0, 0, TAU); ctx.stroke();
    });
  }

  function drawCat(ctx, t) {
    const bob = Math.sin(t * 1.1) * 0.6;
    ctx.save(); ctx.translate(520, 538 + bob);
    ellipse(ctx, 0, 1, 15, 4, rgba(P.ink, 0.16));
    // tail
    ctx.beginPath(); ctx.moveTo(-9, -8); ctx.bezierCurveTo(-28, -6, -30, -24, -18, -26);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = P.cat; ctx.lineWidth = 4; ctx.stroke();
    // body and head
    ellipse(ctx, 0, -14, 12, 15, P.cat, P.ink, 2.6);
    ellipse(ctx, 2, -30, 11, 10, P.cat, P.ink, 2.6);
    poly(ctx, [[-7, -36], [-6, -47], [1, -39]], P.cat, P.ink, 2.2);
    poly(ctx, [[6, -39], [12, -47], [13, -35]], P.cat, P.ink, 2.2);
    ellipse(ctx, 6, -26, 6, 4.5, P.catLight);
    ellipse(ctx, -1, -31, 1.5, 1.8, P.ink); ellipse(ctx, 6, -31, 1.5, 1.8, P.ink);
    ellipse(ctx, 2.5, -27, 1.4, 1.1, P.terracottaDark);
    ctx.restore();
  }

  // ---------- boats ----------
  function drawBoat(ctx, x, y, s, flip, ph, t) {
    const bob = Math.sin(t * 1.15 + ph) * 2.4;
    ctx.save(); ctx.translate(x, y + bob); ctx.scale(flip * s, s); ctx.rotate(Math.sin(t * 0.82 + ph) * 0.012);
    // reflection
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = rgba(P.foam, 0.34 - i * 0.05); ctx.lineWidth = 3 - i * 0.3;
      ctx.beginPath(); ctx.moveTo(-92 + i * 12, 34 + i * 7); ctx.quadraticCurveTo(-20, 40 + i * 7, 86 - i * 10, 34 + i * 7); ctx.stroke();
    }
    // hull
    ctx.beginPath(); ctx.moveTo(-108, -22); ctx.lineTo(104, -22); ctx.quadraticCurveTo(122, -4, 94, 26); ctx.quadraticCurveTo(42, 38, -42, 34); ctx.quadraticCurveTo(-94, 30, -110, 2); ctx.closePath();
    ctx.fillStyle = P.white; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = "rgba(36,120,140,0.16)"; ctx.fillRect(-120, 4, 250, 40); ctx.fillStyle = P.seaAqua; ctx.fillRect(-120, -12, 250, 7); ctx.restore();
    ctx.strokeStyle = P.ink; ctx.lineWidth = 3.4; ctx.lineJoin = "round"; ctx.stroke();
    // gunwale teal stripe
    ctx.beginPath(); ctx.moveTo(-104, -18); ctx.lineTo(100, -18); ctx.strokeStyle = P.door; ctx.lineWidth = 6; ctx.stroke();
    // cabin
    fillRR(ctx, -34, -80, 88, 60, 9, P.ivory, P.ink, 3.2);
    fillRR(ctx, -42, -88, 104, 15, 6, P.door, P.ink, 3);
    fillRR(ctx, -22, -68, 28, 26, 4, P.lantern, P.ink, 2.4);
    fillRR(ctx, 16, -68, 28, 26, 4, P.lantern, P.ink, 2.4);
    ctx.save(); rr(ctx, -22, -68, 28, 26, 4); ctx.clip(); ctx.fillStyle = "rgba(255,223,141,0.55)"; ctx.beginPath(); ctx.moveTo(-22, -68); ctx.lineTo(-6, -68); ctx.lineTo(-22, -50); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.save(); rr(ctx, 16, -68, 28, 26, 4); ctx.clip(); ctx.fillStyle = "rgba(255,223,141,0.55)"; ctx.beginPath(); ctx.moveTo(16, -68); ctx.lineTo(32, -68); ctx.lineTo(16, -50); ctx.closePath(); ctx.fill(); ctx.restore();
    // mast and pennant
    line(ctx, 30, -88, 30, -152, P.ink, 3.2);
    poly(ctx, [[30, -152], [62, -142], [30, -132]], P.vermilion, P.ink, 2.4);
    line(ctx, 30, -150, 98, -22, rgba(P.ink, 0.45), 1.5);
    // buoys
    line(ctx, -74, -18, -74, -4, P.ink, 2);
    ellipse(ctx, -74, 2, 9, 9, P.cat, P.ink, 2.4);
    line(ctx, -52, -18, -52, -8, P.ink, 2);
    ellipse(ctx, -52, -2, 7, 7, P.vermilion, P.ink, 2.2);
    // waterline foam
    ctx.strokeStyle = rgba(P.foam, 0.9); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-118, 26); ctx.quadraticCurveTo(-70, 38, -20, 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40, 36); ctx.quadraticCurveTo(86, 34, 112, 22); ctx.stroke();
    ctx.restore();
  }

  // ---------- foreground flora ----------
  function drawLeaf(ctx, x, y, rx, ry, rot, fill) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath(); ctx.moveTo(-rx, 0); ctx.quadraticCurveTo(0, -ry * 1.5, rx, 0); ctx.quadraticCurveTo(0, ry * 1.5, -rx, 0); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-rx * 0.8, 0); ctx.lineTo(rx * 0.8, 0); ctx.strokeStyle = rgba(P.ink, 0.32); ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }
  function drawHydrangea(ctx, cx, cy, r, palette, seed) {
    ellipse(ctx, cx + 3, cy + 5, r * 1.02, r * 0.98, rgba(P.ink, 0.16));
    ellipse(ctx, cx, cy, r, r * 0.96, palette[0], P.ink, 2.8);
    const rng = mulberry32(seed);
    const n = 26;
    for (let i = 0; i < n; i++) {
      const ang = i * 2.39996 + seed;
      const rad = r * 0.82 * Math.sqrt((i + 0.5) / n);
      const fx = cx + Math.cos(ang) * rad, fy = cy + Math.sin(ang) * rad * 0.94;
      const col = palette[(i + seed) % palette.length];
      const pr = r * 0.155;
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + ang * 0.3;
        ellipse(ctx, fx + Math.cos(a) * pr * 0.62, fy + Math.sin(a) * pr * 0.62, pr, pr * 0.86, col, rgba(P.ink, 0.35), 1.1);
      }
      ellipse(ctx, fx, fy, pr * 0.34, pr * 0.34, rgba(P.daisy, 0.9));
    }
    // soft top-left light
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r * 0.96, 0, TAU); ctx.clip();
    const hl = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, 2, cx - r * 0.35, cy - r * 0.4, r * 1.1);
    hl.addColorStop(0, "rgba(255,255,255,0.28)"); hl.addColorStop(0.5, "rgba(255,255,255,0.04)"); hl.addColorStop(1, "rgba(11,40,56,0.12)");
    ctx.fillStyle = hl; ctx.fillRect(cx - r, cy - r, r * 2, r * 2); ctx.restore();
  }
  function drawDaisy(ctx, x, y, r) {
    for (let k = 0; k < 8; k++) {
      const a = k * TAU / 8;
      ellipse(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42, r * 0.26, P.daisy, rgba(P.ink, 0.35), 1, a);
    }
    ellipse(ctx, x, y, r * 0.3, r * 0.3, P.daisyHeart, rgba(P.ink, 0.4), 1);
  }
  function drawForeground(ctx, t) {
    // bottom-left hydrangea bank
    const leaves = [[30, 700, 78, 34, -0.5, P.leafDeep], [120, 720, 86, 36, 0.15, P.leaf], [210, 728, 74, 32, 0.55, P.leafOlive], [70, 748, 92, 34, -0.15, P.leafFresh], [170, 752, 80, 30, 0.3, P.leafDeep], [260, 748, 62, 26, 0.7, P.leafSun]];
    leaves.forEach(function (l) { drawLeaf(ctx, l[0], l[1], l[2], l[3], l[4], l[5]); });
    drawHydrangea(ctx, 92, 664, 46, [P.hydrangea[0], P.hydrangea[1], P.hydrangea[2], P.hydrangea[7]], 3);
    drawHydrangea(ctx, 196, 694, 40, [P.hydrangea[3], P.hydrangea[4], P.hydrangea[5], P.hydrangea[6]], 5);
    drawHydrangea(ctx, 42, 720, 34, [P.hydrangea[5], P.hydrangea[6], P.hydrangea[3], P.hydrangea[4]], 7);
    drawDaisy(ctx, 148, 640, 11); drawDaisy(ctx, 262, 676, 9); drawDaisy(ctx, 24, 648, 8);
    // bottom-right small cluster
    drawLeaf(ctx, 1068, 730, 62, 28, -0.55, P.leafDeep);
    drawLeaf(ctx, 1092, 748, 58, 26, 0.1, P.leaf);
    drawLeaf(ctx, 1020, 750, 54, 24, 0.35, P.leafOlive);
    drawHydrangea(ctx, 1062, 704, 34, [P.hydrangea[1], P.hydrangea[0], P.hydrangea[7], P.hydrangea[2]], 9);
    drawDaisy(ctx, 1008, 716, 8);
  }

  // ---------- weather overlays ----------
  function drawRain(ctx, t, density) {
    if (density <= 0.01) return;
    const rng = mulberry32(99);
    const count = Math.round(150 * density);
    for (let i = 0; i < count; i++) {
      const baseX = rng() * 1400, speed = 520 + rng() * 280, len = 18 + rng() * 28, off = rng() * 900;
      const y = ((off + t * speed) % 900) - 70;
      let x = baseX - y * 0.22; if (x < -60) x += 1400;
      const warm = rng() < 0.22;
      ctx.strokeStyle = warm ? rgba(P.sunGlow, 0.28 + rng() * 0.25) : rgba(P.foam, 0.22 + rng() * 0.34);
      ctx.lineWidth = 1.1 + rng() * 1.1; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len * 0.22, y + len); ctx.stroke();
    }
  }
  function drawGrain(ctx) {
    const rng = mulberry32(123);
    ctx.fillStyle = "rgba(11,40,56,0.035)";
    for (let i = 0; i < 1600; i++) ctx.fillRect(rng() * DESIGN.w, rng() * DESIGN.h, 1.2, 1.2);
  }

  /** Paint the complete harbor postcard into a 2D context of size w×h. */
  function paintHarbor(ctx, w, h, opts) {
    opts = opts || {};
    const t = opts.t == null ? 24.5 : opts.t;
    const weather = weatherAt(t);
    const rain = opts.rain == null ? weather.rain : opts.rain;
    const rainbow = opts.rainbow == null ? weather.rainbow : opts.rainbow;
    const flash = opts.flash == null ? weather.flash : opts.flash;
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.scale(w / DESIGN.w, h / DESIGN.h);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    drawSky(ctx);
    drawRainbow(ctx, rainbow);
    drawHills(ctx);
    drawSea(ctx, t, rain);
    drawBreakwater(ctx);
    drawBoathouse(ctx);
    drawLighthouse(ctx, t, flash);
    drawPier(ctx);
    drawCat(ctx, t);
    drawBoat(ctx, 560, 614, 1, 1, 0, t);
    drawBoat(ctx, 772, 662, 0.62, -1, 1.7, t);
    drawForeground(ctx, t);
    drawRain(ctx, t, rain);
    drawGrain(ctx);
    ctx.restore();
  }

  /** Draw into a <canvas>; opts.t freezes time, opts.dpr defaults to 1. */
  function drawPostcard(canvas, opts) {
    opts = opts || {};
    const dpr = opts.dpr || 1;
    const cssW = opts.width || canvas.clientWidth || DESIGN.w;
    const cssH = opts.height || canvas.clientHeight || Math.round(cssW * DESIGN.h / DESIGN.w);
    const bw = Math.round(cssW * dpr), bh = Math.round(cssH * dpr);
    if (canvas.width !== bw) canvas.width = bw;
    if (canvas.height !== bh) canvas.height = bh;
    const ctx = canvas.getContext("2d");
    paintHarbor(ctx, bw, bh, opts);
    return { width: bw, height: bh, weather: weatherAt(opts.t == null ? 24.5 : opts.t) };
  }

  return { DESIGN, PALETTE: P, mulberry32, weatherAt, paintHarbor, drawPostcard };
});
