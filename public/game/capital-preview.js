// Claude Art Direction v2, static Capital art only. Each block paints independently.
// Axial world, service controls and save migration remain owned by the existing callers.
(function (root) {
  'use strict';
  if (root.AtlasCapitalCity && root.document) { return; }
  var blockA = (function () {
    // Art Direction v2 source: SHA256 7bfb8170eac61c1669a0fd1673dddc3836c540295fbd19585955ec64cf6d812f.
    // Pure draw block peeled from original lines 405–408, 437–449, 477–482; no labels, effects or lifecycle.
    const TAU=Math.PI*2;
    var PEARL = [226, 236, 234], PEARL_D = [190, 208, 210], EDGE = 'rgba(10,30,45,0.32)';
      function css(c, a) { var r = Math.max(0, Math.min(255, c[0])) | 0, g = Math.max(0, Math.min(255, c[1])) | 0, b = Math.max(0, Math.min(255, c[2])) | 0; return a === undefined ? 'rgb(' + r + ',' + g + ',' + b + ')' : 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }
      function shade(c, f) { return css([c[0] * f, c[1] * f, c[2] * f]); }
    function draw(g, {x,y,scale,tilt,angle}) {
      if (![x,y,scale,tilt,angle].every(Number.isFinite) || scale<=0 || tilt<=0) return null;
      var VT=tilt, VR=angle;
      function shadowE(g, x, y, rx) { var gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, 'rgba(3,12,22,0.42)'); gr.addColorStop(1, 'rgba(3,12,22,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, rx * VT * 0.85, 0, 0, TAU); g.fill(); }
      function hexPts(x, y, rad) { var P = []; for (var i = 0; i < 6; i++) { var a = VR + i * Math.PI / 3; P.push([x + rad * Math.cos(a), y + rad * Math.sin(a) * VT]); } return P; }
      function prism(g, x, y, rad, h, col, topCol) {
        var P = hexPts(x, y, rad), i;
        g.lineJoin = 'round'; g.lineWidth = 1; g.strokeStyle = EDGE;
        for (i = 0; i < 6; i++) {
          var j = (i + 1) % 6, m = VR + (i + 0.5) * Math.PI / 3; if (Math.sin(m) <= 0.01) { continue; }
          var f = 0.66 + 0.36 * Math.max(0, Math.cos(m - 2.3));
          g.fillStyle = shade(col, f); g.beginPath(); g.moveTo(P[i][0], P[i][1]); g.lineTo(P[j][0], P[j][1]); g.lineTo(P[j][0], P[j][1] - h); g.lineTo(P[i][0], P[i][1] - h); g.closePath(); g.fill(); g.stroke();
        }
        g.beginPath(); for (i = 0; i < 6; i++) { if (i) { g.lineTo(P[i][0], P[i][1] - h); } else { g.moveTo(P[i][0], P[i][1] - h); } } g.closePath();
        g.fillStyle = topCol ? css(topCol) : shade(col, 1.07); g.fill(); g.stroke();
      }
      function silhouette(g, x, y, k) {
        shadowE(g, x, y, 1.7 * k); var yy = y, T = [[1.2, 0.5], [1.0, 0.55], [0.82, 0.55], [0.65, 0.5], [0.48, 0.45]];
        for (var i = 0; i < T.length; i++) { prism(g, x, yy, T[i][0] * k, T[i][1] * k, i % 2 ? PEARL_D : PEARL); yy -= T[i][1] * k; }
        g.fillStyle = css(PEARL); g.beginPath(); g.moveTo(x - 0.13 * k, yy); g.lineTo(x, yy - 0.6 * k); g.lineTo(x + 0.13 * k, yy); g.closePath(); g.fill(); g.strokeStyle = EDGE; g.stroke();
        return yy - 0.6 * k;
      }
      g.save();
      try { return silhouette(g,x,y,scale); }
      finally { g.restore(); }
    }
    return draw;
  }());
  var blockB = (function () {
    // Art Direction v2 source: SHA256 7bfb8170eac61c1669a0fd1673dddc3836c540295fbd19585955ec64cf6d812f.
    // Pure dome, original lines 407–408, 437–449, 489 and 492–497.
    // The independently animated interior orbit (490–491) and glow pass (499–504) are not building geometry.
    const TAU=Math.PI*2;
    const PEARL_D=[190,208,210], EDGE='rgba(10,30,45,0.32)';
      function css(c, a) { var r = Math.max(0, Math.min(255, c[0])) | 0, g = Math.max(0, Math.min(255, c[1])) | 0, b = Math.max(0, Math.min(255, c[2])) | 0; return a === undefined ? 'rgb(' + r + ',' + g + ',' + b + ')' : 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }
      function shade(c, f) { return css([c[0] * f, c[1] * f, c[2] * f]); }
    function draw(g, {x,y,scale,tilt,angle}) {
      if (![x,y,scale,tilt,angle].every(Number.isFinite) || scale<=0 || tilt<=0) return null;
      const VT=tilt, VR=angle;
      function shadowE(g, x, y, rx) { var gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, 'rgba(3,12,22,0.42)'); gr.addColorStop(1, 'rgba(3,12,22,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, rx * VT * 0.85, 0, 0, TAU); g.fill(); }
      function hexPts(x, y, rad) { var P = []; for (var i = 0; i < 6; i++) { var a = VR + i * Math.PI / 3; P.push([x + rad * Math.cos(a), y + rad * Math.sin(a) * VT]); } return P; }
      function prism(g, x, y, rad, h, col, topCol) {
        var P = hexPts(x, y, rad), i;
        g.lineJoin = 'round'; g.lineWidth = 1; g.strokeStyle = EDGE;
        for (i = 0; i < 6; i++) {
          var j = (i + 1) % 6, m = VR + (i + 0.5) * Math.PI / 3; if (Math.sin(m) <= 0.01) { continue; }
          var f = 0.66 + 0.36 * Math.max(0, Math.cos(m - 2.3));
          g.fillStyle = shade(col, f); g.beginPath(); g.moveTo(P[i][0], P[i][1]); g.lineTo(P[j][0], P[j][1]); g.lineTo(P[j][0], P[j][1] - h); g.lineTo(P[i][0], P[i][1] - h); g.closePath(); g.fill(); g.stroke();
        }
        g.beginPath(); for (i = 0; i < 6; i++) { if (i) { g.lineTo(P[i][0], P[i][1] - h); } else { g.moveTo(P[i][0], P[i][1] - h); } } g.closePath();
        g.fillStyle = topCol ? css(topCol) : shade(col, 1.07); g.fill(); g.stroke();
      }
      function silhouette(g, x, y, k) {
        shadowE(g, x, y, 1.4 * k); prism(g, x, y, 1.05 * k, 0.25 * k, PEARL_D); var cy = y - 0.25 * k, R = 0.88 * k;
        g.fillStyle = 'rgba(170,235,240,0.30)'; g.beginPath(); g.ellipse(x, cy, R, 0.95 * R, 0, Math.PI, TAU); g.ellipse(x, cy, R, R * VT, 0, 0, Math.PI); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(235,250,250,0.85)'; g.lineWidth = Math.max(1, 0.05 * k); g.stroke();
        g.strokeStyle = 'rgba(235,250,250,0.45)'; g.lineWidth = 1;
        for (var i = 0; i < 3; i++) { var rx = Math.abs(R * Math.sin(VR + i * Math.PI / 3)); g.beginPath(); g.ellipse(x, cy, Math.max(1, rx), 0.95 * R, 0, Math.PI, TAU); g.stroke(); }
        g.beginPath(); g.ellipse(x, cy - 0.45 * R, R * 0.97, R * 0.97 * VT * 0.6, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = Math.max(1, 0.06 * k); g.beginPath(); g.arc(x - 0.3 * R, cy - 0.55 * R, 0.3 * R, Math.PI * 1.1, Math.PI * 1.45); g.stroke();
        return cy - 0.95 * R;
      }
      g.save();
      try { return silhouette(g,x,y,scale); }
      finally { g.restore(); }
    }
    return draw;
  }());
  // Frame: ground point (x, y) in hex units around the Capital centre → screen; z lifts in hex units.
  function frame(V) {
    var TP = root.AtlasTownPlan, K = TP && TP.CAPITAL; if (!K || !V) { return null; }
    var o = V.P(K.q, K.r), e = V.P(K.q + 1, K.r), ax = e.x - o.x, ay = e.y - o.y, L = Math.hypot(ax, ay), k = V.G.k, c = V.world.cells.at[K.q + ',' + K.r];
    var base = c ? V.height(c) * V.HSTEP : 0, up = L * 1.05;
    return { k: k, L: L, at: function (x, y, z) { var px = o.x + x * ax - y * ay, py = o.y + x * ay + y * ax, p = V.turn(px, py);
      return [V.G.cx + p.x * k, V.G.cy + p.y * k - (base + (z || 0) * up) * k]; } };
  }
  // Two reviewed visual slots, not game entities or a final district count.
  // Reference locations: Art Direction v2 lines 468–476, using only the two approved blocks.
  // One uniform art-space fit, independent of camera or gameplay coordinates.
  var FIT = 0.54, ART_X = 0.9, ART_Y = 0.35;
  var slots = Object.freeze([
    Object.freeze({ x: 0, y: -2.55, draw: blockA }),
    Object.freeze({ x: 2.55 * Math.cos(-Math.PI / 10), y: 2.55 * Math.sin(-Math.PI / 10), draw: blockB })
  ]);
  function paint(g, F, V, box, o) {
    var angle = Math.atan2(V.G.sin || 0, V.G.cos ?? 1);
    var tilt = 0.5 * (V.G.tilt || 1), scale = F.L * F.k * FIT;
    slots.map(function (slot) {
      var p = F.at(ART_X + slot.x * FIT, ART_Y + slot.y * FIT, 0);
      return { x: p[0] - o[0] + box, y: p[1] - o[1] + box, draw: slot.draw };
    }).sort(function (a, b) { return a.y - b.y; }).forEach(function (slot) {
      slot.draw(g, { x: slot.x, y: slot.y, scale: scale, angle: angle, tilt: tilt });
    });
  }
  var cache = { key: '', bmp: null, bakes: 0 };
  function still(g, V, F, o, box) {
    var key = F.k + '|' + (V.G.angle || 0) + '|' + (V.G.tilt || 1) + '|' + F.L;
    if (cache.key !== key || !cache.bmp) {
      var cv = root.document?.createElement('canvas'); if (!cv) { return; }
      cv.width = 2 * box; cv.height = 2 * box;
      paint(cv.getContext('2d'), F, V, box, o);
      cache.key = key; cache.bmp = cv; cache.bakes++;
    }
    g.drawImage(cache.bmp, Math.round(o[0] - box), Math.round(o[1] - box));
  }
  function describePlaces(active) {
    var button = root.document?.getElementById?.('gp-town');
    if (!button) { return; }
    var old = 'Capital: the way there and its buildings', next = 'Capital: the way there and its services';
    var title = active ? next : old, label = button.getAttribute('aria-label') || '';
    if (button.title !== title) { button.title = title; }
    if (label.includes(next) && !active) { button.setAttribute('aria-label', label.replace(next, old)); }
    if (label.includes(old) && active) { button.setAttribute('aria-label', label.replace(old, next)); }
  }
  // draw(g, V): only the baked still city. Off screen: nothing.
  function draw(g, V) {
    var active = V?.world?.capitalPreview === true;
    describePlaces(active);
    if (!active) { return false; }
    var F = frame(V); if (!F) { return false; }
    var o = F.at(0, 0, 0), box = Math.ceil(F.L * F.k * (6.4 * FIT + 1));
    if (box <= 0 || o[0] < -box || o[1] < -box || o[0] > g.canvas.width + box || o[1] > g.canvas.height + box) { return false; }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); still(g, V, F, o, box); g.restore();
    return true;
  }
  var api = { frame: frame, draw: draw, cache: cache, installed: false };
  root.AtlasCapitalCity = api;
  // Under the fog, the NPCs and the crab, drawn only when the existing map requests a frame.
  function install() {
    var FG = root.AtlasMapFog; if (!FG || FG.__city) { return !!FG; }
    var base = FG.draw; FG.draw = function (g, V) { draw(g, V); return base.apply(this, arguments); };
    FG.__city = true; api.installed = true;
    var painter = root.AtlasMapPainter, view = root.AtlasOpenworldView?.();
    if (painter && painter.resetCache) { painter.resetCache(); }
    if (view && view.redraw) { view.redraw(); }
    return true;
  }
  if (root.document) { var n = 0; (function retry() { if (!install() && n++ < 40) { root.setTimeout(retry, 250); } }()); }
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
}(typeof window !== 'undefined' ? window : globalThis));
