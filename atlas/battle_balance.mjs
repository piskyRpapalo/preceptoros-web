// Battle balance, measured (BEAUTY04 · ORC03 Battle Next handoff §4). Deterministic and offline: the real combat
// (public/game/combat_ticks.js, rules atlas.combate/1, values.js) over a public seed list. Nothing here changes a rule.
//
// Design. A cohort is (tier A, tier B, squad size n). For each public seed i: roster A and roster B (n troops each,
// troop seeds derived from i) and one battle seed. The battle is fought twice with the sides swapped and the SAME
// battle seed: A defends / B attacks, then B defends / A attacks. The unit of analysis is the seed (a pair of battles),
// never the battle, so the two halves of a pair are not counted as independent.
// Reported per cohort: A's results over both sides; the defence's share; the discordant pairs where swapping the sides
// flips the winner (the side matters for that seed); rounds and winner's life per mil; exact 95% Wilson intervals for
// descriptive proportions over seeds. No fairness claim: thresholds are the owner's.
// Usage: node atlas/battle_balance.mjs [seeds=100]  → one JSON receipt on stdout (with its own sha256).
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
const require = createRequire(import.meta.url);
const C = require('../public/game/combat_ticks.js');
const V = require('../public/game/values.js');
const K = require('../public/game/canon.js');

export const Z95 = 1.959963984540054;
// wilson(k, n) → the exact 95% Wilson score interval of k successes in n trials, [lo, hi]; null when n = 0.
export function wilson(k, n, z = Z95) {
  if (!n) return null;
  const p = k / n, z2 = z * z, d = 1 + z2 / n, c = (p + z2 / (2 * n)) / d, h = (z / d) * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
  return [Math.max(0, c - h), Math.min(1, c + h)];
}
const r4 = (x) => Math.round(x * 1e4) / 1e4;
export function seedOf(label) { return K.sha('atlas.balance/1:' + label); }
function roster(base, side, tier, n) { return Array.from({ length: n }, (_, j) => ({ semilla: K.sha(base + ':' + side + ':' + j), tc: tier })); }

// cohort(tA, tB, n, seeds, values) → the paired measurement of one cohort.
export function cohort(tA, tB, n, seeds, values = V) {
  let aBoth = 0, aSplit = 0, aNone = 0, draws = 0, defWins = 0, battles = 0, rounds = 0, life = 0, decided = 0, flips = 0;
  for (let i = 0; i < seeds; i++) {
    const base = seedOf(`${tA}:${tB}:${n}:${i}`), A = roster(base, 'A', tA, n), B = roster(base, 'B', tB, n), s = K.sha(base + ':battle');
    const one = C.combate(A, B, s, values), two = C.combate(B, A, s, values); // one: A defends; two: A attacks
    const aWon = [one.gana === 'defensa', two.gana === 'asalto'], aLost = [one.gana === 'asalto', two.gana === 'defensa'];
    for (const r of [one, two]) {
      battles++; rounds += r.rondas; if (r.gana === 'defensa') defWins++;
      if (r.gana === 'empate' || (r.gana !== 'defensa' && r.gana !== 'asalto')) draws++;
      else { decided++; life += r.vida_por_mil[r.gana === 'defensa' ? 0 : 1]; }
    }
    const w = aWon.filter(Boolean).length; if (w === 2) aBoth++; else if (w === 1) aSplit++; else aNone++;
    if ((aWon[0] && aLost[1]) || (aLost[0] && aWon[1])) flips++; // the same rosters, the side decides
  }
  const aWins = 2 * aBoth + aSplit; // A's wins over 2·seeds battles; the interval is over seeds (A wins both)
  return { tiers: [tA, tB], n, seeds, battles,
    a_win_share: r4(aWins / battles), a_wins_both: { k: aBoth, of: seeds, wilson95: wilson(aBoth, seeds).map(r4) },
    a_split: aSplit, a_loses_both: aNone, draws,
    defence_share: { k: defWins, of: battles, wilson95_over_seeds_note: 'battles are paired; read with side_flips' , share: r4(defWins / battles) },
    side_flips: { k: flips, of: seeds, wilson95: wilson(flips, seeds).map(r4) },
    mean_rounds: r4(rounds / battles), winner_life_per_mil: decided ? r4(life / decided) : null };
}
export const TIERS = ['tc1', 'tc2', 'tc3', 'tc4'];
export function plan() {
  const out = [];
  for (const t of TIERS) for (const n of [1, 2, 3, 10]) out.push([t, t, n]);
  for (const [a, b] of [['tc1', 'tc2'], ['tc2', 'tc3'], ['tc3', 'tc4'], ['tc1', 'tc4']]) for (const n of [1, 3, 10]) out.push([a, b, n]);
  return out;
}
export function run(seeds = 100, values = V) {
  const cohorts = plan().map(([a, b, n]) => cohort(a, b, n, seeds, values));
  const body = { v: 'preceptoros.battle_balance/1', rules: 'atlas.combate/1', combat: values.combate, seeds_per_cohort: seeds,
    seed_rule: "sha256('atlas.balance/1:'+tierA+':'+tierB+':'+n+':'+i); troops sha(base+':A|B:'+j); battle sha(base+':battle')", cohorts,
    not_measured: ['retreat effect (simula orders): NO_DATA', 'formations: projection only, they do not change combat (battle_choreography)', 'mobile frame time: separate measurement'] };
  return { ...body, sha256: createHash('sha256').update(JSON.stringify(body)).digest('hex') };
}
// compare(baseline, candidate) → per cohort, the change in A's share and in side flips on the SAME seeds.
export function compare(base, cand) {
  return base.cohorts.map((b, i) => ({ tiers: b.tiers, n: b.n, a_win_share: [b.a_win_share, cand.cohorts[i].a_win_share], side_flips: [b.side_flips.k, cand.cohorts[i].side_flips.k] }));
}
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(JSON.stringify(run(Number(process.argv[2]) || 100)));
}
