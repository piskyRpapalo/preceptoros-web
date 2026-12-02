// The sea of the one map (Beauty01, Mesa #62 #7249714233; GO4H addendum 2026-11-30, an underwater world): the floor is a
// seabed and the light falls from the surface. Pure: seabed(read, C, night) → { land, water } from live Acho colours, so
// day and night follow the theme the visitor chose (acho_night.js) and this piece owns no colour. Mount: one still layer
// of light over the map (map_sea.css: gradients of the same colours; no clock, no animation, no pointer) and, when the
// theme changes, one re-bake of the floor through the painter's existing resetCache + redraw. Loaded by beauty_hud.js.
(function (root) {
  'use strict';
  var doc = root.document, SHALLOW = 'a8e3ff', DEEP = '04334a', PEARL = 'fffdf6', REEF = '0b6e8f', INK = '1d1b26', memo = { key: '', v: null };
  // Pure: seabed(read, C, night) → { land, water } as [r, g, b]. read(hex) is the Acho colour's current value (#rrggbb);
  // C = { rgbOf, mix } (the painter's own helpers). By day a pale shelf in the shallows; by night the same shelf under
  // deep water, lit by the reef glow so the walkable floor stays the brightest thing. The open sea is always darker than the floor, so a walkable hex never reads as water.
  function seabed(read, C, night) {
    var shallow = C.rgbOf(read(SHALLOW)), deep = C.rgbOf(read(DEEP)), out = sea(read, C, night, shallow, deep);
    // reef: the territory's edge (town_plan.js wall), Acho ink toward the reef: dark by day, pale by night, always seen.
    out.reef = C.mix(C.rgbOf(read(INK)), C.rgbOf(read(REEF)), 0.45); return out;
  }
  function sea(read, C, night, shallow, deep) {
    // haze: the water not yet explored (map_fog_layer.js veils it at 62 %), deeper than the floor, never grey.
    return night ? { land: C.mix(shallow, C.rgbOf(read(REEF)), 0.78), water: C.mix(deep, shallow, 0.12), haze: C.mix(deep, shallow, 0.3) }
      : { land: C.mix(shallow, C.rgbOf(read(PEARL)), 0.58), water: C.mix(deep, shallow, 0.35), haze: C.mix(shallow, deep, 0.42) };
  }
  function theme() { return doc && doc.documentElement.dataset.acho === 'light' ? 'light' : 'dark'; }
  // now() → the seabed for the current theme, read once per theme (the painter asks for it on every bake).
  function now() {
    var MP = root.AtlasMapPainter, C = MP && MP.color, key = theme();
    if (!C || !doc) { return null; }
    if (memo.key !== key) {
      var cs = root.getComputedStyle(doc.documentElement);
      var read = function (h) { return (cs.getPropertyValue('--a' + h) || '').trim() || '#' + h; };
      memo = { key: key, v: seabed(read, C, key === 'dark') };
    }
    return memo.v;
  }
  function repaint() {
    memo.key = '';
    var MP = root.AtlasMapPainter, ow = root.AtlasOpenworldView && root.AtlasOpenworldView();
    if (MP && MP.resetCache) { MP.resetCache(); } if (ow && ow.redraw) { ow.redraw(); }
  }
  function mount() {
    var s = doc.getElementById('surface'); if (!s || !s.parentNode) { return false; }
    if (doc.getElementById('map-sea')) { return true; }
    var sea = doc.createElement('div'); sea.id = 'map-sea'; sea.className = 'map-sea'; sea.setAttribute('aria-hidden', 'true');
    s.parentNode.insertBefore(sea, s.nextSibling);
    var fit = function () { sea.style.left = s.offsetLeft + 'px'; sea.style.top = s.offsetTop + 'px'; sea.style.width = s.offsetWidth + 'px'; sea.style.height = s.offsetHeight + 'px'; };
    if (root.ResizeObserver) { new root.ResizeObserver(fit).observe(s); } fit();
    new root.MutationObserver(repaint).observe(doc.documentElement, { attributes: true, attributeFilter: ['data-acho'] });
    repaint(); return true;
  }
  var api = { seabed: seabed, now: now, SHALLOW: SHALLOW, DEEP: DEEP, PEARL: PEARL, REEF: REEF, INK: INK };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasMapSea = api;
  if (doc && !doc.getElementById('map-sea-css')) {
    var css = doc.createElement('link'); css.id = 'map-sea-css'; css.rel = 'stylesheet'; css.href = '/game/map_sea.css'; doc.head.appendChild(css);
    var ls = doc.createElement('script'); ls.src = '/game/lanternsea.js'; doc.head.appendChild(ls); // Lanternsea forms, guardians, light (lanternsea.js)
  }
  if (doc && root.MutationObserver && !mount()) { var mo = new root.MutationObserver(function () { if (mount()) { mo.disconnect(); } }); mo.observe(doc.body, { childList: true, subtree: true }); }
})(typeof window !== 'undefined' ? window : globalThis);
