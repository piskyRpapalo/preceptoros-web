// Army Master (Sovereign via ORC03, Mesa #62 #7292254414, 2026-11-30): Army is one central panel, read top to bottom as
// Gestation → Summon → Workshop → My Waves. This piece adds only Gestation and the hatch inside Army; the rest are
// the existing pieces (visitor_play's call, army_plates' Workshop and Waves), reordered by army_master.css.
// One clock: the eggs here read gestation_toast's own view() on its «gestation:paint», never a second timer. One hatch:
// visitor_play hatches (game.hatch) and announces «visitor:hatched»; this piece shows the reveal inside Army, never
// over the map. No floating gestation on the map: the Army button holds a static indicator (eggs gestating, waves that
// wait), and a wave hatched while Army is closed is shown when Army opens.
// Closing Army removes the paint listener and closes a running reveal (its frame loop stops); reopening repaints from
// the existing state. No network, no storage, no game rules. Loaded by beauty_hud.js.
(function (root) {
  'use strict';
  var doc = root.document;
  // Pure: isOpen(hidden, category) → whether the Army panel is the one on screen.
  function isOpen(hidden, cat) { return !hidden && cat === 'Army'; }
  // Pure: waiting(n) → the words that say a hatched wave waits in Army.
  function waiting(n) { return n > 0 ? n + (n === 1 ? ' new wave' : ' new waves') + ' to meet in Army' : ''; }
  // Pure: badge(eggs, waves) → what the Army button's static indicator says (its aria-describedby): eggs that gestate
  // and hatched waves that wait. The floating map pill is gone (ORC03, 2026-11-30): this is the only sign on the map.
  function badge(eggs, waves) { var w = []; if (eggs > 0) { w.push(eggs + (eggs === 1 ? ' egg gestating' : ' eggs gestating')); } if (waves > 0) { w.push(waiting(waves)); } return w.join(' · '); }
  // Pure: egg(e) → the card's accessible line: the clock's own words and share.
  function egg(e) { return 'Egg ' + e.seq + ' · ' + e.words + ' · ' + e.share + ' % gestated'; }

  var voices = null, box = null, gest = null, list = null, host = null, note = null, desc = null, army = null, pill = null, seen = true;
  var open = false, queue = [], shown = null;

  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) { e.className = cls; } if (text != null) { e.textContent = text; } return e; }
  function paint() {
    var G = root.AtlasGestation, v = G && G.view ? G.view() : [];
    gest.hidden = !v.length && !shown;
    var have = list.children;
    while (have.length > v.length) { list.removeChild(list.lastChild); }
    v.forEach(function (e, i) {
      var li = have[i];
      if (!li) {
        li = el('li', 'am-egg'); li.setAttribute('role', 'img');
        li.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="am-shell" d="' + (G.EGG || '') + '"/><path class="am-ring" pathLength="100" d="' + (G.EGG || '') + '"/></svg><span class="am-words"></span>';
        list.appendChild(li);
      }
      li.dataset.tc = e.tc; li.setAttribute('aria-label', egg(e));
      li.querySelector('.am-ring').style.strokeDasharray = e.share + ' 100';
      li.querySelector('.am-words').textContent = e.words;
    });
    // On Summon the gestation sits under the call, so a new egg is out of sight on a phone: a pill pinned to the panel's
    // foot names it and brings it into view; it hides while the gestation itself is on screen (2026-12-06).
    if (!pill) { return; }
    var t = v.length ? (v.length === 1 ? 'Egg ' + v[0].seq : v.length + ' eggs') + ' · ' + v[0].words + ' · see it' : '';
    pill.hidden = !t || seen; if (t && pill.lastChild.textContent !== t) { pill.lastChild.textContent = t; pill.setAttribute('aria-label', v.map(egg).join('; ') + '. Show the gestation.'); }
  }
  function mark() {
    var G = root.AtlasGestation, n = G && G.view ? G.view().length : 0, words = badge(n, queue.length);
    if (desc.textContent !== words) { desc.textContent = words; }
    if (!army) { return; }
    if (queue.length) { army.dataset.am = String(queue.length); } else { delete army.dataset.am; }
    if (n) { army.dataset.amEgg = String(n); } else { delete army.dataset.amEgg; }
  }
  function next() {
    shown = null;
    if (!open || !queue.length || !root.AtlasHatchReveal) { mark(); paint(); return; }
    var state = queue[0]; mark(); gest.hidden = false;
    shown = { state: state, h: null };
    var me = shown;
    root.AtlasHatchReveal.show(state, function (t) { note.textContent = t; }, host, function () {
      if (shown !== me) { return; } // closed with the panel: it waits for the next opening
      queue.shift(); next();
      var f = box && box.querySelector('button:not(:disabled)'); if (f && open) { f.focus(); }
    }).then(function (h) { if (shown === me) { me.h = h; } else if (h && h.cierra) { h.cierra(); } });
  }
  function onHatched(ev) { var s = ev.detail && ev.detail.state; if (!s || !s.hatched) { return; } queue.push(s); if (open && !shown) { next(); } else { mark(); } }
  function set(now) {
    if (now === open) { return; }
    open = now; doc.documentElement.classList.toggle('am-open', open);
    if (open) { box.addEventListener('gestation:paint', paint); paint(); box.dispatchEvent(new root.CustomEvent('army:open')); next(); return; } // army_plates draws My Waves now
    box.removeEventListener('gestation:paint', paint);
    var s = shown; shown = null; if (s && s.h && s.h.cierra) { s.h.cierra(); } // its rAF stops; the wave stays queued
    mark();
  }
  // Compact Army v2 (owner 2026-12-03: «the normal Army experience fits one visible panel on mobile»). One segmented
  // bar, Summon · Fights · Waves, shows one group at a time (army_master.css hides the others); the purse, the
  // gestation and a hatch stay in sight on all three. Nothing is removed: each control is one press away.
  var TABS = [['summon', 'Summon'], ['fights', 'Fights'], ['waves', 'Waves']], tab = 'summon', bar = null;
  // Pure: pick(name) → a known tab name, Summon otherwise.
  function pick(name) { return TABS.some(function (t) { return t[0] === name; }) ? name : 'summon'; }
  function show(name) {
    tab = pick(name); voices.dataset.amTab = tab;
    [].forEach.call(bar.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.tab === tab)); });
  }
  function tabs(house) {
    if (bar && bar.isConnected) { return; }
    bar = el('div', 'am-tabs'); bar.id = 'am-tabs'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Army sections');
    TABS.forEach(function (t) { var b = el('button', 'am-tab', t[1]); b.type = 'button'; b.dataset.tab = t[0]; b.addEventListener('click', function () { show(t[0]); }); bar.append(b); });
    var who = house.querySelector('.who'); house.insertBefore(bar, who ? who.nextSibling : house.firstChild); show(tab);
  }
  function check() { set(isOpen(voices.hidden, voices.dataset.activeCategory)); }

  function mount() {
    voices = doc.getElementById('voices'); box = doc.getElementById('visitor-play');
    var house = box && box.closest('li'); army = doc.querySelector('#gamepad [data-cat=Army]');
    if (!voices || !house || doc.getElementById('am-gest')) { return !!doc.getElementById('am-gest'); }
    gest = el('section', 'am-gest'); gest.id = 'am-gest'; gest.hidden = true; gest.setAttribute('aria-labelledby', 'am-gest-h');
    var h = el('h3', null, 'Gestation'); h.id = 'am-gest-h';
    list = el('ul', 'am-eggs'); host = el('div', 'am-hatch');
    note = el('p', 'am-note'); note.id = 'am-note'; note.setAttribute('role', 'status'); note.setAttribute('aria-live', 'polite');
    desc = el('span'); desc.id = 'am-desc'; desc.hidden = true; // read through aria-describedby, never shown or spoken live
    pill = el('button', 'am-pill'); pill.type = 'button'; pill.hidden = true;
    pill.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ((root.AtlasGestation || {}).EGG || '') + '"/></svg><span></span>';
    pill.addEventListener('click', function () { gest.scrollIntoView({ block: 'nearest', behavior: root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
    if (root.IntersectionObserver) { new root.IntersectionObserver(function (es) { seen = es[es.length - 1].intersectionRatio > 0.5; paint(); }, { threshold: [0, 0.5, 1] }).observe(gest); }
    gest.append(h, list, host); house.insertBefore(gest, box); house.append(note, desc, pill); tabs(house);
    if (army) { army.setAttribute('aria-describedby', 'am-desc'); }
    doc.documentElement.classList.add('am');
    box.addEventListener('visitor:hatched', onHatched);
    // the indicator follows the clock's own changes (start, term, hatched: gestation_toast's acho:event), never each second
    doc.addEventListener('acho:event', function (e) { var id = e.detail && e.detail.id; if (typeof id === 'string' && id.indexOf('egg/') === 0) { mark(); } });
    new root.MutationObserver(check).observe(voices, { attributes: true, attributeFilter: ['hidden', 'data-active-category'] });
    check(); return true;
  }
  var api = { isOpen: isOpen, waiting: waiting, badge: badge, egg: egg, pick: pick, TABS: TABS, show: function (n) { if (bar) { show(n); } return tab; } };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasArmyMaster = api;
  if (doc && doc.head && !doc.getElementById('gc-js')) { var g = el('script'); g.id = 'gc-js'; g.src = '/game/garrison_card.js'; doc.head.appendChild(g); } // captured buildings
  if (doc && doc.head && !doc.getElementById('am-css')) { var l = el('link'); l.id = 'am-css'; l.rel = 'stylesheet'; l.href = '/game/army_master.css'; doc.head.appendChild(l); }
  if (doc && root.MutationObserver && !mount()) {
    var mo = new root.MutationObserver(function () { if (mount()) { mo.disconnect(); } });
    mo.observe(doc.body, { childList: true, subtree: true });
  }
})(typeof window !== 'undefined' ? window : globalThis);
