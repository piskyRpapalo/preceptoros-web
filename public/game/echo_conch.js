// The Echo Conch (reef path step «know», Super Prompt V2.1 A3; drawn first on the design canvas, 2026-12-07). After your
// first wave hatches, the conch on the sand calls it: three outlines wait in the coral, far and line only, and one of
// them is your wave's real outline (gacha.js armonicos). You choose by shape, comparing with your card; nothing else
// tells them apart. The right one comes near: it fills in and wears its role's badge (reef_roles.js), and the words say
// the role and the skill. The wrong one says how many points it has and how many yours has, and asks again.
// One state, every channel: the Acho drawing (line only = not met, filled = yours, the badge by shape), the words in a
// live status, data-ec-state and data-role on the panel and #surface, a crab:know event for the reef path. Keyboard: the
// three choices are buttons, focus starts on the first and goes back where it was when the panel closes; Escape closes.
// Reduced motion: nothing moves anyway. Local to this visit: nothing stored, nothing sent.
(function (root) {
  'use strict';
  var doc = root.document, G = root.AtlasGacha, K = root.AtlasCanon, A = root.AtlasAcho;
  var BADGE = { // the role's badge in Acho words, by shape: shield, two pincers, chevrons, cloud, rings of song
    shell: function (x, y) { return [{ o: 'blob', x: x, y: y, rx: 11, ry: 13, seed: 'shield', rough: 0, f: 'paper', s: 'ink', lw: 3, d: 0 }, { o: 'ribbon', pts: [[x, y - 8], [x, y + 8]], f: null, s: 'ink', lw: 3, d: 0 }]; },
    pincer: function (x, y) { return [-1, 1].map(function (s) { return { o: 'arcs', x: x + s * 6, y: y, r: [8, 8], n: 1, arc: 250, ph: s > 0 ? 145 : -35, f: null, s: 'ink', lw: 3.5, d: 0 }; }); },
    current: function (x, y) { return [-7, 4].map(function (dx) { return { o: 'ribbon', pts: [[x + dx - 5, y - 8], [x + dx + 3, y], [x + dx - 5, y + 8]], f: null, s: 'ink', lw: 4, d: 0 }; }); },
    ink: function (x, y) { return [[-7, 2, 7], [0, -4, 8], [7, 2, 7]].map(function (b, i) { return { o: 'blob', x: x + b[0], y: y + b[1], rx: b[2], ry: b[2] * 0.8, seed: 'ink' + i, rough: 0, f: 'ink', s: 'ink', d: 0 }; }); },
    singer: function (x, y) { return [{ o: 'arcs', x: x - 6, y: y, r: [5, 15], n: 3, arc: 80, ph: -40, f: null, s: 'ink', lw: 3, d: 0 }]; }
  };
  var NAME = { pez: 'fish', centinela: 'sentinel', leviatan: 'leviathan', heraldo: 'herald' }; // the base kinds, in English
  // the wave inside an adopted troop, found by its shape (a seed and a tier), at most three levels down
  function wave(x, n) { if (!x || typeof x !== 'object' || x.semilla) { return x; } if ((n || 0) > 2) { return null; } for (var k in x) { var y = wave(x[k], (n || 0) + 1); if (y && y.semilla) { return y; } } return null; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
  // Pure: lineup(troop) → three outlines in a fixed order for this troop: yours and two with a different number of
  // points (aristas), found by walking fixed seeds; the same troop always meets the same lineup.
  function lineup(t) {
    var me = G.tirada(t.semilla, t.tc), out = [{ mine: true, arm: me.armonicos, n: me.aristas }], seen = {}, j = 0;
    seen[me.aristas] = 1;
    while (out.length < 3 && j < 400) { var d = G.tirada(K.sha('echo-conch:' + j++), t.tc); if (!seen[d.aristas]) { seen[d.aristas] = 1; out.push({ mine: false, arm: d.armonicos, n: d.aristas }); } }
    var k = hash(t.semilla) % 3, m = out.shift(); out.splice(k, 0, m);
    return out;
  }
  function fit(arm, r) { var p = A.wavePoints(arm, 96), R = 1; p.forEach(function (q) { R = Math.max(R, Math.hypot(q[0], q[1])); }); return r / R; }
  // Pure: frames(list, chosen, role) → four Acho syllables, each under 1,024 bytes: the sea (light, sand, the conch), then
  // one per outline with its letter (yours filled, with its role's badge, once chosen). Painted in that order.
  function frames(list, chosen, role) {
    var X = [76, 206, 336], sea = { v: 'preceptoros.acho/1', id: 'ECHO-SEA', t: 0, cv: [412, 180], atoms: [{ k: 'water', r: 'light in the water', i: [{ o: 'field', kind: 'halftone', y: [0, 100], r: '1.6|0.8|0', f: 'cyan' }] },
      { k: 'sand', r: 'the sand and the Echo Conch', i: [{ o: 'blob', x: 206, y: 214, rx: 250, ry: 50, seed: 'sand', rough: 0.06, f: 'comic yellow.sombra', s: 'ink', d: 1 },
        { o: 'blob', x: 206, y: 164, rx: 30, ry: 16, seed: 'conch', rough: 0.05, f: 'paper', s: 'ink', d: 0 }, { o: 'ribbon', pts: [[202, 164], [211, 157], [218, 165], [207, 174], [191, 167], [193, 154], [212, 149], [232, 160]], f: null, s: 'ink', lw: 2.5, d: 0 }] }],
      bands: ['cyan', 'ink', 'paper', 'comic yellow'], change: ['the conch waits on the sand'], sound: 'NO_DATA', soundCause: 'shape and words first', motion: 'NO_DATA' };
    var at = list.map(function (o, i) {
      var mine = chosen !== null && o.mine, it = [{ o: 'wave', x: X[i], y: 70, sc: +fit(o.arm, 38).toFixed(3), h: o.arm, f: mine ? 'comic yellow.base' : null, s: mine ? 'ink' : 'cyan', d: mine ? 0 : 2 }];
      if (mine && BADGE[role]) { it = it.concat(BADGE[role](X[i], 70)); }
      it.push({ o: 'text', x: X[i], y: 128, tx: 'ABC'[i], sz: 16, f: 'paper' });
      return { k: 'ABC'[i], r: (mine ? 'yours, filled, ' : 'line only, ') + o.n + ' points', i: it };
    });
    return [sea].concat(at.map(function (a) { return { v: 'preceptoros.acho/1', id: 'ECHO-' + a.k, t: 0, cv: [412, 180], style: 'clear', atoms: [a], bands: ['cyan', 'ink', 'paper', 'comic yellow'], change: [a.r], sound: 'NO_DATA', soundCause: 'shape and words first', motion: 'NO_DATA' }; }));
  }
  var api = { lineup: lineup, frames: frames, BADGE: Object.keys(BADGE) };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasEchoConch = api;
  if (!doc) { return; }

  var panel = null, back = null, known = false, first = null, troopNow = null, shown = null;
  // now() → what the open conch shows, as the eye gets it (sea_agent.js): your card and the three outlines, each as 48
  // radii around its centre; which one is yours is not said. null while the conch is closed.
  function ring(arm) { var out = []; for (var i = 0; i < 48; i++) { var q = G.punto(arm, 2 * Math.PI * i / 48); out.push(Math.round(Math.hypot(q[0], q[1]) * 1000) / 1000); } return out; }
  api.now = function () { return panel && shown ? { state: panel.dataset.ecState || 'open', card: ring(shown.me.armonicos), choices: shown.list.map(function (o, i) { return { pick: 'ABC'[i], ring: ring(o.arm) }; }) } : null; };
  function el(t, p, x) { var e = doc.createElement(t); Object.keys(p || {}).forEach(function (k) { if (k === 'text') { e.textContent = p[k]; } else { e.setAttribute(k, p[k]); } }); (x || []).forEach(function (c) { e.appendChild(c); }); return e; }
  function paint(cv, fs) { var g = cv.getContext && cv.getContext('2d'), f = fs[0]; if (!g || !root.AtlasComicAtoms) { return; } g.setTransform(cv.width / f.cv[0], 0, 0, cv.height / f.cv[1], 0, 0); g.fillStyle = A.band('ocean'); g.fillRect(0, 0, f.cv[0], f.cv[1]); fs.forEach(function (x) { root.AtlasComicAtoms.paint(g, A.compile(x)); }); }
  // Later is never lost: until the role is known, the Army panel keeps a way back to the conch.
  function again() { var v = doc.getElementById('voices'), b = doc.getElementById('ec-open'); if (known || !troopNow) { if (b) { b.remove(); } return; } if (!v || b) { return; }
    b = el('button', { type: 'button', id: 'ec-open', class: 'ec-open', text: 'Echo Conch · learn your wave’s role' }); b.addEventListener('click', function () { var t = troopNow; b.remove(); open(t); });
    var hd = v.querySelector(':scope > .sheet-head'); v.insertBefore(b, hd ? hd.nextSibling : v.firstChild); }
  function fold(on) { var v = doc.getElementById('voices'); if (v) { v.classList.toggle('ec-fold', !!on); } } // Army folds to its header while the conch speaks (owner 2026-12-07; panel_x.js still keeps it open)
  function close() { if (!panel) { return; } fold(false); panel.remove(); panel = null; doc.removeEventListener('keydown', esc, true); again(); if (back && back.isConnected && back.focus) { back.focus(); } else { var o = doc.getElementById('ec-open'); if (o) { o.focus(); } } }
  function esc(e) { if (e.key === 'Escape' && panel) { e.preventDefault(); close(); } }
  function mark(state, role) { panel.dataset.ecState = state; if (role) { panel.dataset.role = role; } var sf = doc.getElementById('surface'); if (sf) { sf.dataset.know = JSON.stringify({ state: state, role: role || null, scope: 'local' }); } }
  // open(troop): the panel over the map's lower half; the map stays visible above it.
  function open(t) {
    var RR = root.AtlasReefRoles; if (!t || !G || !K || !A || panel) { return false; }
    // the map is the stage: an open shell panel closes first (its own ✕, so it gives focus back as it always does)
    function shut() { [].forEach.call(doc.querySelectorAll('.sh-x'), function (x) { if (x.getClientRects().length && !(panel && panel.contains(x))) { x.click(); } }); }
    shut(); root.setTimeout(function () { if (panel) { shut(); if (!known) { row.firstChild.focus(); } } }, 400);
    troopNow = t; back = doc.activeElement; var list = lineup(t), me = G.tirada(t.semilla, t.tc); shown = { me: me, list: list };
    var cv = el('canvas', { width: '824', height: '360', class: 'ec-scene', role: 'img', 'aria-label': 'Three outlines in the coral, line only, named A, B and C. One of them is your wave.' });
    var card = el('canvas', { width: '120', height: '120', role: 'img', 'aria-label': 'Your card: your wave’s outline, ' + me.aristas + ' points, filled.' });
    var say = el('p', { role: 'status', 'aria-live': 'polite', class: 'ec-say', text: 'Which outline is your wave? Compare with your card: it has ' + me.aristas + ' points.' });
    var cap = el('p', { class: 'ec-cap', text: 'Your card · a ' + me.aristas + '-point ' + (NAME[me.base] || 'reef') + ' wave · role not yet known' });
    var row = el('div', { class: 'ec-row' }), done = el('button', { type: 'button', id: 'ec-done', class: 'ec-done', text: 'Later' });
    list.forEach(function (o, i) {
      var b = el('button', { type: 'button', class: 'ec-pick', 'data-pick': 'ABC'[i], 'aria-label': 'Outline ' + 'ABC'[i], text: 'ABC'[i] });
      b.addEventListener('click', function () {
        if (known) { return; }
        if (!o.mine) { say.textContent = 'Outline ' + 'ABC'[i] + ' has ' + o.n + ' points; your card has ' + me.aristas + '. Look again.'; mark('missed'); if (root.CustomEvent) { doc.dispatchEvent(new root.CustomEvent('crab:know-miss')); } return; }
        var d = RR ? RR.describe(t) : null, role = d ? d.role : null; known = true;
        paint(cv, frames(list, i, role)); cv.setAttribute('aria-label', 'Your wave, outline ' + 'ABC'[i] + ', has come near: filled in' + (d ? ', with the ' + d.name + ' badge.' : '.'));
        say.textContent = d ? 'That is your ' + (NAME[me.base] || 'reef') + ' wave. Role: ' + d.name + ' · Skill: ' + d.skill + ' · ' + d.line + (d.echo ? ' · and Abyss echo.' : '.') : 'That is your wave. Its role: NO_DATA · the reef rules are still loading.';
        [].forEach.call(row.children, function (c, j) { c.disabled = true; if (j === i) { c.setAttribute('aria-pressed', 'true'); c.textContent = 'ABC'[j] + ' · yours'; } }); mark('known', role); cap.textContent = cap.textContent.replace('role not yet known', 'role: ' + (d ? d.name : 'NO_DATA')); done.textContent = 'Continue'; root.setTimeout(function () { if (panel) { done.focus(); } }, 0);
        if (root.CustomEvent) { doc.dispatchEvent(new root.CustomEvent('crab:know', { detail: { role: role, troop: t.semilla } })); doc.dispatchEvent(new root.CustomEvent('acho:event', { detail: { id: 'know/' + role, event: { source: 'local', kind: 'path' }, frame: { change: ['The Echo Conch named your wave: ' + (d ? d.name : 'NO_DATA')] } } })); }
      });
      row.appendChild(b);
    });
    done.addEventListener('click', close);
    panel = el('section', { id: 'ec', class: 'ec', 'aria-labelledby': 'ec-h' }, [el('h2', { id: 'ec-h', text: 'The Echo Conch' }), cv,
      el('div', { class: 'ec-card' }, [card, cap]), say, row, done]);
    mark('asking'); fold(true); (doc.getElementById('stage') || doc.body).appendChild(panel);
    paint(cv, frames(list, null, null));
    paint(card, [{ v: 'preceptoros.acho/1', id: 'CARD', t: 0, cv: [120, 120], style: 'clear', atoms: [{ k: 'card', r: 'your wave', i: [{ o: 'wave', x: 60, y: 60, sc: +fit(me.armonicos, 48).toFixed(3), h: me.armonicos, f: 'comic yellow.base', s: 'ink', d: 0 }] }], bands: ['ink', 'comic yellow'], change: ['your card'], sound: 'NO_DATA', soundCause: 'card', motion: 'NO_DATA' }]);
    doc.addEventListener('keydown', esc, true); row.firstChild.focus(); root.setTimeout(function () { if (panel && !known && !panel.contains(doc.activeElement)) { row.firstChild.focus(); } }, 120); // a closing panel hands focus back late
    return true;
  }
  api.open = open; api.close = close; api.known = function () { return known; };
  // After the first hatch: when the visit holds its first wave and no hatching card covers the map, the conch calls once.
  function css() { if (doc.getElementById('ec-css')) { return; } var s = doc.createElement('style'); s.id = 'ec-css';
    s.textContent = '.ec-pick:disabled{opacity:.45}.ec-pick[aria-pressed=true]{opacity:1;border-style:double;border-width:6px}#voices.ec-fold>:not(.sheet-head){display:none!important}html #voices.map-voices.ec-fold{bottom:auto!important;height:auto!important;min-height:0!important;max-height:none!important;padding-bottom:8px!important}.ec-open{display:block;min-height:48px;margin:6px 0;padding:8px 12px;font:inherit;font-weight:700}.ec{position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(440px,calc(100vw - 16px));max-height:calc(66vh - 84px);overflow:auto;box-sizing:border-box;padding:12px;border:3px solid var(--fg);border-radius:16px;background:var(--bg);color:var(--fg);z-index:60;display:flex;flex-direction:column;gap:8px}.ec h2{margin:0;font-size:1.15rem}.ec .ec-scene{width:100%;height:auto;border-radius:10px}.ec-card{display:flex;gap:8px;align-items:center}.ec-card canvas{width:56px;height:56px;flex:none}.ec-card p,.ec-say{margin:0}.ec-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.ec button{min-height:48px;font:inherit;font-weight:700;border:3px solid var(--fg);border-radius:12px;background:var(--bg);color:var(--fg)}.ec button:focus-visible{outline:4px solid var(--fg);outline-offset:2px}.ec-pick{font-size:1.2rem}@media (max-height:700px){.ec .ec-scene{max-height:132px;object-fit:contain}.ec-card canvas{width:40px;height:40px}}';
    doc.head.appendChild(s); }
  function watch() {
    var play = doc.getElementById('visitor-play'); if (!play) { return; } css();
    if (!root.AtlasReefRoles && !doc.querySelector('script[src="/game/reef_roles.js"]')) { var rr = doc.createElement('script'); rr.src = '/game/reef_roles.js'; doc.head.appendChild(rr); } // the roles it names
    play.addEventListener('visitor:render', function (e) {
      var s = e.detail && e.detail.state, x = s && (s.troops || [])[0], t = wave(x); if (!t || !t.semilla || known || first) { return; }
      first = t; (function wait(n) { var rv = doc.querySelector('#stage > .revela'); if (rv && n < 120) { root.setTimeout(function () { wait(n + 1); }, 500); return; } open(t); })(0);
    });
  }
  if (doc.readyState === 'loading') { doc.addEventListener('DOMContentLoaded', watch); } else { root.setTimeout(watch, 0); }
})(typeof window !== 'undefined' ? window : globalThis);
