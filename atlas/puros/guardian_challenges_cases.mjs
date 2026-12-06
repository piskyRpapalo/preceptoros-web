// Guardian challenges, seals and Sonar (campaign slice 1, docs/openworld-campaign-proposal-20261205.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const G = require('../../public/game/guardian_challenges.js');

test('a building key always gives the same challenge, and both kinds occur', () => {
  const keys = Array.from({ length: 40 }, (_, i) => 'b:hostel:' + i + ',' + (-i));
  for (const k of keys) { assert.deepEqual(G.challengeOf(k), G.challengeOf(k)); }
  const kinds = new Set(keys.map((k) => G.challengeOf(k).kind));
  assert.deepEqual([...kinds].sort(), ['swift', 'untouched']);
  for (const k of keys) { const c = G.challengeOf(k); assert.ok(c.kind === 'swift' ? [8, 10, 12].includes(c.bound) : [500, 600, 700].includes(c.bound), JSON.stringify(c)); }
});

test('met reads the deterministic fight only: a loss never meets, the bound is inclusive', () => {
  assert.equal(G.met({ kind: 'swift', bound: 10 }, { gana: 'asalto', rondas: 10, vida_por_mil: [0, 100] }), true);
  assert.equal(G.met({ kind: 'swift', bound: 10 }, { gana: 'asalto', rondas: 11, vida_por_mil: [0, 900] }), false);
  assert.equal(G.met({ kind: 'untouched', bound: 600 }, { gana: 'asalto', rondas: 30, vida_por_mil: [0, 600] }), true);
  assert.equal(G.met({ kind: 'untouched', bound: 600 }, { gana: 'asalto', rondas: 3, vida_por_mil: [0, 599] }), false);
  assert.equal(G.met({ kind: 'swift', bound: 40 }, { gana: 'defensa', rondas: 1, vida_por_mil: [900, 0] }), false);
  assert.equal(G.met(null, { gana: 'asalto', rondas: 1 }), false);
});

test('one seal per building per visit; the first seal teaches Sonar (+1 sight); the visit end forgets', () => {
  G.reset(); assert.equal(G.sight(), 0); assert.match(G.line(0), /next ability: Sonar at 1 seal/);
  assert.equal(G.seal('b:choir:3,4'), true); assert.equal(G.seal('b:choir:3,4'), false); assert.equal(G.count(), 1);
  assert.equal(G.sight(), 1); assert.deepEqual(G.abilities(1).map((a) => a.id), ['sonar']); assert.match(G.line(1), /^Seals 1 · Sonar/);
  G.reset(); assert.equal(G.count(), 0); assert.equal(G.sight(), 0);
});

test('sabotage: a challenge met on a loss, or a sight without seals, is caught', () => {
  const lose = { gana: 'defensa', rondas: 1, vida_por_mil: [1000, 1000] };
  assert.notEqual(G.met({ kind: 'swift', bound: 40 }, lose), true);
  G.reset(); assert.notEqual(G.sight(), 1);
});

test('keys(): the houses sealed in this visit, in the order won, emptied by reset', () => {
  G.reset(); G.seal('b:choir:1,2'); G.seal('b:tower:0,0'); G.seal('b:choir:1,2');
  assert.deepEqual(G.keys(), ['b:choir:1,2', 'b:tower:0,0']); G.reset(); assert.deepEqual(G.keys(), []);
});
