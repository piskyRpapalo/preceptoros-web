// The balance experiment (atlas/battle_balance.mjs): its statistics are right, its design is paired, its result is
// reproducible. A pinned digest freezes rules + values + seed list: a rules change must update it on purpose.
import test from 'node:test';
import assert from 'node:assert/strict';
import { wilson, cohort, run, seedOf, signTest, retreat } from '../battle_balance.mjs';

test('Wilson 95% interval matches the closed form at known points', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 5e-4, a + ' vs ' + b);
  const [a, b] = wilson(0, 10); near(a, 0); near(b, 0.2775);
  const [c, d] = wilson(5, 10); near(c, 0.2366); near(d, 0.7634);
  const [e, f] = wilson(10, 10); near(e, 0.7225); near(f, 1);
  assert.equal(wilson(0, 0), null);
  for (let n = 1; n <= 60; n++) for (let k = 0; k <= n; k++) { const [lo, hi] = wilson(k, n); assert.ok(lo <= k / n + 1e-12 && k / n <= hi + 1e-12 && lo >= 0 && hi <= 1); }
});
test('paired design: every seed is two battles with sides swapped; counts add up', () => {
  const c = cohort('tc1', 'tc2', 3, 25);
  assert.equal(c.battles, 50);
  assert.equal(c.a_wins_both.k + c.a_split + c.a_loses_both, 25);
  assert.ok(c.side_flips.k <= c.a_split, 'a flip is a split seed');
});
test('seeds are public and fixed: the same label is the same 32-byte seed', () => {
  assert.equal(seedOf('x'), seedOf('x')); assert.match(seedOf('tc1:tc1:1:0'), /^[0-9a-f]{64}$/);
});
test('reproducible: rules atlas.combate/1, values.js and the seed list give this exact digest', () => {
  const a = run(20), b = run(20);
  assert.equal(a.sha256, b.sha256);
  assert.equal(a.sha256, '04599b2c063c3e69dd77e5a98240013b8e381b330125efc676be7e48281ca648');
});
test('exact sign test (McNemar) at known points', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' vs ' + b);
  near(signTest(0, 5), 0.0625); near(signTest(3, 3), 1); near(signTest(0, 0), 1); near(signTest(1, 9), 0.021484375); near(signTest(9, 1), signTest(1, 9));
});
test('retreat evaluation is paired with the baseline rosters and its counts add up', () => {
  const r = retreat('tc2', 'tc2', 3, 30, 1);
  assert.equal(r.attacker_wins.plain - r.discordant.lost_by_retreat + r.discordant.won_by_retreat, r.attacker_wins.with_retreat);
  assert.deepEqual(r, retreat('tc2', 'tc2', 3, 30, 1));
});
