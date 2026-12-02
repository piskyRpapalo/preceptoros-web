// Building interiors, piece 2: the Acho sheet (docs/reparto-paneles-20261108.md §2). One «Places» button opens one
// sheet: the Capital (town_plan.js CAPITAL, owner 2026-12-02: public, permanent, no node's) with the way there, its eight
// buildings, then the options of the chosen one, from /game/building_interiors.json. LIVE is a press
// that does something (building_doors.js live: an action or a door); a piece alone, or none, says NO_DATA and its
// cause. One mould: 44 px targets, an aria-live line, Escape goes back, reduced motion stays still.
(function (root) {
  'use strict';
  var URL_DOC = '/game/building_interiors.json';

  function ok(o) { var D = root.AtlasBuildingDoors; return !!(D && D.live(o)); }
  // Pure: the text that the live line says for one option.
  function verdict(building, option) {
    var head = building.name + ' · ' + option.label + ' · ', p = option.piece ? ' · piece ' + option.piece.split('/').pop() : '';
    return head + (ok(option) ? 'LIVE' : 'NO_DATA · ' + (option.cause || 'no_interaction_yet')) + p + ' · missions ' + option.missions.join(', ');
  }
  // Pure: the sheet model. id null → the nine doors; id of a building → its options.
  function model(doc, id) {
    if (!doc || !Array.isArray(doc.buildings)) { return { title: 'Capital', cause: 'interiors_not_loaded', items: [] }; }
    if (id == null) {
      return { title: 'Capital · its buildings', items: doc.buildings.map(function (b) {
        var live = b.options.filter(ok).length;
        return { id: b.id, name: b.name, label: b.name + ' · ' + b.role + ' · ' + live + ' of ' + b.options.length + ' live', live: live > 0 };
      }) };
    }
    var b = doc.buildings.filter(function (x) { return x.id === id; })[0];
    if (!b) { return { title: 'Capital', cause: 'building_unknown', items: [] }; }
    return { title: b.name + ' · ' + b.role, building: b, items: b.options.map(function (o) {
      return { id: o.id, name: b.name + ' ' + o.id, label: o.label, live: ok(o), say: verdict(b, o), action: o.action || null };
    }) };
  }

  var want = null, pad = null, sheet = null, list = null, head = null, line = null, back = null, btn = null, data = null, at = null, win = null, go = null, going = 0;
  function G() { return root.AtlasGamepad; }
  function button(doc, cls, text, name) {
    var b = doc.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text;
    if (G()) { G().paint(b, name); b.addEventListener('click', function () { G().move(b, name, win); }); }
    return b;
  }
  function say(text) { line.textContent = text; }
  function draw(id) {
    var doc = sheet.ownerDocument, m = model(data, id);
    at = id; head.textContent = m.title; back.hidden = id == null; go.hidden = id != null; list.textContent = '';
    if (id != null && win.CustomEvent) { sheet.dispatchEvent(new win.CustomEvent('building:enter', { bubbles: true, detail: { id: id } })); } // quests count it
    if (m.cause) { say('NO_DATA · ' + m.cause); }
    m.items.forEach(function (it) {
      var li = doc.createElement('li'), b = button(doc, 'bs-card', it.label, it.name);
      b.dataset.seal = it.live ? 'LIVE' : 'NO_DATA';
      var seal = doc.createElement('span'); seal.className = 'bs-seal'; seal.textContent = it.live ? 'LIVE' : 'NO_DATA'; b.appendChild(seal);
      b.addEventListener('click', id == null ? function () { draw(it.id); say('Inside ' + it.name + ' · Escape goes back'); focusFirst(); }
        : function () { say(it.say); if (it.action) { act(it.action, it.say); } else if (it.live) { door(it); } });
      li.appendChild(b); list.appendChild(li);
    });
  }

  // Actions: an option with an action runs its real piece, loaded on first use. The line says the verdict, then the result.
  function load(src, name, then) {
    if (root[name]) { then(root[name]); return; }
    var sc = sheet.ownerDocument.createElement('script'); sc.src = src;
    sc.onload = function () { then(root[name] || null); }; sc.onerror = function () { then(null); };
    sheet.ownerDocument.head.appendChild(sc);
  }
  // The actions live in /game/town_actions.js, loaded on the first press (the sheet keeps its byte ceiling).
  function act(name, head) {
    load('/game/town_actions.js', 'AtlasTownActions', function (TA) {
      if (!TA) { say(head + ' · NO_DATA · piece_not_loaded'); return; }
      if (win.CustomEvent) { sheet.dispatchEvent(new win.CustomEvent('building:act', { bubbles: true, detail: { name: name } })); }
      TA.run(name, { win: win, doc: sheet.ownerDocument, data: data, load: load }, function (text) { say(head + ' · ' + text); });
    });
  }
  function door(it) { load('/game/building_doors.js', 'AtlasBuildingDoors', function (D) { if (D) { D.go(it, sheet, say); } }); }
  // The way to the Capital: the crab walks there, one hex each 260 ms through the map controls (no teleport), the sheet
  // closes so the walk is seen, and the preceptor says where it is. Pressing again stops it. capital() is the same state
  // for an agent: where the Capital stands, how far the crab is, whether it is walking.
  function tell(t) { say(t); var PT = root.AtlasPreceptorTalk && root.AtlasPreceptorTalk.view; if (PT && PT.news) { PT.news(t, 'Capital'); } }
  function capital() {
    var TP = root.AtlasTownPlan, K = TP && TP.CAPITAL, ow = root.AtlasOpenworldView && root.AtlasOpenworldView(), c = ow && ow.controls, a = c && c.walker && c.walker();
    return K ? { q: K.q, r: K.r, steps: a && a.q != null ? TP.hexDist([a.q, a.r], [K.q, K.r]) : null, walking: !!going } : null;
  }
  function halt(t) { root.clearInterval(going); going = 0; go.textContent = 'Walk to the Capital'; if (t) { tell(t); } }
  function walk() {
    if (going) { halt('Stopped on the way to the Capital.'); return; }
    var ow = root.AtlasOpenworldView && root.AtlasOpenworldView(), c = ow && ow.controls, F = root.AtlasMapFog, K = capital();
    if (!K || !c || !c.step || !F || !F.toward || K.steps == null) { say('NO_DATA: the crab is not on the map yet. Press Play first.'); return; }
    var stuck = 0; go.textContent = 'Stop'; close(); tell('Walking to the Capital · ' + K.steps + ' hexes.');
    going = root.setInterval(function () {
      var a = c.walker(), here = a.q + ',' + a.r, k = capital();
      if (k.steps <= 1) { halt('You are in the Capital. Its buildings are around the square; Places lists them.'); return; }
      var dirs = F.toward(a, k); for (var i = 0; i < 3; i++) { c.step(dirs[i]); var b = c.walker(); if (b.q + ',' + b.r !== here) { break; } }
      var n = c.walker(); stuck = n.q + ',' + n.r === here ? stuck + 1 : 0;
      if (stuck > 2) { halt('NO_DATA: the way is blocked here; walk around it with the crab, then press Walk again.'); }
    }, 260);
  }
  function focusFirst() { var f = (go && !go.hidden) ? go : list.querySelector('button'); if (f) { f.focus(); } }
  function close() { sheet.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
  function openSheet() {
    sheet.hidden = false; btn.setAttribute('aria-expanded', 'true');
    if (data) { draw(want); want = null; focusFirst(); return; }
    say('Loading the eight buildings…');
    load('/game/building_doors.js', 'AtlasBuildingDoors', function () { // the seals need the doors before the first draw
    var f = win.fetch ? win.fetch(URL_DOC, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }) : Promise.resolve(null);
    f.catch(function () { return null; }).then(function (d) {
      data = d; draw(want); if (d) { say(want ? head.textContent : 'Capital · walk there, or choose a building'); focusFirst(); } want = null;
    }); });
  }

  // mount(doc, w) → the Town button in the gamepad middle and its hidden sheet; null when the gamepad is not there.
  function mount(doc, w) {
    pad = doc.getElementById('gamepad'); var mid = pad && pad.querySelector('.gp-mid');
    if (!mid || doc.getElementById('gp-town')) { return null; }
    win = w;
    btn = button(doc, 'gp-b', '⌂', 'Node'); btn.id = 'gp-town';
    btn.title = 'Capital: the way there and its buildings'; btn.setAttribute('aria-label', btn.title);
    btn.setAttribute('aria-controls', 'building-sheet'); btn.setAttribute('aria-expanded', 'false');
    sheet = doc.createElement('section'); sheet.id = 'building-sheet'; sheet.className = 'bs-sheet'; sheet.hidden = true; sheet.setAttribute('aria-labelledby', 'bs-h');
    var bar = doc.createElement('div'); bar.className = 'bs-bar';
    back = button(doc, 'bs-tool', 'Back', 'Back'); back.addEventListener('click', function () { draw(null); focusFirst(); });
    head = doc.createElement('h2'); head.id = 'bs-h'; head.textContent = 'Capital';
    var shut = button(doc, 'bs-tool', 'Close', 'Close'); shut.addEventListener('click', close);
    bar.appendChild(back); bar.appendChild(head); bar.appendChild(shut);
    list = doc.createElement('ul'); list.className = 'bs-list';
    line = doc.createElement('p'); line.className = 'bs-line'; line.setAttribute('role', 'status'); line.setAttribute('aria-live', 'polite');
    go = button(doc, 'bs-card bs-go', 'Walk to the Capital', 'Walk to the Capital'); go.id = 'bs-capital'; go.addEventListener('click', walk);
    sheet.appendChild(bar); sheet.appendChild(go); sheet.appendChild(list); sheet.appendChild(line);
    sheet.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') { return; }
      e.preventDefault(); e.stopPropagation();
      if (at != null) { draw(null); focusFirst(); } else { close(); }
    });
    btn.addEventListener('click', function () { if (sheet.hidden) { openSheet(); } else { close(); } });
    mid.appendChild(btn);
    pad.parentNode.insertBefore(sheet, pad);
    return sheet;
  }

  // open(id): a map building's card (map_chunks.js); unknown kind → the town list.
  function open(id) {
    if (!sheet) { return false; }
    want = id && (!data || (data.buildings || []).some(function (b) { return b.id === id; })) ? id : null; openSheet(); return true;
  }
  var api = { URL: URL_DOC, verdict: verdict, model: model, mount: mount, open: open, capital: capital, walk: function () { walk(); } };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasBuildingSheet = api;
  if (root.document && root.document.getElementById) { mount(root.document, root); }
})(typeof window !== 'undefined' ? window : globalThis);
