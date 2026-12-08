// The node's desk (Soberano commission 2026-12-08, local prototype): the node page (node_page.js) shown as five tabs —
// Dashboard, Wallet, Metrics, Boxes, API Keys — in the one central panel, with a way back to the map that puts focus
// on the node again. Every value carries its state in words: MEASURED (a heartbeat the page reads), REPORTED (what
// the gateway or the owner's profile says), SAMPLE (example data, only on a loopback page with ?node-sample=1) or
// NO_DATA with its cause. Never a secret, an address, a private endpoint or a rack detail; no wallet is ever connected;
// keys are drawn redacted and are issued in the APP. Map door: each node tower drawn by node_beacon.js gets a
// focusable spot over it, so Tab reaches a node and Enter opens its desk.
(function (root) {
  'use strict';
  var TABS = [['dashboard', 'Dashboard'], ['wallet', 'Wallet'], ['metrics', 'Metrics'], ['boxes', 'Boxes'], ['keys', 'API Keys']];
  // Pure: sampleOn(loc) → example data only on loopback with ?node-sample=1; never on the public site.
  function sampleOn(loc) { return !!loc && /^(127\.0\.0\.1|localhost)$/.test(loc.hostname || '') && /[?&]node-sample=1(&|$)/.test(loc.search || ''); }
  // Pure: rng(id) → a seeded generator (FNV-1a then xorshift): the same node always shows the same example.
  function rng(id) {
    var h = 2166136261; String(id).split('').forEach(function (c) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; });
    return function () { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; };
  }
  function pick(r, list) { return list[Math.floor(r() * list.length)]; }
  var CAPS = ['Map chunks', 'Echo relay', 'Wave replays', 'Story voice', 'Tide archive', 'Lantern beacon'];
  var NONE = function (cause) { return { value: 'NO_DATA', state: 'NO_DATA', cause: cause }; };
  // Pure: model(n, o) → what each tab says. n: the node row (id, seal, since, cedula, q, r, profile); o: { sample,
  // services (declared by the owner's profile), talks (a declared route) }.
  function model(n, o) {
    o = o || {}; var live = n.seal === 'LIVE', S = !!o.sample, r = rng(n.id), m = {};
    var caps = (o.services || []).length ? o.services.map(function (s) { return { value: s, state: 'REPORTED' }; }) : null;
    if (!caps && S) { var a = Math.floor(r() * CAPS.length), k = 2 + Math.floor(r() * 3); caps = []; for (var i = 0; i < k; i++) { caps.push({ value: CAPS[(a + i) % CAPS.length], state: 'SAMPLE' }); } }
    m.dashboard = [
      { label: 'Status', value: live ? 'LIVE · heartbeat measured now' : 'Asleep · no heartbeat now', state: 'MEASURED' },
      { label: 'Admitted', value: (n.since || 'NO_DATA') + ' · card ' + (n.cedula || 'NO_DATA') + ' · parcel ' + n.q + ', ' + n.r, state: 'REPORTED' },
      { label: 'Capabilities', list: caps, value: caps ? '' : 'NO_DATA', state: caps ? caps[0].state : 'NO_DATA', cause: caps ? null : 'node_capabilities_not_declared' },
      S ? { label: 'Last receipt', value: pick(r, ['wave replay verified', 'map chunk served', 'echo relayed']) + ' · 2026-12-0' + (1 + Math.floor(r() * 7)) + ' · sample:' + Math.floor(r() * 65536).toString(16).padStart(4, '0'), state: 'SAMPLE' }
        : Object.assign({ label: 'Last receipt' }, NONE('node_receipts_not_published')),
      { label: 'Routing', value: 'DESIGNED · Hexelion would send work by declared capability to nodes that come and go; this page only shows what this node declares', state: 'DESIGNED' },
      { label: 'Talk', value: o.talks ? 'The gateway\'s rack assistant answers from here; it is not this node\'s own AI' : 'NO_DATA', state: o.talks ? 'REPORTED' : 'NO_DATA', cause: o.talks ? null : 'no_public_ai_route_declared' }
    ];
    m.wallet = S ? [
      { label: 'Copper', value: String(100 + Math.floor(r() * 900)), state: 'SAMPLE' },
      { label: 'Light', value: String(Math.floor(r() * 300)), state: 'SAMPLE' },
      { label: 'Recent', list: [0, 1, 2].map(function (j) { return { value: pick(r, ['+40 copper · guardian loot', '−50 copper · reef summon', '+100 copper · beacon', '+20 light · quest']) + ' · day ' + (j + 1), state: 'SAMPLE' }; }), state: 'SAMPLE' },
      { label: 'Wallet', value: 'Read only · no wallet is connected, and this page never connects one', state: 'DESIGNED' }
    ] : [Object.assign({ label: 'Balance' }, NONE('wallet_not_connected')), { label: 'Wallet', value: 'Read only · no wallet is connected, and this page never connects one', state: 'DESIGNED' }];
    function series(base, spread) { var out = []; for (var j = 0; j < 12; j++) { out.push(Math.max(0, Math.round(base + (r() - 0.5) * spread))); } return out; }
    m.metrics = S ? [
      { label: 'Load', unit: '%', series: series(20 + r() * 50, 30), state: 'SAMPLE' },
      { label: 'Latency', unit: ' ms', series: series(40 + r() * 160, 80), state: 'SAMPLE' },
      { label: 'Availability', unit: '%', series: series(96 + r() * 3, 3).map(function (x) { return Math.min(100, x); }), state: 'SAMPLE' }
    ] : ['Load', 'Latency', 'Availability'].map(function (l) { return Object.assign({ label: l }, NONE('node_metrics_not_published')); });
    var declared = caps && caps[0].state === 'REPORTED'; // what the owner declares wins over any example
    m.boxes = declared ? caps.map(function (c) { return { label: c.value, value: 'declared · state NO_DATA', state: 'REPORTED', cause: 'service_state_not_published' }; })
      : S ? ['Public page', 'Echo relay', 'Map chunk cache', 'Replay store'].slice(0, 2 + Math.floor(r() * 3)).map(function (b) { return { label: b, value: pick(r, ['running', 'idle', 'paused']) + ' · ' + (1 + Math.floor(r() * 4)) + ' of 4 shares', state: 'SAMPLE' }; })
      : [Object.assign({ label: 'Services' }, NONE('node_services_not_published'))];
    m.keys = [{ label: S ? 'Example key' : 'Keys', value: S ? 'pk_sample_' + '•'.repeat(12) + Math.floor(r() * 65536).toString(16).padStart(4, '0') : 'NO_DATA', state: S ? 'MOCK' : 'NO_DATA', cause: S ? null : 'keys_live_in_the_app' },
      { label: 'Issue a key', value: 'Only in the APP, on the node itself. The web never shows a full key.', state: 'DESIGNED' }];
    return m;
  }
  var api = { TABS: TABS, sampleOn: sampleOn, rng: rng, model: model };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasNodeDesk = api;
  var doc = root.document; if (!doc) { return; }
  if (!doc.getElementById('nd-css')) { var css = doc.createElement('link'); css.id = 'nd-css'; css.rel = 'stylesheet'; css.href = '/game/node_desk.css'; doc.head.appendChild(css); }
  function el(t, c, s, at) { var e = doc.createElement(t); if (c) { e.className = c; } if (s != null) { e.textContent = s; } Object.keys(at || {}).forEach(function (k) { e.setAttribute(k, at[k]); }); return e; }
  function spark(series, unit, label) { // a line of the last twelve values: the numbers are also said in words
    var svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'), max = Math.max.apply(null, series.concat([1])), pts = series.map(function (v, i) { return (i * 10) + ',' + (30 - v / max * 26).toFixed(1); }).join(' ');
    svg.setAttribute('viewBox', '0 0 110 32'); svg.setAttribute('class', 'nd-spark'); svg.setAttribute('aria-hidden', 'true');
    var pl = doc.createElementNS('http://www.w3.org/2000/svg', 'polyline'); pl.setAttribute('points', pts); pl.setAttribute('fill', 'none'); pl.setAttribute('stroke', 'currentColor'); pl.setAttribute('stroke-width', '2'); svg.appendChild(pl);
    var wrap = el('div', 'nd-metric'); wrap.appendChild(svg);
    wrap.appendChild(el('p', 'nd-said', label + ' now ' + series[series.length - 1] + unit + ' · lowest ' + Math.min.apply(null, series) + unit + ' · highest ' + max + unit + ' over the last 12 samples'));
    return wrap;
  }
  function rows(list) {
    var dl = el('dl', 'nd-rows');
    list.forEach(function (x) {
      var dd = el('dd'); dl.appendChild(el('dt', null, x.label)); dl.appendChild(dd);
      if (x.series) { dd.appendChild(spark(x.series, x.unit, x.label)); }
      else if (x.list) { var ul = el('ul', 'nd-list'); x.list.forEach(function (i) { ul.appendChild(el('li', null, i.value)); }); dd.appendChild(ul); }
      else { dd.appendChild(el('span', 'nd-value', x.value)); }
      dd.appendChild(el('span', 'nd-state', x.state + (x.cause ? ' · ' + x.cause : ''), { 'data-state': x.state }));
    });
    return dl;
  }
  // render(page, n, ctx): the desk in the node page's body. ctx: { name, services, talks, url, talk() }
  var last = {};
  function render(page, n, ctx) {
    var body = page.body, S = sampleOn(root.location), m = model(n, { sample: S, services: ctx.services, talks: ctx.talks });
    while (body.firstChild) { body.removeChild(body.firstChild); }
    var top = el('div', 'nd-top'), back = el('button', 'nd-back', '← Back to the map', { type: 'button' });
    back.addEventListener('click', function () { root.AtlasShell.shut(page, true); });
    top.appendChild(back); top.appendChild(el('p', 'nd-seal', (n.seal === 'LIVE' ? '● LIVE' : '○ Asleep'), { 'data-live': n.seal === 'LIVE' ? '1' : '0' }));
    body.appendChild(top);
    if (S) { body.appendChild(el('p', 'nd-sample', 'SAMPLE DATA · example values for this local prototype, not measured', { role: 'note' })); }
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
  var box = null, spots = {}, queued = 0;
  function spot(id) { return spots[id] || null; }
  function place() {
    queued = 0; var B = root.AtlasNodeBeacon, sf = doc.getElementById('surface'), st = doc.getElementById('stage'); if (!B || !B.hits || !sf || !st) { return; }
    if (!box) { box = el('div', 'nd-spots', null, { 'aria-label': 'Nodes on the map' }); box.id = 'node-spots'; sf.insertAdjacentElement('afterend', box); }
    var r = sf.getBoundingClientRect(), s0 = st.getBoundingClientRect(), k = r.width ? r.width / sf.width : 1, seen = {};
    B.hits().forEach(function (h) {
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
