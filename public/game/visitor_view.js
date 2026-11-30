// The visitor view: a visitor sees only what they can enjoy. Panels marked data-depth="tech" (map counts, floor loading,
// walkers, zoom readout) stay in the page for builders and tests, and are always veiled: the «Show the technical panels»
// button is retired (Sovereign, 2026-11-08: «they add nothing»). A technical panel that carries something to press
// (a HITL «Needs you») is never veiled: the CSS rule skips it. Nothing is stored or sent.
(function (root) {
  'use strict';
  // The four panels a visitor gains nothing from; the page keeps them, this piece marks them.
  var TECH = ['Map', 'Floor', 'Walkers', 'Zoom'];
  function mount(doc) {
    var list = doc.getElementById('voices');
    if (!list) { return null; }
    TECH.forEach(function (s) { var e = list.querySelector('[data-speaker="' + s + '"]'); if (e) { e.setAttribute('data-depth', 'tech'); } });
    list.classList.toggle('visitor', true);
    function veiled() { return [].filter.call(list.querySelectorAll('[data-depth="tech"]'), function (e) { return !e.querySelector('button'); }).length; }
    return { count: veiled };
  }

  // Tools · the web app install prompt is distinct from the published Android TWA APK.
  // Its download/update and exact release identity are exposed on /get-the-app/; this panel does not infer installed native versions.
  function install(pwa) {
    if (pwa && pwa.instalada && pwa.instalada()) { return { mode: 'installed', text: 'The app is installed on this phone.' }; }
    if (pwa && pwa.instalable && pwa.instalable()) { return { mode: 'offer', text: 'Install the app on this phone' }; }
    return { mode: 'menu', text: 'Your browser has not offered to install yet: open its ⋮ menu and choose Install app or Add to Home screen.' };
  }
  function installCard(doc, list, win) {
    var li = doc.createElement('li'), p = doc.createElement('p'), btn = doc.createElement('button'), a = doc.createElement('a');
    li.className = 'voice'; li.setAttribute('data-speaker', 'App'); li.setAttribute('data-cat', 'Tools');
    btn.type = 'button'; btn.id = 'app-install'; a.href = '/get-the-app/'; a.textContent = 'Download or update Android APK · other systems and Termux';
    li.appendChild(btn); li.appendChild(p); li.appendChild(a); list.appendChild(li);
    function draw() {
      var r = install(win && win.PreceptorPwa);
      btn.hidden = r.mode !== 'offer'; if (r.mode === 'offer') { btn.textContent = r.text; }
      p.hidden = r.mode === 'offer'; if (p.textContent !== r.text && r.mode !== 'offer') { p.textContent = r.text; }
    }
    btn.addEventListener('click', function () { win.PreceptorPwa.instala().then(draw); });
    if (win && win.addEventListener) { win.addEventListener('pwa-oferta', draw); }
    draw();
    return li;
  }

  var api = { TECH: TECH, mount: mount, install: install, installCard: installCard };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasVisitorView = api;
  if (root.document) {
    var go = function () { mount(root.document); var l = root.document.getElementById('voices'); if (l) { installCard(root.document, l, root); } };
    if (root.document.readyState === 'loading') { root.document.addEventListener('DOMContentLoaded', go); } else { go(); }
  }
})(typeof window !== 'undefined' ? window : globalThis);

