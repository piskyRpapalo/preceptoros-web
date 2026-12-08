// OpenWorld Human Experience shell (Sovereign via ORC03, Mesa #62, 2026-11-30; the bar's order: ORDER below). Every
// panel opens in one central area between the bars (Chat full width), one at a time;
// Escape or ✕ closes and gives focus back. Map notices stay in their live regions and as echoes in Events. The Preceptor
// speaks behind a «!» shown only for something new (same line for the ear); Skip tutorial lives in Tutorial. Unknown
// reads «?», never 0. Presentation only: existing nodes are moved, never cloned; no network, storage or authority.
(function (root) {
  'use strict';
  var doc = root.document;
  // Pure: the top bar, in the approved order (tested in ow_shell_cases).
  // The bar follows the game (Sovereign 2026-12-06): the story, what to do, what happened, the others, then the device.
  var ORDER = ['Tide', 'Quest', 'Events', 'Chat', 'Crabs/Nodes', 'Audio', 'Settings'];
  // Pure: what Lore says. Open World as one network of people, projects and intelligences; no promise beyond the contracts.
  var LORE = [
    'Open World is one public map where people, projects and intelligences collaborate.',
    'A real node is one principal building: its owner\'s project and profile, a chatbot, optional social links, a public Mesa and missions anyone can join.',
    'A node is LIVE only while its heartbeat is measured. Disconnecting removes LIVE; the registered territory stays until its owner retires it.',
    'The model proposes, the host authorises, the engine executes and Acho tells everyone the same state: by sight, by sound and as data.'
  ];
  // Pure: shown(n, measured) → the number a chip shows: '?' when it was not measured (unknown is not zero).
  function shown(n, measured) { return measured && Number.isSafeInteger(n) && n >= 0 ? String(n) : '?'; }
  // Pure: closing(before, now) → the open panels to close so that only one stays: the newest one opened wins.
  function closing(before, now) {
    if (now.length < 2) { return []; }
    var fresh = now.filter(function (p) { return before.indexOf(p) < 0; }), keep = fresh.length ? fresh[fresh.length - 1] : now[now.length - 1];
    return now.filter(function (p) { return p !== keep; });
  }
  // Pure: tour(stored, step, n, i) → the Tutorial panel's status line.
  function tour(stored, step, n, i) {
    if (stored === 'skipped') { return 'Tutorial · turned off. Start it again whenever you like.'; }
    if (stored === 'done') { return 'Tutorial · finished. You can walk it again.'; }
    if (!step || step === 'play') { return 'Tutorial · starts when you sign, or look around.'; }
    return 'Tutorial · step ' + (i + 1) + ' of ' + n + '. Continue opens the Preceptor.';
  }
  var api = { ORDER: ORDER, LORE: LORE, shown: shown, closing: closing, tour: tour };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasShell = api; api.panel = panel; api.show = show; api.shut = shut; // node_page.js opens its page in this same panel system
  if (!doc || !doc.getElementById || doc.documentElement.classList.contains('sh')) { return; }
  var $ = function (id) { return doc.getElementById(id); };
  function el(tag, props, text) { var e = doc.createElement(tag); Object.keys(props || {}).forEach(function (k) { e.setAttribute(k, props[k]); }); if (text) { e.textContent = text; } return e; }
  function frame(id, sentence) {
    var F = root.AtlasStateFrames, f = null; try { f = F && F.stateFrame ? F.stateFrame({ id: id, sentence: sentence, waves: [] }) : null; } catch (e) { f = null; }
    return f || { v: 'preceptoros.acho/1', id: id, atoms: [{ k: id, r: sentence, i: [] }], change: [sentence], sound: 'NO_DATA: no sound declared' };
  }
  // echo(kind, sentence): one line on the page's own bus; Events keeps it (echo_feed.js), haptics and Acho hear it.
  var n = 0;
  function echo(kind, sentence) { if (!sentence || typeof root.CustomEvent !== 'function') { return; } n += 1; var id = kind + '/' + n;
    doc.dispatchEvent(new root.CustomEvent('acho:event', { detail: { id: id, event: { kind: kind, source: 'local' }, frame: frame(id, sentence) } })); }
  function speak(text) { var SF = root.AtlasSoundFirst; if (SF && SF.speak && root.speechSynthesis) { root.speechSynthesis.cancel(); SF.speak(root, text, false); return true; } return false; }
  function hide(e, v) { if (e && e.hidden !== v) { e.hidden = v; } }
  function attr(e, k, v) { if (e && e.getAttribute(k) !== v) { e.setAttribute(k, v); } }
  function word(b, w, aria) { b.dataset.bh = w; b.setAttribute('aria-label', aria || w); }
  var opener = null;
  // panel(id, title) → a central panel of this shell: header (title, Listen, ✕) and a body.
  function panel(id, title, listen) {
    var s = el('section', { id: id, class: 'sh-panel', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': id + '-h' }); s.hidden = true;
    var head = el('div', { class: 'sh-head' }), h = el('h2', { id: id + '-h' }, title), x = el('button', { type: 'button', class: 'sh-x', 'aria-label': 'Close ' + title }, '✕');
    head.appendChild(h);
    if (listen) { var l = el('button', { type: 'button', class: 'sh-say' }, 'Listen'); l.setAttribute('aria-label', 'Listen · read ' + title + ' aloud');
      if (!root.speechSynthesis) { l.disabled = true; l.title = 'Listen · NO_DATA · this browser has no voice'; }
      l.addEventListener('click', function () { speak(listen()); }); head.appendChild(l); }
    head.appendChild(x); s.appendChild(head); var body = el('div', { class: 'sh-body' }); s.appendChild(body);
    x.addEventListener('click', function () { shut(s, true); });
    s.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(s, true); } });
    ($('stage') || doc.body).appendChild(s); s.body = body; return s;
  }
  function shut(s, back) {
    if (s.hidden) { return; } s.hidden = true; if (s.btn) { s.btn.setAttribute('aria-expanded', 'false'); }
    if (back) { var o = [s.btn, opener, doc.querySelector('.cats [data-cat=Welcome]')].filter(function (x) { return x && x !== doc.body && x.focus && x.getClientRects().length; })[0]; if (o) { o.focus(); } } // the «!» hides once read: Tutorial reopens him
  }
  function show(s, btn) {
    opener = doc.activeElement; if (btn) { s.btn = btn; btn.setAttribute('aria-expanded', 'true'); }
    if (s.fill) { s.fill(); } s.hidden = false; s.dataset.acho = JSON.stringify(frame('panel/' + s.id, s.textContent.replace(/\s+/g, ' ').slice(0, 300)));
    var f = s.querySelector('.sh-body button:not([disabled]), .sh-body a, .sh-x'); if (f) { f.focus({ preventScroll: true }); }
  }
  function toggle(s, btn) { if (s.hidden) { show(s, btn); } else { shut(s, true); } }
  function topButton(id, w, aria, before) {
    var com = $('map-communication'), b = el('button', { type: 'button', id: id, class: 'tb-ic sh-ic', 'aria-expanded': 'false' });
    word(b, w, aria); com.insertBefore(b, before || null); return b;
  }
  function mount() {
    var com = $('map-communication'), talk = com && com.querySelector('.tb-talk'), sound = $('tb-sound'), echoes = $('tb-echoes'), set = $('gp-letters');
    if (!com || !talk || !sound || !echoes || !set || !$('gamepad')) { return false; }
    doc.documentElement.classList.add('sh');
    ['ow_shell', 'ow_bar'].forEach(function (n) { doc.head.appendChild(el('link', { rel: 'stylesheet', href: '/game/' + n + '.css' })); });
    // Lore, first.
    var lore = panel('sh-lore', 'The Tide', function () { return LORE.join(' ') + ' ' + counts().line; });
    LORE.forEach(function (t) { lore.body.appendChild(el('p', {}, t)); }); var live = el('p', { class: 'sh-live', role: 'status' }); lore.body.appendChild(live);
    lore.fill = function () { live.textContent = counts().line; };
    var bl = topButton('tb-lore', 'Tide', 'Tide · the story and what Open World is', talk); bl.setAttribute('aria-controls', 'sh-lore');
    bl.addEventListener('click', function () { toggle(lore, bl); });
    // Quest, between Audio and Events: the visit's quest board and the resources ready to claim (ow_topbar.js).
    var quest = panel('sh-quest', 'Quest'); var qb = topButton('tb-quest', 'Quest', 'Quest · missions and resources', echoes); qb.setAttribute('aria-controls', 'sh-quest');
    var bang = el('span', { class: 'sh-dot', 'aria-hidden': 'true' }, '!'); qb.appendChild(bang);
    quest.fill = function () {
      quest.body.textContent = ''; var bc = $('visitor-beacon');
      if (bc && !bc.disabled) { var c = el('button', { type: 'button', class: 'sh-row' }, 'Claim the beacon\'s copper'); c.addEventListener('click', function () { bc.click(); quest.fill(); }); quest.body.appendChild(c); }
      var ST = root.AtlasSilentTide; if (ST && ST.quest) { ST.quest(quest.body); }
      var T = root.AtlasTopBar; if (T && T.quests) { T.quests(quest.body); } else { quest.body.appendChild(el('p', {}, 'Quests · NO_DATA · piece_not_loaded')); }
    };
    qb.addEventListener('click', function () { toggle(quest, qb); });
    com.insertBefore(set, echoes.nextSibling);
    var pn = topButton('tb-pn', 'Crabs', 'Players and Nodes'); pn.setAttribute('aria-controls', 'online-panels');
    [bl, qb, echoes, talk, pn, sound, set].forEach(function (b) { com.appendChild(b); }); // in ORDER
    pn.addEventListener('click', function () {
      var p = $('online-players'), q = $('online-nodes'), open = !!(p && !p.hidden); opener = pn;
      [[p, 'online-players-toggle'], [q, 'online-nodes-toggle']].forEach(function (x) { var t = $(x[1]); if (x[0]) { x[0].hidden = open; } if (t) { t.setAttribute('aria-expanded', String(!open)); } });
      pn.setAttribute('aria-expanded', String(!open)); if (!open) { var f = $('online-panels') && $('online-panels').querySelector('button:not([disabled]), select'); if (f) { f.focus({ preventScroll: true }); } }
    });
    // Chat: one choice of channel inside the panel (Public · Guide); Radio lives in Audio, Echoes in Events.
    var chan = com.querySelector('select'), seg = el('div', { id: 'sh-chan', role: 'group', 'aria-label': 'Chat channel' });
    [['public', 'Public chat'], ['chat', 'Guide']].forEach(function (c) { var b = el('button', { type: 'button', 'data-v': c[0], 'aria-pressed': 'false' }, c[1]);
      b.addEventListener('click', function () { if (chan) { chan.value = c[0]; chan.dispatchEvent(new root.Event('change')); } pass(); }); seg.appendChild(b); });
    var other = el('span', { class: 'sh-other' }); seg.appendChild(other);
    // The Preceptor: a «!» only when he has something new; his panel holds what he says.
    var pre = panel('sh-pre', 'Preceptor', function () { return said(); }), face = el('img', { class: 'sh-face', alt: '', width: '56', height: '56', decoding: 'async' }); // fetched on first open only (offline shell)
    face.onerror = function () { face.hidden = true; }; pre.querySelector('.sh-head').insertBefore(face, pre.querySelector('h2'));
    var replay = el('button', { type: 'button', class: 'sh-say' }, 'Replay'); replay.setAttribute('aria-label', 'Replay · the Preceptor says it again');
    pre.querySelector('.sh-head').insertBefore(replay, pre.querySelector('.sh-x'));
    replay.addEventListener('click', function () { var fa = $('fa'), l = fa && fa.querySelector('.fa-line'), TH = root.AtlasTalkHead; if (l && !fa.hidden && TH && TH.show) { [].forEach.call(fa.querySelectorAll('.th'), function (h) { h.remove(); }); TH.show(l, l.textContent); } else { speak(said()); } });
    var call = el('button', { type: 'button', id: 'sh-bang', class: 'sh-bang', 'aria-controls': 'sh-pre', 'aria-expanded': 'false' }, '!'); call.hidden = true;
    call.setAttribute('aria-label', 'Preceptor · he has something to tell you'); ($('stage') || doc.body).appendChild(call);
    var ear = el('p', { id: 'sh-said', class: 'sh-quiet', role: 'status', 'aria-live': 'polite' }); ($('stage') || doc.body).appendChild(ear); // the same line for the ear while his panel is closed
    pre.fill = function () { if (!face.getAttribute('src')) { face.src = '/assets/caras/preceptor-habla0-180.webp'; } };
    call.addEventListener('click', function () { call.hidden = true; show(pre, call); });
    function said() { var fa = $('fa'), pt = $('preceptor-talk'), out = [];
      if (fa && !fa.hidden) { var l = fa.querySelector('.fa-line'), nw = $('fa-news'); if (l) { out.push(l.textContent); } if (nw && nw.textContent) { out.push(nw.textContent); } }
      if (pt && (pt.classList.contains('pt-news') || ['hello', 'rest'].indexOf(pt.dataset.at) < 0)) { var s = pt.querySelector('.pt-line > span'); if (s) { out.push(s.textContent); } }
      said.parts = out.map(function (t) { return t.replace(/\s+/g, ' ').trim(); }).filter(Boolean); return said.parts.join(' · '); }
    // Tutorial: its state and its choices (Continue · Skip tutorial · Resume) inside the Tutorial panel.
    var tut = el('li', { id: 'sh-tut', role: 'group', 'aria-label': 'Tutorial' }), tl = el('p', { class: 'sh-live', role: 'status' }), cont = el('button', { type: 'button', class: 'sh-row' }, 'Continue');
    tut.appendChild(tl); tut.appendChild(cont); cont.addEventListener('click', function () { var h = doc.querySelector('.cats [data-cat=Welcome][aria-pressed=true]'); if (h) { h.click(); } call.hidden = true; show(pre, call); });
    var known = '', heard = [], notes = {}, before = [];
    var PANELS = {
      voices: [function () { var v = $('voices'); return v && !v.hidden; }, function () { var b = doc.querySelector('#map .cats button[aria-pressed="true"], #entry-tools[aria-expanded="true"]'); if (b) { b.click(); } }],
      settings: [function () { var s = $('settings-sheet'); return s && !s.hidden; }, function () { var c = doc.querySelector('#settings-sheet .bs-bar > .bs-tool:last-child'); if (c) { c.click(); } }],
      building: [function () { var s = $('building-sheet'); return s && !s.hidden; }, function () { var c = doc.querySelector('#building-sheet .bs-bar > .bs-tool:last-child'); if (c) { c.click(); } }],
      online: [function () { return ['online-players', 'online-nodes'].some(function (i) { return $(i) && !$(i).hidden; }); }, function () { ['online-players', 'online-nodes'].forEach(function (i) { if ($(i)) { $(i).hidden = true; } }); pn.setAttribute('aria-expanded', 'false'); }],
      sound: [function () { return $('tb-sound-menu') && !$('tb-sound-menu').hidden; }, function () { sound.click(); }],
      echoes: [function () { return $('tb-echoes-menu') && !$('tb-echoes-menu').hidden; }, function () { echoes.click(); }],
      lore: [function () { return !lore.hidden; }, function () { shut(lore); }],
      quest: [function () { return !quest.hidden; }, function () { shut(quest); }],
      pre: [function () { return !pre.hidden; }, function () { shut(pre); }]
    };
    api.add = function (k, s) { PANELS[k] = [function () { return !s.hidden; }, function () { shut(s); }]; }; // one panel at a time, for later pages too
    function counts() {
      var pt = $('online-players-toggle'), ns = $('online-nodes-state'), nt = $('online-nodes-toggle'), first = doc.querySelector('#online-players li');
      var pm = /(\d+)/.exec(pt ? pt.textContent : ''), nm = /(\d+)/.exec(nt ? nt.textContent : '');
      var p = shown(pm ? +pm[1] : NaN, !!first && !/^NO_DATA/.test(first.textContent)), q = shown(nm ? +nm[1] : NaN, !!ns && ns.dataset.state === 'MEDIDO');
      return { p: p, q: q, line: 'Players ' + (p === '?' ? 'NO_DATA (not measured)' : p) + ' · LIVE nodes ' + (q === '?' ? 'NO_DATA (' + (ns && ns.dataset.cause || 'not read') + ')' : q) + '.' };
    }
    function pass() {
      // the central area: between the bottom of the top bar and the top of the controller
      var pad = $('gamepad'), r = com.getBoundingClientRect(), b = pad && pad.getClientRects().length ? pad.getBoundingClientRect().top : root.innerHeight, st = doc.documentElement.style;
      st.setProperty('--sh-t', Math.round(r.bottom + 6) + 'px'); st.setProperty('--sh-b', Math.max(0, Math.round(root.innerHeight - b + 6)) + 'px');
      // one panel at a time
      var now = Object.keys(PANELS).filter(function (k) { return PANELS[k][0](); });
      closing(before, now).forEach(function (k) { PANELS[k][1](); }); before = Object.keys(PANELS).filter(function (k) { return PANELS[k][0](); });
      // the Preceptor's «!» and panel
      var fa = $('fa'), ptk = $('preceptor-talk');
      if (fa && fa.parentNode !== pre.body) { pre.body.appendChild(fa); } if (ptk && ptk.parentNode !== pre.body) { pre.body.appendChild(ptk); }
      var sk = $('fa-skip'), rs = $('fa-resume'); if (sk && sk.parentNode !== tut) { tut.appendChild(sk); } if (rs && rs.parentNode !== tut) { tut.appendChild(rs); }
      var m = said(), parts = said.parts || []; // the ear hears only what is new, once
      if (m && m !== known) { var fresh = parts.filter(function (t) { return heard.indexOf(t) < 0; }); if (pre.hidden) { hide(call, false); if (fresh.length) { ear.textContent = fresh.join(' · '); } } echo('preceptor', 'Preceptor · ' + (fresh.join(' · ') || m)); }
      heard = parts; if (!m) { hide(call, true); } known = m;
      // Tutorial panel: inside the Welcome voice, with the tour's real state
      var FA = root.AtlasFirstAdventure, stored = ''; try { stored = root.localStorage.getItem('preceptoros.tour') || ''; } catch (e) { stored = ''; }
      var step = FA && FA.now ? FA.now() : '', active = stored !== 'skipped' && stored !== 'done' && step && step !== 'play';
      var vs = $('voices'), home = vs && vs.querySelector(':scope > li:not(#sh-tut)'); if (home && tut.nextSibling !== home) { vs.insertBefore(tut, home); }
      var line = tour(stored, step, FA && FA.IDS ? FA.IDS.length : 8, FA && FA.index ? FA.index(step) : 0); if (tl.textContent !== line) { tl.textContent = line; }
      hide(cont, !active); hide(sk, !active); hide(rs, stored !== 'skipped' && stored !== 'done');
      // Quest's «!» and the Players/Nodes chip (unknown is «?», never 0)
      var T = root.AtlasTopBar, k = T && T.ready ? T.ready() : 0; hide(bang, !k);
      var c = counts(), w = 'Crabs ' + c.p + '\nNodes ' + c.q; if (pn.dataset.bh !== w) { word(pn, w, c.line + ' Open the Players and Nodes panel.'); }
      if (!quest.hidden && quest.dataset.k !== String(k)) { quest.dataset.k = String(k); quest.fill(); }
      // Chat's channel choice
      var v = $('voices'), cv = chan ? chan.value : 'public';
      var talking = !!v && v.dataset.activeCategory === 'Communication'; hide(seg, !talking);
      if (talking) { var hd = v.querySelector('.sheet-head'); if (hd && seg.previousSibling !== hd) { hd.parentNode.insertBefore(seg, hd.nextSibling); } }
      [].forEach.call(seg.querySelectorAll('button'), function (x) { attr(x, 'aria-pressed', String(x.dataset.v === cv)); });
      var ot = cv === 'radio' ? 'Radio' : cv === 'echoes' ? 'Echoes' : ''; if (other.textContent !== ot) { other.textContent = ot; } hide(other, !ot);
      // notices that used to float on the map: quiet for the eye, kept in their live regions, recorded as echoes
      ['tb-line', 'gestation-said'].forEach(function (id) { var e = $(id), t = e && e.textContent.trim(); if (t && notes[id] !== t) { notes[id] = t; echo('notice', t); } });
    }
    var q = false; function soon() { if (q) { return; } q = true; root.requestAnimationFrame(function () { q = false; api.passes = (api.passes || 0) + 1; pass(); }); }
    function title(m) { var t = m.target.nodeType === 1 ? m.target : m.target.parentNode; return !!t && t.id === 'map-h'; } // the place name changes as the crab walks: not ours
    new root.MutationObserver(function (ms) { if (!ms.every(title)) { soon(); } }).observe(doc.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'aria-pressed', 'aria-expanded', 'disabled'] });
    root.addEventListener('resize', soon); if (root.ResizeObserver) { new root.ResizeObserver(soon).observe($('gamepad')); }
    doc.addEventListener('keydown', function (e) { if (e.key !== 'Escape') { return; } [lore, quest, pre].forEach(function (s) { shut(s, !s.hidden); });
      ['online-players', 'online-nodes'].forEach(function (id) { var o = $(id), t = $(id + '-toggle'); if (o && !o.hidden) { o.hidden = true; if (t) { t.setAttribute('aria-expanded', 'false'); } pn.setAttribute('aria-expanded', 'false'); } }); }); // Players/Nodes closes like every panel
    doc.addEventListener('pointerdown', function (e) { if (e.target && e.target.id === 'surface') { [lore, quest, pre].forEach(function (s) { shut(s, false); }); } });
    pass(); return true;
  }
  if (!mount() && root.MutationObserver) { var mo = new root.MutationObserver(function () { if (mount()) { mo.disconnect(); } }); mo.observe(doc.body, { childList: true, subtree: true }); }
})(typeof window !== 'undefined' ? window : globalThis);
