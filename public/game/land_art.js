// Land art (BEAUTY-02, 2026-11-14): the one flat floor (Sovereign, 2026-11-14) gains places without losing its calm.
// Called by map_chunks.js shadow() for every cell while a chunk is baked; projection only, no state, no chance, no clock.
// - A district (the land around one of the node's own buildings) gets a firm edge where it meets other land.
// - Each district tone wears its own small mark (dots, ring, hatch, wave), so colour is never the only cue.
// - The open floor varies a touch from stone to stone (seeded by q, r) and a few stones carry a small wave, the house line.
// - Relief (owner 2026-12-06: «desequilibrios de terreno… más natural»): the floor stays ONE flat walkable floor for the
//   walker and the authority; the eye reads a seabed with rises and hollows. A smooth seeded field groups the features in
//   patches: boulders where it is high, soft mounds below them, sand ripples, dark hollows where it is low, seagrass and
//   coral fans where a second field is high. The node's territory, the Capital and every building's ring stay clear.
(function (root) {
  'use strict';
  var MOTIF = { 'LIVE.base': 'dots', 'FIRMADO.base': 'ring', 'PROPUESTA.base': 'hatch', cyan: 'wave' };
  function seed(q, r) { var x = (Math.imul(q, 374761393) ^ Math.imul(r, 668265263) ^ 20261114) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return (x ^ (x >>> 16)) >>> 0; }
  function wave(g, x, y, s) { g.beginPath(); g.moveTo(x - s, y); g.quadraticCurveTo(x - s / 2, y - s * 0.55, x, y); g.quadraticCurveTo(x + s / 2, y + s * 0.55, x + s, y); g.stroke(); }
  function motif(g, kind, x, y, s) {
    if (kind === 'dots') { [[-0.55, -0.1], [0.5, -0.1], [0, 0.32]].forEach(function (d) { g.beginPath(); g.arc(x + d[0] * s, y + d[1] * s, s * 0.13, 0, 6.283); g.fill(); }); }
    else if (kind === 'ring') { g.beginPath(); g.arc(x, y, s * 0.36, 0, 6.283); g.stroke(); }
    else if (kind === 'hatch') { [-0.3, 0.3].forEach(function (d) { g.beginPath(); g.moveTo(x + (d - 0.25) * s, y + 0.2 * s); g.lineTo(x + (d + 0.25) * s, y - 0.2 * s); g.stroke(); }); }
    else { wave(g, x, y, s * 0.55); }
  }
  // field(q, r) → { e, v } in [0, 1]: two smooth fields of value noise (lattices of 7 and 3 hexes; 5 for the plants).
  function lat(i, j, salt) { return (seed(i * 7 + salt, j * 13 - salt) % 1000) / 1000; }
  function ease(t) { return t * t * (3 - 2 * t); }
  function noise(q, r, size, salt) {
    var x = q / size, y = r / size, i = Math.floor(x), j = Math.floor(y), fx = ease(x - i), fy = ease(y - j);
    var a = lat(i, j, salt), b = lat(i + 1, j, salt), c = lat(i, j + 1, salt), d = lat(i + 1, j + 1, salt);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function field(q, r) { return { e: noise(q, r, 7, 11) * 0.7 + noise(q, r, 3, 29) * 0.3, v: noise(q + 50, r - 30, 5, 47) }; }
  function hexd(q, r, a, b) { var dq = q - a, dr = r - b; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; }
  var CLEAR = { key: '', at: {} };
  // kept(q, r): a hex that stays plain: the node's territory, the Capital, a building and the ring around it.
  function kept(q, r) {
    var MP = root.AtlasMapPainter, W = MP && MP.world && MP.world(), TP = root.AtlasTownPlan, list = (W && W.markList) || [], key = list.length + ':' + (TP ? TP.TERR : '');
    if (CLEAR.key !== key) {
      CLEAR.key = key; CLEAR.at = {};
      list.forEach(function (m) { for (var a = -1; a <= 1; a++) { for (var b = -1; b <= 1; b++) { if (Math.abs(a + b) <= 1) { CLEAR.at[(m.q + a) + ',' + (m.r + b)] = 1; } } } });
    }
    return !!CLEAR.at[q + ',' + r] || (!!TP && hexd(q, r, 0, 0) <= TP.TERR) || (!!TP && !!TP.CAPITAL && hexd(q, r, TP.CAPITAL.q, TP.CAPITAL.r) <= TP.CAPITAL.R + 1);
  }
  function blob(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); }
  // relief(g, c, x, top, o, H): drawn on an open floor cell's top face, in the floor's own colour mixed with ink and paper.
  function relief(g, c, x, top, o, H) {
    var k = o.k || 1, q = c[0], r = c[1]; if (k < 0.3 || kept(q, r)) { return; }
    var f = field(q, r), n = seed(q, r), base = o.B[1].base, lit = o.lit || 1, ink = H.rgbOf(H.T.NEUTRAL.ink), paper = H.rgbOf(H.T.NEUTRAL.paper), cyan = H.rgbOf(H.T.NEUTRAL.cyan);
    var rad = Math.hypot(o.corner[0][0], o.corner[0][1]), cx = x + ((n >> 3) % 7 - 3) * 0.08 * rad, cy = top + ((n >> 6) % 5 - 2) * 0.05 * rad;
    var dark = function (t) { return H.css(H.shade(H.mix(base, ink, t), lit)); }, light = function (t) { return H.css(H.shade(H.mix(base, paper, t), lit)); };
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (f.e < 0.3) { // a hollow: darker inside, a lit far rim
      g.globalAlpha = 0.12 + 0.5 * (0.3 - f.e); g.fillStyle = dark(0.5); blob(g, cx, cy + 0.05 * rad, 0.82 * rad, 0.4 * rad); g.fill();
      g.globalAlpha = 0.3; g.strokeStyle = light(0.35); g.lineWidth = Math.max(0.8, 1.4 * k); g.beginPath(); g.ellipse(cx, cy + 0.05 * rad, 0.82 * rad, 0.4 * rad, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    } else if (f.e < 0.55) { // sand ripples, each with a shadow edge and a lit edge
      if (n % 3 === 0) {
        for (var w = -1; w <= 1; w++) {
          var yy = cy + w * 0.22 * rad;
          [[dark(0.35), 0], [light(0.3), 1.2 * k]].forEach(function (s) {
            g.globalAlpha = 0.45; g.strokeStyle = s[0]; g.lineWidth = Math.max(0.7, 1.1 * k); g.beginPath(); g.moveTo(cx - 0.6 * rad, yy + s[1]);
            g.quadraticCurveTo(cx - 0.3 * rad, yy - 0.12 * rad + s[1], cx, yy + s[1]); g.quadraticCurveTo(cx + 0.3 * rad, yy + 0.12 * rad + s[1], cx + 0.6 * rad, yy + s[1]); g.stroke();
          });
        }
      }
    } else if (f.e < 0.72) { // a soft mound, lit from the upper left like the floor
      var gr = g.createLinearGradient(cx - 0.6 * rad, cy - 0.35 * rad, cx + 0.6 * rad, cy + 0.35 * rad);
      gr.addColorStop(0, light(0.32)); gr.addColorStop(0.55, H.css(H.shade(base, lit))); gr.addColorStop(1, dark(0.35));
      g.globalAlpha = 0.9; g.fillStyle = gr; blob(g, cx, cy - 0.06 * rad, 0.78 * rad, 0.4 * rad); g.fill();
      g.globalAlpha = 0.35; g.strokeStyle = dark(0.5); g.lineWidth = Math.max(0.7, 1.1 * k); g.beginPath(); g.ellipse(cx, cy - 0.06 * rad, 0.78 * rad, 0.4 * rad, 0, 0.1, Math.PI - 0.1); g.stroke();
    } else if (k >= 0.4) { // a boulder field: one to three rounded stones, each with its contact shadow and a lit cap
      for (var b = 0; b < 1 + n % 3; b++) {
        var bs = (0.2 + ((n >> (b * 4)) % 5) * 0.04) * rad * (f.e > 0.85 ? 1.3 : 1), bx = cx + (b - 1) * 0.42 * rad + ((n >> (b * 3 + 9)) % 3 - 1) * 0.1 * rad, by = cy + ((b * 37 + n) % 3 - 1) * 0.14 * rad;
        g.globalAlpha = 0.3; g.fillStyle = H.css(ink); blob(g, bx + 0.12 * bs, by + 0.15 * bs, bs * 1.1, bs * 0.45); g.fill();
        g.globalAlpha = 1; g.fillStyle = dark(0.3); blob(g, bx, by - bs * 0.45, bs, bs * 0.78); g.fill();
        g.globalAlpha = 0.55; g.strokeStyle = H.css(ink); g.lineWidth = Math.max(0.8, 1.2 * k); g.stroke();
        g.globalAlpha = 0.7; g.fillStyle = light(0.38); blob(g, bx - bs * 0.25, by - bs * 0.75, bs * 0.5, bs * 0.3); g.fill();
      }
    }
    if (f.v > 0.66 && f.e < 0.72 && k >= 0.4 && n % 2 === 0) { // seagrass: blades with round tips, leaning with one current
      g.globalAlpha = 0.85; g.strokeStyle = H.css(H.shade(H.mix(cyan, ink, 0.62), lit)); g.lineWidth = Math.max(1, 2 * k);
      for (var i = 0; i < 3 + n % 3; i++) {
        var bx2 = cx + (i - 2) * 0.16 * rad, h = (0.5 + ((n >> i) % 4) * 0.12) * rad;
        g.beginPath(); g.moveTo(bx2, cy + 0.1 * rad); g.quadraticCurveTo(bx2 - 0.08 * rad, cy - h * 0.55, bx2 + 0.12 * rad, cy - h); g.stroke();
      }
    } else if (n % 23 === 0 && f.e >= 0.4 && f.e < 0.72 && k >= 0.4) { // a coral fan: soft arcs on a short stem
      g.globalAlpha = 0.8; g.strokeStyle = H.css(H.shade(H.mix(paper, cyan, 0.3), lit)); g.lineWidth = Math.max(0.9, 1.6 * k);
      g.beginPath(); g.moveTo(cx, cy + 0.05 * rad); g.lineTo(cx, cy - 0.25 * rad); g.stroke();
      for (var a2 = 1; a2 <= 3; a2++) { g.beginPath(); g.arc(cx, cy - 0.25 * rad, a2 * 0.13 * rad, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    }
    g.globalAlpha = 1;
  }
  // kind(c, city): what a cell is for the art: a district tone (string), the cabin (1) or open floor (undefined).
  function kindOf(city, q, r) { return city ? city[q + ',' + r] : undefined; }
  // cell(g, c, x, top, o, H, city): drawn on the cell's top face, after its fill.
  function cell(g, c, x, top, o, H, city) {
    var k = o.k || 1, corner = o.corner, here = kindOf(city, c[0], c[1]), n = seed(c[0], c[1]), F = H.T.FRONT_DOOR;
    g.save();
    if (here) {
      var rgb = H.rgbOf(F[here === 1 ? 'PROPUESTA.base' : here]), deep = H.mix(rgb, H.rgbOf(H.T.NEUTRAL.ink), 0.45);
      g.strokeStyle = H.css(H.shade(deep, o.lit)); g.lineWidth = Math.max(1.4, 2.4 * k); g.lineCap = 'round';
      for (var s = 0; s < 6; s++) { // the edge toward NB[s] runs corner[s-1] → corner[s]
        var d = H.NB[s], other = kindOf(city, c[0] + d[0], c[1] + d[1]);
        if (other === here) { continue; }
        var p0 = corner[(s + 5) % 6], p1 = corner[s];
        g.beginPath(); g.moveTo(x + p0[0], top + p0[1]); g.lineTo(x + p1[0], top + p1[1]); g.stroke();
      }
      if (here !== 1 && k >= 0.35 && n % 3 === 0) {
        g.globalAlpha = 0.55; g.fillStyle = g.strokeStyle; g.lineWidth = Math.max(0.8, 1.2 * k);
        motif(g, MOTIF[here] || 'wave', x, top, 9 * k);
      }
    } else if (o.B && o.B[1]) {
      var j = n % 5 - 2, base = o.B[1].base; // -2..2: a stone a touch darker or lighter
      if (j) { g.globalAlpha = 0.025 * Math.abs(j); g.fillStyle = j < 0 ? H.css(H.rgbOf(H.T.NEUTRAL.ink)) : H.css(H.rgbOf(H.T.NEUTRAL.paper));
        g.beginPath(); corner.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](x + q[0], top + q[1]); }); g.closePath(); g.fill(); }
      if (k >= 0.35 && n % 13 === 0) { g.globalAlpha = 0.5; g.strokeStyle = H.css(H.shade(base, 0.62 * o.lit)); g.lineWidth = Math.max(0.8, 1.3 * k); g.lineCap = 'round'; wave(g, x, top, 6 * k); }
      g.globalAlpha = 1; relief(g, c, x, top, o, H);
    }
    g.restore();
  }
  // Buildings invite: a soft ground shadow under each of the node's buildings and a lit door on its front face. The door
  // is light, never a state: it says «a place you can enter», as the building's card already does.
  function ground(g, x, top, k, H) {
    g.save(); g.globalAlpha = 0.2; g.fillStyle = H.css(H.rgbOf(H.T.NEUTRAL.ink));
    g.beginPath(); g.ellipse(x, top + 1 * k, 15 * k, 6 * k, 0, 0, 6.283); g.fill(); g.restore();
  }
  function door(g, m, x, top, o, H) {
    var k = o.k, ring = o.corner.map(function (q) { return [q[0] * 0.5, q[1] * 0.5]; }), y0 = top - 2 * k, best = -1, bi = 0;
    for (var i = 0; i < 6; i++) { var e = ring[(i + 1) % 6], my = (ring[i][1] + e[1]) / 2; if (my > best) { best = my; bi = i; } }
    var a = ring[bi], e2 = ring[(bi + 1) % 6], dx = x + (a[0] + e2[0]) / 2, dy = y0 + best, w = 3.2 * k, h = 8 * k;
    var lamp = H.mix(H.rgbOf(H.T.NEUTRAL.paper), H.rgbOf(H.T.FRONT_DOOR['PROPUESTA.base']), 0.55);
    g.save(); g.fillStyle = H.css(H.shade(lamp, Math.max(0.85, o.lit))); g.strokeStyle = H.css(H.rgbOf(H.T.NEUTRAL.ink)); g.lineWidth = Math.max(0.8, 1.3 * k);
    g.beginPath(); g.moveTo(dx - w, dy); g.lineTo(dx - w, dy - h + w); g.arc(dx, dy - h + w, w, Math.PI, 0); g.lineTo(dx + w, dy); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  var MC = root.AtlasMapChunks;
  if (MC && MC.building && !MC.building.landArt) {
    var plain = MC.building;
    MC.building = function (g, m, x, top, o, H) { var big = o.k * 48 > 12; if (big) { ground(g, x, top, o.k, H); } plain(g, m, x, top, o, H); if (big) { door(g, m, x, top, o, H); } };
    MC.building.landArt = true;
  }
  var api = { cell: cell, seed: seed, MOTIF: MOTIF, door: door, field: field, kept: kept, relief: relief };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasLandArt = api;
})(typeof window !== 'undefined' ? window : globalThis);
