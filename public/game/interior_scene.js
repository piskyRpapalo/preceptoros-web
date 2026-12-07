// Walk-in interiors (owner 2026-12-02, Lanternsea R4: «genuine building interiors, not stacks of buttons»). Inside a
// building the sheet opens onto its room: a strip drawn under the emblem with the building's own walls, floor, the
// light that falls from the sea above, slow bubbles and the room's furniture. Picture only: aria-hidden, no buttons,
// no words; every action stays the sheet's own button. Colours are the building skin's palette variables (building_skins.css),
// soft shapes only (arcs, waves, blobs). Reduced motion: the light and the bubbles hold still. One canvas: DOM + SVG.
(function (root) {
  'use strict';
  if (root.AtlasInteriorScene && root.document) { return; } // loaded twice: one observer
  var NS = 'http://www.w3.org/2000/svg', KELP = [-210, -90, 8, 312, 410, 530];
  // The room's arch (back wall opening) and its furniture, in a 320×120 room; the floor line is y = 96. A crab city, not a
  // human one (owner 2026-12-06): hollows and shells instead of beds, stones instead of tables, coral instead of columns,
  // a lantern jelly instead of a lamp, a sea star instead of a cross, no fire under the sea, no glazed windows.
  var ROOMS = {
    hostel: { arch: 'M110 96V52c0-36 100-36 100 0v44', props: [
      ['p', 'M22 64q40 22 80 0q4 3 0 8q-40 20-80 0q-4-4 0-8zM22 84q40 18 80 0q4 3 0 8q-40 8-80 0q-4-4 0-8z', 'acc'],
      ['p', 'M36 72q4-8 8-10M52 76q2-9 6-12M70 76q2-9 6-11M86 72q2-7 6-9', 'line'],
      ['p', 'M262 6q-8 8-2 18', 'line'], ['p', 'M248 40q12-24 24 0q-6-4-12 0q-6-4-12 0z', 'glow'],
      ['p', 'M252 41q-3 8 1 16M260 41q-3 9 1 18M268 41q-3 8 1 16', 'line'], ['e', 258, 90, 36, 6, 'acc']] },
    coliseum: { arch: 'M60 96V64c0-46 200-46 200 0v32', props: [
      ['p', 'M40 96a120 22 0 0 1 240 0', 'line'], ['p', 'M70 96a90 15 0 0 1 180 0', 'line'], ['e', 160, 94, 46, 7, 'acc'],
      ['p', 'M100 44q-4 14 0 28M220 44q4 14 0 28', 'line'], ['p', 'M100 46L86 30a16 12 0 0 1 28 0z', 'flag'], ['p', 'M220 46L206 30a16 12 0 0 1 28 0z', 'flag'],
      ['p', 'M93 34l7 10l7-10M213 34l7 10l7-10', 'line']] },
    choir: { arch: 'M40 96V50a30 30 0 0 1 60 0v46M130 96V40a30 30 0 0 1 60 0v56M220 96V50a30 30 0 0 1 60 0v46', props: [
      ['p', 'M150 66a14 14 0 0 1 20 0M144 58a24 24 0 0 1 32 0M138 50a34 34 0 0 1 44 0', 'line'], ['c', 160, 76, 6, 'acc'],
      ['p', 'M56 90q14-16 28-4q-6 10-28 4zM236 90q14-16 28-4q-6 10-28 4z', 'acc']] },
    customs: { arch: 'M120 96V48c0-38 80-38 80 0v48', props: [
      ['p', 'M134 40q5 28 0 56M152 34q-5 30 0 62M170 34q5 30 0 62M188 40q-5 28 0 56', 'line'], ['c', 136, 30, 6, 'acc'], ['c', 160, 24, 6, 'acc'], ['c', 184, 30, 6, 'acc'],
      ['e', 64, 90, 38, 7, 'acc'], ['e', 256, 90, 38, 7, 'acc']] },
    workshop: { arch: 'M210 96V52c0-38 80-38 80 0v44', props: [
      ['p', 'M44 96q-6-14 12-16h56q18 2 12 16z', 'acc'], ['p', 'M24 72q60-10 120 0q6 6 0 10q-60 6-120 0q-6-5 0-10z', 'acc'],
      ['c', 60, 58, 12, 'acc'], ['c', 60, 58, 4, 'glow'], ['c', 96, 62, 8, 'acc'], ['c', 96, 62, 3, 'glow'], ['e', 182, 90, 12, 6, 'acc'], ['e', 190, 82, 8, 5, 'glow']] },
    agora: { arch: 'M40 96V58q0-26 30-26h180q30 0 30 26v38', props: [
      ['p', 'M74 96q-6-13 0-26t0-26q6-6 12 0q6 13 0 26t0 26zM154 96q-6-13 0-26t0-26q6-6 12 0q6 13 0 26t0 26zM234 96q-6-13 0-26t0-26q6-6 12 0q6 13 0 26t0 26z', 'acc'],
      ['p', 'M40 40q120-30 240 0', 'line'], ['c', 120, 66, 14, 'glow'], ['c', 200, 66, 14, 'glow']] },
    'visitor-house': { arch: 'M30 96V58c0-38 72-38 72 0v38', props: [
      ['e', 66, 88, 22, 6, 'glow'], ['p', 'M58 86q-6-12 2-18M66 86q0-14 0-20M74 86q6-12-2-18', 'line'], ['e', 220, 86, 40, 10, 'acc'], ['e', 220, 74, 12, 15, 'glow'],
      ['c', 162, 44, 16, 'line'], ['p', 'M150 40q6-6 12-2t12 2', 'line']] },
    doctor: { arch: 'M130 96V48c0-34 60-34 60 0v48', props: [
      ['p', 'M155 31Q160 13 165 31Q184 30 168 41Q175 58 160 46Q145 58 152 41Q136 30 155 31z', 'glow'], ['p', 'M30 76q45-12 90 0q6 7 0 14q-45 8-90 0q-6-7 0-14z', 'acc'],
      ['e', 46, 72, 12, 6, 'glow'], ['p', 'M250 96q-8-18 0-38', 'line'], ['c', 244, 70, 5, 'acc'], ['c', 256, 60, 6, 'acc']] },
    tower: { arch: 'M128 96L150 20h20L192 96', props: [
      ['p', 'M140 90h40M144 76h32M147 62h26M150 48h20M153 34h14', 'line'], ['p', 'M140 90q20-7 40-14t-32-14t26-14t-20-14', 'acc'],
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
