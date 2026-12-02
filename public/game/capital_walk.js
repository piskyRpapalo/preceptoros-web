// The way to the Capital (owner 2026-12-02, Lanternsea R2: «Capital as an accessible destination in Places, with clear
// navigation from spawn»). Loaded late by building_sheet.js. One «Walk to the Capital» button at the top of the Places
// sheet, shown on the list of the Capital's buildings and hidden inside one. The crab walks there one hex each 260 ms
// through the map's own controls (no teleport, the same as the first adventure's Go); the sheet closes so the walk is
// seen; the sheet's live line and the preceptor say where it is; pressing again stops. state() gives an agent the same
// thing: where the Capital stands, how many hexes away the crab is, whether it is walking. No network, no storage.
(function (root) {
  'use strict';
  var going = 0, go = null, line = null, STEP = 260, LABEL = 'Walk to the Capital';
  function hexDist(a, b) { var dq = a[0] - b[0], dr = a[1] - b[1]; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; }
  function controls() { var ow = root.AtlasOpenworldView && root.AtlasOpenworldView(); return ow && ow.controls; }
  // state() → { q, r, steps, walking } or null when the plan has no Capital; steps null while the crab is not on the map.
  function state() {
    var TP = root.AtlasTownPlan, K = TP && TP.CAPITAL, c = controls(), a = c && c.walker && c.walker();
    return K ? { q: K.q, r: K.r, steps: a && a.q != null ? hexDist([a.q, a.r], [K.q, K.r]) : null, walking: !!going } : null;
  }
  function tell(t) {
    if (line) { line.textContent = t; }
    var PT = root.AtlasPreceptorTalk && root.AtlasPreceptorTalk.view; if (PT && PT.news) { PT.news(t, 'Capital'); }
    return t;
  }
  function halt(t) { root.clearInterval(going); going = 0; if (go) { go.textContent = LABEL; } return t ? tell(t) : ''; }
  function shut() { var doc = root.document, s = doc && doc.getElementById('building-sheet'), b = doc && doc.getElementById('gp-town'); if (s && !s.hidden && b) { b.click(); } }
  // walk() → what it said. A second press while walking stops the walk.
  function walk() {
    if (going) { return halt('Stopped on the way to the Capital.'); }
    var c = controls(), F = root.AtlasMapFog, K = state();
    if (!K || !c || !c.step || !F || !F.toward || K.steps == null) { return tell('NO_DATA: the crab is not on the map yet. Press Play first.'); }
    if (K.steps <= 1) { return tell('You are in the Capital. Its buildings are around the square; Places lists them.'); }
    var stuck = 0; if (go) { go.textContent = 'Stop'; } shut();
    going = root.setInterval(function () {
      var a = c.walker(), here = a.q + ',' + a.r, k = state();
      if (k.steps <= 1) { halt('You are in the Capital. Its buildings are around the square; Places lists them.'); return; }
      var dirs = F.toward(a, k); for (var i = 0; i < 3; i++) { c.step(dirs[i]); var b = c.walker(); if (b.q + ',' + b.r !== here) { break; } }
      var n = c.walker(); stuck = n.q + ',' + n.r === here ? stuck + 1 : 0;
      if (stuck > 2) { halt('NO_DATA: the way is blocked here; walk around it with the crab, then press Walk again.'); }
    }, STEP);
    return tell('Walking to the Capital · ' + K.steps + ' hexes.');
  }
  function mount(doc) {
    var sheet = doc && doc.getElementById && doc.getElementById('building-sheet'), list = sheet && sheet.querySelector('.bs-list'), head = doc && doc.getElementById('bs-h');
    if (!list || doc.getElementById('bs-capital')) { return false; }
    go = doc.createElement('button'); go.type = 'button'; go.id = 'bs-capital'; go.className = 'bs-go'; go.textContent = LABEL;
    var G = root.AtlasGamepad; if (G && G.paint) { G.paint(go, LABEL); }
    go.addEventListener('click', walk); line = sheet.querySelector('.bs-line'); sheet.insertBefore(go, list);
    var show = function () { go.hidden = !!head && !/^Capital/.test(head.textContent); }; show();
    if (head && root.MutationObserver) { new root.MutationObserver(show).observe(head, { childList: true, characterData: true, subtree: true }); }
    return true;
  }
  var api = { state: state, walk: walk, mount: mount, hexDist: hexDist, STEP: STEP };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasCapitalWalk = api;
  if (root.document && root.document.getElementById) { mount(root.document); }
})(typeof window !== 'undefined' ? window : globalThis);
