// The guardian's ritual at the threshold (Super Prompt V2.1 A4, 2026-12-07), in three readings:
//   far     · the house and its trade sign (capital_art.js, building_skins.js, barnacle_door.js): already on the map;
//   at the threshold · this block, in the house's sheet: the guardian (silent_tide.js), one line of greeting, their
//             waves' roles against yours (visitor_battle.js roles), and one piece of advice read from those roles;
//   after   · the same block says what the fight left: the seal if the challenge was met, the loot, the door, the Echo.
// A loss is never a dead end: the block says it cost nothing, names the counter role, and the Challenge button stays.
// The fight is the existing one (reef-roles/1); this block decides nothing, stores nothing and sends nothing: local.
(function (root) {
  'use strict';
  var GREET = {
    customs: 'Papers? None? Then a fair fight, stamped twice.', tower: 'Mind the lantern. It is dark, not broken.',
    doctor: 'Pulse first. Then claws.', workshop: 'Hum along, if you know the tune I lost.', agora: 'Why fight? Good question. Better one: why not?',
    coliseum: 'Salute! Clean claws, fair rounds.', choir: 'You are a little flat. Let us fix that.',
    hostel: 'Shh. If you must fight, fight quietly.', 'visitor-house': 'Mind the fog, dear. It is mine.'
  };
  // Pure: counsel(theirs, yours) → { line, have }: theirs and yours are role counts ({ shell: 2, … }). The first rule
  // that fits their squad wins; «have» says whether your squad already holds the role that answers it.
  var RULES = [
    ['singer', 'current', 'Their Singer heals the hurt: a Current strikes the weakest first.'],
    ['shell', 'pincer', 'Their Shell counts its armour whole: a Pincer’s third-round snap breaks through.'],
    ['ink', 'current', 'Their Ink makes the first hit miss: lead with your fastest wave.'],
    ['pincer', 'shell', 'Their Pincer hits twice as hard every third round: a Shell takes it best.'],
    ['current', 'singer', 'Their Current hunts your weakest wave: a Singer keeps it standing.']
  ];
  // the wave inside an adopted troop, found by its shape (a seed and a tier), at most three levels down
  function wave(x, n) { if (!x || typeof x !== 'object' || x.semilla) { return x; } if ((n || 0) > 2) { return null; } for (var k in x) { var y = wave(x[k], (n || 0) + 1); if (y && y.semilla) { return y; } } return null; }
  function counsel(theirs, yours) {
    theirs = theirs || {}; yours = yours || {};
    for (var i = 0; i < RULES.length; i++) { if (theirs[RULES[i][0]]) { return { line: RULES[i][2], answer: RULES[i][1], have: !!yours[RULES[i][1]] }; } }
    return { line: 'Their waves have no role above the others: the faster squad moves first.', answer: null, have: true };
  }
  function count(ts, RR) { var n = {}; (ts || []).forEach(function (t) { var r = RR.describe(t).role; n[r] = (n[r] || 0) + 1; }); return n; }
  var api = { GREET: GREET, RULES: RULES, counsel: counsel };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasGuardianRitual = api;
  var doc = root.document; if (!doc) { return; }
  var troops = [], last = {};
  function el(t, txt, id) { var e = doc.createElement(t); if (id) { e.id = id; } if (txt) { e.textContent = txt; } return e; }
  function build() {
    var old = doc.getElementById('bs-ritual'); if (old) { old.remove(); }
    var sf = doc.getElementById('surface'), MP = root.AtlasMapPainter, V = MP && MP.view && MP.view(), mk = V && sf && V.world.marks && V.world.marks[sf.dataset.sel || ''];
    var key = mk ? 'b:' + mk.id + ':' + mk.q + ',' + mk.r : '', m = mk ? [key, mk.id] : null; // the house key the challenges use
    var host = doc.getElementById('bs-door') || doc.getElementById('bs-guardian') || doc.getElementById('bs-goal'), VB = root.AtlasVisitorBattle, RR = root.AtlasReefRoles, T = root.AtlasSilentTide;
    if (!m || (!mk.fog && !last[key])) { return; } // only a house you can challenge, or one fought this visit: a capital house keeps its room in view
    if (!host && m && last[key]) { var sh = doc.getElementById('building-sheet'); host = sh && !sh.hidden && sh.querySelector('.bs-bar'); } // a house fought this visit keeps its reading after the fog lifts
    if (!m || !GREET[m[1]] || !host || !VB || !RR || !T || !T.guardian) { return; }
    var who = T.guardian(m[1], key), place = VB.npcPlace(key); if (!who || !place) { return; }
    var box = el('section', '', 'bs-ritual'); box.setAttribute('aria-label', 'Threshold of ' + who.name); box.style.cssText = 'border:2px solid var(--fg);border-radius:12px;padding:0 10px;margin:8px 0';
    var theirs = count(place.troops, RR), yours = count(troops, RR), c = counsel(theirs, yours), r = last[key];
    // folded to one 48 px line until asked (or after a fight), so the house's own room stays in view on a phone
    var d = doc.createElement('details'), sm = el('summary', 'Threshold · ' + who.name + ' · Their waves: ' + VB.roles(place.troops)); d.open = !!r;
    sm.style.cssText = 'min-height:48px;display:flex;align-items:center;font-weight:700;cursor:pointer'; d.appendChild(sm); box.appendChild(d);
    d.appendChild(el('p', '«' + GREET[m[1]] + '»'));
    d.appendChild(el('p', troops.length ? 'Yours: ' + VB.roles(troops) + '.' : 'You have no wave yet: summon one first.'));
    if (!(r && r.won)) d.appendChild(el('p', c.line + (c.answer ? (c.have ? ' You have one.' : ' You have none yet: summon, or try anyway.') : '')));
    if (r && !r.won) { d.appendChild(el('p', 'Last time they held the house. A loss costs nothing, and the same squad meets the same fight: claim your copper in Quest, summon another wave, and challenge again.')); box.dataset.ritual = 'recover'; }
    else if (r && r.won) { d.appendChild(el('p', 'After · ' + (who.yields || 'The note is yours.') + ' ' + (r.seal ? 'A seal.' : 'No seal: the challenge was not met.') + ' ' + (r.loot || '') + ' The door stands open.')); box.dataset.ritual = 'after'; }
    else { box.dataset.ritual = 'threshold'; }
    box.dataset.house = m[1]; box.dataset.counsel = c.answer || 'none';
    host.parentNode.insertBefore(box, host.nextSibling);
  }
  function mount() {
    var play = doc.getElementById('visitor-play'), sf = doc.getElementById('surface'); if (!play || !sf) { return false; }
    play.addEventListener('visitor:render', function (e) { var s = e.detail && e.detail.state; if (s) { troops = (s.troops || []).slice(0, 10).map(function (x) { return wave(x); }).filter(Boolean); } });
    play.addEventListener('visitor:battle', function (e) {
      var d = e.detail || {}; if (d.practice || !/^b:/.test(String(d.place))) { return; }
      last[d.place] = { won: d.combat && d.combat.gana === 'asalto', seal: !!(d.challenge && d.challenge.met), loot: String(d.lootLine || '').replace(/^ · /, '') + (d.lootLine ? '.' : '') };
      root.setTimeout(build, 0);
    });
    if (root.MutationObserver) { new root.MutationObserver(function () { root.setTimeout(build, 30); }).observe(sf, { attributes: true, attributeFilter: ['data-sel'] }); }
    if (!root.AtlasReefRoles && !doc.querySelector('script[src="/game/reef_roles.js"]')) { var rr = doc.createElement('script'); rr.src = '/game/reef_roles.js'; rr.onload = build; doc.head.appendChild(rr); }
    return true;
  }
  if (doc.readyState === 'loading') { doc.addEventListener('DOMContentLoaded', mount); } else { root.setTimeout(mount, 0); }
})(typeof window !== 'undefined' ? window : globalThis);
