// Hashed area chunks plus the public Capital; never request a visitor position.
(function (root) {
  'use strict';
  var C = root.AtlasMapCarta || (typeof require === 'function' ? require('./map_chart.js') : null);

  function hexOf(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function sha256(buf) {
    var R = root.AtlasChunkRouter;
    if (R && R.sha256) { return R.sha256(buf); }
    var sub = root.crypto && root.crypto.subtle;
    return sub ? sub.digest('SHA-256', buf).then(hexOf) : Promise.resolve(null);
  }
  function text(buf) { return new root.TextDecoder().decode(buf); }

  // load(cell, { fetch, base }) → { key, chunks: { key: chunk }, missing: [{ key, cause }], requests: [url], say }
  function load(cell, opts) {
    var get = (opts && opts.fetch) || root.fetch.bind(root), base = (opts && opts.base) || '/map/';
    var requests = [], out = { key: null, chunks: {}, missing: [], requests: requests, say: '' };
    function ask(url) { requests.push(url); return get(url).then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.arrayBuffer(); }); }
    return ask(base + 'chart.json').then(function (buf) {
      var carta = JSON.parse(text(buf)), bad = C.checkCarta(carta);
      if (bad) { throw new Error(bad); }
      var R = carta.radius, here = C.chunkOf(cell[0], cell[1], R), index = {};
      out.key = C.key(here);
      carta.chunks.forEach(function (c) { index[c.id] = c; });
      var want = C.neighbourhood(here, R).map(C.key); (carta.public || []).forEach(function (k) { if (want.indexOf(k) < 0) { want.push(k); } }); out.n = want.length;
      return Promise.all(want.map(function (k) {
        var entry = index[k];
        if (!entry) { out.missing.push({ key: k, cause: 'cache_chunk_missing: not baked yet' }); return null; }
        return ask(base + 'chunks/' + k + '.' + entry.sha256.slice(0, 8) + '.json').then(function (b) {
          return sha256(b).then(function (hex) {
            if (hex !== entry.sha256) { out.missing.push({ key: k, cause: 'chunk_hash_mismatch' }); return; }
            var chunk = JSON.parse(text(b)), why = C.checkChunk(chunk, R);
            if (why) { out.missing.push({ key: k, cause: why }); return; }
            out.chunks[k] = chunk;
          });
        }, function (e) { out.missing.push({ key: k, cause: 'cache_chunk_missing: ' + e.message }); });
      }));
    }).then(function () {
      var n = Object.keys(out.chunks).length;
      // Terminal familia (TF-1): say is the visitor's sentence; detail keeps chunk keys and causes for Technical details.
      out.detail = 'Map chunks: ' + n + ' of ' + out.n + ' around area ' + out.key + (out.missing.length ? ' · NO_DATA ' + out.missing.map(function (m) { return m.key + ' (' + m.cause + ')'; }).join(', ') : '');
      out.say = n === out.n ? 'Map loaded' : n ? 'Part of the map is still missing' : 'The map has not loaded';
      return out;
    }, function (e) {
      out.detail = 'Map chunks: NO_DATA · ' + e.message; out.say = 'The map has not loaded'; return out;
    });
  }


  // Landmarks (town_plan.js): the Capital's nine buildings and the NPC-held grey ones. Kinds: eight town ones + the tower.
  var KINDS = [['hostel', 'cone', 'PROPUESTA.base'], ['coliseum', 'arch', 'LIVE.base'], ['choir', 'dome', 'FIRMADO.base'],
    ['workshop', 'chimney', 'PROPUESTA.base'], ['tower', 'spire', 'cyan'], ['agora', 'dome', 'LIVE.base'], ['customs', 'flag', 'FIRMADO.base'],
    [null], ['visitor-house', 'cone', 'cyan'], ['doctor', 'flag', 'LIVE.base']]; // [null]: a retired slot
  function mixHash(q, r) { var h = (q * 73856093) ^ (r * 19349663) ^ 20261108; h = (h ^ (h >>> 13)) * 1274126177; return (h ^ (h >>> 16)) >>> 0; }
  function hexDist(a, b) { var dq = a[0] - b[0], dr = a[1] - b[1]; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; }
  var CITY = null, TP = root.AtlasTownPlan || (typeof require === 'function' ? require('./town_plan.js') : null);
  function landmarks(world) {
    TP = TP || root.AtlasTownPlan; if (!TP) { world.markList = []; return {}; } // the plan loads first (index.html)
    var preview = world.singleNexo !== true && TP.cityPreview(root.location) && root.AtlasCapitalCity?.installed === true;
    if (world.marks && (!preview || world.capitalPreviewChecked)) { return world.marks; }
    var built = [], unavailable = false;
    try { built = JSON.parse(root.localStorage.getItem('preceptoros.built') ?? '[]'); } catch (e) { unavailable = true; }
    var p = TP.plan(world, KINDS, mixHash, built, preview ? { preview:true, cached:world.markList, storageUnavailable:unavailable } : null);
    world.marks = p.marks; world.markList = p.markList; world.city = CITY = p.city;
    if (preview) { world.capitalPreviewChecked = true; world.capitalPreview = p.capitalPreview; world.capitalPreviewCause = p.capitalPreviewCause; }
    if (world.singleNexo === true) { world.nexo = p.nexo; world.tutorialMissing = p.tutorialMissing; }
    return p.marks;
  }
  // oval(g, …): an ellipse arc as a polygon (any 2D context, even the test double).
  function oval(g, x, y, rx, ry, a0, a1) { for (var i = 0; i <= 16; i++) { var a = a0 + (a1 - a0) * i / 16; g.lineTo(x + rx * Math.cos(a), y + ry * Math.sin(a)); } }
  // building(g, m, x, top, o): a prism on the cell, ink-outlined, roof by kind; won = a visitor's white «html» page.
  function building(g, m, x, top, o, H) {
    var C = root.AtlasOwCalm; if (C && C.locked && C.locked(m)) { C.plot(g, x, top, o, H); return; } // ow_calm.js: a foundation until opened
    var LS = root.AtlasLanternsea; if (m.fog && LS && LS.dwelling(g, m, x, top, o)) { return; } // an NPC dwelling (lanternsea.js)
    var k = o.k, F = H.T.FRONT_DOOR, ink = H.css(H.rgbOf(H.T.NEUTRAL.ink)), base = H.mix(H.rgbOf(F[m.tone]), H.rgbOf(H.T.NEUTRAL.paper), 0.18);
    if (m.fog) { var l = Math.round(base[0] * 0.3 + base[1] * 0.59 + base[2] * 0.11); base = [l, l, l]; } // an NPC's building is grey
    var html = m.won && !m.fog; if (html) { base = H.rgbOf(H.T.NEUTRAL.paper); }
    var ring = o.corner.map(function (q) { return [q[0] * 0.5, q[1] * 0.5]; }), hb = (m.roof === 'spire' ? 26 : 16) * k, y0 = top - 2 * k;
    if (k * 48 <= 12) { g.fillStyle = H.css(base); g.beginPath(); g.arc(x, y0 - 3 * k, Math.max(1.5, 5 * k), 0, 7); g.fill(); return; }
    g.lineWidth = Math.max(0.8, 1.6 * k); g.strokeStyle = ink;
    for (var i = 0; i < 6; i++) {
      var a = ring[i], e = ring[(i + 1) % 6];
      if ((a[1] + e[1]) / 2 <= 0) { continue; }
      g.fillStyle = H.css(H.shade(base, (a[0] + e[0] < 0 ? 0.92 : html ? 0.86 : 0.66) * o.lit));
      g.beginPath(); g.moveTo(x + a[0], y0 + a[1] - hb); g.lineTo(x + e[0], y0 + e[1] - hb); g.lineTo(x + e[0], y0 + e[1]); g.lineTo(x + a[0], y0 + a[1]); g.closePath(); g.fill(); g.stroke();
    }
    g.fillStyle = H.css(H.shade(base, 1.08 * o.lit)); g.beginPath();
    ring.forEach(function (q, j) { if (j) { g.lineTo(x + q[0], y0 + q[1] - hb); } else { g.moveTo(x + q[0], y0 + q[1] - hb); } }); g.lineTo(x + ring[0][0], y0 + ring[0][1] - hb); g.fill(); g.stroke();
    var w = Math.abs(ring[0][0]) + Math.abs(ring[3][0]) || 10 * k, rt = y0 - hb, accent = H.css(H.shade(H.mix(base, H.rgbOf(H.T.NEUTRAL.paper), 0.4), o.lit));
    g.fillStyle = accent; g.beginPath();
    if (m.roof === 'cone') { g.moveTo(x - w * 0.42, rt); g.lineTo(x, rt - 14 * k); g.lineTo(x + w * 0.42, rt); g.closePath(); }
    else if (m.roof === 'dome') { oval(g, x, rt, w * 0.36, 11 * k, Math.PI, 2 * Math.PI); g.closePath(); }
    else if (m.roof === 'spire') { g.moveTo(x - w * 0.18, rt); g.lineTo(x, rt - 22 * k); g.lineTo(x + w * 0.18, rt); g.closePath(); }
    else if (m.roof === 'chimney') { g.rect(x + w * 0.08, rt - 12 * k, w * 0.16, 12 * k); }
    else if (m.roof === 'arch') { oval(g, x, rt, w * 0.34, 5 * k, 0, 2 * Math.PI); g.fill(); g.stroke(); g.fillStyle = H.css(H.shade(base, 0.5 * o.lit)); g.beginPath(); oval(g, x, rt, w * 0.2, 2.6 * k, 0, 2 * Math.PI); }
    else { g.moveTo(x, rt); g.lineTo(x, rt - 16 * k); g.lineTo(x + 10 * k, rt - 12 * k); g.lineTo(x, rt - 8 * k); }
    g.fill(); g.stroke();
    if (m.roof === 'spire') { g.fillStyle = H.css(H.rgbOf(F.cyan)); g.beginPath(); g.arc(x, rt - 24 * k, 2.6 * k, 0, 7); g.fill(); g.stroke(); }
    if (html && k > 0.4) { var sh = Math.max(8, 11 * k), sy = y0 - hb * 0.55; g.fillStyle = ink; g.font = '900 ' + Math.round(sh) + 'px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('</>', x, sy); }
  }


  function shadow(g, c, x, top, o, H, hh) {
    var tone = 0, LA = root.AtlasLandArt; // one floor, one colour (Sovereign 2026-11-24): no district tones; land_art keeps the stones' grain
    if (LA) { LA.cell(g, c, x, top, o, H, null); }
    if (tone) { // stone at the cabin; elsewhere the building's colour (2026-11-14)
      var tones = o.cityTones || (o.cityTones = {}), F = H.T.FRONT_DOOR, rgb = tone === 1 ? H.rgbOf(F['PROPUESTA.base']) : H.rgbOf(F[tone]);
      var cb = { base: tones[tone] || (tones[tone] = H.mix(H.rgbOf(H.T.NEUTRAL.paper), rgb, tone === 1 ? 0.22 : 0.5)) };
      g.beginPath(); o.corner.forEach(function (q, j) { g[j ? 'lineTo' : 'moveTo'](x + q[0], top + q[1]); }); g.closePath();
      g.fillStyle = H.css(H.shade(cb.base, (0.9 + 0.1 * H.LIGHT[2]) * o.lit)); g.fill(); g.strokeStyle = H.css(H.shade(cb.base, (LA ? 0.84 : 0.62) * o.lit)); g.stroke();
      if (LA) { LA.cell(g, c, x, top, o, H, CITY); }
      o = { B: [cb, cb, cb, cb], corner: o.corner, at: o.at, lit: o.lit };
    }
    var b = o.B[c[3] === 'water' ? 0 : Math.max(1, Math.min(3, c[2]))], corner = o.corner;
    // Cast shadow: a higher sunward neighbour darkens a band along the shared edge (corner[i-1]→corner[i]), floor ink.
    for (var s = 0; s < 6; s++) {
      var d = H.NB[s], nb = o.at[(c[0] + d[0]) + ',' + (c[1] + d[1])], p0 = corner[(s + 5) % 6], p1 = corner[s];
      if (!nb || H.height(nb) <= hh) { continue; }
      if ((p0[0] + p1[0]) * H.LIGHT[0] + (p0[1] + p1[1]) * H.LIGHT[1] <= 0) { continue; }
      var f = Math.min(0.85, 0.3 * (H.height(nb) - hh));
      g.globalAlpha = 0.32; g.fillStyle = H.css(H.shade(b.base, 0.3 * o.lit));
      g.beginPath(); g.moveTo(x + p0[0], top + p0[1]); g.lineTo(x + p1[0], top + p1[1]);
      g.lineTo(x + p1[0] * (1 - f), top + p1[1] * (1 - f)); g.lineTo(x + p0[0] * (1 - f), top + p0[1] * (1 - f)); g.closePath(); g.fill();
      g.globalAlpha = 1;
    }
  }
  // pattern(): the floor's marks (waves, dots, hatch, cross), drawn for map_painter.js.
  function pattern(g, kind, x, y, k, base, lit, wt, c, H) {
    if (CITY && CITY[c[0] + ',' + c[1]]) { return; } // city paving: no band texture
    g.save(); g.strokeStyle = g.fillStyle = H.css(H.shade(base, kind === 'water' ? 1.7 * lit : 0.6 * lit)); g.lineWidth = Math.max(0.6, k * 0.8);
    var s = 7 * k;
    if (kind === 'water') {
      var o = ((c[0] * 7 + c[1] * 5) % 6 - 3) * k + (wt % 24) / 24 * 4 * k;
      g.beginPath(); g.moveTo(x - s + o, y); g.quadraticCurveTo(x - s / 2 + o, y - s / 3, x + o, y); g.stroke();
      g.beginPath(); g.moveTo(x + o / 2, y + s / 2); g.quadraticCurveTo(x + s / 2 + o / 2, y + s / 6, x + s + o / 2, y + s / 2); g.stroke();
    } else if (kind === 'dots') {
      [[-0.5, -0.1], [0.4, 0.15], [-0.05, 0.35]].forEach(function (d) { g.beginPath(); g.arc(x + d[0] * s * 1.6, y + d[1] * s, Math.max(0.6, k * 0.9), 0, 6.283); g.fill(); });
    } else if (kind === 'hatch') {
      for (var i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * s - s / 3, y + s / 3); g.lineTo(x + i * s + s / 3, y - s / 3); g.stroke(); }
    } else {
      g.beginPath(); g.moveTo(x - s / 2, y - s / 3); g.lineTo(x + s / 2, y + s / 3); g.moveTo(x + s / 2, y - s / 3); g.lineTo(x - s / 2, y + s / 3); g.stroke();
    }
    g.restore();
  }

  // markAt(world, G, px, py, V): the building whose roof is nearest a tap (canvas pixels), or null beyond reach.
  // V = { P, turn, HSTEP, height } from the painter, so the hit test uses the very placement the floor was drawn with.
  function markAt(world, G, px, py, V) {
    var k = G.k, best = null, bd = 20 + 30 * k;
    landmarks(world); world.markList.forEach(function (m) {
      var h0 = V.P(m.q, m.r), p = V.turn(h0.x, h0.y), x = G.cx + p.x * k;
      var y = G.cy + p.y * k - (V.height(world.cells.at[m.q + ',' + m.r]) * V.HSTEP + 12) * k, d = Math.sqrt((px - x) * (px - x) + (py - y) * (py - y));
      if (d < bd) { bd = d; best = m; }
    });
    return best;
  }

  // dirOf(dx, dy, deg, squash, tilt): a screen gesture → one of the six hex steps: the neighbour whose ground direction is
  // nearest the push, through the exact inverse camera (hex_projection.js), tilt included (BEAUTY03).
  var HP = root.HexProjection || (typeof require === 'function' ? require('./hex_projection.js') : null);
  function dirOf(dx, dy, deg, squash, tilt) { return HP.dirOf(dx, dy, deg, squash, tilt); }

  // The crab's body and glide: crab_body.js (without it, no crab: NO_DATA).
  // names(): buildings within REACH hexes of the crab carry a small Acho name pill; the map reads as it is walked.
  var REACH = 6, NAMES = { hostel: 'Hostel', coliseum: 'Coliseum', choir: 'Choir', workshop: 'Workshop', tower: 'Model tower',
    agora: 'Agora', customs: 'Customs', 'visitor-house': 'Visitor house', doctor: 'Doctor' };
  function names(g, V, w, dpr, cx, cy) {
    if (!V.world.markList) { landmarks(V.world); }
    var k = V.G.k, ink = V.H.css(V.H.rgbOf(V.H.T.NEUTRAL.ink)), paper = V.H.css(V.H.rgbOf(V.H.T.NEUTRAL.paper)), fs = Math.round(11 * dpr);
    g.save(); g.font = '700 ' + fs + 'px ui-rounded, "SF Pro Rounded", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    V.world.markList.forEach(function (m) {
      var dd = hexDist([m.q, m.r], [w.q, w.r]); if (dd > REACH || m.fog || (dd <= 2 && root.AtlasMapAura)) { return; }
      var C = root.AtlasOwCalm; if (C && !C.named(m.id, dd, C.now())) { return; } // ow_calm.js: the rest named as you walk near // near: map_aura's tap label
      var cell = V.world.cells.at[m.q + ',' + m.r], h0 = V.P(m.q, m.r), p = V.turn(h0.x, h0.y);
      var x = V.G.cx + p.x * k, y = V.G.cy + p.y * k - ((cell ? V.height(cell) * V.HSTEP : 0) + (m.roof === 'spire' ? 58 : 44)) * k;
      var C2 = root.AtlasOwCalm, st = C2 && C2.stateOf ? C2.stateOf(m) : 'available', t = (m.name || NAMES[m.id] || m.id) + (st === 'available' ? '' : ' · ' + st), tw = g.measureText(t).width + 12 * dpr, th = fs + 6 * dpr;
      // A label over the crab moves under its building.
      if (Math.abs(x - cx) < tw / 2 + 24 * k && Math.abs(y - cy) < th / 2 + 26 * k) { y += ((m.roof === 'spire' ? 58 : 44) + 22) * k; }
      g.fillStyle = paper; g.strokeStyle = ink; g.lineWidth = Math.max(1, 1.6 * dpr);
      g.beginPath(); g.moveTo(x - tw / 2 + th / 2, y - th / 2); g.lineTo(x + tw / 2 - th / 2, y - th / 2); g.arc(x + tw / 2 - th / 2, y, th / 2, -Math.PI / 2, Math.PI / 2);
      g.lineTo(x - tw / 2 + th / 2, y + th / 2); g.arc(x - tw / 2 + th / 2, y, th / 2, Math.PI / 2, Math.PI * 1.5); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = ink; g.fillText(t, x, y + 0.5 * dpr);
    });
    g.restore();
  }
  // The visitor layer: the crab on every visitor:draw (dataset.youx/youy for taps); the camera follows unless dataset.look.
  function youLayer(doc) {
    var s = doc.getElementById('surface');
    if (!s) { return; }
    s.addEventListener('visitor:draw', function () {
      var ow = root.AtlasOpenworldView && root.AtlasOpenworldView(), MP = root.AtlasMapPainter, V = MP && MP.view && MP.view();
      var C = ow && !ow.colony && V && ow.controls, w = C && C.walker && C.walker();
      if (C && !w && C.start) { C.start(true); w = C.walker(); }
      if (!w) { return; }
      var k = V.G.k, B = root.AtlasCrabBody, at = function (key) { var c = V.world.cells.at[key], q = key.split(','), h0 = V.P(+q[0], +q[1]), p = V.turn(h0.x, h0.y);
        return { x: V.G.cx + p.x * k, y: V.G.cy + p.y * k - (c ? V.height(c) * V.HSTEP : 0) * k }; };
      var key = w.q + ',' + w.r, still = ow.reduced === true, T = B && B.track(key, !!(V.world.marks && V.world.marks[key]), still), e = T && T.from ? B.ease(T.p) : 1;
      var a = at(key), f = T && T.from ? at(T.from) : a, x = f.x + (a.x - f.x) * e, y = f.y + (a.y - f.y) * e; // the glide is projection only
      s.dataset.youx = String(Math.round(x)); s.dataset.youy = String(Math.round(y));
      var g = s.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
      if (root.AtlasMapFog) { root.AtlasMapFog.draw(g, V, s, w, oval); } // fog and NPCs (map_fog_layer.js)
      if (root.AtlasNodeBeacon) { root.AtlasNodeBeacon.draw(g, V, s); } // live nodes and their chat (node_beacon.js)
      if (root.AtlasMapAura) { root.AtlasMapAura.draw(g, V, s, still, oval, ow); } // the selected building's aura (map_aura.js)
      names(g, V, w, s.width / ((root.AtlasSurfaceCss && root.AtlasSurfaceCss.w) || s.getBoundingClientRect().width || s.width), x, y); // cached CSS width (openworld_page.js): no forced layout per frame
      var LS = root.AtlasLanternsea; if (LS && B && !s.dataset.duel) { LS.under(g, x, y, Math.max(k, 0.5)); }
      if (B && !s.dataset.duel) { B.draw(g, x, y, Math.max(k, 0.5), B.pose(T.steps, still ? 1 : T.p, still ? 1 : T.gp), V.H, B.beat(ow.signal || null, Date.now()), oval); if (LS) { LS.rim(g, x, y, Math.max(k, 0.5)); } if (T.busy) { B.loop(ow.redraw); } }
      var W = s.width, Hh = s.height;
      if (!s.dataset.look && !s.dataset.field && (x < W * 0.25 || x > W * 0.75 || y < Hh * 0.3 || y > Hh * 0.7)) {
        s.dataset.panx = String(Math.round((Number(s.dataset.panx) || 0) + W / 2 - x));
        s.dataset.pany = String(Math.round((Number(s.dataset.pany) || 0) + Hh / 2 - y));
        if (ow.redraw && root.requestAnimationFrame) { root.requestAnimationFrame(function () { ow.redraw(); }); }
      }
    });
  }
  // A tap on a village building opens its card (building_sheet.js open); a tap elsewhere goes on to the map.
  function listen(doc) {
    var s = doc.getElementById('surface');
    if (!s) { return; }
    s.addEventListener('click', function (e) {
      if (s.mapZoom && s.mapZoom.isGestureClick()) { return; } // a pinch or twist is not a tap (map_zoom guard)
      var MP = root.AtlasMapPainter, BS = root.AtlasBuildingSheet, r = s.getBoundingClientRect();
      var mk = MP && MP.markAt && r.width ? MP.markAt((e.clientX - r.left) * (s.width / r.width), (e.clientY - r.top) * (s.height / r.height)) : null;
      if (mk && mk.fog && root.AtlasMapFog && root.AtlasMapFog.hidden(mk)) { e.stopImmediatePropagation(); root.AtlasMapFog.tell(mk); return; }
      var C = root.AtlasOwCalm; if (C && C.locked && C.locked(mk)) { e.stopImmediatePropagation(); C.tell(mk, NAMES[mk.id]); return; }
      if (mk && BS && BS.open && BS.open(mk.id)) { e.stopImmediatePropagation(); if (root.AtlasMapAura) { root.AtlasMapAura.select(doc, s, mk.q + ',' + mk.r); } }
    }, true);
  }
  if (root.document && root.document.getElementById) {
    if (root.document.readyState === 'loading') { root.document.addEventListener('DOMContentLoaded', function () { listen(root.document); youLayer(root.document); }); } else { listen(root.document); youLayer(root.document); }
  }

  var api = { load: load, pattern: pattern, markAt: markAt, dirOf: dirOf, landmarks: landmarks, building: building, shadow: shadow, KINDS: KINDS };
  root.AtlasMapChunks = api;
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this);
