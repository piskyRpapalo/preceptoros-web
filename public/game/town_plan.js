// The node's town (Sovereign 2026-11-15: Hexelion's building is the high hexagonal town hall; the other buildings stand
// inside its coloured territory; everything outside is NPC buildings with their ghosts; the fog of war starts outside
// the node). One plan, pure and deterministic, read by map_chunks.js (landmarks, city paving), by
// map_fog_layer.js (what is always seen) and by node_beacon.js (the town hall over the node's own cell):
// - the town hall stands on the node's cell (0,0); the node's ten buildings ring it at radius RING, evenly spaced;
// - the territory is every hex within TERR of the node: coloured, each hex by its nearest own building (its district),
//   the hall's square paved; it is the clearing of the fog;
// - outside it, beyond a one-hex margin, the scattered buildings are grey and held by NPCs (their ghosts) under the fog.
// No clock, no random numbers, no network.
(function (root) {
  'use strict';
  var TERR = 6, RING = 4, SQUARE = 1, SPACE = 4;
  var DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  function hexDist(a, b) { var dq = a[0] - b[0], dr = a[1] - b[1]; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; }
  // Pure: ring(R) → the 6R hexes at distance R from (0,0), in walking order.
  function ring(R) { var out = [], c = [DIRS[4][0] * R, DIRS[4][1] * R]; for (var i = 0; i < 6; i++) { for (var j = 0; j < R; j++) { out.push([c[0], c[1]]); c = [c[0] + DIRS[i][0], c[1] + DIRS[i][1]]; } } return out; }
  // Pure: slots(n) → n hexes of the ring, evenly spaced (index round(i·6R/n)).
  function slots(n) { var r = ring(RING), L = r.length; return Array.from({ length: n }, function (_, i) { return r[Math.round(i * L / n) % L]; }); }
  // One-Nexo proposal mode (explicit, OFF until integrated after browser gates).
  // Node 0 keeps exactly the central hall. The four tutorial sites are NPC-held
  // outside its territory, not extra owned buildings. No local "built" data
  // can silently promote another building into the node's territory.
  var TUTORIAL = ['hostel', 'coliseum', 'doctor', 'workshop'];
  function nexoPlan(world, KINDS, mixHash) {
    var at = world.cells.at, marks = {}, list = [], occupied = [];
    var candidates = world.cells.list.filter(function (c) {
      var d = hexDist(c, [0, 0]);
      return c[3] !== 'water' && d > TERR + 1 && d <= TERR + 7;
    });
    candidates.sort(function (a, b) {
      return hexDist(a, [0, 0]) - hexDist(b, [0, 0]) ||
        mixHash(a[0], a[1]) - mixHash(b[0], b[1]) || a[0] - b[0] || a[1] - b[1];
    });
    TUTORIAL.forEach(function (kind) {
      var k = KINDS.find(function (row) { return row[0] === kind; });
      if (!k) { return; }
      var c = candidates.find(function (spot) {
        return at[spot[0] + ',' + spot[1]] && occupied.every(function (o) { return hexDist(spot, o) >= SPACE; });
      });
      if (!c) { return; } // NO_DATA(tutorial_site_not_available), never invent a hex
      occupied.push(c);
      var m = { q: c[0], r: c[1], id: k[0], roof: k[1], tone: k[2],
        fog: true, town: false, tutorial: true, own: false };
      marks[c[0] + ',' + c[1]] = m;
      list.push(m);
    });
    var city = {};
    world.cells.list.forEach(function (c) {
      if (c[3] !== 'water' && hexDist(c, [0, 0]) <= SQUARE) { city[c[0] + ',' + c[1]] = 1; }
    });
    return { marks: marks, markList: list, city: city,
      nexo: { id: 'nexo', q: 0, r: 0, count: 1, status: 'PROPOSED' },
      tutorialMissing: TUTORIAL.filter(function (k) { return !list.some(function (m) { return m.id === k; }); }) };
  }

  // The Capital (owner 2026-12-02, Lanternsea R2): the historical Town, permanent and public, on its own parcel; it is no node's
  // and needs nobody's connection. Its buildings (map_chunks KINDS, the retired slot skipped) stand evenly on ring R round
  // the centre, placed after the NPC records so none of those moves; a hex already held or missing stays empty (NO_DATA).
  // Its parcel P (2026-12-02) is the lattice tile (-2, 1) of map_chart (radius 8), outside the seven node plots: no NPC
  // record is placed on it, so the 72 records stand exactly where they stood before the Capital existed.
  // At the world's centre (Sovereign 2026-12-05, Lanternsea P2, step 1): on the public world, where no node is a public
  // destination (capital-only, openworld_page.js), the Capital stands on (0, 0) inside the reef ring; loopback fixtures
  // keep the former parcel. PARCEL stays outside NPC placement in both, so the 72 records stand exactly where they stood.
  var PARCEL = { q: -26, r: 25, P: 8 };
  function centred(loc) { return !!loc && (!/^(127\.0\.0\.1|localhost)$/.test(loc.hostname || '') || /(?:^|[?&])capital-only=1(?:&|$)/.test(loc.search || '')); }
  var CAPITAL = centred(root.location) ? { q: 0, r: 0, R: 3, P: 8 } : { q: PARCEL.q, r: PARCEL.r, R: 3, P: 8 };
  // The districts' names at the world's centre (Claude, 2026-12-05, from the Lanternsea capital: Babel, the Lab, the MCP
  // gate, Rack Energy, Native Intelligence). Same ids, services and taps; only the name on the map changes.
  var DISTRICT = { tower: 'Babel', doctor: 'The Lab', customs: 'MCP Gate', workshop: 'Rack Forge', agora: 'Native Terraces',
    coliseum: 'Coral Ring', choir: 'Shell Choir', hostel: 'Driftwood Lodge', 'visitor-house': 'Lantern Cottage' };
  function capital(world, KINDS, marks, list) {
    var at = world.cells.at, kinds = KINDS.filter(function (k) { return k[0]; }), r = ring(CAPITAL.R), L = r.length;
    kinds.forEach(function (k, i) {
      var c = r[Math.round(i * L / kinds.length) % L], q = c[0] + CAPITAL.q, rr = c[1] + CAPITAL.r, key = q + ',' + rr;
      if (marks[key] || !at[key]) { return; }
      var m = { q: q, r: rr, id: k[0], roof: k[1], tone: k[2], fog: false, town: true, capital: true }; if (CAPITAL.q === 0 && CAPITAL.r === 0 && DISTRICT[k[0]]) { m.name = DISTRICT[k[0]]; } marks[key] = m; list.push(m);
    });
  }
  // Frozen from the 2026-12-02 ring, keyed by exact coordinates AND kind (not an NPC kind denylist).
  var RETIRED_CAPITAL = { '-29,28':'hostel', '-27,28':'coliseum', '-25,27':'choir', '-23,25':'workshop',
    '-23,23':'tower', '-24,22':'agora', '-26,22':'customs', '-28,24':'visitor-house', '-29,26':'doctor' };
  function placement(m) {
    return m && typeof m.id === 'string' && Number.isSafeInteger(m.q) && Number.isSafeInteger(m.r) && RETIRED_CAPITAL[m.q + ',' + m.r] === m.id;
  }
  function retired(m) { return placement(m) && m.capital === true && m.town === true && m.own !== true && m.won !== true; }
  // Canonical first-party WEB origin or the explicit loopback development preview.
  function cityPreview(loc) {
    return !!loc && (loc.origin === 'https://preceptoros.org' ||
      (/^https?:$/.test(loc.protocol) && /^(localhost|127\.0\.0\.1)$/.test(loc.hostname) &&
      /(?:^|[?&])capital-preview=1(?:&|$)/.test(loc.search || '')));
  }
  function near(c, ms) { var best = ms[0] || {}, bd = 99; ms.forEach(function (m) { var d = hexDist(c, [m.q, m.r]); if (d < bd) { bd = d; best = m; } }); return best; }
  // Pure: plan(world, KINDS, mixHash, built) → { marks, markList, city }. KINDS rows: [id, roof, tone].
  function plan(world, KINDS, mixHash, built, options) {
    if (world && world.singleNexo === true) { return nexoPlan(world, KINDS, mixHash); }
    var marks = {}, list = [], at = world.cells.at;
    // Clean ground (Sovereign 2026-12-01): the old ring of nine town buildings around the node is retired. Node 0 is its
    // one building (node_beacon.js); its territory is open floor. The NPC buildings outside stay (the Army's to conquer).
    var out = world.cells.list.filter(function (c) { return c[3] !== 'water' && hexDist(c, [0, 0]) > TERR + 1 && hexDist(c, [PARCEL.q, PARCEL.r]) > PARCEL.P; }), picked = [];
    out.sort(function (a, b) { return mixHash(a[0], a[1]) - mixHash(b[0], b[1]) || a[0] - b[0] || a[1] - b[1]; });
    out.forEach(function (c) {
      if (picked.some(function (p) { return hexDist(p, c) < SPACE; })) { return; }
      var k = KINDS[mixHash(c[1], c[0]) % KINDS.length]; picked.push(c); if (!k[0]) { return; }
      var m = { q: c[0], r: c[1], id: k[0], roof: k[1], tone: k[2], fog: true }; marks[c[0] + ',' + c[1]] = m; list.push(m);
    });
    var saved = Array.isArray(built) ? built : [], cached = options && Array.isArray(options.cached) ? options.cached : [];
    var preview = !!(options && options.preview), invalid = preview && (!Array.isArray(built) || !!options.storageUnavailable);
    var conflict = preview && !invalid && saved.concat(cached).some(function (m) { return placement(m) && !retired(m); });
    var scientific = preview && !invalid && !conflict;
    // At the world's centre the Capital keeps its nine districts round the Commons (Sovereign 2026-12-05: «trae los edificios
    // bonitos»): the 2026-12-02 retirement concerned the old parcel's cells only, which RETIRED_CAPITAL still guards.
    var districts = !scientific || (CAPITAL.q === 0 && CAPITAL.r === 0);
    if (districts) { capital(world, KINDS, marks, list); }
    // Preserve raw Settings records: only copy safe records into the runtime projection.
    saved.forEach(function (m) {
      if (!m || !Number.isSafeInteger(m.q) || !Number.isSafeInteger(m.r) || typeof m.id !== 'string' || (scientific && retired(m))) { return; }
      var key = m.q + ',' + m.r;
      if (!marks[key] && at[key]) { var live = Object.assign({}, m, { fog:false }); marks[key] = live; list.push(live); }
    });
    cached.forEach(function (m) {
      if (!m || m.won !== true) { return; }
      var current = marks[m.q + ',' + m.r];
      if (current && current.fog === true && current.id === m.id) { current.won = true; current.fog = false; }
    });
    var city = {}, own = list.filter(function (m) { return m.town && !m.capital; }), cap = list.filter(function (m) { return m.capital; });
    world.cells.list.forEach(function (c) { if (c[3] === 'water') { return; } var d0 = hexDist(c, [0, 0]), dc = hexDist(c, [CAPITAL.q, CAPITAL.r]);
      if (dc <= CAPITAL.R + 1) { if (dc <= SQUARE) { city[c[0] + ',' + c[1]] = 1; } else if (districts) { city[c[0] + ',' + c[1]] = near(c, cap).tone; } return; } // the Capital's square and districts
      if (d0 > TERR) { return; }
      if (d0 <= SQUARE) { city[c[0] + ',' + c[1]] = 1; return; }
      var best = null, bd = 99; own.forEach(function (m) { var d = hexDist(c, [m.q, m.r]); if (d < bd) { bd = d; best = m; } });
      if (best) { city[c[0] + ',' + c[1]] = best.tone; } });
    return { marks: marks, markList: list, city: city, capitalPreview: scientific, capitalPreviewCause: invalid ? 'legacy_save_unavailable' : conflict ? 'retired_placement_ambiguous' : '' };
  }
  // hall(g, x, y, step, sq, H, live): the town hall, a two-tier hexagonal tower with a dome and a lantern, drawn with the
  // building canon's ink outline and lit faces (map_chunks.js building): the dome is the canon's «dome» roof. (x, y) is
  // the centre of the node's cell top; step is one hex in pixels; sq the floor's vertical squash. Returns its box.
  // well(g, x, y, step, sq, H, live, gold, paper): the light that marks a real node (BEAUTY02, 2026-12-01): still rays from
  // the surface, a pool of light on the seabed around the hall, and its main entrance S, a lit causeway from the door
  // toward the viewer with a lantern pair at each step. Only a node's hall wears it (the NPC buildings stay grey and
  // dark); a node that is not LIVE keeps the shape, its lanterns out. Acho tokens only; no clock, no motion.
  function well(g, x, y, step, sq, H, live, gold, paper) {
    var a = live ? 1 : 0.45, c = function (rgb, k) { return H.css(rgb.concat(Math.round(255 * k * a))); }, i, gr;
    g.save();
    for (i = -2; i <= 2; i++) { // the rays: five slanted beams, widening as they fall
      var top = y - 7 * step, tx = x + i * step * 0.55 - step * 0.9, bx = x + i * step * 0.95;
      gr = g.createLinearGradient(0, top, 0, y); gr.addColorStop(0, c(paper, 0)); gr.addColorStop(0.75, c(paper, 0.14)); gr.addColorStop(1, c(paper, 0));
      g.fillStyle = gr; g.beginPath(); g.moveTo(tx - step * 0.12, top); g.lineTo(tx + step * 0.12, top); g.lineTo(bx + step * 0.42, y + step * sq); g.lineTo(bx - step * 0.42, y + step * sq); g.closePath(); g.fill();
    }
    g.save(); g.translate(x, y); g.scale(1, sq); // the pool: the seabed lit around the hall
    gr = g.createRadialGradient(0, 0, step * 0.4, 0, 0, step * 3.4); gr.addColorStop(0, c(paper, 0.42)); gr.addColorStop(0.55, c(paper, 0.18)); gr.addColorStop(1, c(paper, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, step * 3.4, 0, 7); g.fill(); g.restore();
    var y0 = y + step * sq * 0.55, L = step * 3.2; // S, the main entrance: a causeway that widens toward the viewer
    gr = g.createLinearGradient(0, y0, 0, y0 + L); gr.addColorStop(0, c(paper, 0.5)); gr.addColorStop(1, c(paper, 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - step * 0.24, y0); g.lineTo(x + step * 0.24, y0); g.lineTo(x + step * 0.5, y0 + L); g.lineTo(x - step * 0.5, y0 + L); g.closePath(); g.fill();
    for (i = 1; i <= 3; i++) { var ly = y0 + i * L / 4, lx = step * (0.3 + 0.06 * i), lr = step * 0.06;
      [-1, 1].forEach(function (sd) { g.fillStyle = live ? c(gold, 0.9) : c(paper, 0.5); g.beginPath(); g.arc(x + sd * lx, ly, lr, 0, 7); g.fill(); }); }
    g.restore();
  }
  function hall(g, x, y, step, sq, H, live, id) {
    var F = H.T.FRONT_DOOR, ink = H.css(H.rgbOf(H.T.NEUTRAL.ink)), paper = H.rgbOf(H.T.NEUTRAL.paper);
    var wall = H.mix(H.rgbOf(F.cyan), paper, 0.35), roof = H.mix(H.rgbOf(F['FIRMADO.base']), paper, 0.15), gold = H.rgbOf(F['PROPUESTA.base'] || H.T.NEUTRAL.paper);
    well(g, x, y, step, sq, H, live, gold, paper);
    g.save(); g.lineJoin = 'round'; g.strokeStyle = ink; g.lineWidth = Math.max(1, step * 0.035);
    function prism(cx, cy, rad, h, col) {
      var P = []; for (var i = 0; i < 6; i++) { var a = Math.PI / 6 + i * Math.PI / 3; P.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a) * sq]); }
      for (i = 0; i < 6; i++) { var A = P[i], E = P[(i + 1) % 6]; if ((A[1] + E[1]) / 2 < cy) { continue; }
        g.fillStyle = H.css(H.shade(col, A[0] + E[0] < 2 * cx ? 0.95 : 0.72)); g.beginPath(); g.moveTo(A[0], A[1] - h); g.lineTo(E[0], E[1] - h); g.lineTo(E[0], E[1]); g.lineTo(A[0], A[1]); g.closePath(); g.fill(); g.stroke(); }
      g.fillStyle = H.css(H.shade(col, 1.1)); g.beginPath(); P.forEach(function (p, j) { g[j ? 'lineTo' : 'moveTo'](p[0], p[1] - h); }); g.closePath(); g.fill(); g.stroke();
      return cy - h;
    }
    var r1 = step * 0.8, h1 = step * 1.0, r2 = step * 0.54, h2 = step * 0.7;
    var inkc = H.rgbOf(H.T.NEUTRAL.ink); g.fillStyle = H.css(inkc.concat(46)); g.beginPath(); g.ellipse(x + r1 * 0.12, y + r1 * sq * 0.35, r1 * 1.2, r1 * sq * 0.95, 0, 0, 7); g.fill(); // a soft shadow
    var t1 = prism(x, y, r1, h1, wall);
    g.fillStyle = ink; g.beginPath(); var dw = r1 * 0.22, dy = y + r1 * sq * 0.5; g.moveTo(x - dw, dy); g.lineTo(x - dw, dy - h1 * 0.45); g.arc(x, dy - h1 * 0.45, dw, Math.PI, 0); g.lineTo(x + dw, dy); g.closePath(); g.fill(); // the door
    g.fillStyle = H.css(paper); [-0.62, 0.62].forEach(function (s) { g.fillRect(x + s * r1 * 0.75 - r1 * 0.08, y + r1 * sq * 0.25 - h1 * 0.72, r1 * 0.16, h1 * 0.22); });
    var t2 = prism(x, t1, r2, h2, H.shade(wall, 1.04));
    g.fillStyle = live ? H.css(gold) : H.css(H.shade(paper, 0.55)); [-0.55, 0, 0.55].forEach(function (s) { g.fillRect(x + s * r2 * 0.9 - r2 * 0.09, t1 + r2 * sq * 0.6 - h2 * 0.75, r2 * 0.18, h2 * 0.4); });
    g.fillStyle = H.css(roof); g.beginPath(); g.moveTo(x - r2 * 0.95, t2); for (var i = 0; i <= 16; i++) { var a = Math.PI + Math.PI * i / 16; g.lineTo(x + r2 * 0.95 * Math.cos(a), t2 + r2 * 0.8 * Math.sin(a)); } g.closePath(); g.fill(); g.stroke(); // the dome
    var ly = t2 - r2 * 0.8, lr = step * 0.09;
    if (live) { var gl = g.createRadialGradient(x, ly - lr, 1, x, ly - lr, step * 0.6); gl.addColorStop(0, H.css(gold.concat(210))); gl.addColorStop(1, H.css(gold.concat(0))); g.fillStyle = gl; g.beginPath(); g.arc(x, ly - lr, step * 0.6, 0, 7); g.fill(); }
    g.fillStyle = live ? H.css(gold) : H.css(H.shade(paper, 0.55)); g.beginPath(); g.arc(x, ly - lr, lr, 0, 7); g.fill(); g.stroke(); // the lantern
    var fy = ly - 5.2 * lr; g.beginPath(); g.moveTo(x, ly - 2 * lr); g.lineTo(x, fy); g.stroke();
    g.fillStyle = H.css(H.rgbOf(F.cyan)); g.beginPath(); g.moveTo(x, fy); g.quadraticCurveTo(x + 2.2 * lr, fy + 0.4 * lr, x + 3.4 * lr, fy + 0.9 * lr); g.lineTo(x, fy + 1.8 * lr); g.closePath(); g.fill(); g.stroke(); // Hexelion's pennant
    g.restore();
    return { x0: x - r1, x1: x + r1, y0: fy, y1: y + r1 * sq };
  }
  // wall(g, P, H, step): the territory's edge in ink, like a town wall (2026-11-15). P(q, r) → the hex's screen centre. A hex
  // corner is the mean of the three hexes that meet there, so the edge between A and its outside neighbour B runs between
  // (A + B + C1) / 3 and (A + B + C2) / 3, C1 and C2 their common neighbours: true under any tilt and turn of the view.
  var D = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  function edges(R) {
    var out = []; for (var d = 0; d <= R; d++) { (d ? ring(d) : [[0, 0]]).forEach(function (c) { if (d < R) { return; }
      D.forEach(function (v, i) { var b = [c[0] + v[0], c[1] + v[1]]; if (hexDist(b, [0, 0]) <= R) { return; }
        var u = D[(i + 5) % 6], w = D[(i + 1) % 6]; out.push([c, b, [c[0] + u[0], c[1] + u[1]], [c[0] + w[0], c[1] + w[1]]]); }); }); }
    return out;
  }
  // soft(pts): each point of a closed outline moved to the mean of itself and its two neighbours on each side.
  function soft(pts) { var n = pts.length; return pts.map(function (p, i) { var x = 0, y = 0; for (var k = -2; k <= 2; k++) { var q = pts[(i + k + n) % n]; x += q[0]; y += q[1]; } return [x / 5, y / 5]; }); }
  var EDGES = null; // the territory's outline never changes: computed once
  function wall(g, P, H, step) {
    var ink = H.css(H.rgbOf(H.T.NEUTRAL.ink)), m = function (a, b, c) { return [(a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3]; };
    var S = root.AtlasMapSea && root.AtlasMapSea.now(), reef = S && S.reef; // underwater: a reef edge, glow under a fine line (map_sea.js)
    g.save(); g.strokeStyle = reef ? H.css(reef) : ink; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
    // Lanternsea v2: one soft reef line, not a sawtooth. The hex-edge points, in turn around the centre, eased over their neighbours.
    var o = P(0, 0), pts = [];
    (EDGES || (EDGES = edges(TERR))).forEach(function (e) { var A = P(e[0][0], e[0][1]), B = P(e[1][0], e[1][1]); pts.push(m(A, B, P(e[2][0], e[2][1])), m(A, B, P(e[3][0], e[3][1]))); });
    pts.sort(function (a, b) { return Math.atan2(a[1] - o.y, a[0] - o.x) - Math.atan2(b[1] - o.y, b[0] - o.x); });
    pts = soft(soft(pts)); var n = pts.length, mid = function (i) { var a = pts[i % n], b = pts[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    var s0 = mid(0); g.moveTo(s0[0], s0[1]); for (var i = 1; i <= n; i++) { var c = pts[i % n], d = mid(i); g.quadraticCurveTo(c[0], c[1], d[0], d[1]); } g.closePath();
    if (reef) { g.globalAlpha = 0.12; g.lineWidth = Math.max(4, step * 0.22); g.stroke(); g.globalAlpha = 0.35; g.lineWidth = Math.max(1, step * 0.035); } // Lanternsea: a faint edge, not a marquee else { g.lineWidth = Math.max(2, step * 0.09); }
    g.stroke(); g.restore();
  }
  var api = { CAPITAL: CAPITAL, PARCEL: PARCEL, DISTRICT: DISTRICT, centred: centred, cityPreview: cityPreview, capital: capital, edges: edges, wall: wall, soft: soft, TERR: TERR, RING: RING, SQUARE: SQUARE, TUTORIAL: TUTORIAL, ring: ring, slots: slots, plan: plan, hall: hall, hexDist: hexDist };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasTownPlan = api;
})(typeof window !== 'undefined' ? window : globalThis);
