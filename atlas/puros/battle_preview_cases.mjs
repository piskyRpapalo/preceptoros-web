// BEAUTY05 · the tactical preview on the challenge card (visitor_battle.preview): it shows what both squads bring,
// with the exact stats the real combat uses, and it never tells the verdict (that needs the visit's battle seed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
globalThis.AtlasValores = require('../../public/game/values.js');
globalThis.AtlasCanon = require('../../public/game/canon.js');
const T = globalThis.AtlasCombateTicks = require('../../public/game/combat_ticks.js');
globalThis.AtlasReefRoles = require('../../public/game/reef_roles.js'); // the reef rules the battle runs (2026-12-07)
globalThis.AtlasNiebla = { sitioLugar: () => ({ x: 0, y: 0 }) };
require('../../public/game/visitor_battle.js');
const B = globalThis.AtlasVisitorBattle, K = globalThis.AtlasCanon, V = globalThis.AtlasValores;
const squad = (n, tc = 'tc1') => Array.from({ length: n }, (_, i) => ({ tc, semilla: K.sha('preview:' + tc + ':' + i) }));

test('the preview sums the very units the combat fights with', () => {
  const mine = squad(3, 'tc2'), key = 'b:customs:-3,0', p = B.preview(key, mine), them = B.npcPlace(key).troops;
  for (const [s, ts, side] of [[p.you, mine, 1], [p.them, them, 0]]) {
    const u = T.unidades(ts, side, V);
    assert.equal(s.n, u.length); assert.equal(s.life, u.reduce((a, x) => a + x.vida, 0));
    assert.equal(s.armour, u.reduce((a, x) => a + x.arm, 0)); assert.equal(s.attack, u.reduce((a, x) => a + x.atk, 0));
    assert.equal(s.speed, Math.max(...u.map((x) => x.vel)));
  }
  assert.equal(p.first, p.you.speed > p.them.speed ? 'you' : p.you.speed < p.them.speed ? 'them' : 'seeded');
});
test('the preview tells no verdict and needs no seed: same inputs, same preview', () => {
  const p = B.preview('arrecife', squad(2));
  assert.deepEqual(p, B.preview('arrecife', squad(2)));
  assert.deepEqual(Object.keys(p).sort(), ['first', 'loot', 'them', 'you']); // loot: what a win would leave (reef_roles.js), not a verdict
  assert.ok(!/gana|win|asalto|defensa/.test(JSON.stringify(p)));
});
test('the squad is capped like the combat, and nonsense gives no preview', () => {
  assert.equal(B.preview('arrecife', squad(14)).you.n, V.combate.tropas_max);
  for (const [id, ts] of [['nowhere', squad(1)], ['arrecife', []], ['arrecife', null]]) { assert.equal(B.preview(id, ts), null); }
});