// The House as a game board (2026-11-08 · D15 slice, Sovereign: «summons fluid and showing the stats; fights spectacular»).
// visitor_play.js and visitor_battle_ui.js keep the game; this piece only dresses what they draw on each visitor:render:
// a purse of chips, eggs coloured by tier, the squad drawn as Fourier figures (the PR #15 language: a troop IS its harmonics)
// with its stats, the six places as hex tiles (locked until a troop exists), and the rules, odds and pity moved under
// «Technical details». No game rule lives here. Pure helpers (stats, figure) are exported for the cases.
(function (root) {
  'use strict';
  var STAT = [['vida', 'Life'], ['armadura', 'Armour'], ['velocidad', 'Speed'], ['sigilo', 'Stealth'], ['inercia', 'Inertia'], ['profundidad', 'Depth'], ['aura', 'Aura']];
  var RANK = { normal: 'Normal', magico: 'Magic', raro: 'Rare', unico: 'Unique' };

  // [[label, value]] for every stat above zero, the rank first: what a child reads on the card.
  function stats(troop) {
    var t = troop || {}, s = t.stats || {};
    var out = [['Rank', RANK[t.rareza] || 'NO_DATA']];
    STAT.forEach(function (p) { if (s[p[0]] > 0) { out.push([p[1], s[p[0]]]); } });
    return out;
  }
  // The troop's own figure: x = Σ a·cos(k·t + φ), y = Σ b·sin(k·t + φ) over its harmonics [k, a, b, φ°]; an SVG path in a 0..100 box.
  function figure(troop) {
    var h = (troop && troop.armonicos) || [], pts = [], N = 96, m = 0;
    if (!h.length) { return ''; }
    for (var i = 0; i <= N; i++) {
      var t = i / N * Math.PI * 2, x = 0, y = 0;
      h.forEach(function (c) { var f = c[0] * t + c[3] * Math.PI / 180; x += c[1] * Math.cos(f); y += c[2] * Math.sin(f); });
      pts.push([x, y]); m = Math.max(m, Math.abs(x), Math.abs(y));
    }
    return pts.map(function (p, i) { return (i ? 'L' : 'M') + (50 + p[0] / m * 44).toFixed(1) + ' ' + (50 + p[1] / m * 44).toFixed(1); }).join('') + 'Z';
  }

  function chips(doc, list, cls) {
    var ul = doc.createElement('ul'); ul.className = 'chips ' + (cls || '');
    list.forEach(function (p) { var li = doc.createElement('li'), b = doc.createElement('b'); b.textContent = p[1]; li.append(p[0] + ' ', b); ul.append(li); });
    return ul;
  }
  function card(doc, troop) {
    var t = troop || {}, li = doc.createElement('li'), d = figure(t), NS = 'http://www.w3.org/2000/svg';
    li.className = 'troop r-' + (t.rareza || 'none');
    if (d) {
      var svg = doc.createElementNS(NS, 'svg'), path = doc.createElementNS(NS, 'path');
      svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('d', d); svg.append(path); li.append(svg);
    }
    li.append(chips(doc, stats(t)));
    return li;
  }

  // The quest board (the player's soul): the most human thing goes first — what you can do now and what it gives you.
  // Rewards are materials (copper, light) that train the army; the game counts progress (visitor_eggs.js quests/claim).
  function questBoard(doc, game, onClaim) {
    var sec = doc.createElement('section'), h = doc.createElement('h3'), list = doc.createElement('ol'), meta = doc.createElement('ul');
    sec.className = 'quests'; sec.setAttribute('aria-labelledby', 'quests-h'); h.id = 'quests-h'; h.textContent = 'Quests';
    var qs = game.quests(), points = 0;
    qs.forEach(function (q) {
      if (q.taken) { points += q.copper + q.light; }
      var li = doc.createElement('li'), t = doc.createElement('b'), bar = doc.createElement('progress'), btn = doc.createElement('button');
      li.className = 'quest' + (q.taken ? ' taken' : q.ready ? ' ready' : '');
      t.textContent = q.title; bar.max = q.need; bar.value = q.have; bar.setAttribute('aria-label', q.title + ': ' + q.have + ' of ' + q.need);
      var gift = chips(doc, [['Copper', '+' + q.copper], ['Light', '+' + q.light]].filter(function (x) { return x[1] !== '+0'; }), 'gift');
      btn.type = 'button'; btn.textContent = q.taken ? 'Done' : q.ready ? 'Claim' : q.have + ' / ' + q.need; btn.disabled = !q.ready;
      btn.addEventListener('click', function () { try { game.claim(q.id); onClaim(); } catch (e) { btn.textContent = 'NO_DATA · ' + e.message; } });
      li.append(t, bar, gift, btn); list.append(li);
    });
    meta.className = 'chips season';
    [['Quest points', points], ['Tide event', 'NO_DATA · no shared event calendar yet'], ['Ranking', 'NO_DATA · no shared board yet']].forEach(function (p) {
      var li = doc.createElement('li'), b = doc.createElement('b'); b.textContent = p[1]; li.append(p[0] + ' ', b); meta.append(li);
    });
    sec.append(h, meta, list);
    return sec;
  }

  function dress(box, detail) {
    var doc = box.ownerDocument, s = detail.state, c = detail.controls;
    if (!s || !c) { return; }
    box.classList.add('board');
    // the fine print, once: the visit notice, the data lines and the battle legend go under «Technical details»
    var tech = box.querySelector(':scope > details.tech');
    if (!tech) {
      tech = doc.createElement('details'); tech.className = 'tech';
      var sum = doc.createElement('summary'); sum.textContent = 'Technical details'; tech.append(sum);
      var data = c.nextElementSibling, notice = box.querySelector(':scope > h2 + p');
      if (notice) { tech.append(notice); }
      if (data) { tech.append(data); }
      box.append(tech);
    }
    [].forEach.call(c.querySelectorAll(':scope > p'), function (p) { if (/^Practice battles/.test(p.textContent)) { tech.append(p); } });
    // The odds stand beside the summon they price (honest doors, PR 816; JOURNEY-01 first break 2026-11-15): never folded.
    [].forEach.call(box.querySelectorAll('p'), function (p) {
      var m = /^(tc\d)\b.*odds per thousand/.exec(p.textContent), b = m && box.querySelector('#visitor-summon-' + m[1]);
      if (b && b.nextElementSibling !== p) { p.classList.add('odds'); b.after(p); }
    });
    var purse = chips(doc, [['Copper', s.copper], ['Light', s.light], ['Steps', s.step], ['Troops', s.troops.length]], 'purse');
    c.prepend(purse);
    if (detail.game && detail.game.quests) {
      var redraw = function () {
        var st = detail.game.state(), old = c.querySelector(':scope > .quests');
        var np = chips(doc, [['Copper', st.copper], ['Light', st.light], ['Steps', st.step], ['Troops', st.troops.length]], 'purse');
        c.querySelector(':scope > .purse').replaceWith(np);
        if (old) { old.replaceWith(questBoard(doc, detail.game, redraw)); }
      };
      purse.after(questBoard(doc, detail.game, redraw));
    }
    [].forEach.call(c.querySelectorAll('[id^=visitor-summon-]'), function (b) { b.classList.add('egg', 't' + b.id.slice(-1)); });
    [].forEach.call(c.querySelectorAll('[id^=visitor-hatch-]'), function (b) { b.classList.add('nest'); });
    var fights = c.querySelectorAll('[id^=visitor-fight-]');
    if (fights.length) {
      var ring = doc.createElement('div'); ring.className = 'places'; ring.setAttribute('role', 'group'); ring.setAttribute('aria-label', 'Places to fight');
      fights[0].before(ring);
      [].forEach.call(fights, function (b) { b.classList.add('place'); b.classList.toggle('locked', !s.troops.length); ring.append(b); });
    }
    if (s.troops.length) {
      var squad = doc.createElement('ul'); squad.className = 'squad'; squad.setAttribute('aria-label', 'Your squad');
      (detail.squad || []).slice(-6).forEach(function (x) { squad.append(card(doc, x)); });
      if (ring) { ring.before(squad); } else { c.append(squad); }
    }
    parts(doc, c, s, detail);
  }
  // The army in three parts (odd/tasks/noche-8nov-tanda.md A1, signed; Sovereign 2026-11-15: «the summons on top, they are
  // the most beautiful»): the call (the eggs, each with its tier's silhouette and its odds, the nests), the workbench (the
  // purse that pays and the newest wave's own math beside its turning figure), the cells (one energy cell per wave).
  // Only the order and the frames change: every button is the one visitor_play.js drew, with its own listener.
  function hint(tier) { // the silhouette of a tier: tc1 has 2 harmonics … tc4 has 5; fixed shapes, not the wave you will get
    var n = tier + 1, h = []; for (var k = 1; k <= n; k++) { h.push([k, 1 / k, (k % 2 ? 1 : 0.6) / k, k * 37]); } return figure({ armonicos: h });
  }
  function svgOf(doc, d, cls) { var NS = 'http://www.w3.org/2000/svg', s = doc.createElementNS(NS, 'svg'), p = doc.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', cls); p.setAttribute('d', d); s.append(p); return s; }
  function part(doc, cls, title, said) { var sec = doc.createElement('section'), h = doc.createElement('h3'), p = doc.createElement('p'); sec.className = 'part ' + cls; h.textContent = title; p.className = 'said'; p.textContent = said; sec.append(h, p); return sec; }
  function parts(doc, c, s, detail) {
    c.classList.add('deck'); // panel_sheet.css orders the deck: the next step, the three parts, quests, fights, the end
    if (c.querySelector(':scope > .part')) { return; }
    var call = part(doc, 'call', 'The call', 'Summon a wave: an egg gestates, then hatches into your army.');
    var all = doc.createElement('div'), sum = doc.createElement('strong'); all.className = 'odds-all'; sum.textContent = 'Odds · per thousand';
    all.append(sum); // the odds stay whole and in sight (never folded: journey_browser), compact under the four summons (Army Master, 2026-11-30)
    [].forEach.call(c.querySelectorAll('.egg'), function (b) {
      var tier = Number(b.id.slice(-1)) || 1, odds = b.nextElementSibling && b.nextElementSibling.classList.contains('odds') ? b.nextElementSibling : null, row = doc.createElement('div');
      row.className = 'egg-row'; b.prepend(svgOf(doc, hint(tier), 'hint')); row.append(b); if (odds) { all.append(odds); } call.append(row);
    });
    if (all.children.length > 1) { call.append(all); }
    [].forEach.call(c.querySelectorAll('.nest'), function (b) { call.append(b); });
    var bench = part(doc, 'bench', 'The workbench', 'What you hold pays for summons; each wave is its own math.'), purse = c.querySelector(':scope > .purse');
    if (purse) { bench.append(purse); }
    var last = s.troops.length ? (detail.squad || [])[(detail.squad || []).length - 1] : null, h = last && last.armonicos;
    if (h && h.length) {
      var mathBox = doc.createElement('div'), ol = doc.createElement('ol'); mathBox.className = 'math'; mathBox.append(svgOf(doc, figure(last), 'turn'));
      ol.setAttribute('aria-label', 'The newest wave: x = sum of a·cos(k·t + φ), y = sum of b·sin(k·t + φ)');
      h.slice(0, 6).forEach(function (q) { var li = doc.createElement('li'); var n = function (v) { return String(Math.round(v * 10) / 10); }; li.textContent = 'k' + q[0] + ' a' + n(q[1]) + ' b' + n(q[2]) + ' φ' + Math.round(q[3]) + '°'; ol.append(li); });
      mathBox.append(ol); bench.append(mathBox);
    }
    var cells = part(doc, 'cells', 'The cells', s.troops.length ? 'One energy cell per wave: its rank and its true image.' : 'Empty cell: hatch an egg to fill it.'), squad = c.querySelector(':scope > .squad');
    if (squad) { [].forEach.call(squad.children, function (li) { li.classList.add('cell'); }); cells.append(squad); }
    var quests = c.querySelector(':scope > .quests');
    c.prepend(call, bench, cells); if (quests) { cells.after(quests); }
  }

  var api = { stats: stats, figure: figure, hint: hint, dress: dress };
  root.AtlasVisitorBoard = api;
  var box = root.document && root.document.getElementById('visitor-play');
  if (box) { box.addEventListener('visitor:render', function (e) { dress(box, e.detail); }); }
})(typeof window !== 'undefined' ? window : globalThis);
