(function (root) {
  'use strict';
  // Rules 'reef-roles/1' (owner 2026-12-07): waves on a lane, each by its role and skill, with the crab's molt percent
  // (reef_roles.js). The historical round engine (combat_ticks.js) still gives every wave its numbers.
  var RULES = 'reef-roles/1', V = root.AtlasValores, K = root.AtlasCanon, T = root.AtlasCombateTicks, RR = null;
  // The rules arrive with the battle card (visitor_battle_ui.js loads reef_roles.js): the page's first bytes stay as they were.
  function rules() { RR = RR || root.AtlasReefRoles; if (!RR) { throw new Error('The reef rules are still loading'); } return RR; }
  function places() {
    var names = ['Reef', 'Kelp', 'Ruins', 'Silt', 'Abyss', 'Core'];
    return V.patrullas.map(function (p, i) {
      var seed = K.sha('atlas.patrulla/1:' + p.id), troops = [];
      for (var j = 0; j < p.n; j++) { troops.push({ tc: p.tc, semilla: K.sha(seed + ':patrulla:' + j) }); }
      var spot = root.AtlasNiebla.sitioLugar({ npc: true, orden: i, tc: p.tc }, K.sha, null);
      return { id: p.id, name: names[i] || 'Patrol', troops: troops, coordinate: [spot.x, spot.y] };
    });
  }
  // npcPlace('b:<kind>:<q>,<r>') → the NPC that holds a grey building on the map (odd/tasks/fog-and-conquest.md C2):
  // its patrol kind and its troops come from the building's key only, so the same building always fields the same squad.
  function npcPlace(id) {
    var m = /^b:([a-z-]+):(-?\d+),(-?\d+)$/.exec(id || ''); if (!m) { return null; }
    var s = K.sha('atlas.patrulla/1:' + m[1] + ':' + m[2] + ',' + m[3]), p = V.patrullas[parseInt(s.slice(0, 8), 16) % V.patrullas.length], troops = [];
    for (var j = 0; j < p.n; j++) { troops.push({ tc: p.tc, semilla: K.sha(s + ':patrulla:' + j) }); }
    return { id: id, name: 'NPC ' + m[1].replace(/-/g, ' '), troops: troops, coordinate: [+m[2], +m[3]] };
  }
  // preview(placeId, troops) → what both squads bring, before any seed: the exact combat stats (combat_ticks.unidades)
  // and who moves first by speed. The verdict needs the visit's battle seed, so a preview never tells it.
  function preview(placeId, troops) {
    var place = npcPlace(placeId) || places().find(function (p) { return p.id === placeId; });
    if (!place || !Array.isArray(troops) || !troops.length) { return null; }
    function sum(ts, side) {
      var u = T.unidades(ts.slice(0, V.combate.tropas_max), side, V), o = { n: u.length, life: 0, armour: 0, attack: 0, speed: 0 };
      u.forEach(function (x) { o.life += x.vida; o.armour += x.arm; o.attack += x.atk; o.speed = Math.max(o.speed, x.vel); }); return o;
    }
    var you = sum(troops, 1), them = sum(place.troops, 0); them.name = place.name;
    rules(); you.roles = roles(troops); them.roles = roles(place.troops);
    return { you: you, them: them, first: you.speed > them.speed ? 'you' : you.speed < them.speed ? 'them' : 'seeded', loot: RR.loot({ gana: 'asalto' }, place.troops) };
  }
  // roles(troops) → 'Shell ×2 · Current' : the squad's roles, in the order of reef_roles.js.
  function roles(ts) {
    rules(); var n = {}; ts.slice(0, V.combate.tropas_max).forEach(function (t) { var r = RR.describe(t).role; n[r] = (n[r] || 0) + 1; });
    return RR.ORDER.filter(function (r) { return n[r]; }).map(function (r) { return RR.ROLES[r].name + (n[r] > 1 ? ' ×' + n[r] : ''); }).join(' · ');
  }
  // molt(): your crab's molt this visit (crab_book.js), for the team's percent; 1 when the book is not there.
  function molt() { var B = root.AtlasCrabBook, m = B && B.now && B.now(); return m ? m.level : 1; }
  async function seal(round, events) {
    var a = JSON.stringify(events.filter(function (e) { return e[1] === 0; }));
    var b = JSON.stringify(events.filter(function (e) { return e[1] === 1; }));
    return Promise.all([root.AtlasWaveRules.commit('A', round % 3, a), root.AtlasWaveRules.commit('B', round % 3, b)]);
  }
  async function run(placeId, troops, visitSeed, level) {
    if (!/^[a-f0-9]{64}$/.test(visitSeed || '')) { throw new Error('Visit seed is required'); }
    var place = npcPlace(placeId) || places().find(function (p) { return p.id === placeId; });
    if (!place || !Array.isArray(troops) || !troops.length || troops.length > V.combate.tropas_max) { throw new Error('A known place and one to ten adopted troops are required'); }
    var squad = troops.map(function (t) {
      if (!t || !/^tc[1-4]$/.test(t.tc) || !/^[a-f0-9]{64}$/.test(t.semilla || '')) { throw new Error('Invalid troop'); }
      return { tc: t.tc, semilla: t.semilla };
    });
    var seed = await root.AtlasVisitorAccount.digest('preceptoros.visitor-battle/1|' + place.id + '|' + visitSeed + '|' + JSON.stringify(squad));
    rules(); var lv = Number.isSafeInteger(level) ? level : molt(), combat = RR.battle(place.troops, squad, seed, { bonus: [null, RR.bonus(lv)] }), frames = [];
    combat.registro = combat.hits;
    for (var round = 1; round <= combat.rondas; round++) {
      var events = combat.registro.filter(function (e) { return e[0] === round; });
      // Split large rounds into bounded segments; never truncate reveal evidence.
      for (var offset = 0; offset < events.length; offset += 4) {
        var segment = events.slice(offset, offset + 4), commits = await seal(round, segment);
        var sentence = place.name + ' practice · round ' + round + ' · balance NO_DATA: not measured';
        var frame = { v: 'preceptoros.acho/1', id: 'visitor-round', t: round, atoms: [{ k: 'round', r: sentence, i: [] }], bands: ['cyan', 'ink'], change: [sentence], sound: 'NO_DATA', soundCause: 'practice sound is off', motion: 'step' };
        var entry = { rules: RULES, place: place.id, coordinate: place.coordinate, round: round, part: offset / 4, commits: commits, reveal: segment, frame: frame };
        if (new TextEncoder().encode(JSON.stringify(entry)).length >= 1024) { throw new Error('Round frame exceeds its channel budget'); }
        frames.push(entry);
      }
    }
    return { rules: RULES, place: place.id, seed: seed, molt: lv, defenders: place.troops, attackers: squad, combat: combat, hits: combat.hits, loot: RR.loot(combat, place.troops), frames: frames, balance: 'NO_DATA: provisional reef rules; fairness not measured' };
  }
  async function verify(result, visitSeed) {
    try {
      if (!result || result.rules !== RULES) { return false; }
      var canonical = await run(result.place, result.attackers, visitSeed, result.molt);
      return JSON.stringify(result) === JSON.stringify(canonical);
    } catch (_) { return false; }
  }
  root.AtlasVisitorBattle = Object.freeze({ RULES: RULES, places: places, npcPlace: npcPlace, preview: preview, roles: roles, run: run, verify: verify });
})(globalThis);
