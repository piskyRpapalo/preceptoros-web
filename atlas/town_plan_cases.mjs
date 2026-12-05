// town_plan_cases.mjs · the node's ground (public/game/town_plan.js; 2026-11-15, clean ground 2026-12-01): the hall at the
// node and nothing else inside its territory, every NPC building outside it, the fog's clearing = the territory.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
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
// Owner, 2026-12-02 11:20 WET: no floating blue spheres around Node 0; the original underwater art stays. The hall draws
// no additive ("lighter") layer and no plankton.
test('the hall keeps its original art: no floating plankton, no additive glow layer', () => {
  const ops = [], r = recorder(); const g = new Proxy(r.g, { set: (t, k, v) => { if (k === 'globalCompositeOperation') ops.push(v); t[k] = v; return true; } });
  T.hall(g, 100, 100, 40, 0.8, Hh, true, 'primer-ancla'); T.hall(g, 300, 100, 40, 0.8, Hh, false, 'tank-3');
  assert.ok(!ops.includes('lighter'), 'an additive glow layer is drawn'); assert.equal(T.motes, undefined); assert.equal(T.quality, undefined);
});
// The Capital (owner 2026-12-02, Lanternsea R2): the historical Town on its own lattice tile, public and permanent, no
// node's. Measured on the real world: the 7 node-plot tiles of map_chart plus the Capital's tile, radius 8 each.
const CH = req('../public/game/map_chart.js'), RAD = 8, PLOTS = CH.neighbourhood([0, 0], RAD);
const tile = (c) => { const out = []; for (let dq = -RAD; dq <= RAD; dq++) for (let dr = Math.max(-RAD, -dq - RAD); dr <= Math.min(RAD, -dq + RAD); dr++) out.push([c[0] + dq, c[1] + dr, 1, 'floor']); return out; };
const lattice = (withCapital) => { const L = PLOTS.concat(withCapital ? [CH.center(-2, 1, RAD)] : []).flatMap(tile); return { cells: { list: L, at: Object.fromEntries(L.map((c) => [c[0] + ',' + c[1], c])) } }; };
const inPlot = (m) => PLOTS.some((p) => T.hexDist([m.q, m.r], p) <= RAD);
test('the Capital stands on its own tile: nine historical buildings on its ring, none on any node plot', () => {
  const p = T.plan(lattice(true), MC.KINDS, mix, []), cap = p.markList.filter((m) => m.capital), K = T.CAPITAL;
  assert.deepEqual([K.q, K.r], CH.center(-2, 1, RAD));
  assert.deepEqual(cap.map((m) => m.id), MC.KINDS.filter((k) => k[0]).map((k) => k[0]), 'a historical town building is missing');
  assert.ok(cap.every((m) => m.town && !m.fog && T.hexDist([m.q, m.r], [K.q, K.r]) === K.R), 'off the ring');
  assert.ok(cap.every((m) => !inPlot(m)), 'a Capital building on a node plot');
  for (let i = 0; i < cap.length; i++) for (let j = i + 1; j < cap.length; j++) assert.ok(T.hexDist([cap[i].q, cap[i].r], [cap[j].q, cap[j].r]) >= 2, 'two buildings side by side');
  assert.equal(p.city[K.q + ',' + K.r], 1, 'the square is not paved');
});
test('the Capital moves no NPC record and keeps Node 0 clean: the same 72 with and without its tile', () => {
  const a = T.plan(lattice(false), MC.KINDS, mix, []), b = T.plan(lattice(true), MC.KINDS, mix, []);
  const npc = (p) => p.markList.filter((m) => m.fog).map((m) => [m.q, m.r, m.id]);
  assert.equal(npc(a).length, 72); assert.deepEqual(npc(b), npc(a));
  assert.ok(b.markList.every((m) => T.hexDist([m.q, m.r], [0, 0]) > T.TERR + 1), 'a building inside Node 0 territory');
  for (const c of lattice(true).cells.list) { const d = T.hexDist(c, [0, 0]); if (d <= T.TERR) assert.equal(!!b.city[c[0] + ',' + c[1]], d <= T.SQUARE, 'Node 0 ground ' + c); }
});
test('sabotage: a Capital placed on a node plot, or one that pushes an NPC record, is caught', () => {
  const b = T.plan(lattice(true), MC.KINDS, mix, []), m = b.markList.find((x) => x.capital); m.q = 17; m.r = -6;
  assert.ok(b.markList.some((x) => x.capital && inPlot(x)));
  // the same plan with the Capital's parcel (PARCEL) no longer kept out of NPC placement: the 72 records are no longer the same
  const src = readFileSync(new URL('../public/game/town_plan.js', import.meta.url), 'utf8').replace('> PARCEL.P;', '> -1;');
  assert.notEqual(src, readFileSync(new URL('../public/game/town_plan.js', import.meta.url), 'utf8'), 'sabotage did not apply');
  const mod = { exports: {} }; new Function('module', 'globalThis', src)(mod, {}); const S = mod.exports;
  const npc = (p) => p.markList.filter((x) => x.fog).map((x) => [x.q, x.r, x.id]);
  assert.notDeepEqual(npc(S.plan(lattice(true), MC.KINDS, mix, [])), npc(T.plan(lattice(false), MC.KINDS, mix, [])), 'sabotage not caught');
});
