// The Hostel's lit room (Lanternsea R03, owner 2026-12-06: «continúa con el resto; expande los gráficos»). The picture
// drawn once per state by room_light.js: back wall, side walls and floor in one-point perspective, and the four pieces
// that stand for the Hostel's four options (building_interiors.json): the bunks, a brass balance, the welcome lantern by
// the open door to the sea, and a fogged porthole. Each piece wears its option's seal, the same figure as its card
// (○ LIVE, □ NO_DATA), never colour alone. Colours are Acho roles resolved from the --a<hex> bands, so the room follows
// Day or night colours like the rest of the page. Soft shapes only. A 480×360 room; the floor's back edge is y = 236.
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function ink(g, C, w) { g.lineWidth = w || 2.5; g.strokeStyle = C('ink'); g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
  function fill(g, C, role, w) { g.fillStyle = C(role); g.fill(); ink(g, C, w); }

  function walls(g, C) {
    g.beginPath(); g.moveTo(0, 0); g.lineTo(480, 0); g.lineTo(384, 40); g.lineTo(96, 40); g.closePath(); g.fillStyle = C('shade'); g.fill();
    g.fillStyle = C('sand'); g.fillRect(96, 40, 288, 196);
    // each plank seam takes a shadow on one edge and a highlight on the other, so the wall reads as wood
    for (var y = 58; y < 236; y += 18) { g.fillStyle = C('shade'); g.fillRect(96, y, 288, 2); g.fillStyle = C('card'); g.fillRect(96, y + 2, 288, 1); }
    [[0, 96], [480, 384]].forEach(function (s) {
      g.beginPath(); g.moveTo(s[0], 0); g.lineTo(s[1], 40); g.lineTo(s[1], 236); g.lineTo(s[0], 330); g.closePath(); g.fillStyle = C('seam'); g.fill();
      for (var t = 0.1; t < 1; t += 0.1) {
        g.beginPath(); g.moveTo(s[1], 40 + 196 * t); g.lineTo(s[0], 330 * t); g.strokeStyle = C('shade'); g.lineWidth = 2; g.stroke();
        g.beginPath(); g.moveTo(s[1], 42 + 196 * t); g.lineTo(s[0], 3 + 330 * t); g.strokeStyle = C('card'); g.lineWidth = 1; g.stroke();
      }
    });
    g.beginPath(); g.moveTo(96, 236); g.lineTo(384, 236); g.lineTo(520, 360); g.lineTo(-40, 360); g.closePath(); g.fillStyle = C('wood'); g.fill();
    for (var k = 1; k < 12; k++) {
      var t2 = k / 12, xb = 96 + 288 * t2, xf = -40 + 560 * t2;
      g.beginPath(); g.moveTo(xb, 236); g.lineTo(xf, 360); g.strokeStyle = C.mix('wood', 'ink', 0.35); g.lineWidth = 2; g.stroke();
      g.beginPath(); g.moveTo(xb + 1.2, 236); g.lineTo(xf + 2.5, 360); g.strokeStyle = C.mix('wood', 'card', 0.35); g.lineWidth = 1; g.stroke();
    }
    [252, 276, 310].forEach(function (yy, i) {
      var f = (yy - 236) / 124; g.beginPath();
      for (var q = 0; q < 12; q += 2) { var a = (q + i % 2) / 12; g.moveTo(96 - 136 * f + (288 + 272 * f) * a, yy); g.lineTo(96 - 136 * f + (288 + 272 * f) * (a + 1 / 12), yy); }
      g.strokeStyle = C.mix('wood', 'ink', 0.3); g.lineWidth = 1.5; g.stroke();
    });
    g.beginPath(); g.moveTo(96, 40); g.lineTo(96, 236); g.lineTo(384, 236); g.lineTo(384, 40); g.closePath(); ink(g, C);
    g.beginPath(); g.moveTo(96, 236); g.lineTo(0, 330); g.moveTo(384, 236); g.lineTo(480, 330); ink(g, C);
  }
  function wallThings(g, C) {
    // shelf with jars, a small framed picture of the sea
    rr(g, 112, 102, 126, 8, 4); fill(g, C, 'wood', 2);
    [[124, 12, 18, 'sea'], [146, 10, 24, 'quilt'], [168, 13, 16, 'gold'], [192, 9, 22, 'pink'], [214, 12, 19, 'sea']].forEach(function (j) { rr(g, j[0], 102 - j[2], j[1] * 1.4, j[2], 5); fill(g, C, j[3], 2); });
    rr(g, 132, 124, 72, 52, 8); fill(g, C, 'card');
    g.save(); rr(g, 136, 128, 64, 44, 6); g.clip(); g.fillStyle = C('sea'); g.fillRect(136, 128, 64, 44);
    g.beginPath(); g.moveTo(132, 156); for (var w = 132; w <= 208; w += 8) { g.quadraticCurveTo(w + 4, 150, w + 8, 156); }
    g.lineTo(208, 176); g.lineTo(132, 176); g.closePath(); g.fillStyle = C('teal'); g.fill();
    g.beginPath(); g.arc(184, 142, 6, 0, TAU); g.fillStyle = C('gold'); g.fill(); g.restore();
    // the open door to the sea (its water is live) and its leaf
    g.beginPath(); g.moveTo(266, 236); g.lineTo(266, 158); g.arc(304, 158, 38, Math.PI, 0); g.lineTo(342, 236); g.closePath(); fill(g, C, 'deep', 3);
    g.beginPath(); g.moveTo(342, 236); g.lineTo(342, 160); g.quadraticCurveTo(352, 150, 356, 166); g.lineTo(356, 244); g.closePath(); fill(g, C, 'quilt');
    g.beginPath(); g.arc(350, 204, 2.5, 0, TAU); g.fillStyle = C('ink'); g.fill();
    // the rug under the table
    g.beginPath(); g.ellipse(220, 302, 112, 28, 0, 0, TAU); fill(g, C, 'quilt');
    g.beginPath(); g.ellipse(220, 302, 92, 21, 0, 0, TAU); g.strokeStyle = C('pink'); g.lineWidth = 4; g.stroke();
    g.beginPath(); g.ellipse(220, 302, 70, 15, 0, 0, TAU); g.setLineDash([6, 6]); g.strokeStyle = C('card'); g.lineWidth = 2; g.stroke(); g.setLineDash([]);
  }
  function bunks(g, C, night) {
    [22, 150].forEach(function (x) { rr(g, x, 150, 10, 182, 5); fill(g, C, 'wood'); });
    [166, 252].forEach(function (y) {
      rr(g, 26, y + 22, 132, 12, 6); fill(g, C, 'wood');
      rr(g, 30, y + 4, 124, 22, 10); fill(g, C, 'card');
      g.beginPath(); g.moveTo(64, y + 2); g.bezierCurveTo(96, y - 6, 128, y + 2, 154, y + 4); g.lineTo(154, y + 26); g.lineTo(64, y + 26); g.closePath(); fill(g, C, 'quilt');
      g.beginPath(); for (var q = 76; q < 150; q += 18) { g.moveTo(q, y + 4); g.lineTo(q + 4, y + 24); } g.strokeStyle = C('pink'); g.lineWidth = 2; g.stroke();
      g.beginPath(); g.ellipse(46, y + 6, 14, 8, -0.1, 0, TAU); fill(g, C, 'card', 2);
      // the reading lamp: open with a flame at night, a closed shutter by day (shape, not colour alone)
      var lx = 74, ly = y - 18;
      g.beginPath(); g.moveTo(lx, ly - 10); g.lineTo(lx, ly - 4); ink(g, C, 2);
      rr(g, lx - 7, ly - 4, 14, 14, 6); fill(g, C, night ? 'gold' : 'brass', 2);
      if (night) { g.beginPath(); g.moveTo(lx, ly - 1); g.quadraticCurveTo(lx + 4, ly + 4, lx, ly + 7); g.quadraticCurveTo(lx - 4, ly + 4, lx, ly - 1); g.fillStyle = C('flame'); g.fill(); }
      else { g.beginPath(); g.moveTo(lx - 5, ly + 1); g.lineTo(lx + 5, ly + 1); g.moveTo(lx - 5, ly + 5); g.lineTo(lx + 5, ly + 5); ink(g, C, 1.5); }
    });
    g.beginPath(); g.moveTo(118, 196); g.lineTo(124, 330); g.moveTo(138, 196); g.lineTo(144, 330);
    for (var r = 214; r < 330; r += 24) { g.moveTo(119 + (r - 196) * 0.045, r); g.lineTo(139 + (r - 196) * 0.045, r); } ink(g, C, 3);
  }
  function balance(g, C) {
    g.beginPath(); g.moveTo(214, 268); g.lineTo(210, 300); g.lineTo(232, 300); g.lineTo(228, 268); g.closePath(); fill(g, C, 'wood');
    g.beginPath(); g.ellipse(221, 302, 22, 6, 0, 0, TAU); fill(g, C, 'wood');
    g.beginPath(); g.ellipse(221, 266, 44, 11, 0, 0, TAU); g.fillStyle = C.mix('wood', 'card', 0.35); g.fill(); ink(g, C);
    // level, because the pearl and the measure weigh the same
    rr(g, 217, 216, 8, 46, 4); fill(g, C, 'brass', 2);
    g.beginPath(); g.ellipse(221, 262, 16, 4, 0, 0, TAU); fill(g, C, 'brass', 2);
    rr(g, 184, 212, 74, 7, 3.5); fill(g, C, 'brass', 2);
    g.beginPath(); g.arc(221, 212, 6, 0, TAU); fill(g, C, 'card', 2);
    [190, 252].forEach(function (px, i) {
      g.beginPath(); g.moveTo(px, 219); g.lineTo(px - 11, 240); g.moveTo(px, 219); g.lineTo(px + 11, 240); ink(g, C, 1.5);
      g.beginPath(); g.moveTo(px - 15, 240); g.quadraticCurveTo(px, 254, px + 15, 240); g.closePath(); fill(g, C, 'brass', 2);
      if (i === 0) { g.beginPath(); g.arc(px, 236, 5, 0, TAU); fill(g, C, 'card', 1.5); } else { rr(g, px - 6, 230, 12, 10, 3); fill(g, C, 'teal', 1.5); }
    });
  }
  function lantern(g, C) {
    g.beginPath(); g.moveTo(384, 140); g.lineTo(366, 140); g.lineTo(366, 150); ink(g, C, 3);
    g.beginPath(); g.arc(366, 153, 3, 0, TAU); ink(g, C, 2);
    g.beginPath(); g.moveTo(354, 162); g.quadraticCurveTo(366, 150, 378, 162); g.closePath(); fill(g, C, 'brass');
    rr(g, 355, 162, 22, 28, 7); fill(g, C, 'gold');
    g.beginPath(); g.moveTo(366, 162); g.lineTo(366, 190); g.moveTo(355, 176); g.lineTo(377, 176); g.strokeStyle = C('brass'); g.lineWidth = 2; g.stroke();
    rr(g, 356, 190, 20, 6, 3); fill(g, C, 'brass', 2);
  }
  // The seal on each piece: a circle for LIVE, a square for NO_DATA, as on its card. The lit piece's seal grows, fills,
  // and a dashed ring goes round the piece.
  function seals(g, C, st) {
    PIECES.forEach(function (p) {
      var on = p.option === st.lit, live = st.seals[p.option] === 'LIVE', r = on ? 12 : 8, x = p.tag[0], y = p.tag[1];
      if (on) {
        var b = p.box; rr(g, b[0] - 4, b[1] - 4, b[2] + 8, b[3] + 8, 16); g.setLineDash([7, 5]); g.lineWidth = 3; g.strokeStyle = C('card'); g.stroke();
        g.lineDashOffset = 6; ink(g, C, 2); g.setLineDash([]); g.lineDashOffset = 0;
      }
      g.beginPath(); if (live) { g.arc(x, y, r, 0, TAU); } else { rr(g, x - r, y - r, 2 * r, 2 * r, 3); }
      g.fillStyle = C(on ? 'ink' : 'card'); g.fill(); ink(g, C, on ? 3 : 2);
      g.beginPath(); if (live) { g.arc(x, y, r * 0.42, 0, TAU); } else { rr(g, x - r * 0.4, y - r * 0.4, r * 0.8, r * 0.8, 2); }
      g.strokeStyle = C(on ? 'card' : 'ink'); g.lineWidth = 2; g.stroke();
    });
  }
  // live(g, C, t, still): the room's own openings, drawn every frame over the still room. The skylight's moving surface,
  // the sea beyond the open door with its kelp, and the porthole's fog with a small fish lamp always showing through.
  function door(g) { g.beginPath(); g.moveTo(268, 236); g.lineTo(268, 158); g.arc(304, 158, 36, Math.PI, 0); g.lineTo(340, 236); g.closePath(); }
  function live(g, C, t, still) {
    var i, sw = still ? 0 : Math.sin(t * 0.3) * 3, dr = still ? 0 : t * 4;
    g.save(); g.beginPath(); g.ellipse(240, 20, 54, 10, 0, 0, TAU); g.clip(); g.fillStyle = C('sea'); g.fillRect(186, 10, 108, 20);
    g.strokeStyle = C('beam', 0.7); g.lineWidth = 1.5;
    for (i = 0; i < 3; i++) { g.beginPath(); for (var x = 186; x <= 294; x += 4) { var y = 14 + i * 5 + Math.sin(x * 0.09 + (still ? 0 : t * 0.6) + i * 2) * 1.6; if (x === 186) { g.moveTo(x, y); } else { g.lineTo(x, y); } } g.stroke(); }
    g.restore(); g.beginPath(); g.ellipse(240, 20, 56, 11, 0, 0, TAU); g.lineWidth = 4; g.strokeStyle = C('brass'); g.stroke();
    g.beginPath(); g.ellipse(240, 20, 59, 13, 0, 0, TAU); ink(g, C, 2);
    g.save(); door(g); g.clip(); var dg = g.createLinearGradient(0, 122, 0, 236); dg.addColorStop(0, C('sea')); dg.addColorStop(1, C('deep')); g.fillStyle = dg; g.fillRect(268, 120, 72, 118);
    g.fillStyle = C.mix('teal', 'deep', 0.5);
    [282, 300, 326].forEach(function (kx, j) { var k = still ? 0 : Math.sin(t * 0.5 + j * 1.7) * 3; g.beginPath(); g.moveTo(kx - 4, 236); g.quadraticCurveTo(kx - 8 + k, 210, kx - 3 + k, 186 + j * 6); g.arc(kx + k, 186 + j * 6, 3, Math.PI, 0); g.quadraticCurveTo(kx + 6 + k, 210, kx + 4, 236); g.closePath(); g.fill(); });
    g.restore();
    g.save(); g.beginPath(); g.ellipse(432, 150, 22, 34, 0, 0, TAU); g.clip(); g.fillStyle = C.mix('sea', 'deep', 0.35); g.fillRect(410, 116, 44, 68);
    g.beginPath(); g.ellipse(432 + sw, 150, 9, 6, 0, 0, TAU); g.fillStyle = C('deep', 0.6); g.fill();
    g.beginPath(); g.arc(436 + sw, 136, 2.4, 0, TAU); g.fillStyle = C('glow'); g.fill();
    for (i = 0; i < 6; i++) { g.beginPath(); g.arc(406 + ((i * 17 + dr) % 64), 124 + (i * 23) % 56, 11 + (i % 3) * 4, 0, TAU); g.fillStyle = C('bubble', 0.3); g.fill(); }
    g.restore(); g.beginPath(); g.ellipse(432, 150, 23, 35, 0, 0, TAU); g.lineWidth = 6; g.strokeStyle = C('brass'); g.stroke();
    g.beginPath(); g.ellipse(432, 150, 27, 39, 0, 0, TAU); ink(g, C, 2);
    [[432, 113], [432, 187], [407, 150], [457, 150]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 2, 0, TAU); g.fillStyle = C('ink'); g.fill(); });
  }
  // around(g, C, x0, x1, y1): what is seen beside the box on a wide sheet, far kelp and the sea floor it stands on.
  function around(g, C, x0, x1, y1) {
    g.fillStyle = C.mix('deep', 'teal', 0.45);
    for (var x = Math.floor(x0 / 46) * 46; x < x1; x += 46) {
      if (x > -30 && x < 500) { continue; }
      var h = 120 + (Math.abs(x * 7) % 90), w = 4 + (Math.abs(x) % 3); g.beginPath(); g.moveTo(x - 7, 362); g.quadraticCurveTo(x - 16, 362 - h / 2, x - w, 362 - h); g.arc(x, 362 - h, w, Math.PI, 0); g.quadraticCurveTo(x + 14, 362 - h / 2, x + 7, 362); g.closePath(); g.fill();
    }
    g.beginPath(); g.moveTo(x0 - 10, 352); for (var sx = x0 - 10; sx < x1 + 30; sx += 30) { g.quadraticCurveTo(sx + 15, 344, sx + 30, 352); }
    g.lineTo(x1 + 30, y1 + 10); g.lineTo(x0 - 10, y1 + 10); g.closePath(); g.fillStyle = C.mix('sand', 'deep', 0.55); g.fill();
  }
  // The four pieces, one per option, in the order of building_interiors.json: where each stands (box), where its seal
  // hangs (tag) and where its ring starts on the floor (floor).
  var PIECES = [
    { option: 'play-without-account', box: [14, 142, 150, 192], tag: [88, 134], floor: [92, 336] },
    { option: 'what-you-need', box: [176, 200, 90, 106], tag: [221, 190], floor: [221, 304] },
    { option: 'welcome-again', box: [344, 124, 44, 72], tag: [366, 112], floor: [356, 252] },
    { option: 'fog', box: [402, 104, 60, 94], tag: [432, 94], floor: [420, 306] }
  ];
  var room = {
    id: 'hostel', W: 480, H: 360, roi: [0, 4, 480, 344], pieces: PIECES,
    // the opening where bubbles rise [x0, x1, arch centre y, arch radius, sill y]; the shaft of light; the pool it lights
    door: [268, 340, 158, 36, 236], shaft: [188, 292, 24, 130, 350, 300], pool: [240, 300, 118, 30], live: live, around: around,
    lamps: function (night) { return night ? [[366, 176, 70], [74, 155, 30], [74, 241, 30]] : [[366, 176, 52]]; },
    paint: function (g, C, st) { walls(g, C); wallThings(g, C); bunks(g, C, st.night); balance(g, C); lantern(g, C); seals(g, C, st); }
  };
  root.AtlasRooms = root.AtlasRooms || {}; root.AtlasRooms.hostel = room;
  if (typeof module === 'object' && module.exports) { module.exports = room; }
})(typeof window !== 'undefined' ? window : globalThis);
