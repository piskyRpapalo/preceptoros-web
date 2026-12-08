// Clerk Barnacle's door (LANTERNSEA-ARTE-R01, the Sovereign's commission coordinated by Dots, 2026-12-06). One object:
// the door of the Customs of Three Keys («Three keys, one door.», building_skins.js), the gate houses that the Barnacle
// family of guardians holds (silent_tide.js), and the sign beside it. Drawn in the Lanternsea manner (lanternsea.js):
// a pearl arch crusted with barnacles on the sponge dwelling's coral base, a dark leaf with three keyholes, a sign on
// a copper post. Three states, each one an existing state of the game, never a new one:
//   undiscovered · the house is still under the haze (map_fog_layer.js hidden(m)): the leaf is shut, the sign asks «?»;
//   locatable    · the house is the Quest's next note (silent_tide.js nextNote; Quest → Show me on the map lights it):
//                  a lantern hangs lit over the arch and the sign points its arrow;
//   met          · the guardian's challenge was met here in this visit (guardian_challenges.js keys()): the leaf
//                  stands open and the sign wears two stamps, because Clerk Barnacle stamps everything twice.
// The same state by sight (shape, not colour alone), in English text (the sheet's caption and the canvas' name), as
// data (data-door-state) and for the keyboard (the building sheet). Reduced motion: no lantern breath, nothing moves.
// It changes no rule and stores nothing. Drawn over the map on its own frames (visitor:draw) and in the house's sheet.
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;
  var C = { pearl: 'eef6f3', pearlD: 'c9d8d6', stone: '8fa7a8', door: '1b2f3a', ink: '0a1e2d', copper: 'c98f64', lamp: 'ffc46b', glass: '9fe6ea', seal: '5fc9a0', paper: 'f2f5f7' };
  var MEANING = {
    undiscovered: ['Undiscovered', 'The gate house is still under the haze. Walk closer and the door comes out of it.'],
    locatable: ['Locatable', 'This is the next note. Quest → Show me on the map points here, and a lantern hangs lit over the door.'],
    met: ['Challenge met', 'The guardian\'s challenge was met here in this visit. The door stands open, stamped twice.']
  };
  // Pure: stateOf({ sealed, next, hidden }) → 'met' | 'locatable' | 'undiscovered' | null (no sign: a house in plain sight
  // that is not the next note). Met first: a sealed house is never asked about again; the Quest's pointer comes before
  // the haze, because the Quest already knows where the house is.
  function stateOf(f) { return f.sealed ? 'met' : f.next ? 'locatable' : f.hidden ? 'undiscovered' : null; }
  // Pure: line(state, name) → the sentence every channel says (caption, canvas name), in English.
  function line(st, name) { var m = MEANING[st]; return m ? (name || 'Clerk Barnacle') + '’s door · ' + m[0] + ' · ' + m[1] : ''; }
  // Pure: keyOf(m) → the house key the challenges and the seals use.
  function keyOf(m) { return 'b:' + m.id + ':' + m.q + ',' + m.r; }

  function tone(h) { var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function h2(v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }
  function css(h, a, f) { var c = tone(h), m = f || 1; return '#' + h2(c[0] * m) + h2(c[1] * m) + h2(c[2] * m) + h2((a === undefined ? 1 : a) * 255); } // the house colours, written as lanternsea.js writes them
  function arch(g, x, b, w, h) { g.beginPath(); g.moveTo(x - w, b); g.lineTo(x - w, b - h + w); g.arc(x, b - h + w, w, Math.PI, 0); g.lineTo(x + w, b); g.closePath(); }

  // draw(g, x, b, K, st, o): the door standing on (x, b), K its scale (the dwelling's K); o = { t, still, alpha, lit }.
  function draw(g, x, b, K, st, o) {
    o = o || {}; var t = o.still ? 0 : (o.t || 0), L = o.lit || 1, w = 0.17 * K, h = 0.5 * K, lw = Math.max(1, 0.03 * K), i;
    g.save(); g.globalAlpha = o.alpha === undefined ? (st === 'undiscovered' ? 0.62 : 1) : o.alpha; g.lineJoin = 'round'; g.lineCap = 'round';
    // the doorstep and the arch: pearl stone, crusted with barnacles along the curve
    g.fillStyle = css(C.stone, 1, L); g.beginPath(); g.ellipse(x, b + 0.02 * K, w * 1.5, w * 0.42, 0, 0, TAU); g.fill();
    g.fillStyle = css(C.pearl, 1, L); g.strokeStyle = css(C.ink, 0.55); g.lineWidth = lw; arch(g, x, b, w * 1.32, h * 1.12); g.fill(); g.stroke();
    for (i = 0; i <= 6; i++) {
      var a = Math.PI + i * Math.PI / 6, rx = x + Math.cos(a) * w * 1.2, ry = b - h * 1.12 + w * 1.32 + Math.sin(a) * w * 1.2, r = (0.034 + 0.012 * (i % 2)) * K;
      g.fillStyle = css(C.pearlD, 1, L); g.beginPath(); g.arc(rx, ry, r, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = css(C.ink, 0.5); g.beginPath(); g.arc(rx, ry, r * 0.35, 0, TAU); g.fill();
    }
    // the opening; the leaf shut (undiscovered, locatable) or swung open on its hinge (met)
    g.fillStyle = css(C.ink, 0.92); arch(g, x, b, w, h); g.fill();
    if (st === 'met') {
      g.fillStyle = css(C.lamp, 0.5); arch(g, x, b, w * 0.86, h * 0.92); g.fill();                    // warm light inside
      g.fillStyle = css(C.door, 1, L * 1.25); g.strokeStyle = css(C.ink, 0.7); g.beginPath();          // the leaf, open toward us
      g.moveTo(x - w, b); g.lineTo(x - w * 1.75, b + 0.06 * K); g.lineTo(x - w * 1.75, b - h * 0.86); g.lineTo(x - w, b - h + w * 0.6); g.closePath(); g.fill(); g.stroke();
    } else {
      g.fillStyle = css(C.door, 1, L * 1.3); g.strokeStyle = css(C.ink, 0.6); arch(g, x, b, w * 0.9, h * 0.94); g.fill(); g.stroke();
      g.fillStyle = css(C.copper, 1, L);                                                                   // three keyholes: three keys, one door
      for (i = -1; i <= 1; i++) { var kx = x + i * w * 0.48, ky = b - h * 0.42; g.beginPath(); g.arc(kx, ky, 0.026 * K, 0, TAU); g.fill(); g.fillRect(kx - 0.01 * K, ky, 0.02 * K, 0.05 * K); }
    }
    // the lantern over the arch, lit when the Quest points here (it breathes slowly unless motion is reduced)
    if (st === 'locatable') {
      var ly = b - h * 1.12 - 0.07 * K, br = 0.85 + 0.15 * Math.sin(t / 700);
      var gr = g.createRadialGradient(x, ly, 0, x, ly, 0.34 * K * br); gr.addColorStop(0, css(C.lamp, 0.55)); gr.addColorStop(1, css(C.lamp, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(x, ly, 0.34 * K * br, 0, TAU); g.fill();
      g.strokeStyle = css(C.ink, 0.7); g.lineWidth = lw; g.beginPath(); g.moveTo(x, b - h * 1.12 + 0.01 * K); g.lineTo(x, ly - 0.03 * K); g.stroke();
      g.fillStyle = css(C.lamp); g.beginPath(); g.ellipse(x, ly + 0.02 * K, 0.045 * K, 0.06 * K, 0, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = css(C.copper); g.fillRect(x - 0.05 * K, ly - 0.05 * K, 0.1 * K, 0.025 * K);
    }
    // the sign: a round plaque on a copper post to the right of the door (none for a house that has nothing to say)
    if (!MEANING[st]) { g.restore(); return; }
    var sx = x + w * 2.5, sy = b - h * 0.78, sr = 0.13 * K;
    g.strokeStyle = css(C.copper, 1, L); g.lineWidth = Math.max(1.5, 0.04 * K); g.beginPath(); g.moveTo(sx, b + 0.03 * K); g.lineTo(sx, sy + sr); g.stroke();
    g.fillStyle = st === 'met' ? css(C.paper) : css(C.pearl, 1, L); g.strokeStyle = css(C.ink, 0.75); g.lineWidth = lw;
    g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill(); g.stroke();
    g.strokeStyle = css(C.ink); g.fillStyle = css(C.ink); g.lineWidth = Math.max(1.2, 0.034 * K);
    if (st === 'undiscovered') {                                                                         // «?»
      g.beginPath(); g.arc(sx, sy - sr * 0.22, sr * 0.36, Math.PI * 1.1, Math.PI * 2.35); g.lineTo(sx, sy + sr * 0.22); g.stroke();
      g.beginPath(); g.arc(sx, sy + sr * 0.52, sr * 0.09, 0, TAU); g.fill();
    } else if (st === 'locatable') {                                                                     // an arrow toward the door
      g.beginPath(); g.moveTo(sx + sr * 0.5, sy); g.lineTo(sx - sr * 0.45, sy); g.moveTo(sx - sr * 0.1, sy - sr * 0.36); g.lineTo(sx - sr * 0.5, sy); g.lineTo(sx - sr * 0.1, sy + sr * 0.36); g.stroke();
    } else if (st === 'met') {                                                                           // two stamps, a tick in each
      [[-0.32, -0.12], [0.3, 0.16]].forEach(function (d, j) {
        var cx = sx + d[0] * sr, cy = sy + d[1] * sr, rr = sr * 0.42;
        g.strokeStyle = css(C.seal, 1, j ? 0.8 : 1); g.lineWidth = Math.max(1, 0.026 * K); g.beginPath(); g.arc(cx, cy, rr, 0, TAU); g.stroke();
        g.beginPath(); g.moveTo(cx - rr * 0.45, cy); g.lineTo(cx - rr * 0.1, cy + rr * 0.35); g.lineTo(cx + rr * 0.5, cy - rr * 0.35); g.stroke();
      });
    }
    g.restore();
  }

  var api = { C: C, MEANING: MEANING, stateOf: stateOf, line: line, keyOf: keyOf, draw: draw };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasBarnacleDoor = api;
  var doc = root.document; if (!doc) { return; }
  var RM = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function still() { return !!(RM && RM.matches); }

  // The live facts of one gate house, read from the modules that own them; never written here.
  var memo = { at: '', next: null, world: null };
  function facts(m, V) {
    var GC = root.AtlasGuardianChallenges, F = root.AtlasMapFog, T = root.AtlasSilentTide, ow = root.AtlasOpenworldView && root.AtlasOpenworldView();
    var keys = GC && GC.keys ? GC.keys() : [], w = ow && ow.controls && ow.controls.walker && ow.controls.walker(), at = (T && T.nextNote && w ? w.q + ',' + w.r : '-') + '|' + V.world.markList.length + '|' + keys.join(';'); // read again when any input changes
    if (memo.at !== at || memo.world !== V.world) { memo.at = at; memo.world = V.world; var nx = T && T.nextNote && w ? T.nextNote(V.world.markList, w, keys) : null; memo.next = nx ? keyOf(nx.mark) : null; } // a rebuilt world keeps its length: compare by key, not by object
    return { sealed: keys.indexOf(keyOf(m)) >= 0, next: memo.next === keyOf(m), hidden: !!(F && F.hidden && F.hidden(m)) };
  }
  function gates(V) { return (V.world.markList || []).filter(function (m) { return m.fog && m.id === 'customs'; }); }

  // On the map: exactly over the door every building already has (land_art.js door(): the middle of the cell's front
  // edge, half way in, 2k above the top; 6.4k wide and 8k tall), drawn a little larger so it covers that door, on the
  // map's own frames: the chunks are baked, the door's state is not. A house with no state keeps the land_art door.
  var NB = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  function spot(V, m) {
    var k = V.G.k, cell = V.world.cells.at[m.q + ',' + m.r], h0 = V.P(m.q, m.r), p = V.turn(h0.x, h0.y), best = -1, mx = 0;
    var x = V.G.cx + p.x * k, top = V.G.cy + p.y * k - (cell ? V.height(cell) * V.HSTEP : 0) * k;
    var ring = NB.map(function (d, i) { var e = NB[(i + 1) % 6], c = V.P(d[0] + e[0], d[1] + e[1]), r = V.turn(c.x, c.y); return [r.x / 3 * k * 0.5, r.y / 3 * k * 0.5]; });
    for (var i = 0; i < 6; i++) { var e2 = ring[(i + 1) % 6], my = (ring[i][1] + e2[1]) / 2; if (my > best) { best = my; mx = (ring[i][0] + e2[0]) / 2; } }
    return { x: x + mx, b: top - 2 * k + best, K: 16.5 * k };
  }
  function onDraw() {
    var MP = root.AtlasMapPainter, V = MP && MP.view && MP.view(), sf = doc.getElementById('surface'); if (!V || !sf || !V.world.markList) { return; }
    if (V.G.k * 48 <= 12) { return; } // land_art draws no door at this zoom: neither do we
    if (!root.AtlasSilentTide) { return; } // no Quest yet, no door state: land_art's door stays until the tide lands (never a guess)
    var g = sf.getContext('2d'), states = [], now = Date.now(), quiet = still();
    gates(V).forEach(function (m) {
      var st = stateOf(facts(m, V)); states.push(m.q + ',' + m.r + ':' + (st || 'none')); if (!st) { return; }
      var d = spot(V, m); draw(g, d.x, d.b, d.K, st, { t: now, still: quiet });
    });
    var s = states.join(' '); if (sf.dataset.doors !== s) { sf.dataset.doors = s; } // machine view: every gate house and its door's state
  }

  // In the house's sheet: the door drawn large with its caption, for the keyboard and the reader (building_sheet.js
  // builds the sheet; this adds one figure under the guardian's line, and takes it away for any other house).
  var fig = null;
  function sheet() {
    var old = doc.getElementById('bs-door'); if (old) { old.remove(); } fig = null;
    var sf = doc.getElementById('surface'), key = sf && sf.dataset.sel, MP = root.AtlasMapPainter, V = MP && MP.view && MP.view();
    var mk = V && key && V.world.marks && V.world.marks[key], host = doc.getElementById('bs-guardian') || doc.getElementById('bs-goal');
    if (!mk || !mk.fog || mk.id !== 'customs' || !host) { return; }
    var st = stateOf(facts(mk, V)), T = root.AtlasSilentTide, who = T && T.guardian ? T.guardian(mk.id, keyOf(mk)) : null;
    fig = doc.createElement('figure'); fig.id = 'bs-door'; fig.dataset.doorState = st || 'none'; fig.style.margin = '8px 0';
    var c = doc.createElement('canvas'), cap = doc.createElement('figcaption'), text = st ? line(st, who && who.name) : (who ? who.name + '’s door · in plain sight, not the next note' : 'The door · in plain sight');
    c.width = 336; c.height = 200; c.style.cssText = 'display:block;width:100%;max-width:336px;height:auto;margin:0 auto'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', text); cap.textContent = text;
    fig.append(c, cap); host.parentNode.insertBefore(fig, host.nextSibling);
    var g = c.getContext('2d'); g.clearRect(0, 0, 336, 200);
    g.fillStyle = css(C.glass, 0.16); g.beginPath(); g.ellipse(150, 178, 132, 22, 0, 0, TAU); g.fill();          // the coral base
    draw(g, 132, 176, 300, st || 'none', { t: Date.now(), still: true });
  }
  function mount() {
    var sf = doc.getElementById('surface'); if (!sf) { return false; }
    sf.addEventListener('visitor:draw', onDraw);
    var ow = root.AtlasOpenworldView && root.AtlasOpenworldView(), redraw = function () { if (ow && ow.redraw) { ow.redraw(); } };
    redraw(); // loaded after the first frames: draw once now, and again when the Quest's next note can be read
    // the Quest's next note needs silent_tide.js: whenever it lands (before or after its tag exists; the second wave
    // can bring it in any order), draw again
    if (!root.AtlasSilentTide) { doc.addEventListener('load', function (e) { if (e.target && /silent_tide\.js$/.test(e.target.src || '')) { memo.at = ''; redraw(); } }, true); }
    if (root.MutationObserver) { new root.MutationObserver(function () { root.setTimeout(sheet, 0); }).observe(sf, { attributes: true, attributeFilter: ['data-sel'] }); }
    return true;
  }
  if (!mount() && root.MutationObserver) { var mo = new root.MutationObserver(function () { if (mount()) { mo.disconnect(); } }); mo.observe(doc.documentElement, { childList: true, subtree: true }); }
})(typeof window !== 'undefined' ? window : globalThis);
