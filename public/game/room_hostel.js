// The Hostel's lit room (Lanternsea R03; owner 2026-12-06: «estamos haciendo una ciudad de cangrejos, no humanos»). A
// crab's inn is a burrow, not a human bedroom: a cave of rounded stones on a rippled sand floor, two sleeping hollows in
// the rock lined with sea-grass, a driftwood balance with two clam-shell pans, a lantern jelly hanging from a coral twig
// by the round burrow mouth, and a natural window in the rock where the fog drifts. Four pieces, one per Hostel option
// (building_interiors.json), each wearing its option's seal, the same figure as its card (○ LIVE, □ NO_DATA), never
// colour alone. Colours are Acho roles resolved from the --a<hex> bands by room_light.js, so the room follows Day or night.
// Soft shapes only. A 480×360 room; the floor's back edge is y = 236.
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function ink(g, C, w) { g.lineWidth = w || 2.5; g.strokeStyle = C('ink'); g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
  function fill(g, C, role, w) { g.fillStyle = C(role); g.fill(); ink(g, C, w); }
  function oval(g, x, y, a, b) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); }
  // Pure: a fixed little sequence in 0..1 (no chance: the room is the same picture every time).
  function n(i) { var v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); }
  // a pebble: a soft rounded stone with a light cap
  function pebble(g, C, x, y, w, h, role) {
    oval(g, x, y, w, h); fill(g, C, role || 'shade', 1.6);
    oval(g, x - w * 0.25, y - h * 0.35, w * 0.4, h * 0.25); g.fillStyle = C('card', 0.45); g.fill();
  }

  function walls(g, C) {
    g.beginPath(); g.moveTo(0, 0); g.lineTo(480, 0); g.lineTo(384, 40); g.lineTo(96, 40); g.closePath(); g.fillStyle = C.mix('shade', 'ink', 0.25); g.fill();
    g.fillStyle = C('sand'); g.fillRect(96, 40, 288, 196);
    // the back wall: round stones piled by claws, no two alike, never laid in courses like bricks
    var i = 0, y, x, w, h;
    g.save(); g.beginPath(); g.rect(96, 40, 288, 196); g.clip();
    for (y = 50; y < 250; y += 21) {
      for (x = 90 + n(y) * 20; x < 392; x += w * 1.7 + 3) {
        w = 11 + n(i++) * 13; h = 8 + n(i++) * 5;
        var cy = y + (n(i++) - 0.5) * 8;
        oval(g, x + w, cy, w, h); g.fillStyle = C.mix('sand', 'shade', 0.2 + n(i++) * 0.45); g.fill(); g.lineWidth = 1.5; g.strokeStyle = C.mix('shade', 'ink', 0.3); g.stroke();
        oval(g, x + w * 0.7, cy - h * 0.4, w * 0.45, h * 0.25); g.fillStyle = C('card', 0.45); g.fill();
      }
    }
    g.restore();
    // the side walls: bare rock, its strata in slow waves
    [[0, 96], [480, 384]].forEach(function (s) {
      g.beginPath(); g.moveTo(s[0], 0); g.lineTo(s[1], 40); g.lineTo(s[1], 236); g.lineTo(s[0], 330); g.closePath(); g.fillStyle = C('seam'); g.fill();
      for (var t = 0.12; t < 1; t += 0.13) {
        g.beginPath();
        for (var u = 0; u <= 1.001; u += 0.1) { var xx = s[0] + (s[1] - s[0]) * u, yy = 330 * t + (40 + 196 * t - 330 * t) * u + Math.sin(u * 9 + t * 20) * 3; if (u === 0) { g.moveTo(xx, yy); } else { g.lineTo(xx, yy); } }
        g.strokeStyle = C('shade'); g.lineWidth = 2; g.stroke();
      }
    });
    // the floor: sand with ripples left by the tide
    g.beginPath(); g.moveTo(96, 236); g.lineTo(384, 236); g.lineTo(520, 360); g.lineTo(-40, 360); g.closePath(); g.fillStyle = C.mix('sand', 'shade', 0.55); g.fill();
    for (var r = 0; r < 7; r++) {
      var f = Math.pow((r + 0.6) / 7, 1.4), yb = 236 + 124 * f, xl = 96 - 136 * f, xr = 384 + 136 * f;
      g.beginPath(); g.moveTo(xl, yb);
      for (var q = xl; q < xr; q += 16 + 10 * f) { g.quadraticCurveTo(q + 8 + 5 * f, yb - 3 - 3 * f, q + 16 + 10 * f, yb); }
      g.strokeStyle = C('sand'); g.lineWidth = 1.2 + 1.5 * f; g.stroke();
    }
    [[52, 344, 9, 5], [408, 336, 11, 6], [452, 350, 7, 4], [318, 322, 6, 3.5], [118, 254, 5, 3]].forEach(function (p) { pebble(g, C, p[0], p[1], p[2], p[3], 'seam'); });
    g.beginPath(); g.moveTo(96, 40); g.lineTo(96, 236); g.lineTo(384, 236); g.lineTo(384, 40); g.closePath(); ink(g, C);
    g.beginPath(); g.moveTo(96, 236); g.lineTo(0, 330); g.moveTo(384, 236); g.lineTo(480, 330); ink(g, C);
  }
  // A five-armed star: soft lobes, never points.
  function star(g, C, x, y, r, role, a0) {
    g.beginPath();
    for (var k = 0; k <= 60; k++) { var a = a0 + TAU * k / 60, rad = r * (0.55 + 0.45 * Math.pow(Math.abs(Math.cos(a * 2.5 - a0 * 2.5)), 1.6)); g.lineTo(x + rad * Math.cos(a), y + rad * Math.sin(a)); }
    g.closePath(); fill(g, C, role, 2);
  }
  function wallThings(g, C) {
    // a niche scooped in the stones, keeping what the guests found: a cone shell, a scallop, a sea urchin, a pearl
    g.beginPath(); g.moveTo(112, 112); g.lineTo(112, 84); g.quadraticCurveTo(112, 66, 130, 66); g.lineTo(222, 66); g.quadraticCurveTo(240, 66, 240, 84); g.lineTo(240, 112); g.closePath(); fill(g, C, 'seam', 2.5);
    g.beginPath(); g.moveTo(124, 110); g.quadraticCurveTo(130, 78, 138, 76); g.quadraticCurveTo(146, 86, 150, 110); g.closePath(); fill(g, C, 'quilt', 2);
    g.beginPath(); g.moveTo(129, 100); g.quadraticCurveTo(138, 96, 146, 100); g.moveTo(133, 89); g.quadraticCurveTo(139, 86, 144, 89); ink(g, C, 1.2);
    g.beginPath(); g.moveTo(160, 110); g.arc(176, 110, 16, Math.PI, 0); g.closePath(); fill(g, C, 'pink', 2);
    g.beginPath(); for (var k = 1; k < 5; k++) { var a = Math.PI + Math.PI * k / 5; g.moveTo(176, 110); g.lineTo(176 + 15 * Math.cos(a), 110 + 15 * Math.sin(a)); } ink(g, C, 1.2);
    oval(g, 206, 102, 12, 9); fill(g, C, 'teal', 2);
    for (k = 0; k < 9; k++) { var b = TAU * k / 9; g.beginPath(); g.arc(206 + 8 * Math.cos(b), 101 + 6 * Math.sin(b), 1.6, 0, TAU); g.fillStyle = C('card'); g.fill(); }
    g.beginPath(); g.arc(229, 105, 6, 0, TAU); fill(g, C, 'card', 1.8);
    // a sea star resting on the wall, and the burrow mouth to the open sea, rimmed with pebbles
    star(g, C, 168, 152, 22, 'quilt', -0.3);
    g.beginPath(); g.arc(168, 152, 4, 0, TAU); g.fillStyle = C('pink'); g.fill();
    g.beginPath(); g.moveTo(266, 236); g.lineTo(266, 162); g.bezierCurveTo(266, 112, 342, 112, 342, 162); g.lineTo(342, 236); g.closePath(); fill(g, C, 'deep', 3);
    for (k = 0; k < 13; k++) {
      var t = k / 12, px, py;
      if (t < 0.3) { px = 262; py = 232 - t / 0.3 * 70; } else if (t > 0.7) { px = 346; py = 162 + (t - 0.7) / 0.3 * 70; } else { var c = Math.PI + (t - 0.3) / 0.4 * Math.PI; px = 304 + 44 * Math.cos(c); py = 160 + 40 * Math.sin(c); }
      pebble(g, C, px, py, 8 + n(k + 40) * 3, 6 + n(k + 50) * 2);
    }
    // a sea-grass mat under the balance, woven by claws
    oval(g, 220, 302, 112, 28); fill(g, C, 'teal');
    oval(g, 220, 302, 104, 24); g.fillStyle = C.mix('teal', 'sand', 0.55); g.fill();
    g.beginPath(); for (k = 0; k < 28; k++) { var e = TAU * k / 28; g.moveTo(220 + 70 * Math.cos(e), 302 + 15 * Math.sin(e)); g.quadraticCurveTo(220 + 92 * Math.cos(e + 0.08), 302 + 21 * Math.sin(e + 0.08), 220 + 102 * Math.cos(e + 0.12), 302 + 23 * Math.sin(e + 0.12)); }
    g.strokeStyle = C('teal'); g.lineWidth = 2; g.stroke();
  }
  // The sleeping hollows: two cups scooped in a rock, lined with sea-grass, each with a glow anemone that opens at night
  // (tentacles out, lit) and closes by day (a bud): shape, not colour alone. Ledges in the rock instead of a ladder.
  function hollows(g, C, night) {
    // the rock: a heap of boulders, outlined as one (every boulder stroked, then all filled over the inner lines)
    var B = [[52, 190, 44, 50], [116, 196, 48, 54], [86, 160, 52, 26], [44, 292, 40, 46], [122, 290, 46, 48], [84, 238, 70, 40], [30, 240, 20, 40], [146, 246, 22, 46]];
    B.forEach(function (b) { oval(g, b[0], b[1], b[2], b[3]); ink(g, C, 6); });
    B.forEach(function (b, k) { oval(g, b[0], b[1], b[2], b[3]); g.fillStyle = C.mix('wood', 'shade', n(k + 70) * 0.25); g.fill(); });
    B.forEach(function (b) { g.beginPath(); g.arc(b[0] - b[2] * 0.2, b[1] - b[3] * 0.2, Math.min(b[2], b[3]) * 0.7, Math.PI * 1.1, Math.PI * 1.55); g.strokeStyle = C('card', 0.35); g.lineWidth = 3; g.stroke(); });
    [176, 262].forEach(function (y) {
      g.beginPath(); g.moveTo(26, y + 28); g.bezierCurveTo(24, y - 6, 150, y - 8, 152, y + 28); g.closePath(); fill(g, C, 'deep', 2.5);
      g.beginPath(); g.moveTo(32, y + 28); g.bezierCurveTo(46, y + 10, 132, y + 8, 146, y + 28); g.closePath(); fill(g, C, 'teal', 2);
      g.beginPath(); for (var q = 40; q < 142; q += 9) { g.moveTo(q, y + 28); g.quadraticCurveTo(q + 3, y + 14, q + 7 + n(q) * 3, y + 10 + n(q + y) * 6); } g.strokeStyle = C.mix('teal', 'sand', 0.5); g.lineWidth = 2; g.stroke();
      oval(g, 50, y + 16, 15, 9); fill(g, C, 'pink', 2);
      oval(g, 46, y + 13, 6, 3); g.fillStyle = C('card', 0.6); g.fill();
      var lx = 74, ly = y - 18;
      g.beginPath(); g.moveTo(lx - 7, ly + 12); g.quadraticCurveTo(lx, ly + 4, lx + 7, ly + 12); g.closePath(); fill(g, C, 'pink', 2);
      if (night) {
        g.beginPath(); for (var k = 0; k < 7; k++) { var a = Math.PI + Math.PI * (k + 0.5) / 7; g.moveTo(lx, ly + 6); g.quadraticCurveTo(lx + 8 * Math.cos(a), ly + 2 + 8 * Math.sin(a), lx + 11 * Math.cos(a), ly + 6 + 11 * Math.sin(a)); }
        g.strokeStyle = C('gold'); g.lineWidth = 3; g.stroke(); g.beginPath(); g.arc(lx, ly + 5, 4, 0, TAU); g.fillStyle = C('flame'); g.fill();
      } else { g.beginPath(); g.moveTo(lx - 5, ly + 7); g.quadraticCurveTo(lx, ly - 6, lx + 5, ly + 7); g.closePath(); fill(g, C, 'quilt', 1.8); }
    });
    [[166, 232], [170, 270], [166, 306]].forEach(function (p, k) { pebble(g, C, p[0], p[1], 10 + k, 6); }); // stepping stones up the rock
  }
  // The balance: a driftwood beam on a cairn, two clam-shell pans on sea-grass cords; level, because the pearl and the
  // measure (a cube of sea glass) weigh the same.
  function balance(g, C) {
    pebble(g, C, 221, 294, 24, 9, 'shade'); pebble(g, C, 221, 280, 18, 8, 'seam'); pebble(g, C, 221, 268, 13, 7, 'shade');
    g.beginPath(); g.moveTo(218, 262); g.quadraticCurveTo(214, 240, 219, 218); g.lineTo(224, 218); g.quadraticCurveTo(229, 240, 225, 262); g.closePath(); fill(g, C, 'wood', 2);
    g.beginPath(); g.moveTo(186, 216); g.bezierCurveTo(200, 209, 240, 211, 256, 214); g.quadraticCurveTo(260, 218, 256, 220); g.bezierCurveTo(240, 217, 200, 216, 186, 222); g.quadraticCurveTo(182, 219, 186, 216); g.closePath(); fill(g, C, 'wood', 2);
    g.beginPath(); g.arc(221, 213, 5, 0, TAU); fill(g, C, 'card', 2);
    [190, 252].forEach(function (px, i) {
      g.beginPath(); g.moveTo(px, 219); g.quadraticCurveTo(px - 8, 228, px - 12, 240); g.moveTo(px, 219); g.quadraticCurveTo(px + 8, 228, px + 12, 240); g.strokeStyle = C('teal'); g.lineWidth = 1.8; g.stroke();
      g.beginPath(); g.moveTo(px - 16, 240); g.quadraticCurveTo(px, 258, px + 16, 240); g.closePath(); fill(g, C, 'quilt', 2);
      g.beginPath(); for (var k = -2; k <= 2; k++) { g.moveTo(px + k * 5, 241); g.lineTo(px + k * 3.2, 250); } ink(g, C, 1);
      if (i === 0) { g.beginPath(); g.arc(px, 235, 5, 0, TAU); fill(g, C, 'card', 1.5); } else { rr(g, px - 6, 229, 12, 10, 3); fill(g, C, 'teal', 1.5); }
    });
  }
  // The welcome light: a lantern jelly on a coral twig, its bell lit, its arms drifting.
  function lantern(g, C) {
    g.beginPath(); g.moveTo(384, 134); g.quadraticCurveTo(372, 132, 366, 146); g.moveTo(374, 136); g.quadraticCurveTo(376, 128, 372, 124); g.strokeStyle = C('quilt'); g.lineWidth = 5; g.stroke();
    g.beginPath(); g.moveTo(384, 134); g.quadraticCurveTo(372, 132, 366, 146); ink(g, C, 1.2);
    g.beginPath(); g.moveTo(366, 146); g.lineTo(366, 152); ink(g, C, 1.5);
    g.beginPath(); for (var k = 0; k < 5; k++) { var x = 357 + k * 4.5; g.moveTo(x, 172); g.bezierCurveTo(x - 4, 180, x + 4, 186, x - 1, 196); } g.strokeStyle = C('gold'); g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(352, 172); g.bezierCurveTo(350, 150, 382, 150, 380, 172); g.quadraticCurveTo(373, 167, 366, 172); g.quadraticCurveTo(359, 167, 352, 172); g.closePath(); fill(g, C, 'gold', 2.5);
    oval(g, 361, 160, 4, 2.5); g.fillStyle = C('card', 0.7); g.fill();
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
  // A ring of barnacles round a natural opening in the rock (the skylight, the fog window).
  function barnacles(g, C, x, y, a, b, m) {
    for (var k = 0; k < m; k++) { var t = TAU * k / m; g.beginPath(); g.arc(x + a * Math.cos(t), y + b * Math.sin(t), 3 + n(k + m) * 2, 0, TAU); fill(g, C, k % 3 ? 'shade' : 'card', 1.4); }
  }
  // live(g, C, t, still): the room's own openings, drawn every frame over the still room. The skylight's moving surface,
  // the sea beyond the burrow mouth with its kelp, and the window's fog with a small lantern fish always showing through.
  function door(g) { g.beginPath(); g.moveTo(268, 236); g.lineTo(268, 162); g.bezierCurveTo(268, 116, 340, 116, 340, 162); g.lineTo(340, 236); g.closePath(); }
  function live(g, C, t, still) {
    var i, sw = still ? 0 : Math.sin(t * 0.3) * 3, dr = still ? 0 : t * 4;
    g.save(); oval(g, 240, 20, 54, 10); g.clip(); g.fillStyle = C('sea'); g.fillRect(186, 10, 108, 20);
    g.strokeStyle = C('beam', 0.7); g.lineWidth = 1.5;
    for (i = 0; i < 3; i++) { g.beginPath(); for (var x = 186; x <= 294; x += 4) { var y = 14 + i * 5 + Math.sin(x * 0.09 + (still ? 0 : t * 0.6) + i * 2) * 1.6; if (x === 186) { g.moveTo(x, y); } else { g.lineTo(x, y); } } g.stroke(); }
    g.restore(); oval(g, 240, 20, 56, 11); ink(g, C, 2.5); barnacles(g, C, 240, 20, 60, 13, 16);
    g.save(); door(g); g.clip(); var dg = g.createLinearGradient(0, 122, 0, 236); dg.addColorStop(0, C('sea')); dg.addColorStop(1, C('deep')); g.fillStyle = dg; g.fillRect(268, 120, 72, 118);
    g.fillStyle = C.mix('teal', 'deep', 0.5);
    [282, 300, 326].forEach(function (kx, j) { var k = still ? 0 : Math.sin(t * 0.5 + j * 1.7) * 3; g.beginPath(); g.moveTo(kx - 4, 236); g.quadraticCurveTo(kx - 8 + k, 210, kx - 3 + k, 186 + j * 6); g.arc(kx + k, 186 + j * 6, 3, Math.PI, 0); g.quadraticCurveTo(kx + 6 + k, 210, kx + 4, 236); g.closePath(); g.fill(); });
    g.restore();
    g.save(); oval(g, 432, 150, 22, 34); g.clip(); g.fillStyle = C.mix('sea', 'deep', 0.35); g.fillRect(410, 116, 44, 68);
    oval(g, 432 + sw, 150, 9, 6); g.fillStyle = C('deep', 0.6); g.fill();
    g.beginPath(); g.arc(436 + sw, 136, 2.4, 0, TAU); g.fillStyle = C('glow'); g.fill();
    for (i = 0; i < 6; i++) { g.beginPath(); g.arc(406 + ((i * 17 + dr) % 64), 124 + (i * 23) % 56, 11 + (i % 3) * 4, 0, TAU); g.fillStyle = C('bubble', 0.3); g.fill(); }
    g.restore(); oval(g, 432, 150, 23, 35); ink(g, C, 3); barnacles(g, C, 432, 150, 27, 39, 18);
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
    { option: 'play-without-account', box: [14, 140, 164, 194], tag: [92, 130], floor: [92, 336] },
    { option: 'what-you-need', box: [176, 200, 90, 106], tag: [221, 190], floor: [221, 304] },
    { option: 'welcome-again', box: [344, 120, 44, 80], tag: [366, 110], floor: [356, 252] },
    { option: 'fog', box: [398, 104, 68, 94], tag: [432, 94], floor: [420, 306] }
  ];
  var room = {
    id: 'hostel', W: 480, H: 360, roi: [0, 4, 480, 344], pieces: PIECES,
    // the opening where bubbles rise [x0, x1, arch centre y, arch radius, sill y]; the shaft of light; the pool it lights
    door: [268, 340, 158, 36, 236], shaft: [188, 292, 24, 130, 350, 300], pool: [240, 300, 118, 30], live: live, around: around,
    lamps: function (night) { return night ? [[366, 166, 70], [74, 163, 30], [74, 249, 30]] : [[366, 166, 52]]; },
    paint: function (g, C, st) { walls(g, C); wallThings(g, C); hollows(g, C, st.night); balance(g, C); lantern(g, C); seals(g, C, st); }
  };
  root.AtlasRooms = root.AtlasRooms || {}; root.AtlasRooms.hostel = room;
  if (typeof module === 'object' && module.exports) { module.exports = room; }
})(typeof window !== 'undefined' ? window : globalThis);
