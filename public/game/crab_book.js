// The crab's book (owner 2026-12-07: «el toque de rol… y los niveles del personaje»): your molt and your Bestiary, at the
// top of the Quest panel. The molt is counted by molt_law.js from what this visit has really done: the guardians' seals
// (guardian_challenges.js), your deeds in the shared world that the authority accepted (shared_world.js), and your first
// finds of rare life (rare_life.js). A new molt is one event read four ways: growth rings on your own shell
// (crab_body.js molt), a rising chord, a sentence in the map's line, and surface.dataset.molt plus an «acho:event».
// Kept across visits only by the presence authority, which runs the same law over the records it holds: until it does,
// the book says so (NO_DATA with its cause) instead of pretending a level is saved.
(function (root) {
  'use strict';
  var doc = root.document, deeds = [], last = 0;
  function events() {
    var G = root.AtlasGuardianChallenges, R = root.AtlasRareLife, e = [], n = G && G.count ? G.count() : 0, i;
    for (i = 0; i < n; i++) { e.push({ kind: 'seal' }); }
    deeds.forEach(function (d) { e.push({ kind: 'deed', act: d }); });
    (R ? R.found() : []).forEach(function (s) { e.push({ kind: 'find', species: s }); });
    return e;
  }
  // now() → the molt of this visit, or null while the law is not loaded.
  function now() { var L = root.AtlasMoltLaw; return L ? L.molt(L.xpOf(events()).xp) : null; }
  function el(tag, cls, text) { var x = doc.createElement(tag); if (cls) { x.className = cls; } if (text !== undefined) { x.textContent = text; } return x; }
  function ow() { return root.AtlasOpenworldView && root.AtlasOpenworldView(); }
  // update(): after anything that may count. A molt reached is said once, rung once and worn on the shell.
  function update() {
    var m = now(), L = root.AtlasMoltLaw, B = root.AtlasCrabBody; if (!m) { return null; }
    if (B && B.molt) { B.molt(L.marks(m.level)); }
    var sf = doc && doc.getElementById('surface'); if (sf) { sf.dataset.molt = JSON.stringify({ level: m.level, title: m.title, xp: m.xp, next: m.to, kept: false }); }
    if (m.level > last && last) {
      var text = 'Your crab moults · Molt ' + m.level + ' · ' + m.title, o = ow(), F = root.AtlasStateFrames, S = root.AtlasSonifyAcho;
      if (o && o.controls && o.controls.say) { o.controls.say(text); }
      var fr = F && F.stateFrame ? F.stateFrame({ id: 'molt/' + m.level, sentence: text, waves: [[[1, 1, 0, 0], [4, 2, 0, 0]], [[1, 1, 0, 0], [6, 2, 0, 0]], [[1, 1, 0, 0], [8, 2, 0, 0]], [[1, 1, 0, 0], [10, 2, 0, 0]]] }) : null;
      try { if (S && fr) { var C = root.AudioContext || root.webkitAudioContext, ac = C ? new C() : null, r = S.sonify(fr); if (ac && r.ok) { S.play(r, ac); } } } catch (e) { /* the words stay */ }
      if (root.CustomEvent) { doc.dispatchEvent(new root.CustomEvent('acho:event', { detail: { id: 'molt/' + m.level, frame: fr, molt: m } })); }
    }
    last = m.level; if (o2()) { render(o2()); }
    if (ow() && ow().redraw) { ow().redraw(); }
    return m;
  }
  function o2() { var q = doc && doc.getElementById('sh-quest'); return q && !q.hidden ? q.querySelector('.sh-body') || q : null; }
  // render(box): «Your crab» (molt, a meter, what is kept) and the Bestiary (found ones drawn, the rest a hint), first.
  function render(box) {
    if (!box) { return; } var old = box.querySelector('.cb-book'); if (old) { old.remove(); }
    var m = now(), b = el('section', 'cb-book'), R = root.AtlasRareLife; b.setAttribute('aria-label', 'Your crab and its Bestiary');
    b.style.cssText = 'display:flex;flex-direction:column;gap:6px;margin:0 0 10px';
    b.appendChild(el('h3', '', m ? 'Your crab · Molt ' + m.level + ' · ' + m.title : 'Your crab · Molt NO_DATA · the law is not loaded'));
    if (m) {
      var bar = el('div', ''), fill = el('div', ''); bar.setAttribute('role', 'meter'); bar.setAttribute('aria-label', 'Experience toward the next molt');
      bar.setAttribute('aria-valuemin', String(m.from)); bar.setAttribute('aria-valuemax', String(m.to === null ? m.xp : m.to)); bar.setAttribute('aria-valuenow', String(m.xp));
      bar.style.cssText = 'height:14px;border:2px solid var(--fg);border-radius:8px;overflow:hidden'; fill.style.cssText = 'height:100%;background:var(--fg);width:' + Math.round(m.share * 100) + '%';
      bar.appendChild(fill); b.appendChild(bar);
      b.appendChild(el('p', '', m.xp + (m.to === null ? ' experience · the last molt' : ' / ' + m.to + ' experience to Molt ' + (m.level + 1)) + ' · seals 30, deeds 5–20, a first find 40'));
      b.appendChild(el('p', '', 'Counted on this visit. Kept: NO_DATA · the presence authority does not count molts yet.'));
    }
    var found = R ? R.found() : [], list = el('ul', ''); list.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:6px;list-style:none;margin:0;padding:0';
    b.appendChild(el('h3', '', 'Bestiary · ' + found.length + ' of ' + (R ? R.SPECIES.length : 'NO_DATA')));
    (R ? R.SPECIES : []).forEach(function (s) {
      var got = found.indexOf(s.id) >= 0, li = el('li', ''), cv = el('canvas', ''); li.style.cssText = 'display:flex;gap:6px;align-items:center;min-height:44px;padding:4px;border:2px ' + (got ? 'solid' : 'dashed') + ' var(--fg);border-radius:10px';
      cv.width = 88; cv.height = 64; cv.style.cssText = 'width:44px;height:32px;flex:none'; cv.setAttribute('aria-hidden', 'true');
      var MP = root.AtlasMapPainter, V = MP && MP.view && MP.view();
      if (got && V && V.H) { var g = cv.getContext('2d'); if (g) { R.body(g, V.H, s.id, 44, s.id === 'glass-chain' ? 62 : 58, s.id === 'whale' ? 34 : s.id === 'glass-chain' ? 88 : 100, 0, true); } }
      li.appendChild(cv); li.appendChild(el('span', '', got ? s.name : '? · ' + s.hint)); li.dataset.found = got ? 'yes' : 'no'; list.appendChild(li);
    });
    b.appendChild(list); box.insertBefore(b, box.firstChild);
  }
  function mount() {
    if (!doc || mount.done) { return; } mount.done = true;
    doc.addEventListener('crab:find', update);
    doc.addEventListener('acho:event', function (e) { // any event may carry a deed or follow a seal; the law decides
      var d = e.detail || {}, m; if (/^molt\//.test(d.id || '')) { return; }
      if (d.deed && /^world\//.test(d.id || '')) { deeds.push(d.deed); }
      m = now(); if (m && m.level !== last) { update(); }
    });
    var q = doc.getElementById('sh-quest'); if (!q) { mount.done = false; root.setTimeout(mount, 1500); return; }
    if (q && root.MutationObserver) { new root.MutationObserver(function () { var b = q.querySelector('.sh-body') || q; if (!q.hidden && !b.querySelector('.cb-book')) { render(b); } }).observe(q, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); }
    update();
  }
  var api = { now: now, update: update, render: render, mount: mount, events: events };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasCrabBook = api;
  if (doc) { if (doc.readyState === 'loading') { doc.addEventListener('DOMContentLoaded', mount); } else { root.setTimeout(mount, 0); } }
})(typeof window !== 'undefined' ? window : globalThis);
