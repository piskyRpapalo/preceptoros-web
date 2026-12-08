// Moving sharpness (2026-12-08, the Sovereign: «the map should turn and walk smoothly»). Measured in headless Chrome
// at a pixel ratio of 2: turning the map spent most of each frame filling four times the pixels (p95 67 ms), against
// 17 ms at ratio 1. So while the view really moves — the camera (angle, pan, zoom, tilt on the canvas) or the crab
// (its hex) changed since the last draw, within 160 ms — the map is drawn at ratio 1, and 180 ms after the last
// motion it is drawn once more at full sharpness. Ambient life (creatures bobbing, lanterns) never softens it, and a
// single redraw stays sharp. Every layer reads its ratio from the canvas size, so nothing else changes. Render only.
(function (root) {
  'use strict';
  // Pure: view(ds) → what the camera and the crab are, from the canvas data. ratio(moving, dpr) → this frame's ratio.
  function view(ds, w) { ds = ds || {}; return [ds.angle, ds.panx, ds.pany, ds.zoom, ds.tilt, w ? w.q + ',' + w.r : ''].join('|'); } // never the crab's screen pixels: they change with the ratio itself
  function ratio(moving, dpr) { dpr = Math.min(2, dpr || 1); return dpr > 1.25 && moving ? 1 : dpr; }
  var api = { view: view, ratio: ratio, WINDOW: 160, SETTLE: 180 };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  var was = '', wasPx = '', wasW = 0, movedAt = -1e9, settle = 0, perf = root.performance, doc = root.document;
  // AtlasMapLod() → the cap openworld_page.js puts on the canvas ratio for the draw it is about to make.
  root.AtlasMapLod = function () {
    var sf = doc && doc.getElementById('surface'), now = perf ? perf.now() : Date.now(), ow = root.AtlasOpenworldView && root.AtlasOpenworldView(), w = ow && ow.controls && ow.controls.walker && ow.controls.walker(), v = view(sf && sf.dataset, w);
    var px = sf ? sf.dataset.youx + ',' + sf.dataset.youy : '', wd = sf ? sf.width : 0; // the crab gliding between hexes: its pixels, at the same canvas size
    if (v !== was || (px !== wasPx && wd === wasW)) { if (was) { movedAt = now; } } was = v; wasPx = px; wasW = wd;
    var r = ratio(now - movedAt < api.WINDOW, root.devicePixelRatio), soft = r < Math.min(2, root.devicePixelRatio || 1);
    root.clearTimeout(settle);
    if (soft) { settle = root.setTimeout(function () { var ow = root.AtlasOpenworldView && root.AtlasOpenworldView(); if (ow && ow.redraw) { ow.redraw(); } }, api.SETTLE); }
    return r;
  };
  root.AtlasMapLod.api = api;
})(typeof window !== 'undefined' ? window : globalThis);
