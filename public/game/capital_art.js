// The Capital, drawn as one ensemble (Lanternsea v2, family A of the art pack claude.ai/artifact/3xZ8ss5ZC2G72Jp7kqhpcY:
// «hex geometry, pearl ceramic, teal glass, copper trim; permanent and public; lit when no node is connected»).
// Each of the nine buildings gets its own silhouette, readable from afar, all of the reef (a crab city, owner 2026-12-06):
// the Model tower a tall spiral shell, the Doctor a giant clam ajar with a pearl of light, Customs a fan shell over two
// coral columns, the Workshop three warm vent chimneys, the Agora plates of table coral under a sea fan of light, the
// Coliseum an atoll ring of coral heads, the Choir three standing shells, the Hostel a heap of boulders with a burrow
// mouth and driftwood, the Visitor house a moon-snail shell with a lantern jelly. The floor: the Commons plaza (inlaid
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
  function band(g, x, y, C, s, col, a, lw) { // windows: a dashed light round the visible faces
    if (a <= 0) { return; } g.save(); g.strokeStyle = css(col, Math.min(1, a)); g.lineWidth = lw; g.setLineDash([lw * 1.6, lw * 1.1]);
    for (var i = 0; i < 6; i++) { var p = C[i], q = C[(i + 1) % 6]; if ((p[1] + q[1]) / 2 <= 0) { continue; } g.beginPath(); g.moveTo(x + (p[0] + (q[0] - p[0]) * 0.18) * s, y + (p[1] + (q[1] - p[1]) * 0.18) * s); g.lineTo(x + (p[0] + (q[0] - p[0]) * 0.82) * s, y + (p[1] + (q[1] - p[1]) * 0.82) * s); g.stroke(); }
    g.restore();
  }
  function door(g, x, y, u) { g.fillStyle = css(DOOR); g.beginPath(); g.moveTo(x - 0.08 * u, y); g.lineTo(x - 0.08 * u, y - 0.16 * u); g.quadraticCurveTo(x, y - 0.28 * u, x + 0.08 * u, y - 0.16 * u); g.lineTo(x + 0.08 * u, y); g.closePath(); g.fill(); }
  function tree(g, x, y, ang, len, d, u, L) {
    var nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
    if (!d) { glow(g, nx, ny, 0.07 * u, CITY, 0.3 + 0.6 * L); g.beginPath(); g.arc(nx, ny, Math.max(0.8, 0.02 * u), 0, TAU); g.fill(); return; }
    tree(g, nx, ny, ang - 0.5, len * 0.7, d - 1, u, L); tree(g, nx, ny, ang + 0.45, len * 0.7, d - 1, u, L);
  }

  // A crab city (owner 2026-12-06): no roofs, floors, pillars or flags; stones, shells, coral and vents, as the reef.
  // lump(): a rounded stone or coral head. mound(): the low rock a building stands on.
  function lump(g, x, y, rx, ry, col, f) {
    g.fillStyle = css(col, undefined, f || 1); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = css(PEARL, 0.35); g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.35, rx * 0.4, ry * 0.28, 0, 0, TAU); g.fill();
  }
  function mound(g, x, y, w, h, col) {
    g.fillStyle = css(col, undefined, 0.9); g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w, y - h * 1.3, x + w, y - h * 1.3, x + w, y); g.ellipse(x, y, w, h * 0.35, 0, 0, Math.PI); g.closePath(); g.fill(); g.stroke();
    return y - h;
  }
  // jelly(): a lantern jelly, the city's street light: a lit bell and four drifting arms.
  function jelly(g, x, y, u, L) {
    glow(g, x, y, 0.24 * u, LAMP, 0.3 + 0.6 * L); g.strokeStyle = css(LAMP, 0.8); g.lineWidth = Math.max(1, 0.02 * u);
    for (var i = 0; i < 4; i++) { var tx = x - 0.045 * u + i * 0.03 * u; g.beginPath(); g.moveTo(tx, y); g.quadraticCurveTo(tx - 0.03 * u, y + 0.08 * u, tx + 0.01 * u, y + 0.16 * u); g.stroke(); }
    g.fillStyle = css(LAMP); g.strokeStyle = css(INK, 0.35); g.lineWidth = 1; g.beginPath(); g.moveTo(x - 0.07 * u, y); g.bezierCurveTo(x - 0.07 * u, y - 0.1 * u, x + 0.07 * u, y - 0.1 * u, x + 0.07 * u, y); g.closePath(); g.fill(); g.stroke();
  }
  // spiral(): a shell's whorls as a stack of rounded rings, widest at the foot.
  function spiral(g, x, y, u, n, w0, h, k, cols, L) {
    var yy = y;
    for (var i = 0; i < n; i++) {
      var w = w0 * u * Math.pow(k, i), hh = h * u * Math.pow(k, i * 0.7);
      lump(g, x + (i % 2 ? 0.02 : -0.02) * u, yy - hh * 0.5, w, hh * 0.62, cols[i % cols.length]);
      g.strokeStyle = css(INK, 0.3); g.beginPath(); g.moveTo(x - w * 0.9, yy - hh * 0.35); g.quadraticCurveTo(x, yy - hh * 0.95, x + w * 0.9, yy - hh * 0.7); g.stroke();
      if (L > 0.5 && i % 2) { glow(g, x + w * 0.4, yy - hh * 0.5, 0.08 * u, CITY, 0.3 * L); }
      yy -= hh * 0.78;
    }
    return yy;
  }

  // The nine silhouettes. (g, x, y) is the door's foot; u is 0.62 of a hex wide; C the corners scaled to radius 1.
  var DRAW = {
    tower: function (g, x, y, u, C, vt, L) { // Babel: a tall spiral shell, its whorls lit, a light at its tip
      var top = spiral(g, x, y, u, 7, 0.34, 0.3, 0.82, [PEARL, PEARL_D], L);
      glow(g, x, top - 0.04 * u, 0.25 * u, CITY, 0.5 * L); g.fillStyle = css(PEARL); g.beginPath(); g.arc(x, top, 0.04 * u, 0, TAU); g.fill(); g.stroke(); door(g, x, y, u);
    },
    doctor: function (g, x, y, u, C, vt, L) { // the Lab: a giant clam ajar, a pearl of light inside
      var by = mound(g, x, y, 0.5 * u, 0.12 * u, STONE) + 0.04 * u, R = 0.5 * u, i, a;
      glow(g, x, by - 0.16 * u, 0.32 * u, CITY, 0.25 + 0.5 * L);
      g.fillStyle = css(PEARL_D); g.beginPath(); g.ellipse(x, by, R, 0.36 * R, 0, 0, Math.PI); g.lineTo(x - R, by); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = css(PEARL); g.beginPath(); g.arc(x, by - 0.1 * u, 0.1 * u, 0, TAU); g.fill(); g.stroke();
      g.save(); g.translate(x - R, by); g.rotate(-0.42); g.fillStyle = css(PEARL); g.beginPath(); g.ellipse(R, 0, R, 0.6 * R, 0, Math.PI, TAU); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = css(PEARL_D); for (i = 1; i < 7; i++) { a = Math.PI + Math.PI * i / 7; g.beginPath(); g.moveTo(R, 0); g.lineTo(R + R * 0.92 * Math.cos(a), 0.55 * R * Math.sin(a)); g.stroke(); } g.restore();
    },
    customs: function (g, x, y, u, C, vt, L) { // the MCP Gate: two coral columns of round heads, a fan shell across them
      var b = mound(g, x, y, 0.58 * u, 0.1 * u, STONE), i, fy = b - 0.7 * u;
      [-1, 1].forEach(function (sd) { for (i = 0; i < 5; i++) { lump(g, x + sd * (0.4 + (i % 2 ? 0.03 : -0.02)) * u, b - (0.08 + i * 0.17) * u, 0.1 * u, 0.1 * u, i % 2 ? PEARL : PEARL_D); } });
      [0.12, 0.22].forEach(function (r) { g.strokeStyle = css(CITY, 0.2 + 0.5 * L); g.beginPath(); g.arc(x, b - 0.36 * u, r * u, 0, TAU); g.stroke(); });
      g.fillStyle = css(COPPER); g.strokeStyle = css(INK, 0.35); g.beginPath(); g.moveTo(x, fy + 0.18 * u); g.arc(x, fy + 0.18 * u, 0.48 * u, Math.PI * 1.1, Math.PI * 1.9); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = css(PEARL, 0.55); for (i = 1; i < 8; i++) { var a = Math.PI * (1.1 + 0.8 * i / 8); g.beginPath(); g.moveTo(x, fy + 0.18 * u); g.lineTo(x + Math.cos(a) * 0.46 * u, fy + 0.18 * u + Math.sin(a) * 0.46 * u); g.stroke(); }
    },
    workshop: function (g, x, y, u, C, vt, L) { // the Rack Forge: three warm vent chimneys of rough mineral, breathing bubbles
      var b = mound(g, x, y, 0.6 * u, 0.1 * u, STONE);
      [[-0.3, -0.08, 0.78], [0.28, -0.1, 0.6], [0.02, 0.12, 0.46]].forEach(function (s, j) {
        var sx = x + s[0] * u, sy = b + s[1] * u * vt, h = s[2] * u, r = 0.13 * u, n = Math.round(h / (0.12 * u)), i;
        for (i = 0; i < n; i++) { lump(g, sx + ((i + j) % 2 ? 0.02 : -0.02) * u, sy - (i + 0.5) * h / n, r * (1.05 - 0.25 * i / n), h / n * 0.62, i % 2 ? STONE : PEARL_D, 0.9); }
        g.fillStyle = css(DOOR); g.beginPath(); g.ellipse(sx, sy - h, r * 0.55, r * 0.55 * vt, 0, 0, TAU); g.fill(); glow(g, sx, sy - h, 0.22 * u, VENT, 0.2 + 0.5 * L);
        g.fillStyle = css(PEARL, 0.5); [0.18, 0.32].forEach(function (d, k) { g.beginPath(); g.arc(sx + (k ? 0.03 : -0.02) * u, sy - h - d * u, (0.025 + k * 0.01) * u, 0, TAU); g.fill(); });
      });
    },
    agora: function (g, x, y, u, C, vt, L) { // the Native Terraces: three plates of table coral, a sea fan of light on top
      var b = y, i;
      [[0.7, PEARL_D], [0.54, PEARL], [0.38, PEARL_D]].forEach(function (t) {
        g.fillStyle = css(t[1], undefined, 0.8); g.beginPath(); g.ellipse(x, b - 0.04 * u, 0.09 * u, 0.06 * u, 0, 0, TAU); g.fill();
        b -= 0.13 * u; g.fillStyle = css(t[1]); g.beginPath(); g.ellipse(x, b, t[0] * u, t[0] * u * vt * 0.9, 0, 0, TAU); g.fill(); g.stroke();
        g.strokeStyle = css(PEARL, 0.5); for (i = 0; i < 9; i++) { var a = Math.PI * (0.1 + 0.8 * i / 8); g.beginPath(); g.arc(x + Math.cos(a) * t[0] * u * 0.9, b + Math.sin(a) * t[0] * u * vt * 0.8, 0.02 * u, 0, TAU); g.stroke(); } g.strokeStyle = css(INK, 0.35);
      });
      band(g, x, y - 0.1 * u, C, 0.6 * u, CITY, 0.25 + 0.5 * L, Math.max(1, 0.04 * u));
      g.save(); g.strokeStyle = css(PEARL, 0.85); g.fillStyle = css(PEARL, 0.9); g.lineWidth = Math.max(1, 0.025 * u); tree(g, x, b - 0.03 * u, -Math.PI / 2, 0.2 * u, 4, u, L); g.restore();
    },
    coliseum: function (g, x, y, u, C, vt, L) { // the Coral Ring: a ring of coral heads round a sandy floor (an atoll)
      var r = 0.6 * u, i, a, h = 0.12 * u;
      g.fillStyle = css(STONE, undefined, 0.8); g.beginPath(); g.ellipse(x, y - h, 0.5 * u, 0.5 * u * vt, 0, 0, TAU); g.fill();
      g.fillStyle = css(PEARL, 0.25); g.beginPath(); g.ellipse(x, y - h, 0.3 * u, 0.3 * u * vt, 0, 0, TAU); g.fill();
      for (var pass = 0; pass < 2; pass++) {
        for (i = 0; i < 14; i++) { a = TAU * i / 14; var sn = Math.sin(a); if ((sn < 0) === !!pass) { continue; } lump(g, x + Math.cos(a) * r, y - h + sn * r * vt, 0.11 * u, 0.13 * u, i % 3 ? PEARL : COPPER, i % 2 ? 1 : 0.88); }
      }
      glow(g, x, y - h, 0.3 * u, CITY, 0.1 + 0.3 * L);
    },
    choir: function (g, x, y, u, C, vt, L) { // three standing shells and their sound
      var b = mound(g, x, y, 0.55 * u, 0.12 * u, STONE);
      [[-0.28, 0.5], [0.28, 0.5], [0, 0.68]].forEach(function (s) {
        var sx = x + s[0] * u, R = s[1] * u * 0.62; g.fillStyle = css(PEARL); g.beginPath(); g.moveTo(sx, b); g.arc(sx, b, R, Math.PI * 1.08, Math.PI * 1.92); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = css(PEARL, undefined, 0.72); for (var a = Math.PI * 1.16; a < Math.PI * 1.9; a += 0.15) { g.beginPath(); g.moveTo(sx, b); g.lineTo(sx + Math.cos(a) * R * 0.96, b + Math.sin(a) * R * 0.96); g.stroke(); } g.strokeStyle = css(INK, 0.35);
      });
      [0.2, 0.3, 0.4].forEach(function (r) { g.strokeStyle = css(CITY, 0.15 + 0.55 * L); g.lineWidth = Math.max(1, 0.03 * u); g.beginPath(); g.arc(x, b - 0.5 * u, r * u, Math.PI * 1.25, Math.PI * 1.75); g.stroke(); }); g.lineWidth = 1;
    },
    hostel: function (g, x, y, u, C, vt, L) { // the Driftwood Lodge: a heap of boulders with a burrow mouth, driftwood laid on it
      [[-0.32, -0.16, 0.24, 0.2, STONE], [0.32, -0.15, 0.25, 0.21, PEARL_D], [-0.12, -0.42, 0.26, 0.22, PEARL_D], [0.18, -0.44, 0.24, 0.2, STONE], [0.02, -0.66, 0.2, 0.16, PEARL], [0, -0.18, 0.26, 0.2, PEARL]].forEach(function (s) { lump(g, x + s[0] * u, y + s[1] * u, s[2] * u, s[3] * u, s[4]); });
      g.strokeStyle = css(COPPER, undefined, 0.8); g.lineWidth = Math.max(2, 0.06 * u); g.beginPath(); g.moveTo(x - 0.4 * u, y - 0.52 * u); g.quadraticCurveTo(x - 0.1 * u, y - 0.62 * u, x + 0.3 * u, y - 0.72 * u); g.moveTo(x - 0.2 * u, y - 0.8 * u); g.lineTo(x + 0.42 * u, y - 0.5 * u); g.stroke(); g.lineWidth = 1; g.strokeStyle = css(INK, 0.35);
      [[-0.3, -0.18], [0.3, -0.2], [0.18, -0.46]].forEach(function (w) { glow(g, x + w[0] * u, y + w[1] * u, 0.1 * u, LAMP, 0.2 + 0.6 * L); g.fillStyle = css(DOOR); g.beginPath(); g.arc(x + w[0] * u, y + w[1] * u, 0.035 * u, 0, TAU); g.fill(); });
      door(g, x, y, u * 1.2); jelly(g, x + 0.5 * u, y - 0.62 * u, u, L);
    },
    'visitor-house': function (g, x, y, u, C, vt, L) { // the Lantern Cottage: a moon-snail shell lying on the sand, a lantern jelly by its mouth
      var r = 0.42 * u, cx = x - 0.04 * u, cy = y - 0.3 * u, i;
      lump(g, cx, cy, r, r * 0.78, PEARL);
      g.strokeStyle = css(PEARL_D, undefined, 0.75); g.lineWidth = Math.max(1.2, 0.05 * u); g.beginPath();
      for (i = 0; i <= 40; i++) { var a = -Math.PI / 2 + i * 0.32, rr = r * 0.85 * (1 - i / 46); g[i ? 'lineTo' : 'moveTo'](cx + 0.08 * u + Math.cos(a) * rr, cy - 0.04 * u + Math.sin(a) * rr * 0.78); } g.stroke(); g.lineWidth = 1; g.strokeStyle = css(INK, 0.35);
      g.fillStyle = css(DOOR); g.beginPath(); g.ellipse(x - 0.06 * u, y - 0.1 * u, 0.13 * u, 0.1 * u, 0, 0, TAU); g.fill();
      jelly(g, x + 0.56 * u, y - 0.5 * u, u, L);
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
