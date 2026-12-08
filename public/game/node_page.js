// Each node is a living page (GO4H addendum §3, Mesa #62 #7295307930): touching a real node on the map opens its page
// in the one central panel (ow_shell.js). Real fields only: name, seal (LIVE only with a heartbeat in the last minutes),
// admitted since, parcel, its admission card and its main building. Everything else the owner publishes from the APP as
// preceptoros.node-profile/1 (PROPOSED, docs/node-profile-contract.md): plain text, https links on an allow-list, never
// HTML or script, never a credential. Until a node publishes one, each part says NO_DATA with its cause.
// Presence is not compute: a page on the map grants nobody the node's machine. Talk: only the route a node declares
// (node_beacon.js TALKS), opened by the visitor; any other node's AI is NO_DATA, never a simulated answer.
(function (root) {
  'use strict';
  var doc = root.document, MAX = { name: 48, role: 80, about: 480, item: 120, list: 6, links: 8, wallet: 120 };
  var HOSTS = ['github.com', 'gitlab.com', 'codeberg.org', 'linkedin.com', 'www.linkedin.com', 'preceptoros.org'];
  var PARTS = [['projects', 'Projects'], ['services', 'Public services'], ['missions', 'Missions'], ['workflows', 'Workflows'], ['collaborations', 'Collaborations']];
  function text(s, n) { return typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : ''; }
  // Pure: link(u) → the https URL when its host is on the allow-list, else ''.
  function link(u) {
    if (typeof u !== 'string' || u.length > 200) { return ''; }
    try { var x = new URL(u); return x.protocol === 'https:' && !x.username && !x.password && HOSTS.indexOf(x.hostname) >= 0 ? x.href : ''; } catch (e) { return ''; }
  }
  // Pure: clean(p) → { profile } with only the allowed fields, or { cause } when there is none or it is not ours.
  function clean(p) {
    if (!p || typeof p !== 'object') { return { cause: 'node_profile_not_published' }; }
    if (p.v !== 'preceptoros.node-profile/1') { return { cause: 'node_profile_unknown_version' }; }
    var out = { name: text(p.name, MAX.name), role: text(p.role, MAX.role), about: text(p.about, MAX.about), wallet: text(p.wallet, MAX.wallet), links: [] }; // wallet: the owner's address as plain text, shown and never checked
    (Array.isArray(p.links) ? p.links : []).slice(0, MAX.links).forEach(function (l) { var u = link(l && l.url); if (u) { out.links.push({ label: text(l.label, 40) || new URL(u).hostname, url: u }); } });
    PARTS.forEach(function (k) { out[k[0]] = (Array.isArray(p[k[0]]) ? p[k[0]] : []).slice(0, MAX.list).map(function (s) { return text(s, MAX.item); }).filter(Boolean); });
    return { profile: out };
  }
  // Pure: sections(n, building, talks, now) → [{ h, lines, links?, cause? }] in reading order; n is a node row.
  function sections(n, building, talks) {
    var live = n.seal === 'LIVE', c = clean(n.profile), p = c.profile, out = [];
    out.push({ h: 'Presence', lines: [live ? 'LIVE · its heartbeat is measured now' : 'Asleep · no heartbeat now; its place stays on the map',
      'Admitted since ' + (n.since || 'NO_DATA') + ' · card ' + (n.cedula || 'NO_DATA') + ' · parcel ' + n.q + ', ' + n.r,
      'Main building · ' + (building ? building : 'NO_DATA (persistent_building_projection_not_published)'),
      'Being on the map grants nobody this machine or its computing power.'] });
    out.push(p ? { h: 'About', lines: [p.name, p.role, p.about].filter(Boolean), links: p.links } : { h: 'About', lines: [], cause: c.cause });
    PARTS.forEach(function (k) { out.push(p && p[k[0]].length ? { h: k[1], lines: p[k[0]] } : { h: k[1], lines: [], cause: p ? 'none_published' : c.cause }); });
    // The only route today is the gateway's rack assistant (map_chat.js): never presented as this node's own AI.
    out.push(talks ? { h: 'Talk', lines: ['From this page you reach the gateway\'s rack assistant. It is not this node\'s own AI: its model and where it runs are NO_DATA (model_or_rag_provenance_unverified).'], talk: true, cause: 'per_node_ai_route_not_verified' }
      : { h: 'Talk', lines: [], cause: 'no_public_ai_route_declared' });
    return out;
  }
  var api = { clean: clean, link: link, sections: sections, truth: truth, HOSTS: HOSTS, MAX: MAX };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasNodePage = api;
  var page = null;
  function el(t, c, s) { var e = doc.createElement(t); if (c) { e.className = c; } if (s != null) { e.textContent = s; } return e; }
  // Pure: truth(n, last) → the node as the gateway reports it (/api/world-state via online_nodes.js): its card, parcel,
  // since and main building win over the beacon's map placement; the seal stays the heartbeat's.
  function truth(n, last) {
    var rows = last && Array.isArray(last.nodes) ? last.nodes : [], r = rows.filter(function (x) { return x && x.id === n.id; })[0] || {};
    var bs = last && Array.isArray(last.buildings) ? last.buildings : [], b = bs.filter(function (x) { return x && x.node === n.id && typeof x.id === 'string'; });
    return { node: Object.assign({}, n, { q: Number.isSafeInteger(r.q) ? r.q : n.q, r: Number.isSafeInteger(r.r) ? r.r : n.r, since: r.since || n.since, cedula: r.cedula || n.cedula, profile: r.profile || n.profile }),
      building: b.length === 1 ? b[0].id : b.length > 1 ? 'NO_DATA (' + b.length + ' buildings claim this node)' : '' };
  }
  function fill(n) {
    var B = root.AtlasNodeBeacon, O = root.AtlasOnlineNodes, t = truth(n, O && O.last); n = t.node; var nm = B && B.NAMES[n.id] || (clean(n.profile).profile || {}).name || n.id; // the owner's own name when published var b = t.building ? { id: t.building } : null;
    var h = doc.getElementById('node-page-h'); if (h) { h.textContent = nm + (n.seal === 'LIVE' ? ' · LIVE' : ' · asleep'); }
    var D = root.AtlasNodeDesk, url = '/openworld/?go=node&id=' + encodeURIComponent(n.id), pr = clean(n.profile).profile; // the desk: five tabs (node_desk.js)
    if (D && D.render) { D.render(page, n, { name: nm, url: url, services: pr ? pr.services : [], wallet: pr ? pr.wallet : '', talks: B && B.TALKS[n.id], talk: function () { root.AtlasShell.shut(page); B.open(n); } }); return; }
    var body = page.body; while (body.firstChild) { body.removeChild(body.firstChild); }
    sections(n, b && b.id, B && B.TALKS[n.id]).forEach(function (s) {
      var sec = el('section', 'np-part'); sec.appendChild(el('h3', null, s.h));
      s.lines.forEach(function (t) { sec.appendChild(el('p', null, t)); });
      (s.links || []).forEach(function (l) { var a = el('a', 'np-link', l.label); a.href = l.url; a.rel = 'noopener noreferrer nofollow'; a.target = '_blank'; sec.appendChild(a); });
      if (s.cause) { sec.appendChild(el('p', 'np-none', 'NO_DATA (' + s.cause + ')')); }
      if (s.talk) { var t = el('button', 'sh-row', 'Talk to the rack assistant'); t.type = 'button'; t.addEventListener('click', function () { root.AtlasShell.shut(page); B.open(n); }); sec.appendChild(t); }
      body.appendChild(sec);
    });
    var here = el('section', 'np-part'); here.appendChild(el('h3', null, 'This page'));
    var a = el('a', 'np-link', 'Link to ' + nm + '\'s page'); a.href = url; here.appendChild(a); body.appendChild(here); // its own address (map_links.js go=node)
    page.dataset.node = n.id;
  }
  // The keyboard door: Players/Nodes chooses a LIVE node; this button opens the same page a tap on its tower opens.
  function find(id) { var B = root.AtlasNodeBeacon; return id && B ? B.nodes().filter(function (x) { return x.id === id; })[0] : null; }
  function door() {
    var sel = doc.getElementById('online-node-select'), go = doc.getElementById('online-node-visit');
    if (doc.getElementById('online-node-page')) { return true; } if (!sel || !go) { return false; }
    var b = el('button', null, 'Open its page'); b.type = 'button'; b.id = 'online-node-page'; b.disabled = true;
    var sync = function () { b.disabled = !find(sel.value); };
    sel.addEventListener('change', sync); new root.MutationObserver(sync).observe(go, { attributes: true, attributeFilter: ['disabled'] });
    b.addEventListener('click', function () { var n = find(sel.value); if (n) { doc.dispatchEvent(new root.CustomEvent('world:node-selected', { detail: { node: n } })); } });
    go.parentNode.insertBefore(b, go.nextSibling); sync(); return true;
  }
  function mount() {
    var S = root.AtlasShell; if (!S || !S.panel) { return false; }
    if (!doc.querySelector('script[src="/game/node_desk.js"]')) { var nd = doc.createElement('script'); nd.src = '/game/node_desk.js'; doc.head.appendChild(nd); }
    if (!page) { page = S.panel('node-page', 'Node', function () { return page.textContent.replace(/\s+/g, ' '); }); S.add('node', page); // eye, ear (Listen) and machine (data-acho) read one page
      doc.addEventListener('world:node-selected', function (e) { var n = e.detail && e.detail.node; if (!n || typeof n.id !== 'string') { return; } fill(n); var D = root.AtlasNodeDesk, sp = D && D.spot && D.spot(n.id); S.show(page, sp || undefined); // back to the map: focus returns to the node's own spot
        var tab = page.querySelector('.nd-tab[aria-selected=true]'); if (tab) { tab.focus({ preventScroll: true }); } }); }
    return door();
  }
  if (doc && root.MutationObserver && !mount()) { var mo = new root.MutationObserver(function () { if (mount()) { mo.disconnect(); } }); mo.observe(doc.documentElement, { childList: true, subtree: true }); }
})(typeof window !== 'undefined' ? window : globalThis);
