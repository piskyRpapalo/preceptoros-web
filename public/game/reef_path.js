// The reef path (Super Prompt V2.1, the Sovereign, 2026-12-07: «one critical path, end to end»): WAKE → INVOKE → KNOW
// → MEET → FIGHT → LOOT → CONTINUE. Not a second tutorial: the first adventure (first_adventure.js) still says the step
// and walks the crab; this file is the path's ledger. Each step is a node with a stable id, conditions over facts the
// game already has, the existing actions it points to, one story line, its recovery and the evidence it leaves:
//   states  Available → Active → Completed, or Blocked(reason) → Recover → Active
// One main objective and at most one optional at a time. A completed step leaves one Echo in Events (echo_feed.js,
// source local) and the path on #surface as data-path. Everything here is this visit, in this page: local, never the
// authority's, nothing stored, nothing sent. The fight is the existing one (visitor_battle.js, reef-roles/1).
(function (root) {
  'use strict';
  var PILOT = 'customs'; // the pilot guardian: Clerk Barnacle, Customs of Three Keys (silent_tide.js, barnacle_door.js)
  var NODES = [
    { id: 'wake', conditions: ['arrived'], actions: ['#gp-play', '#welcome-look'],
      story: 'You wake on the warm sand. The sea is quiet: it forgot its song.',
      recovery: 'Press Play to sign this visit on this device, or Look around as a ghost.' },
    { id: 'invoke', conditions: ['summoned_wave'], actions: ['#visitor-beacon', '#visitor-summon-tc1'],
      story: 'An egg cracks on the sand: your first wave is out.',
      recovery: 'No copper yet? The visitor beacon gives the first copper; then summon from the reef.' },
    { id: 'know', conditions: ['role_known'], actions: ['#ec-open'],
      story: 'The Echo Conch answers: your wave has a shape, and the shape has a role.',
      recovery: 'Not that outline. Compare each one with your card, lobe by lobe, and choose again.' },
    { id: 'meet', conditions: ['met_guardian'], actions: ['#fa-go', '#bs-challenge'],
      story: 'A guardian looks up from its work. Every guardian keeps one lost note of the sea.',
      recovery: 'Walk to a guardian house: the first adventure’s Go takes you there hex by hex.' },
    { id: 'fight', conditions: ['guardian_won'], actions: ['#bs-challenge'],
      story: 'The guardian yields. A lost note of the sea comes home with you.',
      recovery: 'A loss costs nothing. The same squad meets the same fight: claim copper in Quest, summon one more wave, challenge again.' },
    { id: 'loot', conditions: ['loot_taken'], actions: [],
      story: 'Copper clinks in your shell: summon material for the next wave.',
      recovery: 'This guardian was already looted this visit: another guardian still holds copper.' },
    { id: 'continue', conditions: ['continued'], actions: ['#fa-ok', '#tb-quest'],
      story: 'The tide turns. Your crab wants the next reef.', optional: 'molt_seen',
      recovery: 'Open Quest: the next note is marked on the map.' }
  ];
  var IDS = NODES.map(function (n) { return n.id; });
  // Pure: status(node, facts) → 'Completed' | 'Blocked' | 'Recover' | 'Active' | 'Available', with the reason when blocked.
  function status(n, f) {
    f = f || {};
    if (n.conditions.every(function (c) { return !!f[c]; })) { return { state: 'Completed' }; }
    var i = IDS.indexOf(n.id), prev = i > 0 ? status(NODES[i - 1], f).state === 'Completed' : true;
    if (!prev) { return { state: 'Available' }; }
    if (f.blocked && f.blocked[n.id]) { return { state: 'Blocked', reason: String(f.blocked[n.id]) }; }
    if (f.failed && f.failed[n.id]) { return { state: 'Recover', reason: n.recovery }; }
    return { state: 'Active' };
  }
  // Pure: current(facts) → { main, optional, done, states }: the first node not completed (the one objective on screen),
  // the optional beside it (the first molt, once the loop is closed), and how far the path has come.
  function current(f) {
    var states = {}, main = null, done = 0;
    NODES.forEach(function (n) { var s = status(n, f); states[n.id] = s; if (s.state === 'Completed') { done++; } else if (!main) { main = n.id; } });
    var opt = !main || main === 'continue' ? (f && f.molt_seen ? null : 'molt_seen') : null;
    return { main: main, optional: opt, done: done, of: NODES.length, states: states };
  }
  function node(id) { return NODES[IDS.indexOf(id)] || null; }
  var api = { PILOT: PILOT, NODES: NODES, IDS: IDS, status: status, current: current, node: node };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasReefPath = api;
  var doc = root.document; if (!doc) { return; }

  // The facts, from the page's own events: nothing is guessed. 'continued' is the first adventure's OK, or Quest opened, after the loot.
  var F = { blocked: {}, failed: {} }, said = {};
  function surface() { return doc.getElementById('surface'); }
  function echo(n) {
    if (said[n.id] || !root.CustomEvent) { return; } said[n.id] = 1;
    doc.dispatchEvent(new root.CustomEvent('acho:event', { detail: { id: 'path/' + n.id, event: { source: 'local', kind: 'path' },
      frame: { v: 'preceptoros.acho/1', id: 'PATH', change: [n.story], atoms: [] } } }));
  }
  function update() {
    var c = current(F), sf = surface();
    NODES.forEach(function (n) { if (c.states[n.id].state === 'Completed') { echo(n); } });
    if (sf) { sf.dataset.path = JSON.stringify({ main: c.main, optional: c.optional, done: c.done, of: c.of, state: c.main ? c.states[c.main].state : 'Completed', scope: 'local' }); }
    return c;
  }
  api.facts = function () { return JSON.parse(JSON.stringify(F)); };
  api.update = update;
  api.set = function (k, v) { if (IDS.indexOf(k) >= 0) { return; } F[k] = v === undefined ? true : v; return update(); };
  api.fail = function (id, why) { F.failed[id] = why || true; return update(); };
  function mount() {
    var play = doc.getElementById('visitor-play'); if (!play) { return false; }
    if (root.AtlasVisitorGhost === true) { F.arrived = true; }
    play.addEventListener('visitor:render', function (e) { var s = e.detail && e.detail.state; if (s) { F.arrived = true; if ((s.troops || []).length) { F.summoned_wave = true; } } update(); });
    play.addEventListener('visitor:battle', function (e) {
      var r = e.detail || {}; if (r.practice) { return; }
      if (r.combat && r.combat.gana === 'asalto') { F.guardian_won = true; delete F.failed.fight; } else { F.failed.fight = true; }
      if (/Loot:/.test(r.lootLine || '')) { F.loot_taken = true; } else if (/already looted/.test(r.lootLine || '')) { F.failed.loot = true; }
      update();
    });
    doc.addEventListener('crab:know', function () { F.role_known = true; delete F.failed.know; update(); });
    doc.addEventListener('crab:know-miss', function () { F.failed.know = true; update(); });
    doc.addEventListener('acho:event', function (e) { var d = e.detail || {}; if (/^molt\//.test(d.id || '')) { F.molt_seen = true; update(); } });
    var sf = surface();
    if (sf && root.MutationObserver) { new root.MutationObserver(function () { var MP = root.AtlasMapPainter, V = MP && MP.view && MP.view(), mk = V && V.world.marks && V.world.marks[sf.dataset.sel || '']; if (mk && /^(tower|doctor|customs|workshop|agora|coliseum|choir|hostel|visitor-house)$/.test(mk.id)) { F.met_guardian = true; update(); } }).observe(sf, { attributes: true, attributeFilter: ['data-sel'] }); }
    doc.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('button') : null, id = t && t.id; if (id === 'welcome-look') { F.arrived = true; update(); } if ((id === 'fa-ok' || id === 'tb-quest') && F.loot_taken) { F.continued = true; update(); } }, true);
    update(); return true;
  }
  if (doc.readyState === 'loading') { doc.addEventListener('DOMContentLoaded', mount); } else { root.setTimeout(mount, 0); }
})(typeof window !== 'undefined' ? window : globalThis);
