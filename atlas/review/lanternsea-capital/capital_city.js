// The new Capital (owner 2026-12-03, LANTERNSEA P0: «one beautiful, coherent scientific city, independent of all
// connected nodes… drawn from scratch in the mathematical language of ACHO»). Not the nine retired buildings under new
// names: no labels, no doors, no sheets. One city, drawn as one piece on the Capital's ground (AtlasTownPlan.CAPITAL):
//   ground  · the Commons, a stone disc inlaid with a Vogel sunflower (r = c√n, θ = n·137.5°), two rings and a pool;
//             a promenade ring and three curved avenues, one leading toward Node 0;
//   halls   · five shell halls on the back arc, each a stepped drum under a ribbed dome (meridians of an ellipsoid)
//             crowned by a glass oculus; their heights follow φ;
//   arcade  · a colonnade of arches closing the back half, so the front stays open and the crab always in sight;
//   reef    · coral fans grown by a deterministic branching rule, and kelp ribbons swaying as s·sin(ωt + φ₀ + s);
//   light   · lamps on the promenade and windows warm at night; a slow tide hand turns on the pool; glints drift on
//             the stone. Reduced motion: the same city, still.
// The still parts are baked once per (zoom bucket, angle, dpr, night) and blitted; only kelp, glints, the tide hand
// and the lamps' breath are drawn per frame. Drawn under the fog, the NPCs and the crab (map_fog_layer.draw).
(function (root) {
  'use strict';
  if (root.AtlasCapitalCity && root.document) { return; }
  var TAU = Math.PI * 2, PHI = (1 + Math.sqrt(5)) / 2, GOLD = Math.PI * (3 - Math.sqrt(5));
  var STONE = 'c9d8d6', STONE_D = '8fa7a8', INLAY = 'e8f3ef', PEARL = 'eef6f3', SHADE = '5d7c83', COPPER = 'c98f64',
    GLASS = '9fe6ea', POOL = '5fc9d6', LAMP = 'ffc46b', KELP = '3f8f6a', KELP_L = '7cc79a', CORAL = 'ff8f7a', CORAL_L = 'ffc0a8', INK = '0a1e2d';
  function tone(h) { var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function h2(v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }
  function css(h, a, f) { var c = tone(h), m = f || 1; return '#' + h2(c[0] * m) + h2(c[1] * m) + h2(c[2] * m) + (a === undefined ? '' : h2(a * 255)); }
  // Pure: sunflower(n, c) → n points of a Vogel spiral (the plaza's inlay): the golden angle packs them evenly.
  function sunflower(n, c) { var out = []; for (var i = 1; i <= n; i++) { out.push([c * Math.sqrt(i) * Math.cos(i * GOLD), c * Math.sqrt(i) * Math.sin(i * GOLD)]); } return out; }
  // Pure: halls() → the five halls on the back arc (angles in the ground plane; back = negative y, away from the viewer).
  function halls() {
    var out = [];
    for (var i = 0; i < 5; i++) { var a = Math.PI * (1.12 + i * 0.19); out.push({ a: a, x: 2.25 * Math.cos(a), y: 2.25 * Math.sin(a), r: 0.5 + 0.08 * (i % 2), h: 0.42 * Math.pow(PHI, i === 2 ? 2 : i % 2) }); }
    return out;
  }
  // Pure: coral(seed, depth) → line segments of a fan: each branch forks in two, shorter by 1/φ, spread by ±0.42 rad.
  function coral(seed, depth) {
    var segs = [], s = seed;
    function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    (function grow(x, y, a, len, d) {
      var x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; segs.push([x, y, x2, y2, d]);
      if (d < depth) { var sp = 0.42 + 0.12 * rnd(); grow(x2, y2, a - sp, len / PHI, d + 1); grow(x2, y2, a + sp, len / PHI, d + 1); }
    }(0, 0, -Math.PI / 2, 1, 0));
    return segs;
  }
  // Pure: kelp(s, t, phase) → the sway of a ribbon at height s ∈ [0,1]: grows with s, so the root stays put.
  function kelp(s, t, phase) { return 0.16 * s * Math.sin(t * 1.3 + phase + s * 2.2); }

  // Frame: ground point (x, y) in hex units around the Capital centre → screen; z lifts in hex units.
  function frame(V) {
    var TP = root.AtlasTownPlan, K = TP && TP.CAPITAL; if (!K || !V) { return null; }
    var o = V.P(K.q, K.r), e = V.P(K.q + 1, K.r), ax = e.x - o.x, ay = e.y - o.y, L = Math.hypot(ax, ay), k = V.G.k, c = V.world.cells.at[K.q + ',' + K.r];
    var base = c ? V.height(c) * V.HSTEP : 0, up = L * 1.05, n0 = V.P(0, 0), dx = n0.x - o.x, dy = n0.y - o.y;
    return { k: k, L: L, home: Math.atan2(dx * -ay + dy * ax, dx * ax + dy * ay), at: function (x, y, z) { var px = o.x + x * ax - y * ay, py = o.y + x * ay + y * ax, p = V.turn(px, py);
      return [V.G.cx + p.x * k, V.G.cy + p.y * k - (base + (z || 0) * up) * k]; } };
  }
  function ring(g, F, r, z, n) { for (var i = 0; i <= (n || 48); i++) { var a = i / (n || 48) * TAU, p = F.at(r * Math.cos(a), r * Math.sin(a), z); if (i) { g.lineTo(p[0], p[1]); } else { g.moveTo(p[0], p[1]); } } }
  function disc(g, F, x, y, r, z, n) { g.beginPath(); for (var i = 0; i <= (n || 32); i++) { var a = i / (n || 32) * TAU, p = F.at(x + r * Math.cos(a), y + r * Math.sin(a), z); if (i) { g.lineTo(p[0], p[1]); } else { g.moveTo(p[0], p[1]); } } g.closePath(); }
  // The ground: Commons, inlay, pool, promenade and avenues.
  function ground(g, F, night) {
    var u = F.L * F.k;
    g.beginPath(); ring(g, F, 3.3, 0, 64); g.fillStyle = css(STONE, night ? 0.5 : 0.8, night ? 0.55 : 0.9); g.fill();
    g.lineWidth = Math.max(1, u * 0.05); g.strokeStyle = css(STONE_D, 0.9, night ? 0.7 : 1); g.stroke();
    [2.9, 1.75, 1.05].forEach(function (r, i) { g.beginPath(); ring(g, F, r, 0, 64); g.lineWidth = Math.max(1, u * (i ? 0.03 : 0.12)); g.strokeStyle = css(i ? INLAY : STONE_D, i ? 0.8 : 0.55, night ? 0.75 : 1); g.stroke(); });
    g.fillStyle = css(INLAY, 0.85, night ? 0.75 : 1);
    sunflower(89, 0.165).forEach(function (q, i) { var p = F.at(q[0], q[1], 0); g.beginPath(); g.ellipse(p[0], p[1], u * (0.035 + i * 0.0003), u * (0.02 + i * 0.0002), 0, 0, TAU); g.fill(); });
    [F.home].forEach(function (a) {
      g.beginPath(); for (var s = 0; s <= 12; s++) { var r = 3.3 + s * 0.16, b = a + Math.sin(s / 12 * Math.PI) * 0.1, p = F.at(r * Math.cos(b), r * Math.sin(b), 0); if (s) { g.lineTo(p[0], p[1]); } else { g.moveTo(p[0], p[1]); } }
      g.lineWidth = u * 0.32; g.lineCap = 'round'; g.strokeStyle = css(STONE, 0.75, night ? 0.6 : 1); g.stroke();
    });
    disc(g, F, 0, 0, 0.72, 0.02, 40); g.fillStyle = css(STONE_D, 1, night ? 0.7 : 1); g.fill();
    disc(g, F, 0, 0, 0.6, 0.02, 40); var p0 = F.at(0, 0, 0), gr = g.createRadialGradient(p0[0], p0[1] - u * 0.1, u * 0.05, p0[0], p0[1], u * 0.7);
    gr.addColorStop(0, css(GLASS, 1, night ? 0.8 : 1)); gr.addColorStop(1, css(POOL, 1, night ? 0.55 : 0.85)); g.fillStyle = gr; g.fill();
  }
  // A hall: drum, windows, ribbed dome, oculus. Drawn back to front by the caller.
  function hall(g, F, H, night) {
    var u = F.L * F.k, n = 28, z0 = 0.3 + 0.12 * (H.r > 0.55), i, a, p;
    function side(r, za, zb, fill) {
      g.beginPath(); for (i = 0; i <= n; i++) { a = i / n * Math.PI; p = F.at(H.x + r * Math.cos(a), H.y + r * Math.sin(a), za); if (i) { g.lineTo(p[0], p[1]); } else { g.moveTo(p[0], p[1]); } }
      for (i = n; i >= 0; i--) { a = i / n * Math.PI; p = F.at(H.x + r * Math.cos(a), H.y + r * Math.sin(a), zb); g.lineTo(p[0], p[1]); }
      g.closePath(); g.fillStyle = fill; g.fill(); disc(g, F, H.x, H.y, r, zb, n); g.fill();
    }
    side(H.r * 1.25, 0, 0.1, css(STONE_D, 1, night ? 0.6 : 0.95));
    side(H.r, 0.1, z0, css(PEARL, 1, night ? 0.55 : 0.92));
    for (i = 0; i < 7; i++) { a = (i + 0.5) / 7 * Math.PI; p = F.at(H.x + H.r * Math.cos(a), H.y + H.r * Math.sin(a), 0.22);
      g.fillStyle = night ? css(LAMP, 0.95) : css(SHADE, 0.75); g.fillRect(p[0] - u * 0.03, p[1] - u * 0.06, u * 0.06, u * 0.1); }
    // Dome: an ellipsoid of height H.h, filled by its silhouette, then six meridian ribs.
    var top = F.at(H.x, H.y, z0 + H.h), aX = F.at(H.x + H.r, H.y, z0), aY = F.at(H.x, H.y + H.r, z0), c = F.at(H.x, H.y, z0);
    // Both ground axes contribute to the projected circular base: the screen extent does not change sign when orbiting.
    var rx = Math.max(0.01, Math.hypot(aX[0] - c[0], aY[0] - c[0])), ry = Math.max(0.01, c[1] - top[1]);
    g.beginPath(); g.moveTo(c[0] - rx, c[1]); g.ellipse(c[0], c[1], rx, ry, 0, Math.PI, TAU); g.closePath();
    var gd = g.createLinearGradient(c[0] - rx, top[1], c[0] + rx, c[1]); gd.addColorStop(0, css(GLASS, 0.95, night ? 0.6 : 1)); gd.addColorStop(1, css(SHADE, 0.95, night ? 0.6 : 1));
    g.fillStyle = gd; g.fill(); g.lineWidth = Math.max(1, u * 0.025); g.strokeStyle = css(COPPER, 0.9, night ? 0.75 : 1);
    for (i = 1; i < 6; i++) { var w = Math.cos(i / 6 * Math.PI); g.beginPath(); g.ellipse(c[0], c[1], Math.abs(w) * rx + 0.01, ry, 0, w > 0 ? Math.PI * 1.5 : Math.PI, w > 0 ? TAU : Math.PI * 1.5); g.stroke(); }
    disc(g, F, H.x, H.y, H.r * 0.22, z0 + H.h * 0.97, 16); g.fillStyle = night ? css(LAMP, 0.9) : css(INLAY, 0.95); g.fill();
  }
  // The arcade: arches between pillars on the back half of the promenade ring.
  function arcade(g, F, night) {
    var u = F.L * F.k, r = 3.2, m = 15, hz = 0.42, i;
    g.lineWidth = Math.max(1.5, u * 0.07); g.lineCap = 'round'; g.strokeStyle = css(PEARL, 0.95, night ? 0.6 : 0.95);
    for (i = 0; i < m; i++) {
      var a0 = Math.PI * (1.02 + i / m * 0.96), a1 = Math.PI * (1.02 + (i + 1) / m * 0.96), p0 = F.at(r * Math.cos(a0), r * Math.sin(a0), 0), q0 = F.at(r * Math.cos(a0), r * Math.sin(a0), hz);
      g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(q0[0], q0[1]);
      for (var s = 1; s <= 8; s++) { var t = s / 8, a = a0 + (a1 - a0) * t, q = F.at(r * Math.cos(a), r * Math.sin(a), hz + 0.16 * Math.sin(t * Math.PI)); g.lineTo(q[0], q[1]); }
      g.stroke();
    }
    var e = F.at(r * Math.cos(Math.PI * 1.98), r * Math.sin(Math.PI * 1.98), 0), f = F.at(r * Math.cos(Math.PI * 1.98), r * Math.sin(Math.PI * 1.98), hz);
    g.beginPath(); g.moveTo(e[0], e[1]); g.lineTo(f[0], f[1]); g.stroke();
  }
  var FANS = [[2.7, 0.9, 11], [-2.9, 0.7, 23], [1.4, 3.0, 37], [-1.8, 2.75, 51]];
  function reefStill(g, F, night) {
    var u = F.L * F.k;
    FANS.forEach(function (f) { coral(f[2], 4).forEach(function (s) {
      var p = F.at(f[0] + s[0] * 0.18, f[1], -s[1] * 0.3), q = F.at(f[0] + s[2] * 0.18, f[1], -s[3] * 0.3);
      g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.lineWidth = Math.max(1, u * 0.06 / (1 + s[4] * 0.6)); g.lineCap = 'round';
      g.strokeStyle = css(s[4] > 2 ? CORAL_L : CORAL, 0.9, night ? 0.7 : 1); g.stroke(); }); });
  }
  function halls5(g, F, night) { halls().sort(function (a, b) { return F.at(a.x, a.y, 0)[1] - F.at(b.x, b.y, 0)[1]; }).forEach(function (H) { hall(g, F, H, night); }); }
  var LAMPS = [], KELPS = [];
  (function () { for (var i = 0; i < 10; i++) { var a = i / 10 * TAU + 0.31; LAMPS.push([2.98 * Math.cos(a), 2.98 * Math.sin(a)]); }
    for (var j = 0; j < 22; j++) { var b = j * GOLD * 3 + 0.4, r = 3.75 + 0.35 * ((j * 7) % 5) / 4; if (Math.sin(b) > 0.25 && Math.abs(Math.cos(b)) < 0.35) { continue; } KELPS.push([r * Math.cos(b), r * Math.sin(b), j * 1.7, 0.55 + ((j * 5) % 7) / 14]); } }());
  // Live: kelp, lamps' breath, glints on the stone, the tide hand.
  function live(g, F, t, still, night) {
    var u = F.L * F.k, tt = still ? 0 : t;
    KELPS.forEach(function (k) {
      g.beginPath(); for (var s = 0; s <= 8; s++) { var h = s / 8, p = F.at(k[0] + kelp(h, tt, k[2]), k[1], h * k[3] * 1.6); if (s) { g.lineTo(p[0], p[1]); } else { g.moveTo(p[0], p[1]); } }
      g.lineWidth = Math.max(1.5, u * 0.09); g.lineCap = 'round'; g.strokeStyle = css(KELP, 0.92, night ? 0.7 : 1); g.stroke();
      g.lineWidth = Math.max(1, u * 0.03); g.strokeStyle = css(KELP_L, 0.7, night ? 0.7 : 1); g.stroke();
    });
    LAMPS.forEach(function (l, i) {
      var b = F.at(l[0], l[1], 0), h = F.at(l[0], l[1], 0.38); g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(h[0], h[1]); g.lineWidth = Math.max(1, u * 0.03); g.strokeStyle = css(INK, 0.6); g.stroke();
      var br = 0.8 + 0.2 * Math.sin(tt * 1.7 + i), rg = g.createRadialGradient(h[0], h[1], 0, h[0], h[1], u * (night ? 0.5 : 0.22) * br);
      rg.addColorStop(0, css(LAMP, night ? 0.95 : 0.8)); rg.addColorStop(1, css(LAMP, 0)); g.fillStyle = rg; g.fillRect(h[0] - u, h[1] - u, 2 * u, 2 * u);
    });
    if (!still) { g.fillStyle = css(INLAY, 0.35); for (var i = 0; i < 9; i++) { var a = i * GOLD * 5 + tt * 0.07, r = 0.9 + ((i * 3) % 5) * 0.45 + 0.1 * Math.sin(tt * 0.9 + i), p = F.at(r * Math.cos(a), r * Math.sin(a), 0);
      g.beginPath(); g.ellipse(p[0], p[1], u * 0.16, u * 0.05, 0, 0, TAU); g.fill(); } }
    var ang = tt * TAU / 90, c = F.at(0, 0, 0.03), e = F.at(0.5 * Math.cos(ang), 0.5 * Math.sin(ang), 0.03);
    g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(e[0], e[1]); g.lineWidth = Math.max(1, u * 0.04); g.strokeStyle = css(COPPER, 0.95); g.stroke();
    for (var m = 0; m < 12; m++) { var q = F.at(0.55 * Math.cos(m / 12 * TAU), 0.55 * Math.sin(m / 12 * TAU), 0.03); g.fillStyle = css(PEARL, 0.9); g.fillRect(q[0] - 1, q[1] - 1, 2, 2); }
  }
  // Bake the still city once per (zoom bucket, angle, dpr, night); returns the bitmap and its anchor.
  var cache = { key: '', bmp: null, bakes: 0 };
  function still(g, V, F, night) {
    var o = F.at(0, 0, 0), box = Math.ceil(F.L * F.k * 4.6), key = Math.round(F.k * 64) + '|' + (V.G.angle || 0) + '|' + Math.round(F.L * 100) + '|' + night;
    if (cache.key !== key || !cache.bmp) {
      var d = root.document, cv = d && d.createElement('canvas'); if (!cv) { return; }
      cv.width = 2 * box; cv.height = 2 * box; var c = cv.getContext('2d'), G = { k: F.k, L: F.L, home: F.home, at: function (x, y, z) { var p = F.at(x, y, z); return [p[0] - o[0] + box, p[1] - o[1] + box]; } };
      c.lineJoin = 'round'; ground(c, G, night); reefStill(c, G, night); arcade(c, G, night); halls5(c, G, night);
      cache.key = key; cache.bmp = cv; cache.bakes++;
    }
    g.drawImage(cache.bmp, Math.round(o[0] - box), Math.round(o[1] - box));
  }
  function night() { var d = root.document; return !(d && d.documentElement.dataset.acho === 'light'); }
  // draw(g, V): the whole city for this frame (the still bake, then what moves). Off screen: nothing.
  function draw(g, V) {
    var F = frame(V); if (!F) { return false; }
    var o = F.at(0, 0, 0), R = F.L * F.k * 4.6; if (o[0] < -R || o[1] < -R || o[0] > g.canvas.width + R || o[1] > g.canvas.height + R) { return false; }
    var st = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches), n = night();
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); still(g, V, F, n); live(g, F, (root.performance ? root.performance.now() : 0) / 1000, st, n); g.restore();
    return true;
  }
  var api = { sunflower: sunflower, halls: halls, coral: coral, kelp: kelp, frame: frame, draw: draw, cache: cache, KELPS: KELPS, LAMPS: LAMPS, installed: false };
  root.AtlasCapitalCity = api;
  // Under the fog, the NPCs and the crab: the city is ground, never in front of a visitor. The frame keeps moving
  // while the kelp sways (one redraw per animation frame only while the Capital is on screen).
  function install() {
    var FG = root.AtlasMapFog; if (!FG || FG.__city) { return !!FG; }
    var base = FG.draw; FG.draw = function (g, V) { var on = draw(g, V); if (on && !(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches)) { loop(); } return base.apply(this, arguments); };
    FG.__city = true; api.installed = true; return true;
  }
  var pend = false;
  function loop() { if (pend || !root.requestAnimationFrame) { return; } pend = true; root.requestAnimationFrame(function () { pend = false; var ow = root.AtlasOpenworldView && root.AtlasOpenworldView(); if (ow && ow.redraw) { ow.redraw(); } }); }
  if (root.document) { var n = 0; (function retry() { if (!install() && n++ < 40) { root.setTimeout(retry, 250); } }()); }
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
}(typeof window !== 'undefined' ? window : globalThis));
