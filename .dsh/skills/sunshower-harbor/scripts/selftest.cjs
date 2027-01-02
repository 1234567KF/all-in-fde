#!/usr/bin/env node
/* Self-test for Sunshower Harbor pure helpers and package wiring. */
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const ROOT = path.resolve(__dirname, "..");
const A = require(path.join(ROOT, "assets", "sh-assets.js"));
const tokens = JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "sunshower-tokens.json"), "utf8"));

let passed = 0;
function ok(name, fn) { fn(); passed++; console.log("  ok  " + name); }

ok("exports complete", () => {
  for (const k of ["DESIGN", "PALETTE", "mulberry32", "weatherAt", "paintHarbor", "drawPostcard"]) assert.ok(k in A, k);
  assert.deepStrictEqual(A.DESIGN, { w: 1120, h: 760 });
});
ok("palette mirrors token JSON", () => {
  assert.strictEqual(A.PALETTE.vermilion, tokens.color.accent.vermilion);
  assert.strictEqual(A.PALETTE.ink, tokens.color.ink.outline);
  assert.strictEqual(A.PALETTE.seaDeep, tokens.color.sea.deep);
  assert.strictEqual(A.PALETTE.ivory, tokens.color.paper.ivory);
  assert.strictEqual(A.PALETTE.hydrangea[0], tokens.color.bloom.hydrangeaBlue);
});
ok("weather narrative phases repeat every 96s", () => {
  for (const t of [0, 7.3, 24.5, 34, 60, 95.9]) {
    const a = A.weatherAt(t), b = A.weatherAt(t + 96);
    for (const k of ["rainbow", "flash", "light"]) assert.ok(Math.abs(a[k] - b[k]) < 1e-9, `${k}@${t}`);
    // rain keeps the upstream continuous sine terms, so it drifts only slightly across cycles
    assert.ok(Math.abs(a.rain - b.rain) < 0.02, `rain drift@${t}`);
  }
});
ok("rainy opening", () => {
  const w = A.weatherAt(0);
  assert.ok(Math.abs(w.rain - 0.702) < 1e-6, "rain@0");
  assert.strictEqual(w.rainbow, 0);
  assert.strictEqual(w.flash, 0);
});
ok("sunshower rainbow peak at 24.5s", () => {
  const w = A.weatherAt(24.5);
  assert.ok(w.rainbow > 0.999, "rainbow");
  assert.ok(w.rain > 0.2 && w.rain < 0.45, "light rain");
  assert.strictEqual(w.light, 1);
});
ok("lighthouse flash window 33–35.5s", () => {
  assert.ok(A.weatherAt(34).flash > 0.9);
  assert.strictEqual(A.weatherAt(32.9).flash, 0);
  assert.strictEqual(A.weatherAt(35.6).flash, 0);
});
ok("rain stays in [0,1] across the loop", () => {
  for (let t = 0; t < 96; t += 0.25) {
    const r = A.weatherAt(t).rain;
    assert.ok(r >= 0 && r <= 1, `rain@${t}=${r}`);
  }
});
ok("mulberry32 deterministic", () => {
  const a = A.mulberry32(42), b = A.mulberry32(42);
  for (let i = 0; i < 20; i++) assert.strictEqual(a(), b());
});
ok("examples reference local assets only", () => {
  for (const f of ["specimen.html", "starter.html"]) {
    const html = fs.readFileSync(path.join(ROOT, "examples", f), "utf8");
    assert.ok(html.includes("../assets/tokens.css"), f + " tokens.css");
    assert.ok(html.includes("../assets/sh-assets.js"), f + " sh-assets.js");
    assert.ok(!/https?:\/\//.test(html), f + " must not hotlink remote assets");
  }
});
ok("motion runtime exposes controller", () => {
  const src = fs.readFileSync(path.join(ROOT, "assets", "sh-motion.js"), "utf8");
  for (const k of ["mountPostcard", "play", "pause", "setTime", "destroy", "prefers-reduced-motion"]) assert.ok(src.includes(k), k);
});
console.log(`\nSunshower Harbor selftest: ${passed} passed`);
