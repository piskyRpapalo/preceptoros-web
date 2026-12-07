// reef_roles_cases.mjs · rules 'reef-roles/1' (public/game/reef_roles.js, owner 2026-12-07: waves with speed on a lane,
// roles and skills, the molt's percent for team and defence, loot as summon material). Laws:
//   · the same seed and squads give the same battle, byte for byte; a different seed may not;
//   · a role is read from the wave's own stats (an affix decides it), nothing new is rolled;
//   · a wave swims 1 + speed / 4 places a round (Current +2) and never through an enemy; the lane stays 0..12;
//   · Shell counts its armour whole; Pincer hits double on every third round; the first hit on Ink misses;
//     a Singer heals a hurt ally; a Leviathan echoes; the molt adds its percent and molt 1 adds nothing;
//   · loot is 20 copper per level of each defending wave, and only for a won assault.
// Sabotage: an engine that lets a wave swim through its enemy is red.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url), R = req('../../public/game/reef_roles.js'), K = req('../../public/game/canon.js'), V = req('../../public/game/values.js');
const SRC = readFileSync(new URL('../../public/game/reef_roles.js', import.meta.url), 'utf8');
const mk = (p, n, tc = 'tc1') => Array.from({ length: n }, (_, j) => ({ tc, semilla: K.sha(p + ':' + j) }));
function first(role, tc = 'tc1', from = 0) { for (let j = from; j < 20000; j++) { const t = { tc, semilla: K.sha('role:' + j) }; if (R.describe(t).role === role) return t; } throw new Error('no ' + role); }
function load(src) { const m = { exports: {} }; new Function('module', 'require', 'window', src)(m, (p) => req('../../public/game/' + p.replace('./', '')), undefined); return m.exports; }

test('the same seed and squads replay byte for byte; molt 1 is no bonus at all', () => {
  const d = mk('d', 4), a = mk('a', 4), s = K.sha('seed');
  const b = R.battle(d, a, s); assert.equal(JSON.stringify(R.battle(d, a, s)), JSON.stringify(b));
  assert.equal(JSON.stringify(R.battle(d, a, s, { bonus: [R.bonus(1), R.bonus(1)] })), JSON.stringify(b));
  assert.equal(b.esquema, 'atlas.combate/2'); assert.equal(b.rules, 'reef-roles/1'); assert.ok(['asalto', 'defensa', 'empate'].includes(b.gana));
  assert.ok(b.hits.every((h) => h.length === 5 && Number.isSafeInteger(h[4])), 'hits keep the historical tuple');
});
test('a role is the trait above the base: an affix decides it', () => {
  const s = { vida: 10, armadura: 2, velocidad: 3, sigilo: 0, inercia: 0, profundidad: 0, aura: 0 };
  assert.equal(R.roleOf(s, 1), 'shell');
  assert.equal(R.roleOf({ ...s, inercia: 5 }, 1), 'pincer'); assert.equal(R.roleOf({ ...s, velocidad: 8 }, 1), 'current');
  assert.equal(R.roleOf({ ...s, sigilo: 4 }, 1), 'ink'); assert.equal(R.roleOf({ ...s, aura: 3 }, 1), 'singer');
  const n = {}; for (let j = 0; j < 600; j++) { const r = R.describe({ tc: 'tc' + (1 + j % 3), semilla: K.sha('x' + j) }).role; n[r] = (n[r] || 0) + 1; }
  R.ORDER.forEach((r) => assert.ok(n[r] > 0, 'role ' + r + ' never appears'));
});
test('speed moves a wave along the lane, never through an enemy, never off the lane', () => {
  const d = mk('d', 6), a = mk('a', 6);
  for (let j = 0; j < 40; j++) {
    const b = R.battle(d, a, K.sha('lane' + j));
    b.lanes.forEach((row) => { row.forEach((p) => assert.ok(p[2] >= 0 && p[2] <= R.LANE)); const ax = Math.max(...row.filter((p) => p[0] === 1 && p[3]).map((p) => p[2])), dx = Math.min(...row.filter((p) => p[0] === 0 && p[3]).map((p) => p[2])); assert.ok(ax < dx, 'assault passed the defence'); });
    b.acts.filter((x) => x[5] === 'move').forEach((m) => assert.ok(Number.isSafeInteger(m[4])));
  }
  const fast = first('current'), slow = first('shell'); assert.ok(R.describe(fast).step > R.describe(slow).step || R.describe(fast).step >= 3);
});
test('skills: Pincer doubles on the third round, Ink spends its cloud once, the Singer heals, a Leviathan echoes', () => {
  const seen = new Set();
  for (let j = 0; j < 300 && seen.size < 4; j++) {
    const b = R.battle(mk('sd' + j, 5, 'tc' + (1 + j % 3)), mk('sa' + j, 5, 'tc' + (1 + j % 3)), K.sha('sk' + j));
    b.acts.forEach((x) => { if (x[5] === 'snap') { assert.equal(x[0] % 3, 0); } if (x[5] !== 'move') seen.add(x[5]); });
    const inks = b.acts.filter((x) => x[5] === 'ink'); const per = {}; inks.forEach((x) => { const k = (1 - x[1]) + ':' + x[3]; per[k] = (per[k] || 0) + 1; }); Object.values(per).forEach((c) => assert.equal(c, 1, 'an ink cloud spent twice'));
  }
  ['snap', 'song', 'ink', 'echo'].forEach((k) => assert.ok(seen.has(k), 'skill ' + k + ' never fired'));
});
test('the molt percent helps: defence holds more often at molt 20 than at molt 1', () => {
  let a = 0, b = 0; for (let j = 0; j < 200; j++) { const d = mk('md' + j, 3), s = mk('ma' + j, 3), k = K.sha('m' + j);
    if (R.battle(d, s, k).gana === 'defensa') a++; if (R.battle(d, s, k, { bonus: [R.bonus(20), null] }).gana === 'defensa') b++; }
  assert.ok(b > a, 'defence ' + a + ' → ' + b); assert.deepEqual(R.bonus(1), { attack: 0, defence: 0 }); assert.deepEqual(R.bonus(99), { attack: 19, defence: 19 });
});
test('loot: 20 copper per level of each defender, only for a won assault', () => {
  assert.deepEqual(R.loot({ gana: 'asalto' }, mk('l', 3, 'tc2')), { copper: 120 });
  assert.deepEqual(R.loot({ gana: 'defensa' }, mk('l', 3, 'tc2')), { copper: 0 }); assert.deepEqual(R.loot(null, []), { copper: 0 });
  assert.equal(V.patrullas.every((p) => p.n * 20 * Number(p.tc.slice(2)) <= 2000), true, 'a patrol loot fits the visit cap');
});
test('pure: no clock, no chance, no storage, no network', () => {
  assert.ok(!/Date\.|Math\.random|localStorage|indexedDB|fetch\(|XMLHttpRequest/.test(SRC));
});
test('sabotage: a lane that lets a wave swim through its enemy is caught', () => {
  const B = load(SRC.replace('Math.min(u.x + u.step, f.x - 1)', 'u.x + u.step'));
  let crossed = false; for (let j = 0; j < 40 && !crossed; j++) { B.battle(mk('d', 6), mk('a', 6), K.sha('lane' + j)).lanes.forEach((row) => { const ax = Math.max(...row.filter((p) => p[0] === 1 && p[3]).map((p) => p[2])), dx = Math.min(...row.filter((p) => p[0] === 0 && p[3]).map((p) => p[2])); if (ax >= dx) crossed = true; }); }
  assert.ok(crossed, 'sabotage not caught');
});
