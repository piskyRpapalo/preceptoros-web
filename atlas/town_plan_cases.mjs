// town_plan_cases.mjs · the node's ground (public/game/town_plan.js; 2026-11-15, clean ground 2026-12-01): the hall at the
// node and nothing else inside its territory, every NPC building outside it, the fog's clearing = the territory.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url), T = req('../public/game/town_plan.js'), MC = req('../public/game/map_chunks.js');
const cells = []; for (let q = -20; q <= 20; q++) for (let r = -20; r <= 20; r++) if (T.hexDist([q, r], [0, 0]) <= 20) cells.push([q, r, 0, 'floor']);
const world = () => ({ cells: { list: cells, at: Object.fromEntries(cells.map((c) => [c[0] + ',' + c[1], c])) } });
const mix = (q, r) => { let h = (q * 73856093) ^ (r * 19349663) ^ 20261108; h = (h ^ (h >>> 13)) * 1274126177; return (h ^ (h >>> 16)) >>> 0; };
test('proposal mode: exactly one Nexo, with tutorial NPC buildings outside Node 0', () => {
  const w = world();
  w.singleNexo = true;
  const p = T.plan(w, MC.KINDS, mix, []);
  assert.deepEqual(p.nexo, { id: 'nexo', q: 0, r: 0, count: 1, status: 'PROPOSED' });
  assert.equal(p.markList.filter((m) => m.own || m.town || !m.fog).length, 0);
  assert.equal(p.markList.length, 4);
  assert.deepEqual(p.markList.map((m) => m.id), T.TUTORIAL);
  assert.ok(p.markList.every((m) => T.hexDist([m.q, m.r], [0, 0]) > T.TERR + 1 && m.tutorial && m.fog));
  assert.deepEqual(p.tutorialMissing, []);
  assert.deepEqual(Object.keys(p.city).length, 7); // the Nexo central paved hex and its six neighbours
  assert.deepEqual(T.plan(w, MC.KINDS, mix, []).markList, p.markList);
  MC.landmarks(w);
  assert.deepEqual(w.nexo, p.nexo);
  assert.deepEqual(w.tutorialMissing, []);
  assert.equal(w.markList.filter((m) => m.own || m.town).length, 0);
});
test('proposal mode ignores old local multi-building data and reports missing tutorial locations', () => {
  const w = world();
  w.singleNexo = true;
  const a = T.plan(w, MC.KINDS, mix, [{q:1,r:1,id:'choir',own:true}]);
  assert.equal(a.nexo.count, 1);
  assert.equal(a.markList.some((m) => m.id === 'choir'), false);
  const small = {cells:{list:[[0,0,0,'floor']], at:{'0,0':[0,0,0,'floor']}},singleNexo:true};
  const b = T.plan(small, MC.KINDS, mix, []);
  assert.deepEqual(b.tutorialMissing, T.TUTORIAL);
  assert.equal(b.markList.length,0);
  assert.equal(b.nexo.status,'PROPOSED');
});
test('ring(R) has 6R distinct hexes, all at distance R; slots spread evenly', () => {
  for (const R of [1, 3, 4]) { const r = T.ring(R); assert.equal(r.length, 6 * R); assert.ok(r.every((c) => T.hexDist(c, [0, 0]) === R)); assert.equal(new Set(r.map(String)).size, 6 * R); }
  const s = T.slots(10); assert.equal(new Set(s.map(String)).size, 10);
  for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) assert.ok(T.hexDist(s[i], s[j]) >= 2, 'two buildings side by side');
});
test('clean ground (2026-12-01): no town ring; inside the territory stands nothing but the node; every NPC building is outside', () => {
  const p = T.plan(world(), MC.KINDS, mix, []), npc = p.markList.filter((m) => m.fog);
  assert.equal(p.markList.filter((m) => m.town || !m.fog).length, 0, 'a retired town building came back');
  assert.ok(p.markList.every((m) => T.hexDist([m.q, m.r], [0, 0]) > T.TERR + 1), 'a building inside the territory');
  assert.ok(npc.length > 10 && npc.every((m) => !p.city[m.q + ',' + m.r]));
});
test('clean ground: only the square around the hall is paved; the rest of the territory is open floor', () => {
  const p = T.plan(world(), MC.KINDS, mix, []);
  for (const c of cells) { const d = T.hexDist(c, [0, 0]), v = p.city[c[0] + ',' + c[1]]; assert.equal(!!v, d <= T.SQUARE, 'hex ' + c); if (v) assert.equal(v, 1); }
});
test('plan is deterministic, and map_chunks.landmarks uses it', () => {
  assert.deepEqual(T.plan(world(), MC.KINDS, mix, []).markList, T.plan(world(), MC.KINDS, mix, []).markList);
  const w = world(); MC.landmarks(w); assert.equal(w.markList.filter((m) => !m.fog || m.town).length, 0); assert.ok(w.city['0,0']);
});
test('a building this device built in Settings still stands where it was built', () => {
  const p = T.plan(world(), MC.KINDS, mix, [{ q: 2, r: 1, id: 'choir', own: true }]);
  assert.ok(p.markList.some((m) => m.q === 2 && m.r === 1 && m.own && !m.fog));
});
test('sabotage: an NPC building moved inside the territory is caught', () => {
  const p = T.plan(world(), MC.KINDS, mix, []), m = p.markList.find((x) => x.fog); m.q = 1; m.r = 1;
  assert.ok(p.markList.some((x) => x.fog && T.hexDist([x.q, x.r], [0, 0]) <= T.TERR));
});
test('wall: the territory edge is 6(2R+1) hex sides, each from a hex at TERR to one outside', () => {
  const e = T.edges(T.TERR); assert.equal(e.length, 6 * (2 * T.TERR + 1));
  assert.ok(e.every(([a, b, c, d]) => T.hexDist(a, [0, 0]) === T.TERR && T.hexDist(b, [0, 0]) === T.TERR + 1 && T.hexDist(a, c) === 1 && T.hexDist(b, c) === 1 && T.hexDist(a, d) === 1 && T.hexDist(b, d) === 1));
});
// The light well (BEAUTY02, 2026-12-01): rays, a pool and the S causeway mark a real node's hall; its lanterns are lit
// only when the node is LIVE; every colour comes from the Acho tokens handed in (H.T), none is invented here.
function recorder() {
  const fills = [], grads = [];
  const g = new Proxy({}, { get: (t, k) => k in t ? t[k] : (k === 'createLinearGradient' || k === 'createRadialGradient') ? (...a) => { const o = { kind: k, stops: [], addColorStop(p, c) { this.stops.push(c); } }; grads.push(o); return o; } : () => {},
    set: (t, k, v) => { if (k === 'fillStyle') fills.push(v); t[k] = v; return true; } });
  return { g, fills, grads };
}
const TOK = { FRONT_DOOR: { cyan: '0b6e8f', 'FIRMADO.base': '7a52c7', 'PROPUESTA.base': 'd49a1c' }, NEUTRAL: { ink: '1d1b26', paper: 'fffdf6' } };
const Hh = { T: TOK, rgbOf: (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), mix: (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), shade: (c) => c,
  css: (c) => c.length === 4 ? `rgb(${c[0]} ${c[1]} ${c[2]} / ${(c[3] / 255).toFixed(3)})` : `rgb(${c.join(' ')})` };
