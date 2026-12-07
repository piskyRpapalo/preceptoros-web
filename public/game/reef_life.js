// Reef life (owner 2026-12-06: «faltan interactivos… para hacerlo más natural»). Small living things on the seabed that
// answer a tap, placed by the same smooth fields as the relief (land_art.js field), so they live where they belong:
//   a giant clam in a boulder field   tap → it opens, a pearl glints, it closes again
//   a sea anemone in the seagrass     tap → it blooms; a crab walking next to it makes it draw in its arms, then open
// Each answer is one event read four ways: the drawing; three notes (acho_sonify.js, a rising chord for the clam, two
// notes for the anemone); one sentence in the map's line (ow.controls.say); an «acho:event» and surface.dataset.reef.
// No state, no reward, nothing stored or sent: a tap changes nothing in the game. No chance, no clock beyond the
// animation's own time; reduced motion shows the opened state still, then the closed one. Tap targets are 44 px.
// A first find (owner 2026-12-06): until this page's first tap on the reef, the nearest thing within 4 hexes of the crab
// wears a still dashed ring: no words, no motion; gone for good after the first tap.
(function (root) {
  'use strict';
  var OPEN_MS = 2600, still = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var spots = null, key = '', hits = [], live = {}, raf = 0, near = {}, voices = null, found = false;
  // Pure: place(cells, LA) → [{ id, kind, q, r }]: clams where the floor is highest (a boulder field), anemones in the
  // seagrass; never on a kept hex (the town, the Capital, a building's ring), and never two within 3 hexes of each other
  // (a find, not a crowd). Same cells, same places, every visit.
  function place(list, LA) {
    var out = [];
    (list || []).forEach(function (c) {
      var q = c[0], r = c[1]; if (c[3] === 'water' || LA.kept(q, r)) { return; }
      var f = LA.field(q, r), n = LA.seed(q, r);
      var kind = f.e >= 0.78 && n % 5 === 0 ? 'clam' : f.v > 0.7 && f.e < 0.72 && n % 7 === 0 ? 'anemone' : '';
      if (!kind || out.some(function (o) { return Math.abs(o.q - q) + Math.abs(o.r - r) + Math.abs(o.q + o.r - q - r) <= 6; })) { return; }
      out.push({ id: kind + ':' + q + ',' + r, kind: kind, q: q, r: r });
    });
    return out;
  }
  // Pure: phase(t) → 0 closed … 1 open: opens over 0.5 s, stays, closes over the last 0.6 s.
  function phase(ms) { return ms <= 0 || ms >= OPEN_MS ? 0 : Math.min(1, ms / 500, (OPEN_MS - ms) / 600); }
  var SHORT = { clam: 'A pearl glints', anemone: 'It blooms' }; // written by the thing while it is open, then gone
  var WORDS = { clam: 'A giant clam opens · a pearl glints inside, then it closes again', anemone: 'A sea anemone blooms around your claw · it settles again' };
  var NOTES = { clam: [[[1, 1, 0, 0], [3, 2, 0, 0]], [[1, 1, 0, 0], [5, 2, 0, 0]], [[1, 1, 0, 0], [8, 2, 0, 0]]], anemone: [[[1, 1, 0, 0], [6, 2, 0, 0]], [[1, 1, 0, 0], [4, 2, 0, 0]]] };
  function now() { return root.performance && root.performance.now ? root.performance.now() : 0; }
  function ow() { return root.AtlasOpenworldView && root.AtlasOpenworldView(); }
  function redraw() { var o = ow(); if (o && o.redraw) { o.redraw(); } }
  function moving() { return Object.keys(live).some(function (id) { return now() - live[id] < OPEN_MS; }); }
  function tick() { raf = 0; redraw(); if (moving()) { raf = root.requestAnimationFrame(tick); } }
  function load(src, name, then) {
    if (root[name]) { then(); return; } var d = root.document; if (!d || !d.head) { return; }
    var e = d.createElement('script'); e.src = src; e.onload = then; d.head.appendChild(e);
  }
  function sound(kind, frame) {
    var S = root.AtlasSonifyAcho; if (!S || !frame) { return; }
    try { var C = root.AudioContext || root.webkitAudioContext; voices = voices || (C ? new C() : null); var r = S.sonify(frame); if (voices && r.ok) { if (voices.resume) { voices.resume(); } S.play(r, voices); } } catch (e) { /* the words stay */ }
  }
  // wake(spot): the one door every answer walks through.
  function wake(s) {
    live[s.id] = now(); found = true;
    var o = ow(), text = WORDS[s.kind], d = root.document;
    if (o && o.controls && o.controls.say) { o.controls.say(text); }
    load('/game/state_frames.js', 'AtlasStateFrames', function () { load('/game/acho_sonify.js', 'AtlasSonifyAcho', function () {
      var F = root.AtlasStateFrames, fr = F && F.stateFrame ? F.stateFrame({ id: 'reef/' + s.id, sentence: text, waves: NOTES[s.kind] }) : null;
      sound(s.kind, fr);
      if (d && root.CustomEvent) { d.dispatchEvent(new root.CustomEvent('acho:event', { detail: { id: 'reef/' + s.id, frame: fr, kind: s.kind, cell: [s.q, s.r] } })); }
    }); });
    var sf = d && d.getElementById && d.getElementById('surface'); if (sf) { sf.dataset.reef = JSON.stringify({ id: s.id, kind: s.kind, said: text }); }
    if (still && still.matches) { redraw(); root.setTimeout(function () { delete live[s.id]; redraw(); }, OPEN_MS); return; }
    if (!raf) { raf = root.requestAnimationFrame(tick); }
  }
  function clam(g, x, y, u, p, H, lit) {
    var ink = H.css(H.rgbOf(H.T.NEUTRAL.ink)), paper = H.rgbOf(H.T.NEUTRAL.paper), cyan = H.rgbOf(H.T.NEUTRAL.cyan), w = 0.28 * u, h = 0.13 * u;
    var shell = H.css(H.shade(H.mix(paper, cyan, 0.35), lit)), inner = H.css(H.shade(H.mix(paper, cyan, 0.12), lit));
    g.fillStyle = ink; g.globalAlpha = 0.3; g.beginPath(); g.ellipse(x, y + 0.05 * u, w * 1.1, h * 0.6, 0, 0, 6.283); g.fill(); g.globalAlpha = 1;
    g.lineWidth = Math.max(1, 0.05 * u); g.strokeStyle = ink;
    g.beginPath(); g.ellipse(x, y - 0.02 * u, w, h, 0, 0, Math.PI); g.closePath(); g.fillStyle = shell; g.fill(); g.stroke();      // the lower bowl
    if (p > 0) { g.beginPath(); g.ellipse(x, y - 0.02 * u, w * 0.86, h * (0.4 + 0.9 * p), 0, Math.PI, 0); g.fillStyle = inner; g.fill(); // the inside
      g.beginPath(); g.arc(x, y - 0.06 * u, 0.09 * u, 0, 6.283); g.fillStyle = H.css(paper); g.fill(); g.stroke();
      g.globalAlpha = p; g.beginPath(); g.arc(x - 0.03 * u, y - 0.09 * u, 0.03 * u, 0, 6.283); g.fillStyle = H.css(cyan); g.fill(); g.globalAlpha = 1; }
    var lift = (0.05 + 0.75 * p) * h * 2.2;                                                                           // the lid, raised by p
    g.beginPath(); g.moveTo(x - w, y - 0.02 * u); g.bezierCurveTo(x - w, y - 0.02 * u - lift - h, x + w, y - 0.02 * u - lift - h, x + w, y - 0.02 * u); g.closePath();
    g.fillStyle = shell; g.fill(); g.stroke();
    for (var i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * w * 0.32, y - 0.02 * u); g.quadraticCurveTo(x + i * w * 0.36, y - 0.02 * u - (lift + h) * 0.7, x, y - 0.02 * u - (lift + h) * 0.78); g.globalAlpha = 0.45; g.stroke(); g.globalAlpha = 1; }
  }
  function anemone(g, x, y, u, p, shy, H, lit) {
    var ink = H.css(H.rgbOf(H.T.NEUTRAL.ink)), paper = H.rgbOf(H.T.NEUTRAL.paper), cyan = H.rgbOf(H.T.NEUTRAL.cyan), body = H.css(H.shade(H.mix(paper, cyan, 0.55), lit));
    var reach = (shy ? 0.12 : 0.32) * u * (1 + 0.45 * p), t = now() / 1000;
    g.fillStyle = ink; g.globalAlpha = 0.28; g.beginPath(); g.ellipse(x, y + 0.04 * u, 0.24 * u, 0.08 * u, 0, 0, 6.283); g.fill(); g.globalAlpha = 1;
    g.lineCap = 'round'; g.strokeStyle = H.css(H.shade(H.mix(paper, cyan, 0.25), lit)); g.lineWidth = Math.max(1.4, 0.06 * u);
    for (var i = 0; i < 7; i++) {
      var a = Math.PI * (1.08 + i * 0.14), sway = p ? Math.sin(t * 4 + i) * 0.06 * u * p : 0;
      g.beginPath(); g.moveTo(x + Math.cos(a) * 0.1 * u, y - 0.1 * u); g.quadraticCurveTo(x + Math.cos(a) * reach * 0.8 + sway, y - 0.1 * u + Math.sin(a) * reach * 0.5, x + Math.cos(a) * reach + sway, y - 0.1 * u + Math.sin(a) * reach); g.stroke();
    }
    g.beginPath(); g.ellipse(x, y - 0.06 * u, 0.16 * u, 0.1 * u, 0, 0, 6.283); g.fillStyle = body; g.fill(); g.lineWidth = Math.max(1, 0.04 * u); g.strokeStyle = ink; g.stroke();
  }
  // draw(g, V, dpr, wk): called by map_aura.js on every map frame; returns the tap targets drawn.
  function draw(g, V, dpr, wk) {
    hits = []; var LA = root.AtlasLandArt; if (!V || !V.world || !V.H || !LA || !LA.field) { return hits; }
    var list = V.world.cells.list || Object.keys(V.world.cells.at).map(function (k) { return V.world.cells.at[k]; }), k2 = list.length + ':' + (V.world.markList || []).length;
    if (key !== k2) { key = k2; spots = place(list, LA); }
    var k = V.G.k; if (k < 0.45) { return hits; } // far away the reef is only its shapes
    var W = g.canvas ? g.canvas.width : 1e9, Hh = g.canvas ? g.canvas.height : 1e9, lit = 1, t = now();
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    var hex = function (s) { return wk ? (Math.abs(wk.q - s.q) + Math.abs(wk.r - s.r) + Math.abs(wk.q + wk.r - s.q - s.r)) / 2 : 99; };
    var cue = found ? null : spots.filter(function (s) { return hex(s) <= 4; }).sort(function (a, b) { return hex(a) - hex(b) || (a.id < b.id ? -1 : 1); })[0];
    spots.forEach(function (s) {
      var c = V.world.cells.at[s.q + ',' + s.r], h0 = V.P(s.q, s.r), h1 = V.P(s.q + 1, s.r), p = V.turn(h0.x, h0.y), p1 = V.turn(h1.x, h1.y);
      var x = V.G.cx + p.x * k, y = V.G.cy + p.y * k - (c ? V.height(c) * V.HSTEP : 0) * k, u = Math.hypot(p1.x - p.x, p1.y - p.y) * k;
      if (x < -u || y < -u || x > W + u || y > Hh + u) { return; }
      var ph = still && still.matches ? (live[s.id] !== undefined ? 1 : 0) : phase(t - (live[s.id] === undefined ? -1e9 : live[s.id]));
      var by = wk && Math.abs(wk.q - s.q) + Math.abs(wk.r - s.r) + Math.abs(wk.q + wk.r - s.q - s.r) <= 2;
      if (s.kind === 'anemone' && by && !near[s.id]) { near[s.id] = true; } else if (!by) { delete near[s.id]; }
      if (s === cue) { g.save(); g.setLineDash([5 * dpr, 5 * dpr]); g.lineWidth = 2 * dpr; g.strokeStyle = V.H.css(V.H.rgbOf(V.H.T.NEUTRAL.paper)); g.globalAlpha = 0.85;
        g.beginPath(); g.ellipse(x, y - 0.08 * u, 0.55 * u, 0.32 * u, 0, 0, 6.283); g.stroke(); g.restore(); }
      if (s.kind === 'clam') { clam(g, x, y, u, ph, V.H, lit); } else { anemone(g, x, y, u, ph, by && !ph, V.H, lit); }
      if (ph > 0.5) { // a short tag over it while it is open: words on the map only while something happens
        var ink = V.H.css(V.H.rgbOf(V.H.T.NEUTRAL.ink)), t2 = SHORT[s.kind]; g.font = '700 ' + Math.round(11 * dpr) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        var tw = g.measureText(t2).width + 10 * dpr, ty = y - 0.75 * u; g.globalAlpha = Math.min(1, (ph - 0.5) * 2);
        g.fillStyle = V.H.css(V.H.rgbOf(V.H.T.NEUTRAL.paper)); g.fillRect(x - tw / 2, ty - 8 * dpr, tw, 16 * dpr); g.strokeStyle = ink; g.lineWidth = dpr; g.strokeRect(x - tw / 2, ty - 8 * dpr, tw, 16 * dpr);
        g.fillStyle = ink; g.fillText(t2, x, ty + 0.5 * dpr); g.globalAlpha = 1;
      }
      var half = Math.max(22 * dpr, 0.4 * u); hits.push({ s: s, x0: x - half, x1: x + half, y0: y - half - 0.2 * u, y1: y + half - 0.2 * u });
    });
    g.restore(); return hits;
  }
  function hitAt(px, py) { for (var i = 0; i < hits.length; i++) { var h = hits[i]; if (px >= h.x0 && px <= h.x1 && py >= h.y0 && py <= h.y1) { return h; } } return null; }
  function listen(doc) {
    var sf = doc && doc.getElementById && doc.getElementById('surface'); if (!sf || sf.dataset.reefLife) { return; }
    sf.dataset.reefLife = '1';
    sf.addEventListener('click', function (e) {
      var r = sf.getBoundingClientRect(), h = r.width ? hitAt((e.clientX - r.left) * (sf.width / r.width), (e.clientY - r.top) * (sf.height / r.height)) : null;
      if (!h) { return; }
      e.stopImmediatePropagation(); wake(h.s);
    }, true);
  }
  var api = { place: place, phase: phase, draw: draw, hitAt: hitAt, wake: wake, WORDS: WORDS, SHORT: SHORT, OPEN_MS: OPEN_MS, spots: function () { return spots || []; }, cue: function () { return !found; }, hits: function () { return hits.slice(); } };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasReefLife = api;
  if (root.document) { if (root.document.readyState === 'loading') { root.document.addEventListener('DOMContentLoaded', function () { listen(root.document); }); } else { listen(root.document); } }
})(typeof window !== 'undefined' ? window : globalThis);
