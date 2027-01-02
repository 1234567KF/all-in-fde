/* 晴雨渔港 · Sunshower Harbor — tiny motion runtime for the Canvas postcard.
   Depends on sh-assets.js (window.SHAssets). Respects prefers-reduced-motion. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(root);
  else root.SHMotion = factory(root);
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  function mountPostcard(canvas, opts) {
    opts = opts || {};
    const A = root.SHAssets || (typeof require === "function" ? require("./sh-assets.js") : null);
    if (!A) throw new Error("SHAssets is required before SHMotion");
    const mq = root.matchMedia ? root.matchMedia("(prefers-reduced-motion: reduce)") : null;
    const reduce = opts.respectReducedMotion !== false && !!(mq && mq.matches);
    const speed = opts.speed == null ? 1 : opts.speed;
    let t = opts.t == null ? 24.5 : opts.t;
    let playing = !reduce && opts.autoplay !== false;
    let raf = 0, last = 0, destroyed = false;

    function render() {
      A.drawPostcard(canvas, {
        t: t,
        dpr: opts.dpr || Math.min(root.devicePixelRatio || 1, 2),
        width: opts.width,
        height: opts.height
      });
    }
    function frame(now) {
      if (!playing || destroyed) return;
      if (!last) last = now;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt * speed;
      render();
      raf = root.requestAnimationFrame(frame);
    }
    function play() {
      if (destroyed || playing) return;
      playing = true; last = 0; raf = root.requestAnimationFrame(frame);
    }
    function pause() {
      playing = false;
      if (raf) root.cancelAnimationFrame(raf);
      raf = 0;
    }
    function setTime(v) { t = v; render(); }
    function destroy() { destroyed = true; pause(); }

    render();
    if (playing) raf = root.requestAnimationFrame(frame);
    return { play: play, pause: pause, setTime: setTime, getTime: function () { return t; }, render: render, destroy: destroy };
  }

  return { mountPostcard: mountPostcard };
});
