// The way to the Capital (owner 2026-12-02, Lanternsea R2: «Capital as an accessible destination in Places, with clear
// navigation from spawn»). Loaded late by building_sheet.js. One «Walk to the Capital» button at the top of the Places
// sheet, shown on the list of the Capital's buildings and hidden inside one. The crab walks there one hex each 260 ms
// through the map's own controls (no teleport, the same as the first adventure's Go); the sheet closes so the walk is
// seen; the sheet's live line and the preceptor say where it is; pressing again stops. state() gives an agent the same
// thing: where the Capital stands, how many hexes away the crab is, whether it is walking. No network, no storage.
(function (root) {
  'use strict';
  if (root.AtlasCapitalWalk && root.document) { return; } // loaded twice (map_aura and building_sheet race): one walk, one listener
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
  function arrived() {
    var p = root.AtlasMapPainter, w = p && p.world && p.world();
    return w && w.capitalPreview === true ? 'You are in the Capital. Places lists its services.' :
      'You are in the Capital. Its buildings are around the square; Places lists them.';
  }
  function walk() {
    if (going) { return halt('Stopped on the way to the Capital.'); }
    var c = controls(), F = root.AtlasMapFog, K = state();
    if (!K || !c || !c.step || !F || !F.toward || K.steps == null) { return tell('NO_DATA: the crab is not on the map yet. Press Play first.'); }
    if (K.steps <= 1) { return tell(arrived()); }
    var stuck = 0; if (go) { go.textContent = 'Stop'; } shut();
    going = root.setInterval(function () {
      var a = c.walker(), here = a.q + ',' + a.r, k = state();
      if (k.steps <= 1) { halt(arrived()); return; }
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
  // compass(g, V, a, dpr) (owner 2026-12-02: «the owner cannot see the city»): the Capital stands 26 hexes from spawn, out
  // of view. While its square is off the map, a disc at the map's edge points to it: a roof drawn in the map's own ink and
  // paper, no words (the HUD carries no text). Tapping it walks there, the same walk as Places. Draw only; returns the disc.
  var disc = null;
  function compass(g, V, a, dpr) {
    disc = null; var K = root.AtlasTownPlan && root.AtlasTownPlan.CAPITAL, cv = g && g.canvas;
    if (root.document && !go) { mount(root.document); }
    if (root.document && root.AtlasInteriorScene) { root.AtlasInteriorScene.mount(root.document); } // the rooms (interior_scene.js)
    if (!K || !V || !V.G || !cv || !a || a.q == null || hexDist([a.q, a.r], [K.q, K.r]) <= K.R) { return null; }
    var h = V.P(K.q, K.r), p = V.turn(h.x, h.y), k = V.G.k, x = V.G.cx + p.x * k, y = V.G.cy + p.y * k, W = cv.width, H = cv.height;
    if (x > 0 && x < W && y > 0 && y < H) { return null; }
    var r = 22 * dpr, m = r + 14 * dpr, cx = W / 2, cy = H / 2, dx = x - cx, dy = y - cy;
    var t = Math.min((W / 2 - m) / Math.abs(dx || 1e-6), (H / 2 - m) / Math.abs(dy || 1e-6)), ex = cx + dx * t, ey = cy + dy * t, an = Math.atan2(dy, dx);
    var ink = V.H.css(V.H.rgbOf(V.H.T.NEUTRAL.ink)), paper = V.H.css(V.H.rgbOf(V.H.T.NEUTRAL.paper));
    g.save(); g.fillStyle = paper; g.strokeStyle = ink; g.lineWidth = Math.max(1.5, 2.2 * dpr); g.lineJoin = 'round';
    g.beginPath(); g.moveTo(ex + Math.cos(an) * (r + 11 * dpr), ey + Math.sin(an) * (r + 11 * dpr)); // the tip, toward the Capital
    g.arc(ex, ey, r, an + 0.5, an - 0.5 + 2 * Math.PI); g.closePath(); g.fill(); g.stroke();
    var u = r * 0.5; g.beginPath(); g.moveTo(ex - u, ey); g.lineTo(ex, ey - u); g.lineTo(ex + u, ey); // a roof over a door
    g.moveTo(ex - u * 0.7, ey - u * 0.25); g.lineTo(ex - u * 0.7, ey + u * 0.8); g.lineTo(ex + u * 0.7, ey + u * 0.8); g.lineTo(ex + u * 0.7, ey - u * 0.25);
    g.moveTo(ex - u * 0.2, ey + u * 0.8); g.lineTo(ex - u * 0.2, ey + u * 0.3); g.lineTo(ex + u * 0.2, ey + u * 0.3); g.lineTo(ex + u * 0.2, ey + u * 0.8); g.stroke();
    g.restore(); disc = { x: ex, y: ey, r: Math.max(r, 22 * dpr) }; return disc;
  }
  function listen(doc) {
    var sf = doc.getElementById && doc.getElementById('surface'); if (!sf) { return; }
    sf.addEventListener('click', function (e) {
      var b = sf.getBoundingClientRect(); if (!disc || !b.width) { return; }
      var px = (e.clientX - b.left) * (sf.width / b.width) - disc.x, py = (e.clientY - b.top) * (sf.height / b.height) - disc.y;
      if (px * px + py * py <= disc.r * disc.r) { e.stopImmediatePropagation(); walk(); }
    }, true);
  }
  var api = { state: state, walk: walk, mount: mount, compass: compass, hexDist: hexDist, STEP: STEP };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasCapitalWalk = api;
  if (root.document && root.document.getElementById) {
    mount(root.document); listen(root.document);
    if (root.document.head && !root.AtlasInteriorScene) { var sc = root.document.createElement('script'); sc.src = '/game/interior_scene.js'; root.document.head.appendChild(sc); }
  }
})(typeof window !== 'undefined' ? window : globalThis);
