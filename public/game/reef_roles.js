// Reef roles (owner 2026-12-07: «las ondas deben tener velocidad de movimiento, para posicionarse determinísticamente, y
// darles roles y skills únicas… el usuario podría ganar % para el equipo y % para las defensas… el botín debe ser material
// para subir ondas, o para invocarlas»). Rules 'reef-roles/1': the historical round engine (combat_ticks.js) gives every
// wave its numbers; this one puts the waves on a lane and lets each act by its role. Pure: no DOM, no clock, no network,
// no chance but the battle seed's own generator (canon.js), so a battle replays from its seed exactly.
//
// The lane is 13 places wide (0..12): the assault starts at the left, the defence at the right, three deep. Each round,
// fastest first, a wave either acts on an enemy within its reach or swims toward the nearest one, 1 + speed / 4 places
// (never through it), and acts if that brings it within reach. A role is read from the wave's own stats; nothing new is
// rolled:
//   Shell (armour)   · Shell wall    · reach 1 · its armour counts whole against every hit, not halved
//   Pincer (inertia, depth) · Pincer snap · reach 1 · every third round its hit lands twice as hard
//   Current (speed)  · Undertow      · reach 1 · swims 2 places further and strikes the weakest enemy in reach
//   Ink (stealth)    · Ink cloud     · reach 2 · the first hit aimed at it in a battle finds only ink
//   Singer (aura)    · Tide song     · reach 3 · heals the most hurt ally in reach (below half life) instead of striking
// A Leviathan (rarity «unico») also has Abyss echo: each of its hits strikes a second enemy in reach for half.
// Molts (molt_law.js) add a percent: the side's attack for its team, its life when it defends.
// Loot: a won guardian leaves summon material, copper, 20 per level of each wave it held (values.js tc), once per place.
(function (root) {
  'use strict';
  var NODE = typeof module === 'object' && module.exports;
  var V = NODE ? require('./values.js') : root.AtlasValores;
  var G = NODE ? require('./gacha.js') : root.AtlasGacha;
  var K = NODE ? require('./canon.js') : root.AtlasCanon;
  var T = NODE ? require('./combat_ticks.js') : root.AtlasCombateTicks;
  var RULES = 'reef-roles/1', LANE = 12, LOOT_PER_LEVEL = 20;
  var ROLES = {
    shell: { name: 'Shell', skill: 'Shell wall', line: 'its armour counts whole against every hit', reach: 1 },
    pincer: { name: 'Pincer', skill: 'Pincer snap', line: 'every third round its hit lands twice as hard', reach: 1 },
    current: { name: 'Current', skill: 'Undertow', line: 'swims further and strikes the weakest enemy in reach', reach: 1 },
    ink: { name: 'Ink', skill: 'Ink cloud', line: 'the first hit aimed at it finds only ink', reach: 2 },
    singer: { name: 'Singer', skill: 'Tide song', line: 'heals the most hurt ally in reach', reach: 3 }
  };
  var ORDER = ['shell', 'pincer', 'current', 'ink', 'singer'];
  // roleOf(stats, level) → the role whose trait the wave carries above its kind's base (values.js base), so an affix
  // decides it (cupric → Shell, thermal or abyss → Pincer, speed → Current, stealth → Ink, algorithm → Singer); a plain
  // wave is a Shell or a Current by its own rolls. Ties go to the earlier role in ORDER.
  function roleOf(s, level) {
    var B = V.base, n = level || 1;
    var sc = { shell: s.armadura - B.armadura[0] * n + Math.floor((s.vida - B.vida[0] * n) / 4), pincer: s.inercia + s.profundidad, current: s.velocidad - B.velocidad[0], ink: s.sigilo, singer: s.aura };
    var best = ORDER[0]; ORDER.forEach(function (r) { if (sc[r] > sc[best]) { best = r; } }); return best;
  }
  // describe(troop) → what a wave is in this game: its role, its skill and, for a Leviathan, its echo.
  function describe(t) {
    var b = G.tirada(t.semilla, t.tc), r = roleOf(b.stats, Number(t.tc.slice(2))), R = ROLES[r];
    return { role: r, name: R.name, skill: R.skill, line: R.line, reach: R.reach, echo: b.rareza === 'unico', speed: b.stats.velocidad, step: 1 + Math.floor(b.stats.velocidad / 4) + (r === 'current' ? 2 : 0) };
  }
  function clamp(p) { return Math.max(0, Math.min(100, p | 0)); }
  // bonus(level) → the percent a molt gives: +1 % per molt after the first, for the team's attack and for defences.
  function bonus(level) { var p = Math.max(0, Math.min(19, (level | 0) - 1)); return { attack: p, defence: p }; }
  function squad(ts, side, b, defending) {
    return T.unidades(ts, side, V).map(function (u, i) {
      var d = describe(ts[i]), st = G.tirada(ts[i].semilla, ts[i].tc).stats;
      u.role = d.role; u.reach = d.reach; u.step = d.step; u.echo = d.echo; u.aura = st.aura; u.ink = d.role === 'ink';
      // Life is kept in hundredths, so a molt's few percent always counts: attack hits for (100 + team %) hundredths per
      // point; a defender's life starts (100 + defence %) hundredths per point.
      u.pa = 100 + clamp(b && b.attack); u.vida = u.max = u.vida * (defending ? 100 + clamp(b && b.defence) : 100);
      u.x = side ? i % 3 : LANE - i % 3; return u;
    });
  }
  function alive(us) { return us.filter(function (u) { return u.vida > 0; }); }
  function gap(a, b) { return Math.abs(a.x - b.x); }
  function nearest(u, us) { var t = null; us.forEach(function (e) { if (!t || gap(u, e) < gap(u, t) || (gap(u, e) === gap(u, t) && e.i < t.i)) { t = e; } }); return t; }
  function permil(us) { var v = 0, m = 0; us.forEach(function (u) { v += u.vida; m += u.max; }); return m ? Math.floor(v * 1000 / m) : 0; }
  // battle(def, asa, seed, opt) → { esquema: 'atlas.combate/2', rules, rondas, gana, vida_por_mil, hits, acts, lanes }.
  // hits are the historical tuples [round, side, i, target, damage | −1]; acts add [round, side, i, target, n, skill] for
  // moves (target −1, n = new place), heals, snaps, echoes and ink; lanes is every wave's place after each round [side, i, place, alive].
  function battle(def, asa, seed, opt) {
    opt = opt || {}; var P = V.combate, g = K.generador(seed), b = opt.bonus || [null, null];
    var U = [squad(def, 0, b[0], true), squad(asa, 1, b[1], false)], all = U[0].concat(U[1]), hits = [], acts = [], lanes = [], n = 0;
    function live() { return n < P.rondas && alive(U[0]).length && alive(U[1]).length; }
    while (live()) {
      n++;
      all.filter(function (u) { return u.vida > 0; }).map(function (u) { return { u: u, k: g.uniforme(1000000) }; })
        .sort(function (a, c) { return c.u.vel - a.u.vel || a.k - c.k || a.u.lado - c.u.lado || a.u.i - c.u.i; })
        .forEach(function (o) {
          var u = o.u, foes = alive(U[1 - u.lado]); if (u.vida <= 0 || !foes.length) { return; }
          if (u.role === 'singer') {
            var hurt = alive(U[u.lado]).filter(function (a) { return a !== u && gap(u, a) <= u.reach && a.vida * 2 < a.max; }).sort(function (a, c) { return a.vida * c.max - c.vida * a.max || a.i - c.i; })[0];
            if (hurt) { var h = Math.min(hurt.max - hurt.vida, (2 + u.aura) * 100); hurt.vida += h; acts.push([n, u.lado, u.i, hurt.i, Math.round(h / 100), 'song']); return; }
          }
          var f = nearest(u, foes);
          if (gap(u, f) > u.reach) {
            var to = u.lado ? Math.min(u.x + u.step, f.x - 1) : Math.max(u.x - u.step, f.x + 1);
            if (to !== u.x) { u.x = to; acts.push([n, u.lado, u.i, -1, to, 'move']); }
            if (gap(u, f) > u.reach) { return; }
          }
          var near = foes.filter(function (e) { return gap(u, e) <= u.reach; }), t = f;
          if (u.role === 'current') { t = near.slice().sort(function (a, c) { return a.vida - c.vida || gap(u, a) - gap(u, c) || a.i - c.i; })[0]; }
          strike(u, t, n, 1);
          if (u.echo) { var e2 = near.filter(function (e) { return e !== t && e.vida > 0; })[0]; if (e2) { strike(u, e2, n, 0.5, 'echo'); } }
        });
      lanes.push(all.map(function (u) { return [u.lado, u.i, u.x, u.vida > 0 ? 1 : 0]; }));
    }
    function strike(u, t, r, k, why) {
      if (t.ink) { t.ink = false; hits.push([r, u.lado, u.i, t.i, -1]); acts.push([r, u.lado, u.i, t.i, 0, 'ink']); return; }
      if (g.uniforme(1000) < Math.min(P.esquiva.tope, t.sig * P.esquiva.por_sigilo)) { hits.push([r, u.lado, u.i, t.i, -1]); return; }
      var d = Math.max(1, u.atk - (t.role === 'shell' ? t.arm : Math.floor(t.arm / P.armadura_div)));
      if (u.role === 'pincer' && r % 3 === 0) { d *= 2; why = why || 'snap'; }
      var c = Math.max(100, Math.floor(d * u.pa * k)), w = Math.max(1, Math.round(c / 100)); t.vida = Math.max(0, t.vida - c); hits.push([r, u.lado, u.i, t.i, w]);
      if (why) { acts.push([r, u.lado, u.i, t.i, w, why]); }
    }
    var vd = alive(U[0]).length, va = alive(U[1]).length, pd = permil(U[0]), pa = permil(U[1]);
    var won = vd && !va ? 'defensa' : va && !vd ? 'asalto' : pd > pa ? 'defensa' : pa > pd ? 'asalto' : 'empate';
    return { esquema: 'atlas.combate/2', rules: RULES, rondas: n, gana: won, vida_por_mil: [pd, pa], hits: hits, acts: acts, lanes: lanes };
  }
  // loot(result, defenders) → { copper }: what a won guardian leaves (the summon material the visit already spends).
  function loot(result, def) {
    if (!result || result.gana !== 'asalto') { return { copper: 0 }; }
    return { copper: (def || []).reduce(function (s, t) { return s + LOOT_PER_LEVEL * Number(String(t.tc).slice(2) || 0); }, 0) };
  }
  var api = { RULES: RULES, LANE: LANE, ROLES: ROLES, ORDER: ORDER, LOOT_PER_LEVEL: LOOT_PER_LEVEL, roleOf: roleOf, describe: describe, bonus: bonus, battle: battle, loot: loot };
  if (NODE) { module.exports = api; } else { root.AtlasReefRoles = api; }
})(typeof window !== 'undefined' ? window : globalThis);
