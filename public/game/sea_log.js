// The Sea's Log (2026-12-12): the story of the deep, told inside the panels that had little to say. Every page is tied
// to a state the game already measures; nothing here is a second rule, a reward or a clock.
//   Events   · the Bell Buoy remembers: the sea's history, and the last line is this visit's tide.
//   Audio    · the Song of the Shell: every note won in this visit is one harmonic of your shell. The outline you see,
//              the chord you hear and the line a machine reads come from one list (song()), so they always agree.
//   Crabs and Nodes · the lighthouses (inside the Nodes section, so the panel still shows only when one of its own parts does): what a node is in the story, and why a dark one is never painted lit.
//   Chat     · the Choir: why words in the public chat last one day.
//   Tide     · Chapter 1 as a film (30 s, with captions), joined from the prologue and the Echo Conch.
// Local to this visit: nothing stored, nothing sent. A note is a harmonic: k from 2 to 9, its depth and its turn taken
// from the seal's own key (the same for every visitor), never rolled.
(function (root) {
  'use strict';
  var BASE = 110; // the sea's own low note (tide_short.js opens on it)
  function hash(key) { var h = 2166136261; key = String(key || ''); for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
  // Pure: noteOf(sealKey) → { key, house, k, a, ph, hz } · one harmonic, from the key alone.
  function noteOf(key) {
    var h = hash('note:' + key), m = /^b:([^:]+):/.exec(key || '');
    return { key: key, house: m ? m[1] : '', k: 2 + (h % 8), a: 0.04 + ((h >>> 8) % 5) * 0.01, ph: (h >>> 12) % 360, hz: BASE * (2 + (h % 8)) };
  }
  // Pure: radius(notes, theta) → the shell's rim at that angle (1 = a plain shell).
  function radius(notes, th) { var r = 1; notes.forEach(function (n) { r += n.a * Math.cos(n.k * th + n.ph * Math.PI / 180); }); return r; }
  // Pure: lobes(notes) → how many times the drawn rim swells, counted on the rim itself (360 steps), 0 when silent.
  function lobes(notes) {
    var N = 360, r = [], c = 0; for (var i = 0; i < N; i++) { r.push(radius(notes, 2 * Math.PI * i / N)); }
    for (var j = 0; j < N; j++) { var a = r[(j - 1 + N) % N], b = r[j], d = r[(j + 1) % N]; if (b > a + 1e-12 && b >= d) { c++; } }
    return c;
  }
  // Pure: song(sealKeys) → the one state the three views read.
  function song(keys) {
    var notes = (keys || []).map(noteOf), n = notes.length;
    var line = 'Song of the Shell · ' + Math.min(n, 5) + ' of 5 notes' + (n ? ' · harmonics ' + notes.map(function (x) { return x.k; }).join(', ') + ' · ' + lobes(notes) + ' lobes' : ' · the shell is silent');
    return { notes: notes, line: line, partials: notes.map(function (x) { return [x.hz, x.a]; }), lobes: lobes(notes) };
  }
  // The Bell Buoy remembers. The last entry is filled in by the page with this visit's tide.
  var HISTORY = [
    ['Long ago', 'The Long Calm', 'Crabs lived in scattered shells and the sea hummed one low note, so low that only the sand could hear it.'],
    ['The first stones', 'Babel is raised', 'Crabs stacked stone on stone to hear further. On top they hung a lantern, and the lantern learned to turn every note of the tide into light.'],
    ['The Nine Houses', 'Guardians take their posts', 'Around the tower nine houses opened: a lodge, a lab, a gate, a forge, a terrace, a ring, a choir house, a cottage, and the tower itself. Each guardian swore to keep one note safe.'],
    ['The lamp sprite', 'Acho wakes', 'A small lantern sprite was born from the light. Acho cannot sing, but it hears which notes are missing. When it does not know, it closes its eyes instead of guessing.'],
    ['One night', 'The song stops', 'The Undertow rose from the deep and pulled the notes apart. Babel went dark. The guardians each caught one note and locked it in their house.'],
    ['Now', 'Your tide', '']
  ];
  var LIGHTHOUSES = [
    'In the old sea, a lighthouse was a crab who stayed awake so the others could sleep.',
    'Here, every lighthouse is a real machine kept by a real person: a node. It shines LIVE only while its heartbeat is measured.',
    'When a lighthouse sleeps, the map shows it dark. Acho never paints a light it cannot see.'
  ];
  var CHOIR = 'The Choir house keeps the public voice of the sea. Words said here are like foam: they shine for one day and are gone, so nobody is held to an old wave. For questions about the game, try the Guide.';
  var api = { BASE: BASE, noteOf: noteOf, radius: radius, lobes: lobes, song: song, HISTORY: HISTORY, LIGHTHOUSES: LIGHTHOUSES, CHOIR: CHOIR };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasSeaLog = api;
  var doc = root.document; if (!doc || !doc.head) { return; }
  if (!doc.getElementById('sea-agent')) { var ag = doc.createElement('script'); ag.id = 'sea-agent'; ag.src = '/game/sea_agent.js'; doc.head.appendChild(ag); } // window.AtlasSea: the same game for an AI player
  if (!doc.getElementById('sea-log-css')) { var css = doc.createElement('link'); css.id = 'sea-log-css'; css.rel = 'stylesheet'; css.href = '/game/sea_log.css'; doc.head.appendChild(css); }

  function el(tag, attrs, text) { var e = doc.createElement(tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text) { e.textContent = text; } return e; }
  function keys() { var GC = root.AtlasGuardianChallenges; return GC && GC.keys ? GC.keys() : []; }
  function tideLine() { var T = root.AtlasSilentTide, n = keys().length; return T ? T.state(n) : 'The Silent Tide · NO_DATA · the story has not loaded'; }

  // Events · the Bell Buoy
  function history(host) {
    var s = doc.getElementById('sea-history');
    if (!s) { s = el('section', { id: 'sea-history', class: 'sl', 'aria-label': 'The Bell Buoy remembers' }); host.appendChild(s); }
    var now = tideLine(); if (s.dataset.line === now) { return; } s.dataset.line = now;
    s.textContent = ''; s.appendChild(el('h3', {}, 'The Bell Buoy remembers'));
    var ol = el('ol', { class: 'sl-time' });
    HISTORY.forEach(function (h) {
      var li = el('li', {}); li.appendChild(el('span', { class: 'sl-when' }, h[0])); li.appendChild(el('b', {}, h[1]));
      li.appendChild(el('p', {}, h[2] || (now + '. Every visit is a new tide: what you win, the Undertow takes back when you leave.'))); ol.appendChild(li);
    });
    s.appendChild(ol);
  }

  // Audio · the Song of the Shell
  var ac = null;
  function play(st, btn) {
    var AC = root.AudioContext || root.webkitAudioContext; if (!AC) { btn.textContent = 'Play the shell · NO_DATA · this browser has no audio'; return; }
    ac = ac || new AC(); if (ac.resume) { ac.resume(); }
    // the sea's low note first, then each harmonic joins in the order it was won, and the chord fades together
    var t = ac.currentTime + 0.05, parts = [[BASE, 0.05]].concat(st.partials.map(function (p) { return [p[0], 0.02 + p[1] * 0.4]; })), end = t + 2.6 + 0.35 * parts.length;
    parts.forEach(function (p, i) {
      var o = ac.createOscillator(), g = ac.createGain(), at = t + 0.35 * i;
      o.type = 'sine'; o.frequency.value = p[0]; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(p[1], at + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0005, end); o.connect(g); g.connect(ac.destination); o.start(at); o.stop(end + 0.1);
    });
  }
  // the rim as an SVG path (no second canvas on the page): the same radius() the line counts its lobes on
  function rim(st) {
    var d = '', R = 54; for (var i = 0; i <= 180; i++) { var th = i / 180 * Math.PI * 2, r = R * radius(st.notes, th); d += (i ? 'L' : 'M') + (80 + r * Math.cos(th)).toFixed(1) + ' ' + (80 + r * Math.sin(th)).toFixed(1); }
    var sp = ''; for (var j = 0; j <= 120; j++) { var a = j / 120 * Math.PI * 5.2, rr = 4 + 32 * j / 120; sp += (j ? 'L' : 'M') + (80 + rr * Math.cos(a)).toFixed(1) + ' ' + (80 + rr * Math.sin(a)).toFixed(1); }
    return [d + 'Z', sp];
  }
  function shell(host) {
    var s = doc.getElementById('sea-song'), st = song(keys());
    if (!s) {
      s = el('section', { id: 'sea-song', class: 'sl', 'aria-label': 'The Song of the Shell' }); host.appendChild(s);
      s.appendChild(el('h3', {}, 'The Song of the Shell'));
      s.appendChild(el('p', {}, 'Every note you bring home becomes one harmonic of your shell: the rim swells as many times as the note is high, and the same harmonic sounds when the shell plays. What you see, what you hear and the line below are the same list.'));
      var row = el('div', { class: 'sl-shell' }), NS = 'http://www.w3.org/2000/svg', sv = doc.createElementNS(NS, 'svg');
      sv.setAttribute('id', 'sea-song-shell'); sv.setAttribute('viewBox', '0 0 160 160'); sv.setAttribute('role', 'img');
      ['sl-rim', 'sl-spiral'].forEach(function (c) { var p = doc.createElementNS(NS, 'path'); p.setAttribute('class', c); sv.appendChild(p); });
      row.appendChild(sv); var side = el('div', {}); row.appendChild(side);
      side.appendChild(el('p', { id: 'sea-song-line', role: 'status' }));
      var b = el('button', { type: 'button', class: 'tb-row', id: 'sea-song-play' }, 'Play the shell');
      b.addEventListener('click', function () { play(song(keys()), b); }); side.appendChild(b);
      s.appendChild(row); s.appendChild(el('ul', { class: 'sl-notes', id: 'sea-song-notes' }));
    }
    var c = doc.getElementById('sea-song-shell'), ln = doc.getElementById('sea-song-line'), ul = doc.getElementById('sea-song-notes');
    if (ln.textContent === st.line) { return; }
    ln.textContent = st.line; c.setAttribute('aria-label', 'Your shell · ' + (st.lobes ? st.lobes + ' lobes' : 'a plain round shell')); c.dataset.notes = String(st.notes.length); var pp = rim(st); c.firstChild.setAttribute('d', pp[0]); c.lastChild.setAttribute('d', pp[1]);
    ul.textContent = ''; var T = root.AtlasSilentTide;
    st.notes.forEach(function (n) { var who = T && T.guardian(n.house, n.key); ul.appendChild(el('li', {}, 'Harmonic ' + n.k + ' · ' + n.hz + ' Hz · from ' + (who ? who.name : n.house))); });
    if (!st.notes.length) { ul.appendChild(el('li', {}, 'No note yet. Quest shows where the next one waits.')); }
  }

  function lighthouses(host) {
    if (doc.getElementById('sea-lighthouses')) { return; }
    var s = el('section', { id: 'sea-lighthouses', class: 'sl', 'aria-label': 'The lighthouses' }); s.appendChild(el('h3', {}, 'The lighthouses'));
    LIGHTHOUSES.forEach(function (t) { s.appendChild(el('p', {}, t)); }); host.appendChild(s);
  }
  function choir(host) {
    if (doc.getElementById('sea-choir')) { return; }
    var s = el('section', { id: 'sea-choir', class: 'sl', 'aria-label': 'The Choir' }); s.appendChild(el('h3', {}, 'The Choir')); s.appendChild(el('p', {}, CHOIR)); host.appendChild(s);
  }
  function film(box) {
    if (doc.getElementById('sea-film') || !box.parentNode) { return; }
    var s = el('section', { id: 'sea-film', class: 'sl', 'aria-label': 'Chapter 1, the film' });
    var b = el('button', { type: 'button', class: 'sh-row', id: 'sea-film-open', 'aria-expanded': 'false', 'aria-controls': 'sea-film-video' }, 'Watch · Chapter 1, the film · 30 s · with captions');
    b.addEventListener('click', function () {
      var v = doc.getElementById('sea-film-video');
      if (!v) {
        v = el('video', { id: 'sea-film-video', controls: '', preload: 'none', playsinline: '', poster: '/assets/tide-chapter1.jpg', width: '412', height: '515' });
        v.appendChild(el('source', { src: '/assets/tide-chapter1.mp4', type: 'video/mp4' }));
        var tr = el('track', { kind: 'captions', src: '/assets/tide-chapter1.vtt', srclang: 'en', label: 'English', default: '' }); v.appendChild(tr);
        s.appendChild(v); b.setAttribute('aria-expanded', 'true'); v.focus(); var p = v.play && v.play(); if (p && p.catch) { p.catch(function () {}); }
      } else { var open = v.hidden; v.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (!open && v.pause) { v.pause(); } }
    });
    s.appendChild(b); box.parentNode.insertBefore(s, box.nextSibling);
  }

  // Each page is drawn when its panel shows, and the song again when a note is won (read on the map's frame).
  function visible(e) { return !!(e && !e.hidden && e.getClientRects().length); }
  var heard = -1;
  function tick() {
    var ev = doc.getElementById('tb-echoes-menu'), au = doc.getElementById('tb-sound-menu'), on = doc.getElementById('online-nodes'), oc = doc.getElementById('open-chat'), tl = doc.getElementById('tide-lore');
    if (visible(ev)) { history(ev); }
    if (au && (visible(au) || !doc.getElementById('sea-song'))) { shell(au); }
    if (on) { lighthouses(on); }
    if (oc) { choir(oc); }
    if (tl) { film(tl); }
  }
  function changed() { var n = keys().length; if (n !== heard) { heard = n; var au = doc.getElementById('tb-sound-menu'); if (au && doc.getElementById('sea-song')) { shell(au); } } }
  tick();
  var soon = 0;
  if (root.MutationObserver) { new root.MutationObserver(function () { if (!soon) { soon = root.setTimeout(function () { soon = 0; tick(); }, 50); } }).observe(doc.body, { attributes: true, attributeFilter: ['hidden', 'aria-expanded'], subtree: true, childList: true }); }
  var sf = doc.getElementById('surface'); if (sf) { sf.addEventListener('visitor:draw', changed); }
})(typeof window !== 'undefined' ? window : globalThis);
