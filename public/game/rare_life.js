// Rare life (owner 2026-12-07: «el mapa necesita más vida no común»). Six creatures that live in one or two places of the
// whole sea, each where it belongs by the same smooth fields as the relief (land_art.js), and hidden until your crab
// comes within three hexes: you find them by exploring, not by being told. A first find goes into the Bestiary
// (crab_book.js) and counts for your molt (molt_law.js: 40 experience, once per species).
//   Lantern nautilus · a deep hollow       Mimic octopus · a boulder field (a stone until you are beside it)
//   Leafy sea dragon · thick seagrass      Wandering turtle · open sand
//   Glass chain · over the open floor      Pearl whale · far from the town, the only one in the sea
// A find is one event read four ways: the drawing, three notes (acho_sonify.js), one sentence in the map's line and an
// «acho:event» plus surface.dataset.rare. Walking next to a creature finds it (keyboard and stick need no tap); a tap
// within reach does too. No chance, no clock beyond the drawing's own sway; the finds live in page memory only.
(function (root) {
  'use strict';
  var TAU = Math.PI * 2, REVEAL = 3, still = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
  // [id, name, how many, habitat(f) on the field {e, v}, a hint for the Bestiary, the sentence of the find]
  var SPECIES = [
    ['nautilus', 'Lantern nautilus', 2, function (f) { return f.e < 0.22; }, 'in a deep hollow', 'A lantern nautilus rises from the hollow · its eye lights the sand'],
    ['octopus', 'Mimic octopus', 2, function (f) { return f.e > 0.8; }, 'among the boulders', 'That stone was an octopus · it unfolds, looks at you, and turns to stone again'],
    ['seadragon', 'Leafy sea dragon', 2, function (f) { return f.v > 0.86 && f.e > 0.3 && f.e < 0.7; }, 'in the thickest seagrass', 'A leafy sea dragon drifts out of the seagrass · it was there all along'],
    ['turtle', 'Wandering turtle', 2, function (f) { return f.v < 0.25 && f.e > 0.42 && f.e < 0.6; }, 'resting on open sand', 'A wandering turtle lifts its head · it has crossed the whole sea'],
    ['glass-chain', 'Glass chain', 2, function (f) { return f.v < 0.4 && f.e > 0.35 && f.e < 0.5; }, 'drifting over the open floor', 'A glass chain drifts overhead · a hundred small lights holding hands'],
    ['whale', 'Pearl whale', 1, function (f, d) { return d > 14 && f.e < 0.35; }, 'far out, alone', 'The pearl whale passes · the whole sea goes quiet for a moment']
  ];
  var NOTES = [[[1, 1, 0, 0], [5, 2, 0, 0]], [[1, 1, 0, 0], [7, 2, 0, 0]], [[1, 1, 0, 0], [9, 2, 0, 0]]];
  var spots = null, key = '', hits = [], found = {}, order = [];
  function dist(a, b) { return (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2; }
  // Pure: place(cells, LA) → [{ id, species, q, r }]. For each species, the cells of its habitat, smallest seed first;
  // never on a kept hex, never on water, never within 8 hexes of another creature. Same sea, same places, every visit.
  function place(list, LA) {
    var out = [];
    SPECIES.forEach(function (sp) {
      var c = (list || []).filter(function (x) { var d = dist({ q: x[0], r: x[1] }, { q: 0, r: 0 }); return x[3] !== 'water' && !LA.kept(x[0], x[1]) && sp[3](LA.field(x[0], x[1]), d); })
        .map(function (x) { return { q: x[0], r: x[1], n: LA.seed(x[0] + 101, x[1] - 7) }; }).sort(function (a, b) { return a.n - b.n || a.q - b.q || a.r - b.r; });
      var got = 0;
      for (var i = 0; i < c.length && got < sp[2]; i++) {
        if (out.some(function (o) { return dist(o, c[i]) < 8; })) { continue; }
        out.push({ id: sp[0] + ':' + c[i].q + ',' + c[i].r, species: sp[0], q: c[i].q, r: c[i].r }); got++;
      }
    });
    return out;
  }
  function spec(id) { for (var i = 0; i < SPECIES.length; i++) { if (SPECIES[i][0] === id) { return SPECIES[i]; } } return null; }
  function now() { return root.performance && root.performance.now ? root.performance.now() : 0; }
  function ow() { return root.AtlasOpenworldView && root.AtlasOpenworldView(); }
  function load(src, name, then) { if (root[name]) { then(); return; } var d = root.document; if (!d || !d.head) { return; } var e = d.createElement('script'); e.src = src; e.onload = then; d.head.appendChild(e); }
  // find(spot): the one door every find walks through. A second meeting of the same species says so, and counts nothing.
  function find(s) {
    var sp = spec(s.species), first = !found[s.species], o = ow(), d = root.document;
    var text = first ? sp[5] + ' · new in the Bestiary' : sp[1] + ' again · already in your Bestiary';
    if (first) { found[s.species] = s.id; order.push(s.species); }
    if (o && o.controls && o.controls.say) { o.controls.say(text); }
    load('/game/state_frames.js', 'AtlasStateFrames', function () { load('/game/acho_sonify.js', 'AtlasSonifyAcho', function () {
      var F = root.AtlasStateFrames, fr = F && F.stateFrame ? F.stateFrame({ id: 'rare/' + s.id, sentence: text, waves: first ? NOTES : NOTES.slice(0, 1) }) : null, S = root.AtlasSonifyAcho;
      try { if (S && fr && first) { var C = root.AudioContext || root.webkitAudioContext, ac = C ? new C() : null, r = S.sonify(fr); if (ac && r.ok) { S.play(r, ac); } } } catch (e) { /* the words stay */ }
      if (d && root.CustomEvent) { d.dispatchEvent(new root.CustomEvent('acho:event', { detail: { id: 'rare/' + s.id, frame: fr, kind: s.species, first: first, cell: [s.q, s.r] } })); }
    }); });
    var sf = d && d.getElementById && d.getElementById('surface'); if (sf) { sf.dataset.rare = JSON.stringify({ id: s.id, species: s.species, first: first, said: text }); }
    if (first && d && root.CustomEvent) { d.dispatchEvent(new root.CustomEvent('crab:find', { detail: { species: s.species } })); }
    return first;
  }
  // The drawings: soft shapes in the map's own bands (ink, paper, cyan), at u = one hex wide. t sways them gently.
  function body(g, H, sp, x, y, u, t, near) {
    var ink = H.css(H.rgbOf(H.T.NEUTRAL.ink)), paper = H.rgbOf(H.T.NEUTRAL.paper), cyan = H.rgbOf(H.T.NEUTRAL.cyan), P = H.css(paper);
    var M = function (k) { return H.css(H.mix(paper, cyan, k)); }, sw = Math.sin(t / 900) * 0.04 * u, i;
    g.lineWidth = Math.max(1, 0.04 * u); g.strokeStyle = ink; g.lineJoin = g.lineCap = 'round';
    function o(cx, cy, a, b, fill) { g.beginPath(); g.ellipse(cx, cy, a, b, 0, 0, TAU); g.fillStyle = fill; g.fill(); g.stroke(); }
    function glow(cx, cy, r, a) { var gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, H.css(paper) + ''); gr.addColorStop(1, 'transparent'); g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.globalAlpha = 1; }
    g.globalAlpha = 0.25; g.fillStyle = ink; g.beginPath(); g.ellipse(x, y + 0.04 * u, (sp === 'whale' ? 1.2 : 0.3) * u, 0.08 * u, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
    if (sp === 'nautilus') {
      var ny = y - 0.3 * u + sw; glow(x + 0.16 * u, ny, 0.3 * u, 0.6);
      o(x, ny, 0.22 * u, 0.2 * u, M(0.2)); g.beginPath(); for (i = 0; i <= 30; i++) { var a = i * 0.36, r = 0.19 * u * (1 - i / 34); g[i ? 'lineTo' : 'moveTo'](x - 0.02 * u + Math.cos(a) * r, ny + Math.sin(a) * r * 0.9); } g.stroke();
      g.lineWidth = Math.max(1, 0.025 * u); for (i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + 0.18 * u, ny + 0.04 * u); g.quadraticCurveTo(x + 0.3 * u, ny + (0.02 + i * 0.04) * u + sw, x + 0.36 * u, ny + (0.08 + i * 0.05) * u); g.stroke(); }
      g.lineWidth = Math.max(1, 0.04 * u); o(x + 0.17 * u, ny - 0.04 * u, 0.04 * u, 0.04 * u, P);
    } else if (sp === 'octopus') {
      o(x, y - 0.14 * u, 0.26 * u, 0.18 * u, M(near ? 0.55 : 0.1));
      if (near) { for (i = 0; i < 6; i++) { var ax = x + (-0.25 + i * 0.1) * u; g.beginPath(); g.moveTo(ax, y - 0.04 * u); g.quadraticCurveTo(ax + sw * 2, y + 0.06 * u, ax + (i < 3 ? -0.08 : 0.08) * u, y + 0.04 * u); g.stroke(); }
        o(x - 0.08 * u, y - 0.2 * u, 0.04 * u, 0.05 * u, P); o(x + 0.08 * u, y - 0.2 * u, 0.04 * u, 0.05 * u, P); }
    } else if (sp === 'seadragon') { // a curled tail, a long snout, and leaves along its back
      var dy = y - 0.32 * u + sw, lf = function (lx, ly, a) { g.beginPath(); g.ellipse(x + lx * u, dy + ly * u, 0.09 * u, 0.035 * u, a, 0, TAU); g.fillStyle = M(0.75); g.fill(); g.stroke(); };
      lf(-0.12, -0.16, -0.9); lf(0.02, -0.12, -0.5); lf(0.14, -0.14, 0.6); lf(-0.04, 0.1, 0.8); lf(0.2, 0.08, -0.7);
      g.beginPath(); g.moveTo(x - 0.34 * u, dy - 0.02 * u); g.lineTo(x - 0.2 * u, dy - 0.06 * u); g.bezierCurveTo(x - 0.08 * u, dy - 0.12 * u, x + 0.04 * u, dy + 0.1 * u, x + 0.16 * u, dy);
      g.bezierCurveTo(x + 0.28 * u, dy - 0.1 * u, x + 0.34 * u, dy + 0.12 * u, x + 0.22 * u, dy + 0.14 * u); g.quadraticCurveTo(x + 0.16 * u, dy + 0.1 * u, x + 0.22 * u, dy + 0.07 * u);
      g.lineWidth = Math.max(3, 0.09 * u); g.strokeStyle = ink; g.stroke(); g.lineWidth = Math.max(1.5, 0.055 * u); g.strokeStyle = M(0.45); g.stroke();
      g.lineWidth = Math.max(1, 0.04 * u); g.strokeStyle = ink; o(x - 0.2 * u, dy - 0.075 * u, 0.025 * u, 0.025 * u, P);
    } else if (sp === 'turtle') { // seen from above: four flippers paddling, a head, a domed shell of soft plates
      var ty = y - 0.12 * u, f = Math.sin(t / 700) * 0.04 * u;
      [[-0.17, -0.13, -0.5], [0.15, -0.14, 0.5], [-0.17, 0.11, 0.5], [0.15, 0.12, -0.5]].forEach(function (l, j) { g.beginPath(); g.ellipse(x + l[0] * u + (j % 2 ? f : -f), ty + l[1] * u, 0.11 * u, 0.045 * u, l[2], 0, TAU); g.fillStyle = M(0.4); g.fill(); g.stroke(); });
      o(x + 0.3 * u, ty, 0.08 * u, 0.065 * u, M(0.4)); o(x + 0.33 * u, ty - 0.025 * u, 0.012 * u, 0.012 * u, ink);
      o(x, ty, 0.25 * u, 0.17 * u, M(0.12)); o(x, ty, 0.09 * u, 0.06 * u, M(0.3));
      g.beginPath(); for (i = 0; i < 6; i++) { var ta = i * TAU / 6 + 0.5; g.moveTo(x + Math.cos(ta) * 0.09 * u, ty + Math.sin(ta) * 0.06 * u); g.lineTo(x + Math.cos(ta) * 0.24 * u, ty + Math.sin(ta) * 0.16 * u); } g.stroke();
    } else if (sp === 'glass-chain') {
      for (i = 0; i < 8; i++) { var gx = x - 0.4 * u + i * 0.11 * u, gy = y - 0.6 * u + Math.sin(t / 800 + i * 0.7) * 0.06 * u; glow(gx, gy, 0.09 * u, 0.5); o(gx, gy, 0.045 * u, 0.045 * u, M(0.25)); }
    } else if (sp === 'whale') { // a round-headed whale, its flukes behind, the long grooves of its throat, a small eye
      var wy = y - 0.5 * u + sw, wx = x + sw * 3;
      g.beginPath(); g.moveTo(wx - 1.05 * u, wy); g.quadraticCurveTo(wx - 1.2 * u, wy - 0.28 * u, wx - 1.34 * u, wy - 0.3 * u); g.quadraticCurveTo(wx - 1.24 * u, wy - 0.02 * u, wx - 1.36 * u, wy + 0.22 * u); g.quadraticCurveTo(wx - 1.2 * u, wy + 0.2 * u, wx - 1.05 * u, wy);
      g.fillStyle = M(0.3); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(wx - 1.06 * u, wy); g.bezierCurveTo(wx - 0.6 * u, wy - 0.18 * u, wx + 0.1 * u, wy - 0.4 * u, wx + 0.62 * u, wy - 0.3 * u); g.bezierCurveTo(wx + 1.02 * u, wy - 0.2 * u, wx + 1.02 * u, wy + 0.24 * u, wx + 0.6 * u, wy + 0.28 * u);
      g.bezierCurveTo(wx + 0.1 * u, wy + 0.34 * u, wx - 0.6 * u, wy + 0.16 * u, wx - 1.06 * u, wy); g.closePath(); g.fillStyle = M(0.3); g.fill(); g.stroke();
      g.beginPath(); for (i = 0; i < 4; i++) { g.moveTo(wx + (0.1 + i * 0.04) * u, wy + (0.16 + i * 0.03) * u); g.quadraticCurveTo(wx + 0.5 * u, wy + (0.22 + i * 0.02) * u, wx + (0.82 - i * 0.03) * u, wy + (0.12 + i * 0.03) * u); } g.globalAlpha = 0.6; g.stroke(); g.globalAlpha = 1;
      g.beginPath(); g.ellipse(wx + 0.2 * u, wy + 0.18 * u, 0.2 * u, 0.05 * u, 0.5, 0, TAU); g.fillStyle = M(0.45); g.fill(); g.stroke();
      o(wx + 0.62 * u, wy - 0.06 * u, 0.035 * u, 0.035 * u, P);
    }
  }
  // draw(g, V, dpr, wk): called by map_aura.js on every map frame; returns the tap targets drawn.
  function draw(g, V, dpr, wk) {
    hits = []; var LA = root.AtlasLandArt; if (!V || !V.world || !V.H || !LA || !LA.field) { return hits; }
    var list = V.world.cells.list || Object.keys(V.world.cells.at).map(function (k) { return V.world.cells.at[k]; }), k2 = list.length + ':' + (V.world.markList || []).length;
    if (key !== k2) { key = k2; spots = place(list, LA); }
    var k = V.G.k; if (k < 0.45 || !wk) { return hits; }
    var W = g.canvas ? g.canvas.width : 1e9, Hh = g.canvas ? g.canvas.height : 1e9, t = still && still.matches ? 0 : now();
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    spots.forEach(function (s) {
      var d = dist(wk, s); if (d > REVEAL && found[s.species] !== s.id) { return; }
      if (d <= 1 && !found[s.species]) { find(s); }
      var c = V.world.cells.at[s.q + ',' + s.r], h0 = V.P(s.q, s.r), h1 = V.P(s.q + 1, s.r), p = V.turn(h0.x, h0.y), p1 = V.turn(h1.x, h1.y);
      var x = V.G.cx + p.x * k, y = V.G.cy + p.y * k - (c ? V.height(c) * V.HSTEP : 0) * k, u = Math.hypot(p1.x - p.x, p1.y - p.y) * k;
      if (x < -2 * u || y < -2 * u || x > W + 2 * u || y > Hh + 2 * u) { return; }
      g.globalAlpha = d > REVEAL ? 0.6 : 1; body(g, V.H, s.species, x, y, u, t, d <= 1); g.globalAlpha = 1;
      var half = Math.max(22 * dpr, 0.45 * u); if (d <= REVEAL) { hits.push({ s: s, x0: x - half, x1: x + half, y0: y - half - 0.3 * u, y1: y + half - 0.3 * u }); }
    });
    g.restore(); if (t && hits.length && !nap) { var o = ow(); if (o && o.redraw) { nap = root.setTimeout(function () { nap = 0; o.redraw(); }, 80); } } // creatures bob at ~12 frames a second: one timer, never a loop per draw
    return hits;
  }
  var nap = 0;
  function hitAt(px, py) { for (var i = 0; i < hits.length; i++) { var h = hits[i]; if (px >= h.x0 && px <= h.x1 && py >= h.y0 && py <= h.y1) { return h; } } return null; }
  function listen(doc) {
    var sf = doc && doc.getElementById && doc.getElementById('surface'); if (!sf || sf.dataset.rareLife) { return; }
    sf.dataset.rareLife = '1';
    sf.addEventListener('click', function (e) {
      var r = sf.getBoundingClientRect(), h = r.width ? hitAt((e.clientX - r.left) * (sf.width / r.width), (e.clientY - r.top) * (sf.height / r.height)) : null;
      if (!h) { return; }
      e.stopImmediatePropagation(); find(h.s);
    }, true);
  }
  var api = { SPECIES: SPECIES.map(function (s) { return { id: s[0], name: s[1], hint: s[4] }; }), REVEAL: REVEAL, place: place, draw: draw, find: find, hitAt: hitAt, body: body,
    spots: function () { return spots || []; }, found: function () { return order.slice(); }, hits: function () { return hits.slice(); } };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasRareLife = api;
  if (root.document) { if (root.document.readyState === 'loading') { root.document.addEventListener('DOMContentLoaded', function () { listen(root.document); }); } else { listen(root.document); } }
})(typeof window !== 'undefined' ? window : globalThis);
