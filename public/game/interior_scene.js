// Walk-in interiors (owner 2026-12-02, Lanternsea R4: «genuine building interiors, not stacks of buttons»). Inside a
// building the sheet opens onto its room: a strip drawn under the emblem with the building's own walls, floor, the
// light that falls from the sea above, slow bubbles and the room's furniture. Picture only: aria-hidden, no buttons,
// no words; every action stays the sheet's own button. Colours are the building skin's palette variables (building_skins.css),
// soft shapes only (arcs, waves, blobs). Reduced motion: the light and the bubbles hold still. One canvas: DOM + SVG.
(function (root) {
  'use strict';
  if (root.AtlasInteriorScene && root.document) { return; } // loaded twice: one observer
  var NS = 'http://www.w3.org/2000/svg', KELP = [-210, -90, 8, 312, 410, 530];
  // The room's arch (back wall opening) and its furniture, in a 320×120 room; the floor line is y = 96.
  var ROOMS = {
    hostel: { arch: 'M110 96V46a50 40 0 0 1 100 0v50', props: [
      ['p', 'M28 70h70a6 6 0 0 1 0 12H28a6 6 0 0 1 0-12zM28 48h70a6 6 0 0 1 0 12H28a6 6 0 0 1 0-12z', 'acc'],
      ['p', 'M34 82v14M92 82v14M34 60v10M92 60v10', 'line'],
      ['p', 'M260 8v22', 'line'], ['c', 260, 40, 10, 'glow'], ['p', 'M222 80h70a8 8 0 0 1 0 16h-70a8 8 0 0 1 0-16z', 'acc']] },
    coliseum: { arch: 'M60 96V60a100 44 0 0 1 200 0v36', props: [
      ['p', 'M40 96a120 22 0 0 1 240 0', 'line'], ['p', 'M70 96a90 15 0 0 1 180 0', 'line'], ['e', 160, 94, 46, 7, 'acc'],
      ['p', 'M100 36v36M220 36v36', 'line'], ['p', 'M100 36q10 4 20 0t20 0v12q-10 4-20 0t-20 0z', 'flag'], ['p', 'M220 36q10 4 20 0t20 0v12q-10 4-20 0t-20 0z', 'flag']] },
    choir: { arch: 'M40 96V50a30 30 0 0 1 60 0v46M130 96V40a30 30 0 0 1 60 0v56M220 96V50a30 30 0 0 1 60 0v46', props: [
      ['p', 'M150 66a14 14 0 0 1 20 0M144 58a24 24 0 0 1 32 0M138 50a34 34 0 0 1 44 0', 'line'], ['c', 160, 76, 6, 'acc'],
      ['e', 70, 86, 14, 8, 'acc'], ['e', 250, 86, 14, 8, 'acc']] },
    customs: { arch: 'M120 96V44a40 34 0 0 1 80 0v52', props: [
      ['p', 'M120 60h80M120 74h80', 'line'], ['c', 136, 30, 6, 'acc'], ['c', 160, 24, 6, 'acc'], ['c', 184, 30, 6, 'acc'],
      ['p', 'M30 88h70a6 6 0 0 1 0 8H30a6 6 0 0 1 0-8zM220 88h70a6 6 0 0 1 0 8h-70a6 6 0 0 1 0-8z', 'acc']] },
    workshop: { arch: 'M210 96V48a40 34 0 0 1 80 0v48', props: [
      ['p', 'M24 70h120a6 6 0 0 1 0 12H24a6 6 0 0 1 0-12zM34 82v14M134 82v14', 'acc'], ['c', 60, 56, 12, 'acc'], ['c', 60, 56, 4, 'glow'],
      ['c', 96, 60, 8, 'acc'], ['c', 96, 60, 3, 'glow'], ['p', 'M180 96V70q10-10 20 0v26', 'line']] },
    agora: { arch: 'M40 96V40h240v56', props: [
      ['p', 'M72 96V44a8 8 0 0 1 16 0v52zM152 96V44a8 8 0 0 1 16 0v52zM232 96V44a8 8 0 0 1 16 0v52z', 'acc'],
      ['p', 'M40 40q120-30 240 0', 'line'], ['c', 120, 66, 14, 'glow'], ['c', 200, 66, 14, 'glow']] },
    'visitor-house': { arch: 'M30 96V54a36 30 0 0 1 72 0v42', props: [
      ['e', 66, 84, 22, 8, 'glow'], ['p', 'M56 84q10-22 20 0', 'flag'], ['e', 220, 86, 40, 10, 'acc'], ['e', 220, 74, 12, 15, 'glow'],
      ['p', 'M140 30h44v30h-44z', 'line'], ['p', 'M162 30v30M140 45h44', 'line']] },
    doctor: { arch: 'M130 96V44a30 28 0 0 1 60 0v52', props: [
      ['p', 'M152 22h16v10h10v16h-10v10h-16V48h-10V32h10z', 'glow'], ['p', 'M30 72h90a8 8 0 0 1 0 16H30a8 8 0 0 1 0-16zM36 88v8M114 88v8', 'acc'],
      ['e', 46, 68, 12, 6, 'glow'], ['p', 'M250 96V60M236 60h28', 'line'], ['c', 250, 54, 8, 'acc']] },
    tower: { arch: 'M130 96V20h60v76', props: [
      ['p', 'M136 90h48M140 76h40M136 62h48M140 48h40M136 34h48', 'line'], ['p', 'M136 90q24-7 48-14t-48-14t48-14t-48-14', 'acc'],
      ['c', 160, 12, 6, 'glow'], ['e', 60, 90, 30, 6, 'acc'], ['e', 260, 90, 30, 6, 'acc']] }
  };
  function el(n, a) { var e = root.document.createElementNS(NS, n); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); return e; }
  // scene(skin) → the room's <svg>, or null for a building without a room.
  function scene(skin) {
    var R = ROOMS[skin]; if (!R || !root.document) { return null; }
    var s = el('svg', { viewBox: '0 0 320 120', 'aria-hidden': 'true', focusable: 'false', preserveAspectRatio: 'xMidYMax meet' });
    s.appendChild(el('path', { d: 'M-480 0h1280v96h-1280z', 'class': 'sc-wall' })); // the room runs past the frame on wide sheets
    s.appendChild(el('path', { d: R.arch, 'class': 'sc-arch' }));
    s.appendChild(el('path', { d: 'M-480 96q80-6 160 0t160 0t160 0t160 0t160 0t160 0t160 0t160 0v24h-1280z', 'class': 'sc-floor' }));
    KELP.forEach(function (x) { s.appendChild(el('path', { d: 'M' + x + ' 96q-8-14 0-28t0-28q8-10 0-20', 'class': 'sc-kelp' })); });
    [-150, -40, 360, 470].forEach(function (x) { s.appendChild(el('ellipse', { cx: x, cy: 101, rx: 9, ry: 4, 'class': 'sc-acc' })); });
    [[-300, 90], [-130, 110], [40, 90], [150, 120], [250, 80], [400, 100], [560, 90]].forEach(function (r, i) { s.appendChild(el('path', { d: 'M' + r[0] + ' 0h' + (r[1] / 3) + 'l' + (r[1] / 4) + ' 96h-' + r[1] / 2 + 'z', 'class': 'sc-ray sc-ray' + (i % 3) })); });
    R.props.forEach(function (p) {
      var c = 'sc-' + p[p.length - 1];
      if (p[0] === 'p') { s.appendChild(el('path', { d: p[1], 'class': c })); }
      else if (p[0] === 'c') { s.appendChild(el('circle', { cx: p[1], cy: p[2], r: p[3], 'class': c })); }
      else { s.appendChild(el('ellipse', { cx: p[1], cy: p[2], rx: p[3], ry: p[4], 'class': c })); }
    });
    [[30, 4], [118, 3], [206, 5], [292, 3]].forEach(function (b, i) { s.appendChild(el('circle', { cx: b[0], cy: 92, r: b[1], 'class': 'sc-bub sc-bub' + i })); });
    return s;
  }
  // A room drawn with light (room_light.js with room_<skin>.js, Lanternsea R03) is laid over the strip when the browser
  // can draw it; the strip stays underneath for forced colours and for a browser without canvas.
  var LIT = { hostel: 1 };
  function need(src, ready, then) {
    if (ready()) { then(); return; }
    var sc = root.document.createElement('script'); sc.src = src; sc.onload = then; root.document.head.appendChild(sc);
  }
  function light(f, skin, sh) {
    if (!LIT[skin] || !root.HTMLCanvasElement || !root.document.head) { return; }
    var rooms = function () { return root.AtlasRooms && root.AtlasRooms[skin]; };
    need('/game/room_light.js', function () { return !!root.AtlasRoomLight; }, function () {
      need('/game/room_' + skin + '.js', function () { return !!rooms(); }, function () {
        if (f.isConnected && root.AtlasRoomLight && rooms()) { root.AtlasRoomLight.mount(f, rooms(), sh); }
      });
    });
  }
  // mount(doc): keep the sheet's room in step with the building it shows (data-skin); none on the Places list.
  function mount(doc) {
    var sh = doc && doc.getElementById && doc.getElementById('building-sheet'); if (!sh || sh.dataset.scene) { return !!sh; }
    sh.dataset.scene = '1';
    var put = function () {
      var old = sh.querySelector('.bs-scene'), skin = sh.getAttribute('data-skin') || '';
      if (old && old.dataset.room === skin) { return; }
      if (old) { old.remove(); }
      var svg = scene(skin), anchor = sh.querySelector('.bs-skin'); if (!svg || !anchor) { return; }
      var f = doc.createElement('div'); f.className = 'bs-scene'; f.dataset.room = skin; f.setAttribute('aria-hidden', 'true'); f.appendChild(svg);
      anchor.parentNode.insertBefore(f, anchor.nextSibling); light(f, skin, sh);
    };
    put();
    if (root.MutationObserver) { new root.MutationObserver(put).observe(sh, { attributes: true, attributeFilter: ['data-skin'], childList: true }); }
    return true;
  }
  var api = { scene: scene, mount: mount, ROOMS: ROOMS, LIT: LIT };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasInteriorScene = api;
})(typeof window !== 'undefined' ? window : globalThis);
