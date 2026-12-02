// Lanternsea release 1 (public/game/lanternsea.js): pure laws of the NPC forms, guardian states and the ambient layer.
// node --test atlas/puros/lanternsea_cases.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../../public/game/lanternsea.js');
const chunks = require('../../public/game/map_chunks.js');

function rec() {
  const calls = [];
  const grad = { addColorStop() {} };
  return new Proxy({ calls }, { get(t, k) { if (k === 'calls') return calls; if (/^create/.test(k)) return () => grad; return (...a) => { calls.push(k); }; }, set() { return true; } });
}
const frame = { k: 1, lit: 1, corner: [[24, 0], [12, 10], [-12, 10], [-24, 0], [-12, -10], [12, -10]] };

test('every building kind of the map grows one of the four NPC forms, always the same one', () => {
  for (const K of chunks.KINDS) { if (!K[0]) continue; const f = L.formOf({ id: K[0], q: 3, r: -2 }); assert.ok(L.FORMS.includes(f), K[0]); assert.equal(L.formOf({ id: K[0], q: -9, r: 4 }), f); }
  assert.ok(L.FORMS.includes(L.formOf({ id: 'unknown', q: -5, r: 2 })));
});
test('the four forms are all in use across the kinds (a civilization, not one miniature)', () => {
  const used = new Set(chunks.KINDS.filter((K) => K[0]).map((K) => L.formOf({ id: K[0], q: 0, r: 0 })));
  assert.equal(used.size, 4);
});
test('depth rings run Reef to Core outward and never past the sixth material', () => {
  assert.equal(L.depth(0, 0), 0); assert.ok(L.depth(20, 0) > L.depth(5, 0)); assert.equal(L.depth(400, -100), 5); assert.equal(L.MAT.length, 6);
});
test('guardian states map to three poses; retreating and gone keep the patrol pose', () => {
  assert.deepEqual(['patrol', 'watching', 'alert', 'retreating', 'gone', undefined].map(L.stateOf), [0, 1, 2, 0, 0, 0]);
  assert.equal(L.GUARD.length, 3); assert.equal(new Set(L.GUARD).size, 3);
});
test('a dwelling draws and says so; a tiny one is a dot; no corners means the old drawing stays', () => {
  const g = rec(); assert.equal(L.dwelling(g, { id: 'hostel', q: 1, r: 1, fog: true }, 100, 100, frame), true); assert.ok(g.calls.length > 10);
  const d = rec(); assert.equal(L.dwelling(d, { id: 'hostel', q: 1, r: 1 }, 0, 0, Object.assign({}, frame, { k: 0.2 })), true); assert.ok(d.calls.length < 6);
  assert.equal(L.dwelling(rec(), { id: 'hostel', q: 1, r: 1 }, 0, 0, { k: 1, corner: [] }), false);
});
test('sabotage: an alert guardian draws more than a patrolling one (the floor ring), so state is shape too', () => {
  const p = rec(), a = rec(); L.jelly(p, 50, 50, 1, null, 'patrol'); L.jelly(a, 50, 50, 1, [1, 0], 'alert');
  assert.ok(a.calls.filter((c) => c === 'ellipse').length > p.calls.filter((c) => c === 'ellipse').length);
});
test('the ambient water adds no canvas and no script loop (the map stays the one canvas)', () => {
  const src = require('node:fs').readFileSync(new URL('../../public/game/lanternsea.js', import.meta.url), 'utf8');
  assert.ok(!/createElement\('canvas'\)|setInterval|requestAnimationFrame|setTimeout/.test(src));
});
test('the piece reads no network and stores nothing', () => {
  const src = require('node:fs').readFileSync(new URL('../../public/game/lanternsea.js', import.meta.url), 'utf8');
  assert.ok(!/fetch\(|XMLHttpRequest|localStorage|sessionStorage|WebSocket/.test(src));
});
