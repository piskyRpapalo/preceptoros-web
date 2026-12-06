// The light of a walk-in room (Lanternsea R03, owner 2026-12-06). mount(box, room, sheet) lays a canvas over the SVG
// strip of interior_scene.js: the room (room_<skin>.js) as a cut-away box in the sea, drawn once per state, and while
// the sheet is open and seen, light on top: openings, a shaft with its caustic net, motes in one pool of flat arrays,
// rings when a card is pressed, glow on the lamps only. Focus or hover on a card lights its piece; the cards stay the
// only controls (aria-hidden box; data-lit names the lit option). Night is the page's Day or night colours, never a
// clock. Reduced motion: one picture per change, no animation frame. Learned from Bot Crossing (Jarren Rocks, MIT).
(function (root) {
  'use strict';
  if (root.AtlasRoomLight) { return; }
  var TAU = Math.PI * 2, doc = root.document;
  // Acho roles → their band (day hex); acho_night.js gives each band its night value.
  var ROLE = { ink: '1d1b26', card: 'fffdf6', sand: 'e6dbc3', seam: 'ddd2ba', shade: 'c8b99c', wood: '8a7a63', quilt: 'ffc2b3', pink: 'ffd0e6',
    brass: 'd49a1c', teal: '0b6e8f', deep: '04334a', sea: 'a8e3ff', gold: 'd8be78', flame: 'b8401a' };
  // Light stays light: these roles pick a band per palette [day, night].
  var LIGHT = { beam: ['fffdf6', '2a8fc4'], bubble: ['fffdf6', '7c8296'], glow: ['d8be78', 'd8be78'], dark: ['04334a', '04334a'] };
  function hx(v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }
  function parse(s) {
    s = String(s || '').trim(); if (!s) { return null; }
    if (s.charAt(0) === '#') { var n = parseInt(s.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    var m = s.match(/[\d.]+/g); return m && m.length >= 3 ? [+m[0], +m[1], +m[2]] : null;
  }
  // palette(night) → C(role, alpha?), C.mix(a, b, t): colours read from the page's --a bands.
  function palette(night) {
    var cs = doc && root.getComputedStyle ? root.getComputedStyle(doc.documentElement) : null, memo = {};
    function tok(role) { var l = LIGHT[role]; return l ? l[night ? 1 : 0] : ROLE[role] || ROLE.ink; }
    function tone(t) { return memo[t] || (memo[t] = parse(cs && cs.getPropertyValue('--a' + t)) || parse('#' + t)); }
    function str(c, a) { return '#' + hx(c[0]) + hx(c[1]) + hx(c[2]) + (a == null ? '' : hx(a * 255)); }
    var C = function (role, a) { return str(tone(tok(role)), a); };
    C.mix = function (a, b, t) { var A = tone(tok(a)), B = tone(tok(b)); return str([0, 1, 2].map(function (i) { return A[i] + (B[i] - A[i]) * t; })); };
    return C;
  }
  function seeded(s) { return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // Motes in flat typed arrays: spawn fills the next slot, kill swaps the last one in.
  function pool(cap) {
    var P = { n: 0, cap: cap }; ['x', 'y', 'vx', 'vy', 'life', 'max', 'size'].forEach(function (k) { P[k] = new Float32Array(cap); }); P.kind = new Uint8Array(cap);
    P.spawn = function (k, x, y, vx, vy, life, size) { if (P.n >= cap) { return -1; } var i = P.n++; P.kind[i] = k; P.x[i] = x; P.y[i] = y; P.vx[i] = vx; P.vy[i] = vy; P.life[i] = P.max[i] = life; P.size[i] = size; return i; };
    P.kill = function (i) { var j = --P.n; if (i !== j) { ['x', 'y', 'vx', 'vy', 'life', 'max', 'size', 'kind'].forEach(function (k) { P[k][i] = P[k][j]; }); } };
    return P;
  }
  // govern([scale, fps], script ms, page frame gap ms, wanted gap ms) → next [scale, fps], one step a second: slow →
  // scale down, then 20, 15, then 0 (rest: a still picture until a card is touched); easy → back up.
  function govern(q, cost, gap, want) {
    var rs = q[0], f = q[1], slow = gap > want * 1.3 || cost > 9, easy = gap < want * 1.1 && cost < 3;
    if (slow) { return rs > 0.5 ? [Math.max(0.5, rs - 0.125), f] : [rs, f > 20 ? 20 : f > 15 ? 15 : 0]; }
    if (easy) { return f < 30 ? [rs, f < 20 ? 20 : 30] : [Math.min(1, rs + 0.125), f]; }
    return q;
  }
  function sprite(size, paint) { var c = doc.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d'), size); return c; }
  // The caustic net: one seamless 128 px tile (integer frequencies).
  function net(C) {
    return sprite(128, function (x, s) {
      var im = x.createImageData(s, s), d = im.data;
      for (var j = 0; j < s; j++) { for (var i = 0; i < s; i++) {
        var u = i / s * TAU, v = j / s * TAU, f = Math.sin(2 * u + 1.6 * Math.sin(3 * v)) + Math.sin(3 * v + 1.6 * Math.sin(2 * u + v)) * 0.9, k = (j * s + i) * 4;
        d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = Math.round(Math.pow(Math.max(0, 1 - Math.abs(f) * 1.5), 3) * 255);
      } }
      x.putImageData(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = C('beam'); x.fillRect(0, 0, s, s);
    });
  }
  function halo(C) {
    return sprite(128, function (x, s) { var r = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      r.addColorStop(0, C('glow', 0.95)); r.addColorStop(0.25, C('glow', 0.45)); r.addColorStop(1, C('glow', 0)); x.fillStyle = r; x.fillRect(0, 0, s, s); });
  }

  function mount(box, R, sheet) {
    if (!box || !R || box.__room) { return box && box.__room; }
    var cv = doc.createElement('canvas'), g = cv.getContext && cv.getContext('2d', { alpha: false }); if (!g) { return null; }
    cv.setAttribute('aria-hidden', 'true'); box.classList.add('bs-room'); box.appendChild(cv);
    var base = doc.createElement('canvas'), bg = base.getContext('2d');
    var mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var st = { night: true, lit: null, seals: {}, still: !!(mq && mq.matches), pressed: null };
    var C = null, NET = null, HALO = null, pat = null, built = '', view = null, rs = 1, fps = 30, raf = 0, last = 0, clock = 0, cost = [], gaps = [], lastStep = 0, frames = 0, seen = true;
    var M = pool(160), rnd = seeded(7), acc = [0, 0, 0, 0], RINGS = [];
    var DUST = 0, BUBBLE = 1, SEA = 2, EMBER = 3;

    function seals() {
      var o = {}; R.pieces.forEach(function (p) { o[p.option] = 'NO_DATA'; }); // a folded option is asleep: NO_DATA
      [].forEach.call(sheet.querySelectorAll('.bs-card[data-option]'), function (c) { o[c.dataset.option] = c.dataset.seal === 'LIVE' ? 'LIVE' : 'NO_DATA'; });
      return o;
    }
    function fit() {
      var w = box.clientWidth, h = box.clientHeight, dpr = Math.min(root.devicePixelRatio || 1, 2); if (!w || !h) { return false; }
      var bw = Math.max(1, Math.round(w * dpr * rs)), bh = Math.max(1, Math.round(h * dpr * rs));
      if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; built = ''; }
      var r = R.roi, s = Math.min(w / r[2], h / r[3]), k = bw / w;
      view = { s: s * k, tx: (w / 2 - (r[0] + r[2] / 2) * s) * k, ty: (h / 2 - (r[1] + r[3] / 2) * s) * k, bw: bw, bh: bh };
      view.x0 = -view.tx / view.s; view.x1 = (bw - view.tx) / view.s; view.y0 = -view.ty / view.s; view.y1 = (bh - view.ty) / view.s;
      return true;
    }
    function logical(x) { x.setTransform(view.s, 0, 0, view.s, view.tx, view.ty); }
    // The still picture (sea, room, seals, grade), rebuilt only when it changes.
    function build() {
      st.night = !(doc.documentElement.dataset.acho === 'light'); st.seals = seals();
      var key = [view.bw, view.bh, st.night, st.lit, JSON.stringify(st.seals)].join('|'); if (key === built) { return; } built = key;
      C = palette(st.night); NET = net(C); HALO = halo(C); pat = g.createPattern(NET, 'repeat');
      base.width = view.bw; base.height = view.bh; bg.setTransform(1, 0, 0, 1, 0, 0);
      var sg = bg.createLinearGradient(0, 0, 0, view.bh); sg.addColorStop(0, C('sea')); sg.addColorStop(1, C('deep')); bg.fillStyle = sg; bg.fillRect(0, 0, view.bw, view.bh);
      logical(bg);
      R.around(bg, C, view.x0, view.x1, view.y1);
      bg.save(); bg.beginPath(); bg.rect(0, 0, R.W, R.H); bg.clip(); R.paint(bg, C, st); bg.restore();
      bg.beginPath(); bg.rect(0, 0, R.W, R.H); bg.lineWidth = 4; bg.strokeStyle = C('ink'); bg.stroke();
      // the grade: warmer by day; a wide soft vignette
      bg.setTransform(1, 0, 0, 1, 0, 0);
      if (!st.night) { bg.globalCompositeOperation = 'soft-light'; bg.fillStyle = C('glow', 0.22); bg.fillRect(0, 0, view.bw, view.bh); bg.globalCompositeOperation = 'source-over'; }
      var cx = view.bw / 2, cy = view.bh / 2, rr = Math.max(view.bw, view.bh), v = bg.createRadialGradient(cx, cy, rr * 0.3, cx, cy, rr * 0.75);
      v.addColorStop(0, C('dark', 0)); v.addColorStop(1, C('dark', 0.45)); bg.fillStyle = v; bg.fillRect(0, 0, view.bw, view.bh);
      box.dataset.lit = st.lit || '';
    }
    function shaftX(y) { var s = R.shaft, f = (y - s[2]) / (s[5] - s[2]); return [s[0] + (s[3] - s[0]) * f, s[1] + (s[4] - s[1]) * f]; }
    function emit(dt) {
      var rates = [0.09, 0.45, view.x0 < -20 || view.x1 > 500 ? 0.25 : 1e9, st.night ? 0.22 : 1e9], d = R.door;
      for (var k = 0; k < 4; k++) { acc[k] += dt; while (acc[k] > rates[k]) { acc[k] -= rates[k];
        if (k === DUST) { var yy = 60 + rnd() * 240, s = shaftX(yy); M.spawn(DUST, s[0] + rnd() * (s[1] - s[0]), yy, (rnd() - 0.5) * 3, -2 - rnd() * 4, 4 + rnd() * 4, 0.8 + rnd() * 1.1); }
        else if (k === BUBBLE) { M.spawn(BUBBLE, d[0] + 6 + rnd() * (d[1] - d[0] - 12), d[4] + 2, (rnd() - 0.5) * 2, -12 - rnd() * 10, 4 + rnd() * 3, 1.4 + rnd() * 2.2); }
        else if (k === SEA) { var side = rnd() < 0.5, sx = side ? view.x0 + rnd() * Math.max(0, -view.x0) : 480 + rnd() * Math.max(0, view.x1 - 480); M.spawn(SEA, sx, 356, (rnd() - 0.5) * 3, -16 - rnd() * 12, 8 + rnd() * 6, 2 + rnd() * 3); }
        else { var L = R.lamps(true), l = L[Math.floor(rnd() * L.length)]; M.spawn(EMBER, l[0] + (rnd() - 0.5) * 30, l[1] + (rnd() - 0.5) * 16, (rnd() - 0.5) * 4, -3 - rnd() * 3, 3 + rnd() * 3, 1.2 + rnd()); }
      } }
    }
    function step(dt) {
      for (var i = M.n - 1; i >= 0; i--) {
        M.life[i] -= dt; if (M.life[i] <= 0 || M.y[i] < (M.kind[i] === BUBBLE ? R.door[2] - R.door[3] : view.y0 - 10)) { M.kill(i); continue; }
        M.vx[i] += (rnd() - 0.5) * 6 * dt; M.vx[i] *= 1 - 0.6 * dt; M.x[i] += M.vx[i] * dt; M.y[i] += M.vy[i] * dt;
      }
    }
    function door(x) { var d = R.door; x.beginPath(); x.moveTo(d[0], d[4]); x.lineTo(d[0], d[2]); x.arc((d[0] + d[1]) / 2, d[2], d[3], Math.PI, 0); x.lineTo(d[1], d[4]); x.closePath(); }
    function fade(i) { var f = M.life[i] / M.max[i]; return Math.min(1, f * 3, (1 - f) * 4); }
    function frame(t, dt) {
      var still = st.still, i, a; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(base, 0, 0); logical(g);
      if (view.x0 < -4 || view.x1 > 484) { g.globalAlpha = 0.09; g.fillStyle = pat; var o = still ? 0 : t * 6;
        g.save(); g.translate(o, o * 0.3); g.fillRect(view.x0 - o, view.y0 - o * 0.3, -view.x0 + 2, view.y1 - view.y0); g.fillRect(482 - o, view.y0 - o * 0.3, view.x1 - 480, view.y1 - view.y0); g.restore(); g.globalAlpha = 1; }
      R.live(g, C, t, still); // the room's own openings: the sea through them moves
      var d = R.door; g.save(); door(g); g.clip();
      g.strokeStyle = C('bubble', 0.8); g.lineWidth = 1.2; for (i = 0; i < M.n; i++) { if (M.kind[i] === BUBBLE) { g.beginPath(); g.arc(M.x[i], M.y[i], M.size[i], 0, TAU); g.stroke(); } }
      g.restore();
      // the shaft and its caustic net on the floor
      var s = R.shaft, p = R.pool, sg = g.createLinearGradient(0, s[2], 0, s[5]); sg.addColorStop(0, C('beam', st.night ? 0.22 : 0.34)); sg.addColorStop(1, C('beam', 0.03));
      g.beginPath(); g.moveTo(s[0], s[2]); g.lineTo(s[1], s[2]); g.lineTo(s[4], s[5]); g.lineTo(s[3], s[5]); g.closePath(); g.fillStyle = sg; g.fill();
      g.save(); g.beginPath(); g.ellipse(p[0], p[1], p[2], p[3], 0, 0, TAU); g.clip(); g.fillStyle = pat;
      var o1 = still ? 0 : t * 7, o2 = still ? 40 : -t * 5; g.translate(0, p[1] - p[3]); g.scale(1, 0.3);
      g.globalAlpha = st.night ? 0.3 : 0.42; g.save(); g.translate(o1, o1 * 0.4); g.fillRect(p[0] - p[2] - o1, -40 - o1 * 0.4, 2 * p[2], 260); g.restore();
      g.globalAlpha = st.night ? 0.2 : 0.28; g.translate(o2, o2 * 0.7); g.fillRect(p[0] - p[2] - o2, -40 - o2 * 0.7, 2 * p[2], 260); g.restore(); g.globalAlpha = 1;
      // rings from a pressed card's piece (still: one quiet ring)
      if (still) { if (st.pressed) { var q = piece(st.pressed).floor; g.beginPath(); g.ellipse(q[0], q[1], 54, 14.5, 0, 0, TAU); g.strokeStyle = C('glow', 0.85); g.lineWidth = 3.5; g.stroke(); } }
      else { for (i = RINGS.length - 1; i >= 0; i--) { var R0 = RINGS[i]; R0.age += dt; if (R0.age > 2.6) { RINGS.splice(i, 1); continue; }
        var f = R0.age / 2.6, r = 10 + 90 * Math.sqrt(f); a = (1 - f) * (1 - f);
        g.beginPath(); g.ellipse(R0.x, R0.y, r, r * 0.27, 0, 0, TAU); g.strokeStyle = C('glow', 0.9 * a); g.lineWidth = 3.5; g.stroke(); } }
      // dust bright only in the shaft; bubbles in the open sea
      for (i = 0; i < M.n; i++) {
        if (M.kind[i] === DUST) { var sx = shaftX(M.y[i]), inn = M.x[i] > sx[0] && M.x[i] < sx[1]; g.fillStyle = C('beam', fade(i) * (inn ? 0.85 : 0.2)); g.fillRect(M.x[i] - M.size[i] / 2, M.y[i] - M.size[i] / 2, M.size[i], M.size[i]); }
        else if (M.kind[i] === SEA) { g.beginPath(); g.arc(M.x[i], M.y[i], M.size[i], 0, TAU); g.strokeStyle = C('bubble', 0.7 * fade(i)); g.lineWidth = 1.4; g.stroke(); }
      }
      // glow on the lamps and the lit seal only; embers at night
      g.globalCompositeOperation = 'lighter';
      var br = still ? 1 : 0.93 + 0.07 * Math.sin(t * 1.25), L = R.lamps(st.night).slice(); if (st.lit) { var tg = piece(st.lit).tag; L.push([tg[0], tg[1], 30]); }
      L.forEach(function (l) { g.globalAlpha = (st.night ? 0.7 : 0.45) * br; g.drawImage(HALO, l[0] - l[2], l[1] - l[2], l[2] * 2, l[2] * 2); });
      for (i = 0; i < M.n; i++) { if (M.kind[i] === EMBER) { var e = M.size[i] * 4; g.globalAlpha = fade(i) * 0.7; g.drawImage(HALO, M.x[i] - e, M.y[i] - e, e * 2, e * 2); } }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    function piece(id) { for (var i = 0; i < R.pieces.length; i++) { if (R.pieces[i].option === id) { return R.pieces[i]; } } return R.pieces[0]; }
    function live() { return box.isConnected && !sheet.hidden && !doc.hidden && seen && !st.still && fps > 0; }
    function tick(now) {
      raf = 0; if (!live()) { box.dataset.state = st.still ? 'still' : 'paused'; return; }
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 30;
      if (last && dt < 0.9 / fps) { raf = root.requestAnimationFrame(tick); return; } // a calm room: 30 frames a second at most
      if (last) { gaps.push(now - last); } else { lastStep = now; } last = now; clock += dt;
      var t0 = root.performance ? root.performance.now() : now;
      if (!fit()) { raf = root.requestAnimationFrame(tick); return; } if (!built) { build(); } emit(dt); step(dt); frame(clock, dt); frames++;
      cost.push((root.performance ? root.performance.now() : now) - t0);
      if (now - lastStep > 1000) {
        var avg = function (x) { return x.reduce(function (p, q) { return p + q; }, 0) / Math.max(1, x.length); }, nq = govern([rs, fps], avg(cost), avg(gaps), 1000 / fps);
        box.dataset.fps = String(Math.round(1000 / Math.max(1, avg(gaps)))); box.dataset.cost = avg(cost).toFixed(1); box.dataset.scale = nq.join(' ');
        cost = []; gaps = []; lastStep = now; if (nq[0] !== rs) { built = ''; } rs = nq[0]; fps = nq[1];
        if (!fps) { picture(); box.dataset.state = 'rest'; return; }
      }
      raf = root.requestAnimationFrame(tick);
    }
    function picture() { // still: one picture, motes laid out by a fixed seed
      if (!fit()) { return; } M.n = 0; rnd = seeded(7); acc = [0, 0, 0, 0]; build(); for (var s = 0; s < 80; s++) { emit(0.1); step(0.1); } frame(0, 0); box.dataset.state = 'still';
    }
    function run() {
      if (!box.isConnected) { return; }
      if (st.still || !fps) { if (raf) { root.cancelAnimationFrame(raf); raf = 0; } picture(); if (!st.still) { box.dataset.state = 'rest'; } return; }
      if (fit()) { build(); frame(clock, 0); } // never leave a cleared canvas, even paused
      if (!raf && live()) { last = 0; box.dataset.state = 'live'; raf = root.requestAnimationFrame(tick); }
    }
    function light(id) { if (st.lit === id) { return; } st.lit = id; wake(); }
    function wake() { if (!fps) { fps = 15; } run(); } // a resting room tries again when touched
    var api = {
      lit: light, run: run, frames: function () { return frames; }, motes: function () { return M.n; }, state: st,
      press: function (id) { st.pressed = id; if (!st.still) { var q = piece(id).floor; RINGS.push({ x: q[0], y: q[1], age: 0 }); if (RINGS.length > 8) { RINGS.shift(); } } wake(); }
    };
    function back() { var a = doc.activeElement, c = a && a.closest && a.closest('.bs-card[data-option]'); return c && sheet.contains(c) ? c.dataset.option : null; }
    box.__room = api; sheet.__room = api; st.lit = back(); // a card focused before this room arrived is lit at once
    if (!sheet.__roomWired) { // the cards drive whichever room is in the sheet now
      sheet.__roomWired = true;
      var card = function (e) { var c = e.target && e.target.closest && e.target.closest('.bs-card[data-option]'); return c && sheet.contains(c) ? c : null; };
      ['focusin', 'pointerover'].forEach(function (n) { sheet.addEventListener(n, function (e) { var c = card(e); if (c && sheet.__room) { sheet.__room.lit(c.dataset.option); } }); });
      ['focusout', 'pointerout'].forEach(function (n) { sheet.addEventListener(n, function () { root.setTimeout(function () { if (sheet.__room) { sheet.__room.lit(back()); } }, 0); }); });
      sheet.addEventListener('click', function (e) { var c = card(e); if (c && sheet.__room) { sheet.__room.press(c.dataset.option); } });
      if (root.MutationObserver) { new root.MutationObserver(function () { if (sheet.__room) { sheet.__room.run(); } }).observe(sheet, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true }); }
    }
    if (mq && mq.addEventListener) { mq.addEventListener('change', function () { st.still = mq.matches; RINGS.length = 0; M.n = 0; run(); }); }
    if (root.MutationObserver) { new root.MutationObserver(run).observe(doc.documentElement, { attributes: true, attributeFilter: ['data-acho'] }); }
    if (root.IntersectionObserver) { new root.IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; run(); }).observe(box); }
    if (root.ResizeObserver) { new root.ResizeObserver(function () { built = ''; run(); }).observe(box); }
    doc.addEventListener('visibilitychange', run);
    box.dataset.ready = '1'; run();
    return api;
  }
  var API = { mount: mount, palette: palette, pool: pool, govern: govern, ROLE: ROLE, LIGHT: LIGHT };
  if (typeof module === 'object' && module.exports) { module.exports = API; }
  root.AtlasRoomLight = API;
})(typeof window !== 'undefined' ? window : globalThis);
