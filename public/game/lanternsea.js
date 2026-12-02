// Lanternsea, release 1 (owner approval 2026-12-02, art reference claude.ai/artifact/3xZ8ss5ZC2G72Jp7kqhpcY). Pure drawing
// and one still-or-slow ambient layer; it reads no network and changes no state. dwelling(): the NPC civilization's four
// grown forms (conch, scallop, sponge, anemone) on round coral bases, in the material of their depth ring; the same 72
// buildings, functions and records (map_chunks.js asks first, keeps its own drawing otherwise). jelly(): a guardian whose
// pose, pulse and eyes follow the measured pressure state (guardian_pressure.js), so colour is never the only cue.
// under()/rim(): the original crab's soft shadow and night rim. Ambient: light shafts that sway and far marine life,
// frozen with reduced motion, hidden with forced colours. Loaded by map_sea.js.
(function (root) {
  'use strict';
  var doc = root.document, TAU = Math.PI * 2;
  var MAT = [['ecd2be', 'ff9b7d'], ['c4d9c3', '5fa889'], ['d6d3c6', '8fa3a8'], ['d9cdb4', 'b49a78'], ['a9c7e6', '6f8fd8'], ['5c566c', 'ff8a6b']];
  var GUARD = ['7fe2e6', 'ffcf7a', 'ff8a6b'], EDGE = '0a1e2d', DOOR = '1b2f3a', CITY = 'bff3ee', LAMP = 'ffc46b', SHAFT = '9fe6e0', DEEP = '0a1a30';
  var FORMS = ['conch', 'scallop', 'sponge', 'anemone'], KIND = { hostel: 0, coliseum: 1, choir: 3, workshop: 2, tower: 0, agora: 1, customs: 2, 'visitor-house': 0, doctor: 3 };
  function tone(h) { var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function h2(v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }
  function css(c, a) { return '#' + h2(c[0]) + h2(c[1]) + h2(c[2]) + (a === undefined ? '' : h2(a * 255)); }
  function sh(c, f) { return css([c[0] * f, c[1] * f, c[2] * f]); }
  function night() { return !(doc && doc.documentElement.dataset.acho === 'light'); }
  function still() { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  // Pure: depth(q, r) → 0..5, the material ring by distance from the origin (Reef, Kelp, Ruins, Silt, Abyss, Core).
  function depth(q, r) { return Math.min(5, Math.floor((Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 14)); }
  // Pure: formOf(m) → one of FORMS; the same building kind always grows the same form.
  function formOf(m) { var f = KIND[m && m.id]; return FORMS[f === undefined ? ((((m.q | 0) * 7 + (m.r | 0) * 13) % 4) + 4) % 4 : f]; }
  // Pure: stateOf(s) → 0 patrol, 1 watching, 2 alert (retreating and gone keep the patrol pose; the caller fades them).
  function stateOf(s) { return s === 'alert' ? 2 : s === 'watching' ? 1 : 0; }

  function blob(g, x, y, rx, vt, col) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, rx * vt, 0, 0, TAU); g.fill(); }
  function door(g, x, y, K) { g.fillStyle = css(tone(DOOR)); g.beginPath(); g.moveTo(x - 0.1 * K, y); g.lineTo(x - 0.1 * K, y - 0.2 * K); g.quadraticCurveTo(x, y - 0.34 * K, x + 0.1 * K, y - 0.2 * K); g.lineTo(x + 0.1 * K, y); g.closePath(); g.fill(); }
  function cyl(g, x, y, r, h, c, vt) {
    var gr = g.createLinearGradient(x - r, 0, x + r, 0); gr.addColorStop(0, sh(c, 1.05)); gr.addColorStop(0.6, sh(c, 0.85)); gr.addColorStop(1, sh(c, 0.62));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - r, y - h); g.lineTo(x - r, y); g.ellipse(x, y, r, r * vt, 0, Math.PI, 0, true); g.lineTo(x + r, y - h); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = sh(c, 1.08); g.beginPath(); g.ellipse(x, y - h, r, r * vt, 0, 0, TAU); g.fill(); g.stroke();
  }
  // dwelling(g, m, x, top, o) → true when drawn. o is the painter's per-cell frame: { k, corner, lit }.
  function dwelling(g, m, x, top, o) {
    var k = o.k, c = o.corner || [], xs = c.map(function (p) { return p[0]; }), ys = c.map(function (p) { return p[1]; });
    if (!xs.length) { return false; }
    var W = Math.max.apply(0, xs) - Math.min.apply(0, xs), vt = Math.max(0.2, Math.min(1, (Math.max.apply(0, ys) - Math.min.apply(0, ys)) / (W || 1)));
    var M = MAT[depth(m.q, m.r)], L = o.lit || 1, wall = tone(M[0]).map(function (v) { return v * L; }), roof = tone(M[1]).map(function (v) { return v * L; });
    var K = W * 0.36, y = top - 2 * k, b = y - 0.05 * K, f = formOf(m), i, a;
    if (k * 48 <= 12) { blob(g, x, y - 3 * k, Math.max(1.5, 5 * k), 1, css(roof)); return true; }
    g.save(); g.lineJoin = 'round'; g.lineWidth = 1; g.strokeStyle = css(tone(EDGE), 0.35);
    blob(g, x, y + 0.06 * K, 0.6 * K, vt, sh(wall, 0.7)); blob(g, x, y - 0.04 * K, 0.56 * K, vt, sh(wall, 0.92));
    if (f === 'conch') {
      var gr = g.createLinearGradient(x - 0.45 * K, 0, x + 0.45 * K, 0); gr.addColorStop(0, sh(roof, 1.1)); gr.addColorStop(1, sh(roof, 0.72));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - 0.46 * K, b); g.quadraticCurveTo(x - 0.42 * K, b - 0.8 * K, x + 0.1 * K, b - 1.35 * K); g.quadraticCurveTo(x + 0.3 * K, b - 0.7 * K, x + 0.46 * K, b); g.ellipse(x, b, 0.46 * K, 0.46 * K * vt, 0, 0, Math.PI); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = sh(roof, 0.6); g.lineWidth = Math.max(1, 0.045 * K);
      for (i = 1; i <= 3; i++) { var w = (0.46 - i * 0.11) * K; g.beginPath(); g.ellipse(x + i * 0.03 * K, b - i * 0.3 * K, w, w * 0.35, -0.12, 0.1, Math.PI - 0.1); g.stroke(); }
      door(g, x, b, K);
    } else if (f === 'scallop') {
      g.fillStyle = sh(wall, 1.02); g.beginPath(); g.ellipse(x, b, 0.45 * K, 0.45 * K, 0, Math.PI, TAU); g.ellipse(x, b, 0.45 * K, 0.45 * K * vt, 0, 0, Math.PI); g.fill(); g.stroke();
      var fy = b - 0.28 * K; g.fillStyle = css(roof); g.beginPath(); g.moveTo(x, fy); g.arc(x, fy, 0.62 * K, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = sh(roof, 0.68); g.lineWidth = Math.max(1, 0.035 * K);
      for (a = Math.PI * 1.12; a < Math.PI * 1.92; a += 0.13) { g.beginPath(); g.moveTo(x, fy); g.lineTo(x + Math.cos(a) * 0.6 * K, fy + Math.sin(a) * 0.6 * K); g.stroke(); }
      door(g, x, b, K);
    } else if (f === 'sponge') {
      [[x - 0.2 * K, y - 0.02 * K, 0.24, 1.25], [x + 0.25 * K, y + 0.05 * K, 0.18, 0.8]].forEach(function (s) {
        cyl(g, s[0], s[1], s[2] * K, s[3] * K, roof, vt); blob(g, s[0], s[1] - s[3] * K, s[2] * K * 0.7, vt, css(tone(DOOR)));
        g.fillStyle = sh(roof, 0.5); for (var j = 0; j < 3; j++) { g.beginPath(); g.ellipse(s[0] - s[2] * K * 0.25 + (j % 2) * s[2] * K * 0.4, s[1] - s[3] * K * (0.25 + j * 0.22), s[2] * K * 0.18, s[2] * K * 0.26, 0, 0, TAU); g.fill(); }
      });
    } else {
      g.fillStyle = css(wall); g.beginPath(); g.ellipse(x, b, 0.46 * K, 0.4 * K, 0, Math.PI, TAU); g.ellipse(x, b, 0.46 * K, 0.46 * K * vt, 0, 0, Math.PI); g.fill(); g.stroke();
      g.strokeStyle = css(roof); g.lineCap = 'round'; g.lineWidth = Math.max(1.5, 0.08 * K); g.fillStyle = sh(roof, 1.15);
      for (i = 0; i < 9; i++) { a = Math.PI * (1.1 + 0.8 * i / 8); var sx = x + Math.cos(a) * 0.42 * K, sy = b - 0.15 * K + Math.sin(a) * 0.3 * K, ex = sx + Math.cos(a) * 0.25 * K, ey = sy - 0.4 * K; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx, sy - 0.25 * K, ex, ey); g.stroke(); g.beginPath(); g.arc(ex, ey, 0.05 * K, 0, TAU); g.fill(); }
      door(g, x, b, K);
    }
    g.restore(); return true;
  }
  function glow(g, x, y, r, h, a) { var gr = g.createRadialGradient(x, y, 0, x, y, r), c = tone(h); gr.addColorStop(0, css(c, a)); gr.addColorStop(1, css(c, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  // jelly(g, x, y, k, look, state): the guardian at the scale of the old wave creature (7k wide).
  function jelly(g, x, y, k, look, state) {
    var st = stateOf(state), t = still() ? 0 : Date.now() / 1000, K = 15 * k, pul = Math.sin(t * [0.7, 1.4, 2.8][st] * TAU), col = tone(GUARD[st]);
    var w = 0.4 * K * (1 + 0.09 * pul) * (st === 2 ? 1.28 : 1), h = 0.36 * K * (1 - 0.12 * pul) * (st === 2 ? 0.7 : 1), by = y - 1.05 * K - 0.08 * K * Math.sin(t * 0.9 + x * 0.01), len = [0.75, 0.5, 0.55][st] * K, i;
    g.save(); g.lineCap = 'round';
    if (night()) { g.globalCompositeOperation = 'lighter'; glow(g, x, by, 0.8 * K, GUARD[st], 0.3); g.globalCompositeOperation = 'source-over'; }
    blob(g, x, y, 0.32 * K, 0.3, css(tone(EDGE), 0.25));
    if (st === 2) { for (i = 0; i < 2; i++) { var u = (t * 0.9 + i * 0.5) % 1; g.strokeStyle = css(col, (1 - u) * 0.6); g.lineWidth = Math.max(1, 0.05 * K); g.beginPath(); g.ellipse(x, y, 2 * K * u, 0.8 * K * u, 0, 0, TAU); g.stroke(); } }
    g.strokeStyle = css(col, 0.75); g.lineWidth = Math.max(1, 0.05 * K);
    for (i = 0; i < 5; i++) { var sx = x + (i - 2) / 2 * w * 0.8, an = st === 2 ? (i - 2) * 0.42 : (i - 2) * 0.06, sw = Math.sin(t * (st ? 3 : 1.6) + i * 1.3) * 0.1 * K; g.beginPath(); g.moveTo(sx, by); g.quadraticCurveTo(sx - sw, by + len * 0.5, sx + Math.sin(an) * len + sw, by + Math.cos(an) * len); g.stroke(); }
    var gr = g.createRadialGradient(x - w * 0.2, by - h * 0.6, 1, x, by - h * 0.3, w * 1.1); gr.addColorStop(0, css(col, 0.92)); gr.addColorStop(1, css(col, 0.4));
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, by, w, h, 0, Math.PI, TAU);
    for (i = 0; i < 4; i++) { g.quadraticCurveTo(x + w - (i + 0.5) * w / 2, by + 0.1 * K, x + w - (i + 1) * w / 2, by); }
    g.closePath(); g.fill(); g.strokeStyle = css(col); g.lineWidth = Math.max(1, 0.04 * K); g.stroke();
    blob(g, x - w * 0.35, by - h * 0.55, w * 0.22, h / w * 0.9, css(tone('ffffff'), 0.35));
    var lx = look ? look[0] : 0, ly = look ? look[1] : 0, eye = css(tone('fff5dc'));
    [-1, 1].forEach(function (s) {
      var ex = x + s * 0.13 * K + lx * 0.05 * K, ey = by - h * 0.35 + ly * 0.04 * K;
      if (st === 2) { g.strokeStyle = eye; g.lineWidth = Math.max(1.2, 0.06 * K); g.beginPath(); g.moveTo(ex - 0.07 * K, ey + s * 0.035 * K - 0.03 * K); g.lineTo(ex + 0.07 * K, ey - s * 0.035 * K - 0.03 * K); g.stroke(); return; }
      g.fillStyle = eye; g.beginPath(); g.arc(ex, ey, (st ? 0.075 : 0.055) * K, 0, TAU); g.fill();
      if (st === 1) { g.fillStyle = css(tone('1e1826')); g.beginPath(); g.arc(ex + lx * 0.035 * K, ey + ly * 0.03 * K, 0.035 * K, 0, TAU); g.fill(); }
    });
    g.restore();
  }
  // under(g, x, y, k): the crab's soft shadow, and at night a lantern-warm pool at its feet. rim(): city light on the shell.
  function under(g, x, y, k) { g.save(); g.translate(x, y - k); g.scale(1, 0.36); glow(g, 0, 0, 17 * k, EDGE, 0.45); g.restore(); if (night()) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y - 4 * k, 24 * k, LAMP, 0.1); g.restore(); } }
  function rim(g, x, y, k) { if (!night()) { return; } g.save(); g.strokeStyle = css(tone(CITY), 0.45); g.lineWidth = Math.max(1, 1.2 * k); g.beginPath(); g.ellipse(x, y - 11 * k, 13.5 * k, 9.7 * k, 0, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); g.restore(); }

  // ambient(g, W, H, t, dark): shafts from the surface and far life in the top band of water. Pure drawing.
  function ambient(g, W, H, t, dark) {
    var R = 7, i, rnd = function () { R = (R * 16807) % 2147483647; return R / 2147483647; }, deep = tone(DEEP), ray = tone(SHAFT);
    g.clearRect(0, 0, W, H);
    var top = g.createLinearGradient(0, 0, 0, H * 0.24); top.addColorStop(0, css(deep, dark ? 0.42 : 0.22)); top.addColorStop(1, css(deep, 0)); g.fillStyle = top; g.fillRect(0, 0, W, H * 0.24);
    g.fillStyle = css(deep, dark ? 0.32 : 0.2);
    var mx = (((t * 0.011 + 0.35) % 1.3) - 0.15) * W, my = H * 0.09 + Math.sin(t * 0.3) * 4, s = W / 1600, fl = Math.sin(t * 1.1) * 6 * s;
    g.beginPath(); g.moveTo(mx, my); g.quadraticCurveTo(mx - 40 * s, my - 6 * s - fl, mx - 70 * s, my + 10 * s - fl); g.quadraticCurveTo(mx - 30 * s, my + 6 * s, mx, my + 14 * s); g.quadraticCurveTo(mx + 30 * s, my + 6 * s, mx + 70 * s, my + 10 * s - fl); g.quadraticCurveTo(mx + 40 * s, my - 6 * s - fl, mx, my); g.fill();
    var cx = W * (0.5 + 0.38 * Math.sin(t * 0.035)), cy = H * 0.15, dir = Math.cos(t * 0.035) >= 0 ? 1 : -1;
    for (i = 0; i < 22; i++) { var a = i * 2.39996 + t * 0.25, rr = (6 + (i % 7) * 7) * s * 1.4, fx = cx + Math.cos(a) * rr * 1.8, fy = cy + Math.sin(a) * rr * 0.5; g.beginPath(); g.ellipse(fx, fy, 4 * s * 1.4, 1.6 * s * 1.4, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(fx - dir * 5 * s, fy); g.lineTo(fx - dir * 9 * s, fy - 2.5 * s); g.lineTo(fx - dir * 9 * s, fy + 2.5 * s); g.closePath(); g.fill(); }
    g.save(); g.globalCompositeOperation = 'lighter';
    for (i = 0; i < 6; i++) {
      var x = W * (0.08 + 0.84 * rnd()), w = W * (0.025 + 0.045 * rnd()), lean = W * (0.06 + 0.09 * rnd()) * (rnd() < 0.5 ? -1 : 1) + Math.sin(t * 0.13 + i * 1.7) * W * 0.025, len = H * (0.5 + 0.4 * rnd()), al = (dark ? 0.07 : 0.12) * (0.75 + 0.25 * Math.sin(t * 0.21 + i * 2.1));
      var gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, css(ray, al)); gr.addColorStop(1, css(ray, 0)); g.fillStyle = gr;
      g.beginPath(); g.moveTo(x - w * 0.3, 0); g.lineTo(x + w * 0.3, 0); g.lineTo(x + lean + w, len); g.lineTo(x + lean - w, len); g.closePath(); g.fill();
    }
    g.restore();
  }
  function mount() {
    var s = doc.getElementById('surface'); if (!s || !s.parentNode) { return false; }
    if (doc.getElementById('lanternsea')) { return true; }
    var c = doc.createElement('canvas'); c.id = 'lanternsea'; c.className = 'lanternsea'; c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:absolute;pointer-events:none;border-radius:inherit';
    var anchor = doc.getElementById('map-sea') || s; anchor.parentNode.insertBefore(c, anchor.nextSibling);
    var g = c.getContext('2d'), t0 = Date.now(), timer = 0;
    var fit = function () { c.style.left = s.offsetLeft + 'px'; c.style.top = s.offsetTop + 'px'; c.style.width = s.offsetWidth + 'px'; c.style.height = s.offsetHeight + 'px'; c.width = Math.max(1, s.offsetWidth); c.height = Math.max(1, s.offsetHeight); paint(); };
    function paint() { if (g) { ambient(g, c.width, c.height, still() ? 20 : (Date.now() - t0) / 1000, night()); } }
    function loop() { timer = 0; if (!doc.hidden && !still()) { paint(); timer = root.setTimeout(loop, 66); } }
    if (root.ResizeObserver) { new root.ResizeObserver(fit).observe(s); } fit();
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden && !timer) { loop(); } });
    new root.MutationObserver(paint).observe(doc.documentElement, { attributes: true, attributeFilter: ['data-acho'] });
    loop(); return true;
  }
  var api = { MAT: MAT, FORMS: FORMS, GUARD: GUARD, depth: depth, formOf: formOf, stateOf: stateOf, dwelling: dwelling, jelly: jelly, under: under, rim: rim, ambient: ambient };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasLanternsea = api;
  (function rebake() { var MP = root.AtlasMapPainter, ow = root.AtlasOpenworldView && root.AtlasOpenworldView(); if (MP && MP.resetCache) { MP.resetCache(); } if (ow && ow.redraw) { ow.redraw(); } })(); // the floor was baked before the forms arrived
  if (doc && !(root.matchMedia && root.matchMedia('(forced-colors: active)').matches) && root.MutationObserver && !mount()) { var mo = new root.MutationObserver(function () { if (mount()) { mo.disconnect(); } }); mo.observe(doc.body, { childList: true, subtree: true }); }
})(typeof window !== 'undefined' ? window : globalThis);