test('a LIVE hall wears the light well: rays and the causeway (linear), the pool (radial), gold lanterns', () => {
  const r = recorder(); T.hall(r.g, 100, 100, 40, 0.8, Hh, true);
  assert.ok(r.grads.filter((x) => x.kind === 'createLinearGradient').length >= 6, 'five rays and a causeway');
  assert.ok(r.grads.some((x) => x.kind === 'createRadialGradient' && x.stops.length === 3), 'the pool');
  assert.equal(r.fills.filter((f) => f === 'rgb(212 154 28 / 0.902)').length, 6, 'three lantern pairs, lit in the gold token');
  const toks = new Set(['255 253 246', '212 154 28']); // paper and gold: the well uses no other colour
  for (const x of r.grads.slice(0, 7)) for (const c of x.stops) assert.ok([...toks].some((t) => c.startsWith('rgb(' + t)), 'a colour outside the tokens: ' + c);
});
test('a hall that is not LIVE keeps the well\'s shape but its lanterns are out', () => {
  const r = recorder(); T.hall(r.g, 100, 100, 40, 0.8, Hh, false);
  assert.equal(r.fills.filter((f) => /^rgb\(212 154 28/.test(f)).length, 0, 'a lantern lit for a node that is not LIVE');
  assert.ok(r.grads.some((x) => x.kind === 'createRadialGradient'), 'the pool keeps its shape');
});
// Bioluminescence (BEAUTY03): each real node's reef glows with plankton seeded by its id alone; additive light, cyan
// token only; an adaptive quality level (measured redraw time, hysteresis) thins it on a slow device and never flickers.
test('the plankton of a node is deterministic, its own, and stays on the seabed annulus', () => {
  const a = T.motes('tank-3', 48), b = T.motes('tank-3', 48), c = T.motes('primer-ancla', 48);
  assert.deepEqual(a, b, 'the same node glows the same way on every device');
  assert.notDeepEqual(a, c, 'two nodes do not share one reef');
  for (const [x, y, z] of a.concat(c)) { const r = Math.hypot(x, y); assert.ok(r >= 1.3 - 1e-9 && r <= 3.6 + 1e-9 && z >= 0 && z < 1); }
});
test('a LIVE hall glows in the cyan token with additive light; quality 0 draws no plankton; asleep is dimmer', () => {
  const ops = [];
  const rec = () => { const r = recorder(); const g = new Proxy(r.g, { set: (t, k, v) => { if (k === 'globalCompositeOperation') ops.push(v); t[k] = v; return true; } }); return { ...r, g }; };
  const cyanFills = (r) => r.fills.filter((f) => /^rgb\(11 110 143 \//.test(f));
  T.quality.level = 2; const r2 = rec(); T.hall(r2.g, 100, 100, 40, 0.8, Hh, true, 'tank-3');
  assert.equal(cyanFills(r2).length, 96, 'halo and core for each of 48 motes'); assert.ok(ops.includes('lighter'));
  T.quality.level = 1; const r1 = rec(); T.hall(r1.g, 100, 100, 40, 0.8, Hh, true, 'tank-3'); assert.equal(cyanFills(r1).length, 40);
  T.quality.level = 0; const r0 = rec(); T.hall(r0.g, 100, 100, 40, 0.8, Hh, true, 'tank-3'); assert.equal(cyanFills(r0).length, 0);
  T.quality.level = 2; const rs = rec(); T.hall(rs.g, 100, 100, 40, 0.8, Hh, false, 'tank-3');
  const alpha = (f) => parseFloat(f.split('/ ')[1]); assert.ok(Math.max(...cyanFills(rs).map(alpha)) < Math.max(...cyanFills(r2).map(alpha)), 'asleep glows less');
  assert.equal(rs.fills.filter((f) => /^rgb\(212 154 28/.test(f)).length, 0, 'still no lantern lit for a node that is not LIVE');
});
test('adaptive quality is priced by the glow alone: it thins on a costly glow, stays off unmeasured, returns when cheap, never flickers', () => {
  const Q = T.quality, run = (ms, n) => { for (let i = 0; i < n; i++) Q.note(ms); return Q.level; }, reset = (level) => Object.assign(Q, { level, ema: 0, calm: 0, per: 0, spent: 0 });
  reset(2); assert.equal(run(4, 40), 0, 'a glow costing 4 ms a frame loses its plankton');
  assert.equal(run(0, 200), 0, 'at level 0 nothing is drawn or measured: it stays off, no flicker');
  reset(1); assert.equal(run(0.2, 29), 1, 'one calm second is not enough');
  assert.equal(run(0.2, 2), 2, 'a cheap glow (48 motes predicted under 1 ms) comes back');
  reset(2); let changes = 0, last = Q.level; for (let i = 0; i < 600; i++) { Q.note(i % 2 ? 1.2 : 1.9); if (Q.level !== last) { changes++; last = Q.level; } }
  assert.equal(changes, 0, 'a glow time hovering under the budget never flips the level');
  reset(1); for (let i = 0; i < 600; i++) { Q.note(i % 2 ? 0.5 : 0.7); } assert.equal(Q.level, 1, 'level 2 predicted over 1 ms: it does not climb and fall back');
  reset(2); for (let i = 0; i < 100; i++) { Q.note(NaN); Q.note(-1); } assert.equal(Q.level, 2, 'a broken measurement changes nothing');
  reset(2);
});
test('the glow times itself and the page takes that time once per frame', () => {
  const Q = T.quality; Object.assign(Q, { level: 2, spent: 0 });
  const r = recorder(); T.hall(r.g, 100, 100, 40, 0.8, Hh, true, 'tank-3'); T.hall(r.g, 200, 100, 40, 0.8, Hh, true, 'primer-ancla');
  const s = Q.take(); assert.ok(s >= 0 && Number.isFinite(s)); assert.equal(Q.take(), 0, 'take() resets');
});
