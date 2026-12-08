// The node's desk (Soberano commission 2026-12-08, local prototype; reshaped the same night: «for now, what belongs to
// our web: the game and the Lore»): the node page (node_page.js) shown as four tabs — Dashboard, Wallet, Metrics, Lore
// — in the one central panel, with a way back to the map that puts focus on the node again. Every value carries its
// state in words: MEASURED (the heartbeat or the map the page draws), REPORTED (what the gateway or the owner's profile
// says), SAMPLE (example text, only on a loopback page with ?node-sample=1), DESIGNED, or NO_DATA with its cause.
// Wallet is the owner's address as plain text, shown and never checked, linked or connected. API Keys come back with
// their button once a user can verifiably connect a local AI to another user's through keys (owner, 2026-12-08).
// Map door: each node tower drawn by node_beacon.js gets a focusable spot over it, so Tab reaches a node and Enter
// opens its desk.
(function (root) {
  'use strict';
  var TABS = [['dashboard', 'Overview'], ['wallet', 'Purse'], ['metrics', 'Pulse'], ['lore', 'Lore']]; // soft words, the same four parts (owner, 2026-12-08)
  // SAY: how each state reads on the page; the machine keeps the word in data-state. NO_DATA stays NO_DATA, kindly.
  var SAY = { MEASURED: 'seen now', REPORTED: 'as told', SAMPLE: 'example', DESIGNED: 'planned', NO_DATA: 'not known yet · NO_DATA' };
  // Pure: sampleOn(loc) → example text only on loopback with ?node-sample=1; never on the public site.
  function sampleOn(loc) { return !!loc && /^(127\.0\.0\.1|localhost)$/.test(loc.hostname || '') && /[?&]node-sample=1(&|$)/.test(loc.search || ''); }
  // Pure: hexDist(a, b) → axial hex distance. days(since, today) → whole days between two ISO dates, or null.
  function hexDist(a, b) { var dq = a.q - b.q, dr = a.r - b.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; }
  function days(since, today) { var a = Date.parse(since), b = Date.parse(today); return isFinite(a) && isFinite(b) && b >= a ? Math.floor((b - a) / 864e5) : null; }
  var NONE = function (cause) { return { value: 'NO_DATA', state: 'NO_DATA', cause: cause }; };
  // Pure: model(n, o) → what each tab says. n: the node row; o: { sample, services, wallet, talks, today, map } where
  // map (read from the map the page draws, or null) = { near: { name, d }, guardian: { name, quirk, yields, house, d },
  // capital: d, guardians: count within 6 hexes }.
  function model(n, o) {
    o = o || {}; var live = n.seal === 'LIVE', M = o.map || null, g = M && M.guardian, m = {};
    var caps = (o.services || []).length ? o.services.map(function (s) { return { value: s, state: 'REPORTED' }; }) : null;
    m.dashboard = [
      { label: 'Awake', value: live ? 'Yes · its heartbeat is here now' : 'Sleeping · no heartbeat now; its place stays on the map', state: 'MEASURED' },
      { label: 'Arrived', value: (n.since || 'NO_DATA') + ' · card ' + (n.cedula || 'NO_DATA') + ' · parcel ' + n.q + ', ' + n.r, state: 'REPORTED' },
      M && M.near ? { label: 'Neighbourhood', value: 'Near the ' + M.near.name + ' · ' + M.near.d + ' hex' + (M.near.d === 1 ? '' : 'es'), state: 'MEASURED' } : Object.assign({ label: 'Neighbourhood' }, NONE('map_not_ready')),
      { label: 'It offers', list: caps, value: caps ? '' : 'NO_DATA', state: caps ? 'REPORTED' : 'NO_DATA', cause: caps ? null : 'node_offers_not_declared' },
      { label: 'Talk', value: o.talks ? 'The gateway\'s rack assistant answers from here; it is not this node\'s own AI' : 'NO_DATA', state: o.talks ? 'REPORTED' : 'NO_DATA', cause: o.talks ? null : 'no_public_ai_route_declared' }
    ];
    var w = typeof o.wallet === 'string' && o.wallet ? { value: o.wallet, state: 'REPORTED' } : o.sample ? { value: 'example-address · not a real one', state: 'SAMPLE' } : NONE('wallet_not_published');
    m.wallet = [Object.assign({ label: 'Its address', note: w.state === 'REPORTED' ? 'published by the node\'s owner' : '' }, w),
      { label: 'Shown as written', value: 'Exactly as its owner wrote it. This page never links it, checks a balance or connects anything.', state: 'DESIGNED' }];
    var d = days(n.since, o.today);
    m.metrics = [
      { label: 'Heartbeat', value: live ? 'beating' : 'resting', state: 'MEASURED' },
      d == null ? Object.assign({ label: 'On the map' }, NONE('admission_date_unknown')) : { label: 'On the map', value: d + ' day' + (d === 1 ? '' : 's') + ' since ' + n.since, state: 'REPORTED' },
      M ? { label: 'From the Capital', value: M.capital + ' hex' + (M.capital === 1 ? '' : 'es'), state: 'MEASURED' } : Object.assign({ label: 'From the Capital' }, NONE('map_not_ready')),
      M ? { label: 'Guardians nearby', value: M.guardians + ' within 6 hexes', state: 'MEASURED' } : Object.assign({ label: 'Guardians nearby' }, NONE('map_not_ready'))
    ];
    m.lore = [
      g ? { label: 'Neighbour', value: g.name + ' · ' + g.quirk + ' · ' + g.d + ' hexes away, at the ' + g.house, state: 'MEASURED' } : Object.assign({ label: 'Neighbour' }, NONE('no_guardian_near')),
      g ? { label: 'Its lost note', value: 'Every guardian keeps one lost note of the sea. Won back, it says: «' + g.yields + '»', state: 'REPORTED' } : Object.assign({ label: 'Its lost note' }, NONE('no_guardian_near')),
      { label: 'Lantern', value: live ? 'Lit: Acho hears this lamp, so the node is really here' : 'Dark: Acho dozes by it until the heartbeat returns', state: 'MEASURED' },
      { label: 'The song', value: 'Nine notes, one song: each guardian\'s note is a harmonic that comes home to the shell (the Song of the Shell)', state: 'DESIGNED' }
    ];
    return m;
  }
  var api = { TABS: TABS, SAY: SAY, sampleOn: sampleOn, hexDist: hexDist, days: days, model: model };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasNodeDesk = api;
  var doc = root.document; if (!doc) { return; }
  if (!doc.getElementById('nd-css')) { var css = doc.createElement('link'); css.id = 'nd-css'; css.rel = 'stylesheet'; css.href = '/game/node_desk.css'; doc.head.appendChild(css); }
  function el(t, c, s, at) { var e = doc.createElement(t); if (c) { e.className = c; } if (s != null) { e.textContent = s; } Object.keys(at || {}).forEach(function (k) { e.setAttribute(k, at[k]); }); return e; }
  function rows(list) {
    var dl = el('dl', 'nd-rows');
    list.forEach(function (x) {
      var dd = el('dd'); dl.appendChild(el('dt', null, x.label)); dl.appendChild(dd);
      if (x.list) { var ul = el('ul', 'nd-list'); x.list.forEach(function (i) { ul.appendChild(el('li', null, i.value)); }); dd.appendChild(ul); }
      else { dd.appendChild(el('span', 'nd-value', x.value)); }
      if (x.note) { dd.appendChild(el('span', 'nd-note', x.note)); }
      dd.appendChild(el('span', 'nd-state', (SAY[x.state] || x.state.toLowerCase()) + (x.cause ? ' · ' + x.cause : ''), { 'data-state': x.state }));
    });
    return dl;
  }
  // read(n) → what the drawn map says around the node (the same marks, names and guardians the city uses), or null.
  function read(n) {
    var MP = root.AtlasMapPainter, V = MP && MP.view && MP.view(), L = V && V.world && V.world.markList, T = root.AtlasSilentTide, TP = root.AtlasTownPlan;
    if (!L || !L.length || !Number.isInteger(n.q)) { return null; }
    var near = null, guard = null, count = 0, c = TP && TP.CAPITAL || { q: 0, r: 0 };
    L.forEach(function (mk) { var d = hexDist(n, mk); if (!near || d < near.d) { near = { mk: mk, d: d }; } if (mk.fog && T && T.KIN[mk.id]) { if (d <= 6) { count++; } if (!guard || d < guard.d) { guard = { mk: mk, d: d }; } } });
    var nm = function (mk) { var t = mk.name || String(mk.id).replace(/-/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); }, who = guard && T.guardian(guard.mk.id, 'b:' + guard.mk.id + ':' + guard.mk.q + ',' + guard.mk.r);
    return { near: near && { name: nm(near.mk), d: near.d }, capital: hexDist(n, c), guardians: count,
      guardian: who && { name: who.name, quirk: who.quirk, yields: who.yields, house: nm(guard.mk), d: guard.d } };
  }
  // render(page, n, ctx): the desk in the node page's body. ctx: { name, services, talks, url, talk() }
  var last = {};
  function render(page, n, ctx) {
    var body = page.body, S = sampleOn(root.location), m = model(n, { sample: S, services: ctx.services, wallet: ctx.wallet, talks: ctx.talks, today: new Date().toISOString().slice(0, 10), map: read(n) });
    while (body.firstChild) { body.removeChild(body.firstChild); }
    var top = el('div', 'nd-top'), back = el('button', 'nd-back', '← Back to the map', { type: 'button' });
    back.addEventListener('click', function () { root.AtlasShell.shut(page, true); });
    top.appendChild(back); top.appendChild(el('p', 'nd-seal', (n.seal === 'LIVE' ? '● LIVE' : '○ Asleep'), { 'data-live': n.seal === 'LIVE' ? '1' : '0' }));
    body.appendChild(top);
    if (S) { body.appendChild(el('p', 'nd-sample', 'Example text for this local preview, where a node has published none yet', { role: 'note' })); }
    var list = el('div', 'nd-tabs', null, { role: 'tablist', 'aria-label': ctx.name + ' desk' }), panes = [], tabs = [], at = last[n.id] || 'dashboard';
    function choose(id, focus) {
      last[n.id] = id; page.dataset.tab = id;
      tabs.forEach(function (t) { var on = t.dataset.tab === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) { t.focus(); } });
      panes.forEach(function (p) { p.hidden = p.dataset.tab !== id; });
    }
    TABS.forEach(function (t, i) {
      var b = el('button', 'nd-tab', null, { type: 'button', role: 'tab', id: 'nd-tab-' + t[0], 'aria-controls': 'nd-pane-' + t[0], 'data-tab': t[0] });
      b.appendChild(el('span', 'nd-ic nd-ic-' + t[0], null, { 'aria-hidden': 'true' })); b.appendChild(el('span', 'nd-tl', t[1]));
      b.addEventListener('click', function () { choose(t[0], true); });
      b.addEventListener('keydown', function (e) {
        var j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
        if (j == null) { return; } e.preventDefault(); choose(TABS[(j + TABS.length) % TABS.length][0], true);
      });
      tabs.push(b); list.appendChild(b);
      var p = el('section', 'nd-pane', null, { role: 'tabpanel', id: 'nd-pane-' + t[0], 'aria-labelledby': 'nd-tab-' + t[0], tabindex: '0', 'data-tab': t[0] });
      p.appendChild(el('h3', 'nd-h', t[1])); p.appendChild(rows(m[t[0]]));
      if (t[0] === 'dashboard' && ctx.talks && ctx.talk) { var tk = el('button', 'sh-row', 'Talk to the rack assistant', { type: 'button' }); tk.addEventListener('click', ctx.talk); p.appendChild(tk); }
      if (t[0] === 'dashboard') { var a = el('a', 'np-link', 'Link to ' + ctx.name + '\'s page'); a.href = ctx.url; p.appendChild(a); }
      panes.push(p);
    });
    body.appendChild(list); panes.forEach(function (p) { body.appendChild(p); }); choose(at, false);
    page.dataset.node = n.id; page.dataset.sample = S ? '1' : '0';
  }
  // The map door: a focusable spot over each node tower (node_beacon.js hits, canvas pixels → CSS pixels).
  var box = null, spots = {}, queued = 0, spotSig = '';
  function spot(id) { return spots[id] || null; }
  function place() {
    queued = 0; var B = root.AtlasNodeBeacon, sf = doc.getElementById('surface'), st = doc.getElementById('stage'); if (!B || !B.hits || !sf || !st) { return; }
    if (!box) { box = el('div', 'nd-spots', null, { 'aria-label': 'Nodes on the map' }); box.id = 'node-spots'; sf.insertAdjacentElement('afterend', box); }
    var hs = B.hits(), sig = root.innerWidth + 'x' + root.innerHeight + ':' + hs.map(function (h) { return h.n && h.n.id + '@' + Math.round(h.x0) + ',' + Math.round(h.y0) + ',' + Math.round(h.x1) + ',' + Math.round(h.y1); }).join(';');
    if (sig === spotSig) { return; } spotSig = sig; // nothing moved: no layout read, no style write
    var r = sf.getBoundingClientRect(), s0 = st.getBoundingClientRect(), k = r.width ? r.width / sf.width : 1, seen = {};
    hs.forEach(function (h) {
      var n = h.n; if (!n || n.principal || typeof n.id !== 'string' || seen[n.id]) { return; } seen[n.id] = 1;
      var b = spots[n.id], nm = B.NAMES[n.id] || (n.profile && n.profile.name) || n.id;
      if (!b) { b = spots[n.id] = el('button', 'nd-spot', null, { type: 'button', 'data-node': n.id }); b.addEventListener('click', function () { doc.dispatchEvent(new root.CustomEvent('world:node-selected', { detail: { node: b.node } })); }); box.appendChild(b); }
      b.node = n; b.setAttribute('aria-label', 'Node ' + nm + ' · ' + (n.seal === 'LIVE' ? 'LIVE' : 'asleep') + ' · open its desk');
      b.style.left = Math.round(r.left - s0.left + h.x0 * k) + 'px'; b.style.top = Math.round(r.top - s0.top + h.y0 * k) + 'px';
      b.style.width = Math.max(44, Math.round((h.x1 - h.x0) * k)) + 'px'; b.style.height = Math.max(44, Math.round((h.y1 - h.y0) * k)) + 'px';
    });
    Object.keys(spots).forEach(function (id) { if (!seen[id] && doc.activeElement !== spots[id]) { spots[id].remove(); delete spots[id]; } });
  }
  function watch() { var sf = doc.getElementById('surface'); if (!sf) { return false; } sf.addEventListener('visitor:draw', function () { if (!queued) { queued = root.requestAnimationFrame(place); } }); root.addEventListener('resize', function () { root.requestAnimationFrame(place); }); return true; }
  if (!watch() && root.MutationObserver) { var mo = new root.MutationObserver(function () { if (watch()) { mo.disconnect(); } }); mo.observe(doc.documentElement, { childList: true, subtree: true }); }
  api.render = render; api.spot = spot; api.place = place;
})(typeof window !== 'undefined' ? window : globalThis);
