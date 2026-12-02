// capital_art_cases.mjs · the Capital's ensemble (public/game/capital_art.js, Lanternsea v2 family A). Laws: every one
// of the Capital's building kinds has its own silhouette; a locked building is drawn unlit, faded and ringed by a dashed
// line (state never by colour alone); nothing outside the Capital is touched (non-Capital marks and cells go through
// map_chunks untouched); the floor knows the plaza and a trail toward Node 0; no network, no storage, no raw colour.
// Sabotage: a building() that ignores the locked state is red.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url);
const TP = req('../../public/game/town_plan.js'); globalThis.AtlasTownPlan = TP;
const SRC = readFileSync(new URL('../../public/game/capital_art.js', import.meta.url), 'utf8');
function load(src) { const m = { exports: {} }; new Function('module', 'globalThis', 'window', src)(m, globalThis, undefined); return m.exports; }
const A = load(SRC);
function ctx() {
  const log = { ops: 0, alpha: [], dash: 0 }, grad = { addColorStop() {} };
  const g = new Proxy({ log }, { get(t, k) { if (k in t) return t[k]; if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => grad;
    if (k === 'setLineDash') return (a) => { if (a && a.length) log.dash++; }; return () => { log.ops++; }; },
    set(t, k, v) { if (k === 'globalAlpha') log.alpha.push(v); t[k] = v; return true; } });
  return g;
}
const corner = [0, 1, 2, 3, 4, 5].map((i) => { const a = Math.PI / 6 + i * Math.PI / 3; return [24 * Math.cos(a), 12 * Math.sin(a)]; });
const o = (lit) => ({ k: 1, corner, lit, marks: {} });
const KIND_IDS = ['hostel', 'coliseum', 'choir', 'workshop', 'tower', 'agora', 'customs', 'visitor-house', 'doctor'];

test('every Capital building kind has its own silhouette', () => {
  const fns = new Set(); KIND_IDS.forEach((id) => { assert.equal(typeof A.DRAW[id], 'function', 'no silhouette for ' + id); fns.add(A.DRAW[id]); });
  assert.equal(fns.size, KIND_IDS.length);
  KIND_IDS.forEach((id) => { const g = ctx(); assert.equal(A.building(g, { id, capital: true, q: -26, r: 22 }, 100, 100, o(0.84)), true); assert.ok(g.log.ops > 10, id + ' draws almost nothing'); });
});
test('only the Capital: other marks are left to map_chunks', () => {
  assert.equal(A.building(ctx(), { id: 'hostel', fog: true, q: 9, r: 9 }, 0, 0, o(1)), false);
  const calls = []; globalThis.AtlasMapChunks = { building: () => calls.push('b'), shadow: () => calls.push('s') };
  assert.equal(A.install(), true); const LM = globalThis.AtlasMapChunks;
  LM.building(ctx(), { id: 'hostel', fog: true, q: 9, r: 9 }, 0, 0, o(1)); LM.building(ctx(), { id: 'hostel', capital: true, q: -26, r: 22 }, 0, 0, o(1));
  LM.shadow(ctx(), [9, 9, 1, 'land'], 0, 0, o(1));
  assert.deepEqual(calls, ['b', 's'], 'a non-Capital mark or cell was not handed back, or a Capital mark was drawn twice');
  delete globalThis.AtlasMapChunks;
});
function lockedState(api) {
  // The same building twice, locked and open (window lights are dashed too: the lock adds its own dashed ring).
  const shut = ctx(), open = ctx();
  globalThis.AtlasOwCalm = { locked: () => true }; api.building(shut, { id: 'agora', capital: true }, 0, 0, o(0.84));
  globalThis.AtlasOwCalm = { locked: () => false }; api.building(open, { id: 'agora', capital: true }, 0, 0, o(0.84));
  delete globalThis.AtlasOwCalm;
  return { shutFaded: shut.log.alpha.some((a) => a < 1), openFaded: open.log.alpha.some((a) => a < 1), ring: shut.log.dash > open.log.dash };
}
test('a locked building is faded and ringed by a dashed line; an open one is not', () => {
  assert.deepEqual(lockedState(A), { shutFaded: true, openFaded: false, ring: true });
});
test('sabotage: a building() blind to the locked state is caught', () => {
  const B = load(SRC.replace('shut = locked(m)', 'shut = false'));
  assert.notDeepEqual(lockedState(B), { shutFaded: true, openFaded: false, ring: true }, 'sabotage not caught');
});
test('the floor: the plaza round the Capital, a joined trail toward Node 0, nothing elsewhere', () => {
  const K = TP.CAPITAL; assert.equal(A.role(K.q, K.r), 'plaza'); assert.equal(A.role(K.q + K.R + 1, K.r), 'plaza');
  assert.equal(A.role(0, 0), null); assert.equal(A.role(9, -30), null);
  const L = A.line([K.q, K.r], [0, 0]), trail = L.filter((c) => A.role(c[0], c[1]) === 'trail');
  assert.ok(trail.length >= 10, 'trail too short: ' + trail.length);
  for (let i = 1; i < L.length; i++) assert.equal(TP.hexDist(L[i - 1], L[i]), 1, 'the trail jumps');
});
test('the piece reads only: no network, no storage, no raw colour', () => {
  assert.ok(!/fetch\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB/.test(SRC));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(SRC));
});
