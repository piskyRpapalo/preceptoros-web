// The Capital, drawn as one ensemble (Lanternsea v2, family A of the art pack claude.ai/artifact/3xZ8ss5ZC2G72Jp7kqhpcY:
// «hex geometry, pearl ceramic, teal glass, copper trim; permanent and public; lit when no node is connected»).
// Each of the nine buildings gets its own silhouette, readable from afar: the Model tower stacked like a library, the
// Doctor a glass dome, Customs a copper gate between two pillars, the Workshop three vent stacks, the Agora stepped
// terraces with a tree of light, the Coliseum a round ring, the Choir three standing shells, the Hostel a lodge
// under a copper roof, the Visitor house a round cottage with a lantern. The floor: the Commons plaza (inlaid
// rings, a pool at the centre), a ring road, pebble spokes to every door, and a pebble trail toward Node 0.
// State, never colour alone: a locked building stands unlit, faded and ringed by a dashed line (ow_calm.js); night
// lights its windows (the painter's night bake). Same marks, same places, same taps, same names: this piece only
// decorates map_chunks' building() and shadow() for the Capital's cells. Drawn into the baked chunks: still.
(function (root) {
  'use strict';
  if (root.AtlasCapitalArt && root.document) { return; } // loaded twice: one decoration
  var TAU = Math.PI * 2, S3 = Math.sqrt(3);
  var PEARL = 'e2ecea', PEARL_D = 'bed0d2', STONE = 'a8babe', COPPER = 'c98f64', CITY = 'bff3ee', LAMP = 'ffc46b', GLASS = 'aae8ee', INK = '0a1e2d', DOOR = '1b2f3a', VENT = 'ff8a6b', POOL = '8ce1e8';
  function tone(h) { var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function h2(v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }
  function css(h, a, f) { var c = tone(h), m = f || 1; return '#' + h2(c[0] * m) + h2(c[1] * m) + h2(c[2] * m) + (a === undefined ? '' : h2(a * 255)); }
  function hexDist(a, b) { var dq = a[0] - b[0], dr = a[1] - b[1]; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; }
  function cap() { var TP = root.AtlasTownPlan; return TP && TP.CAPITAL; }
  function locked(m) { var C = root.AtlasOwCalm; return !!(C && C.locked && C.locked(m)); }
  // Pure: line(a, b) → the hexes from a to b (both ends), the trail's cells.
  function line(a, b) {
    var n = hexDist(a, b), out = [];
    for (var i = 0; i <= n; i++) {
      var t = n ? i / n : 0, x = a[0] + (b[0] - a[0]) * t + 1e-6, z = a[1] + (b[1] - a[1]) * t + 1e-6, y = -x - z;
      var rx = Math.round(x), ry = Math.round(y), rz = Math.round(z), dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z);
      if (dx > dy && dx > dz) { rx = -ry - rz; } else if (dy <= dz) { rz = -rx - ry; }
      out.push([rx, rz]);
    }
    return out;
  }
  var TRAIL = null;
  // Pure: role(q, r) → 'plaza' (the Capital's square and districts), 'trail' (on the way to Node 0) or null.
  function role(q, r) {
    var K = cap(), TP = root.AtlasTownPlan; if (!K) { return null; }
    var d = hexDist([q, r], [K.q, K.r]); if (d <= K.R + 1) { return 'plaza'; }
    if (!TRAIL) { TRAIL = {}; line([K.q, K.r], [0, 0]).forEach(function (c) { TRAIL[c[0] + ',' + c[1]] = 1; }); }
    return TRAIL[q + ',' + r] && hexDist([q, r], [0, 0]) > ((TP && TP.TERR) || 6) ? 'trail' : null;
  }
  // The cell's own frame: neighbour steps (corner[s-1] + corner[s] is the step to NB[s]), size, tilt.
  function frame(o) {
    var C = o.corner; if (!C || C.length !== 6) { return null; }
    var e10 = [C[5][0] + C[0][0], C[5][1] + C[0][1]], e01 = [C[4][0] + C[5][0], C[4][1] + C[5][1]];
    var xs = C.map(function (p) { return p[0]; }), ys = C.map(function (p) { return p[1]; }), W = Math.max.apply(0, xs) - Math.min.apply(0, xs);
    // u ⟂ v, both one hex spacing long on the ground: a circle on the sea floor is ρ(cos θ u + sin θ v).
    var u = [(e10[0] - e01[0] / 2) * 2 / S3, (e10[1] - e01[1] / 2) * 2 / S3];
    return { e10: e10, e01: e01, u: u, v: e01, W: W, R: W / 2, vt: Math.max(0.2, Math.min(1, (Math.max.apply(0, ys) - Math.min.apply(0, ys)) / (W || 1))), S: Math.sqrt(e01[0] * e01[0] + e01[1] * e01[1]) };
  }
  function circle(g, cx, cy, F, rho) { g.beginPath(); for (var i = 0; i <= 48; i++) { var a = i / 48 * TAU, x = cx + rho * (Math.cos(a) * F.u[0] + Math.sin(a) * F.v[0]), y = cy + rho * (Math.cos(a) * F.u[1] + Math.sin(a) * F.v[1]); if (i) { g.lineTo(x, y); } else { g.moveTo(x, y); } } g.closePath(); }
  function hexPath(g, x, y, C, s) { g.beginPath(); C.forEach(function (p, j) { g[j ? 'lineTo' : 'moveTo'](x + p[0] * s, y + p[1] * s); }); g.closePath(); }
  function glow(g, x, y, r, h, a) { if (a <= 0 || r <= 0) { return; } var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, css(h, a)); gr.addColorStop(1, css(h, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function pebble(g, x, y, r, vt) { g.fillStyle = css(PEARL, 0.7); g.beginPath(); g.ellipse(x, y, r, r * vt, 0, 0, TAU); g.fill(); }

  // floor(g, c, x, top, o): the Commons, the ring road, the spokes and the trail, clipped to this cell's top.
  function floor(g, c, x, top, o) {
    var ro = role(c[0], c[1]), F = ro && frame(o); if (!F || F.S < 6) { return false; }
    var K = cap(), night = (o.lit || 1) < 0.95;
    if (ro === 'trail') {
      var dx = -(c[0] * F.e10[0] + c[1] * F.e01[0]), dy = -(c[0] * F.e10[1] + c[1] * F.e01[1]), n = Math.sqrt(dx * dx + dy * dy) || 1;
      for (var i = -1; i <= 1; i++) { var j = (((c[0] * 7 + c[1] * 3 + i * 5) % 5) + 5) % 5 / 5 - 0.4; pebble(g, x + dx / n * F.S * 0.32 * i - dy / n * F.S * 0.08 * j, top + dy / n * F.S * 0.32 * i + dx / n * F.S * 0.08 * j, F.S * 0.07, F.vt); }
      return true;
    }
    var dq = K.q - c[0], dr = K.r - c[1], cx = x + dq * F.e10[0] + dr * F.e01[0], cy = top + dq * F.e10[1] + dr * F.e01[1];
    g.save(); hexPath(g, x, top, o.corner, 1.002); g.clip(); g.lineJoin = 'round'; g.lineCap = 'round';
    // Commons arrival art: Claude's five radial entrances, pearl curb and quiet medallion.
    // The painter's basis has one cell spacing per vector; Claude measures in cell radii.
    var radius = F.S / S3, plaza = [1.75, 1.28, 0.85], ring = 3.35, gap = 0.2;
    var start = -Math.PI / 2 + TAU / 10;
    function pt(a, r) {
      var dx = r / S3 * Math.cos(a), dy = r / S3 * Math.sin(a);
      return [cx + F.u[0] * dx + F.v[0] * dy, cy + F.u[1] * dx + F.v[1] * dy];
    }
    function hex(r, dy) {
      g.beginPath();
      for (var j = 0; j < 6; j++) { var p = pt(j * TAU / 6, r); g[j ? 'lineTo' : 'moveTo'](p[0], p[1] + dy); }
      g.closePath();
    }
    function stroke(color, alpha, width) { g.strokeStyle = css(color, alpha); g.lineWidth = Math.max(1, width * radius); g.stroke(); }
    hex(plaza[0], 0.05 * radius); stroke(INK, 0.55, 0.14);
    plaza.forEach(function (r, j) {
      hex(r, 0); if (!j) { g.fillStyle = css(PEARL, 0.12); g.fill(); }
      stroke(PEARL, [0.62, 0.34, 0.32][j], j ? 0.05 : 0.06);
    });
    hex(0.55, 0); g.fillStyle = css(POOL, 0.45); g.fill();
    hex(0.36, 0); stroke(INK, 0.45, 0.04);
    if (night) { glow(g, cx, cy, radius * 0.68, CITY, 0.24); }
    for (var entrance = 0; entrance < 5; entrance++) {
      var a = start + entrance * TAU / 5, end = a + TAU / 5 - gap;
      g.beginPath();
      for (var j = 0; j <= 12; j++) {
        var p = pt(a + gap + (end - a - gap) * j / 12, ring);
        g[j ? 'lineTo' : 'moveTo'](p[0], p[1]);
      }
      stroke(INK, 0.52, 0.18); stroke(PEARL, 0.56, 0.06);
      for (var step = 0; step < 8; step++) {
        var p = pt(a + (step % 2 ? 0.035 : -0.035), 1.8 + step * 0.34);
        pebble(g, p[0], p[1], Math.max(0.9, radius * 0.07), F.vt);
      }
    }
    g.restore(); return true;
  }

  // Shapes in the cell's own projection: rings are the painter's corners scaled, so a turn of the view turns them too.
  function prism(g, x, y, C, s, h, col) {
    var P = C.map(function (p) { return [p[0] * s, p[1] * s]; });
    for (var i = 0; i < 6; i++) {
      var a = P[i], e = P[(i + 1) % 6]; if ((a[1] + e[1]) / 2 <= 0) { continue; }
      g.fillStyle = css(col, undefined, a[0] + e[0] < 0 ? 0.98 : 0.74); g.beginPath(); g.moveTo(x + a[0], y + a[1]); g.lineTo(x + e[0], y + e[1]); g.lineTo(x + e[0], y + e[1] - h); g.lineTo(x + a[0], y + a[1] - h); g.closePath(); g.fill(); g.stroke();
    }
    hexPath(g, x, y - h, P, 1); g.fillStyle = css(col, undefined, 1.06); g.fill(); g.stroke(); return y - h;
  }
  function band(g, x, y, C, s, col, a, lw) { // windows: a dashed light round the visible faces
    if (a <= 0) { return; } g.save(); g.strokeStyle = css(col, Math.min(1, a)); g.lineWidth = lw; g.setLineDash([lw * 1.6, lw * 1.1]);
    for (var i = 0; i < 6; i++) { var p = C[i], q = C[(i + 1) % 6]; if ((p[1] + q[1]) / 2 <= 0) { continue; } g.beginPath(); g.moveTo(x + (p[0] + (q[0] - p[0]) * 0.18) * s, y + (p[1] + (q[1] - p[1]) * 0.18) * s); g.lineTo(x + (p[0] + (q[0] - p[0]) * 0.82) * s, y + (p[1] + (q[1] - p[1]) * 0.82) * s); g.stroke(); }
    g.restore();
  }
  function cyl(g, x, y, r, h, col, vt) {
    var gr = g.createLinearGradient(x - r, 0, x + r, 0); gr.addColorStop(0, css(col, undefined, 1.04)); gr.addColorStop(0.6, css(col, undefined, 0.86)); gr.addColorStop(1, css(col, undefined, 0.64));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - r, y - h); g.lineTo(x - r, y); g.ellipse(x, y, r, r * vt, 0, Math.PI, 0, true); g.lineTo(x + r, y - h); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = css(col, undefined, 1.07); g.beginPath(); g.ellipse(x, y - h, r, r * vt, 0, 0, TAU); g.fill(); g.stroke();
  }
  function door(g, x, y, u) { g.fillStyle = css(DOOR); g.beginPath(); g.moveTo(x - 0.08 * u, y); g.lineTo(x - 0.08 * u, y - 0.16 * u); g.quadraticCurveTo(x, y - 0.28 * u, x + 0.08 * u, y - 0.16 * u); g.lineTo(x + 0.08 * u, y); g.closePath(); g.fill(); }
  function tree(g, x, y, ang, len, d, u, L) {
    var nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
    if (!d) { glow(g, nx, ny, 0.07 * u, CITY, 0.3 + 0.6 * L); g.beginPath(); g.arc(nx, ny, Math.max(0.8, 0.02 * u), 0, TAU); g.fill(); return; }
    tree(g, nx, ny, ang - 0.5, len * 0.7, d - 1, u, L); tree(g, nx, ny, ang + 0.45, len * 0.7, d - 1, u, L);
  }

  // The nine silhouettes. (g, x, y) is the door's foot; u is 0.62 of a hex wide; C the corners scaled to radius 1.
  var DRAW = {
    tower: function (g, x, y, u, C, vt, L) { // a library of five tiers under a spire
      var yy = y; [[0.62, 0.3], [0.52, 0.32], [0.43, 0.32], [0.34, 0.3], [0.25, 0.26]].forEach(function (t, i) { var b = yy; yy = prism(g, x, yy, C, t[0] * u, t[1] * u, i % 2 ? PEARL_D : PEARL); band(g, x, b - t[1] * u * 0.5, C, t[0] * u, CITY, 0.3 + 0.6 * L, Math.max(1, 0.05 * u)); });
      g.fillStyle = css(PEARL); g.beginPath(); g.moveTo(x - 0.07 * u, yy); g.lineTo(x, yy - 0.42 * u); g.lineTo(x + 0.07 * u, yy); g.closePath(); g.fill(); g.stroke();
      glow(g, x, yy - 0.45 * u, 0.25 * u, CITY, 0.5 * L); door(g, x, y, u);
    },
    doctor: function (g, x, y, u, C, vt, L) { // the Lab: a glass dome over a light
      var cy = prism(g, x, y, C, 0.66 * u, 0.14 * u, PEARL_D), R = 0.5 * u;
      glow(g, x, cy - 0.25 * u, 0.3 * u, CITY, 0.25 + 0.5 * L);
      g.fillStyle = css(GLASS, 0.32); g.beginPath(); g.ellipse(x, cy, R, 0.95 * R, 0, Math.PI, TAU); g.ellipse(x, cy, R, R * vt, 0, 0, Math.PI); g.closePath(); g.fill();
      g.strokeStyle = css(PEARL, 0.85); g.lineWidth = Math.max(1, 0.035 * u); g.stroke(); g.strokeStyle = css(PEARL, 0.45); g.lineWidth = 1;
      [0.3, 0.68].forEach(function (f) { g.beginPath(); g.ellipse(x, cy, R * f, 0.95 * R, 0, Math.PI, TAU); g.stroke(); });
      g.strokeStyle = css(COPPER, 0.9); g.beginPath(); g.ellipse(x, cy - 0.25 * u, 0.2 * u, 0.07 * u, -0.4, 0, TAU); g.stroke();
      g.strokeStyle = css(PEARL, 0.9); g.lineWidth = Math.max(1, 0.04 * u); g.beginPath(); g.arc(x - 0.15 * u, cy - 0.3 * u, 0.15 * u, Math.PI * 1.1, Math.PI * 1.45); g.stroke();
    },
    customs: function (g, x, y, u, C, vt, L) { // a copper gate between two pillars
      var b = prism(g, x, y, C, 0.62 * u, 0.12 * u, PEARL_D), fy = b - 0.62 * u, i;
      prism(g, x - 0.4 * u, b, C, 0.09 * u, 1.0 * u, PEARL);
      g.save(); g.lineJoin = 'round'; g.strokeStyle = css(COPPER); g.lineWidth = Math.max(2, 0.07 * u); g.fillStyle = css(GLASS, 0.15); g.beginPath();
      for (i = 0; i < 6; i++) { var a = Math.PI / 6 + i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](x + 0.36 * u * Math.cos(a), fy + 0.36 * u * Math.sin(a)); } g.closePath(); g.fill(); g.stroke(); g.restore();
      [0.12, 0.22].forEach(function (r) { g.strokeStyle = css(CITY, 0.2 + 0.5 * L); g.beginPath(); g.arc(x, fy, r * u, 0, TAU); g.stroke(); });
      prism(g, x + 0.4 * u, b, C, 0.09 * u, 1.0 * u, PEARL);
    },
    workshop: function (g, x, y, u, C, vt, L) { // three vent stacks on a plinth
      var b = prism(g, x, y, C, 0.64 * u, 0.12 * u, PEARL_D);
      [[-0.3, -0.08, 0.78], [0.28, -0.1, 0.6], [0.02, 0.12, 0.46]].forEach(function (s) {
        var sx = x + s[0] * u, sy = b + s[1] * u * vt, h = s[2] * u, r = 0.13 * u; cyl(g, sx, sy, r, h, STONE, vt);
        g.strokeStyle = css(COPPER); g.lineWidth = Math.max(1, 0.035 * u); g.beginPath(); g.ellipse(sx, sy - h * 0.55, r, r * vt, 0, 0, Math.PI); g.stroke(); g.strokeStyle = css(INK, 0.35); g.lineWidth = 1;
        g.fillStyle = css(DOOR); g.beginPath(); g.ellipse(sx, sy - h, r * 0.68, r * 0.68 * vt, 0, 0, TAU); g.fill(); glow(g, sx, sy - h, 0.22 * u, VENT, 0.2 + 0.5 * L);
        g.fillStyle = css(PEARL, 0.5); [0.18, 0.32].forEach(function (d, j) { g.beginPath(); g.arc(sx + (j ? 0.03 : -0.02) * u, sy - h - d * u, (0.025 + j * 0.01) * u, 0, TAU); g.fill(); });
      });
    },
    agora: function (g, x, y, u, C, vt, L) { // stepped terraces under a tree of light
      var b0 = y, b = prism(g, x, y, C, 0.7 * u, 0.13 * u, PEARL_D); band(g, x, b0 - 0.065 * u, C, 0.7 * u, CITY, 0.25 + 0.5 * L, Math.max(1, 0.04 * u));
      b = prism(g, x, b, C, 0.54 * u, 0.13 * u, PEARL); b = prism(g, x, b, C, 0.38 * u, 0.13 * u, PEARL_D);
      g.save(); g.strokeStyle = css(PEARL, 0.85); g.fillStyle = css(PEARL, 0.9); g.lineWidth = Math.max(1, 0.025 * u); tree(g, x, b - 0.05 * u, -Math.PI / 2, 0.2 * u, 4, u, L); g.restore();
    },
    coliseum: function (g, x, y, u, C, vt, L) { // a round ring, copper rim, arches
      var r = 0.62 * u, h = 0.28 * u, i; cyl(g, x, y, r, h, PEARL, vt);
      g.fillStyle = css(STONE, undefined, 0.72); g.beginPath(); g.ellipse(x, y - h, 0.46 * u, 0.46 * u * vt, 0, 0, TAU); g.fill();
      g.strokeStyle = css(PEARL_D); g.beginPath(); g.ellipse(x, y - h, 0.54 * u, 0.54 * u * vt, 0, 0, TAU); g.stroke();
      g.strokeStyle = css(COPPER); g.lineWidth = Math.max(1.2, 0.04 * u); g.beginPath(); g.ellipse(x, y - h, r, r * vt, 0, 0, TAU); g.stroke(); g.strokeStyle = css(INK, 0.35); g.lineWidth = 1;
      for (i = 0; i < 5; i++) { var a = Math.PI * (0.18 + 0.16 * i); door(g, x + Math.cos(a) * r * 0.97, y + Math.sin(a) * r * vt - 0.03 * u, u * 0.75); }
      [-1, 1].forEach(function (sd) { var px = x + sd * 0.5 * u, py = y - h; g.strokeStyle = css(PEARL_D); g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - 0.4 * u); g.stroke(); g.fillStyle = css(COPPER); g.beginPath(); g.moveTo(px, py - 0.4 * u); g.lineTo(px + sd * 0.18 * u, py - 0.34 * u); g.lineTo(px, py - 0.28 * u); g.closePath(); g.fill(); });
    },
    choir: function (g, x, y, u, C, vt, L) { // three standing shells and their sound
      var b = prism(g, x, y, C, 0.58 * u, 0.14 * u, PEARL_D);
      [[-0.28, 0.5], [0.28, 0.5], [0, 0.68]].forEach(function (s) {
        var sx = x + s[0] * u, R = s[1] * u * 0.62; g.fillStyle = css(PEARL); g.beginPath(); g.moveTo(sx, b); g.arc(sx, b, R, Math.PI * 1.08, Math.PI * 1.92); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = css(PEARL, undefined, 0.72); for (var a = Math.PI * 1.16; a < Math.PI * 1.9; a += 0.15) { g.beginPath(); g.moveTo(sx, b); g.lineTo(sx + Math.cos(a) * R * 0.96, b + Math.sin(a) * R * 0.96); g.stroke(); } g.strokeStyle = css(INK, 0.35);
      });
      [0.2, 0.3, 0.4].forEach(function (r) { g.strokeStyle = css(CITY, 0.15 + 0.55 * L); g.lineWidth = Math.max(1, 0.03 * u); g.beginPath(); g.arc(x, b - 0.5 * u, r * u, Math.PI * 1.25, Math.PI * 1.75); g.stroke(); }); g.lineWidth = 1;
    },
    hostel: function (g, x, y, u, C, vt, L) { // a lodge under a copper roof
      var b = prism(g, x, y, C, 0.5 * u, 0.55 * u, PEARL), s = 0.54 * u, P = C.map(function (p) { return [p[0] * s, p[1] * s]; }), top = b - 0.06 * u, ap = top - 0.36 * u;
      band(g, x, y - 0.17 * u, C, 0.5 * u, LAMP, 0.25 + 0.65 * L, Math.max(1, 0.06 * u)); band(g, x, y - 0.38 * u, C, 0.5 * u, LAMP, 0.25 + 0.65 * L, Math.max(1, 0.06 * u));
      prism(g, x, b, C, s, 0.06 * u, PEARL_D);
      for (var i = 0; i < 6; i++) { var a = P[i], e = P[(i + 1) % 6]; if ((a[1] + e[1]) / 2 <= 0) { continue; } g.fillStyle = css(COPPER, undefined, a[0] + e[0] < 0 ? 1 : 0.76); g.beginPath(); g.moveTo(x + a[0], top + a[1]); g.lineTo(x + e[0], top + e[1]); g.lineTo(x, ap); g.closePath(); g.fill(); g.stroke(); }
      door(g, x, y, u);
    },
    'visitor-house': function (g, x, y, u, C, vt, L) { // a round cottage with a glass cap and a lantern
      var r = 0.4 * u, h = 0.32 * u, lx = x + 0.56 * u; cyl(g, x, y, r, h, PEARL, vt);
      g.fillStyle = css(GLASS, 0.5); g.beginPath(); g.ellipse(x, y - h, r, 0.7 * r, 0, Math.PI, TAU); g.ellipse(x, y - h, r, r * vt, 0, 0, Math.PI); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = css(DOOR); g.beginPath(); g.arc(x, y - 0.12 * u, 0.1 * u, 0, TAU); g.fill();
      g.strokeStyle = css(PEARL_D); g.lineWidth = Math.max(1, 0.03 * u); g.beginPath(); g.moveTo(lx, y); g.lineTo(lx, y - 0.5 * u); g.stroke();
      glow(g, lx, y - 0.54 * u, 0.22 * u, LAMP, 0.3 + 0.6 * L); g.fillStyle = css(LAMP); g.beginPath(); g.arc(lx, y - 0.54 * u, 0.05 * u, 0, TAU); g.fill();
    }
  };
  // building(g, m, x, top, o) → true when drawn (a Capital mark), false to leave it to map_chunks.
  function building(g, m, x, top, o) {
    if (!m || !m.capital || !o || !o.corner) { return false; }
    var F = frame(o), k = o.k || 1; if (!F) { return false; }
    var u = F.W * 0.62, y = top - 2 * k, shut = locked(m), L = shut ? 0 : (o.lit || 1) < 0.95 ? 1.25 : 0.3, C = o.corner.map(function (p) { return [p[0] / F.R, p[1] / F.R]; });
    if (k * 48 <= 12) { g.fillStyle = css(PEARL); g.beginPath(); g.arc(x, y - 3 * k, Math.max(1.5, 5 * k), 0, TAU); g.fill(); return true; }
    g.save(); g.lineJoin = 'round'; g.lineWidth = 1; g.strokeStyle = css(INK, 0.35); if (shut) { g.globalAlpha = 0.62; }
    var sg = g.createRadialGradient(x, y, 0, x, y, 0.8 * u); sg.addColorStop(0, css(INK, 0.4)); sg.addColorStop(1, css(INK, 0)); g.fillStyle = sg; g.beginPath(); g.ellipse(x, y, 0.8 * u, 0.8 * u * F.vt, 0, 0, TAU); g.fill();
    (DRAW[m.id] || DRAW.hostel)(g, x, y, u, C, F.vt, L);
    if (shut) { g.globalAlpha = 1; g.setLineDash([0.08 * u, 0.06 * u]); g.strokeStyle = css(PEARL, 0.85); g.lineWidth = Math.max(1, 0.03 * u); g.beginPath(); g.ellipse(x, y, 0.72 * u, 0.72 * u * F.vt, 0, 0, TAU); g.stroke(); }
    g.restore(); return true;
  }
  // install(): wrap map_chunks' building() and shadow() once; everything that is not the Capital goes through untouched.
  function install() {
    var LM = root.AtlasMapChunks; if (!LM || LM.capitalArt) { return !!LM; }
    var b = LM.building, s = LM.shadow;
    LM.building = function (g, m, x, top, o) { if (m && m.capital && building(g, m, x, top, o)) { return; } return b.apply(this, arguments); };
    LM.shadow = function (g, c, x, top, o) { var r = s.apply(this, arguments); floor(g, c, x, top, o); return r; };
    LM.capitalArt = true;
    var MP = root.AtlasMapPainter, ow = root.AtlasOpenworldView && root.AtlasOpenworldView(); if (MP && MP.resetCache) { MP.resetCache(); } if (ow && ow.redraw) { ow.redraw(); } // rebake with the Capital
    return true;
  }
  var api = { role: role, line: line, frame: frame, floor: floor, building: building, install: install, DRAW: DRAW };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasCapitalArt = api;
  if (root.document) { var n = 0, tryIt = function () { if (!install() && ++n < 40) { root.setTimeout(tryIt, 250); } }; tryIt(); }
})(typeof window !== 'undefined' ? window : globalThis);
