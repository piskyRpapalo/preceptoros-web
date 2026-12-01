// Fog of war on the floor: the clearings are pure; around the node, clean ground (2026-12-01); every map building is an NPC's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const F = require('../../public/game/map_fog_layer.js');
const MC = require('../../public/game/map_chunks.js');
test('a hex is clear inside a clearing and fogged outside every one', () => {
  const list = [{ q: 0, r: 0, r0: 4 }, { q: 9, r: 0, r0: 2 }];
  assert.equal(F.clear(list, 0, 0), true);
  assert.equal(F.clear(list, 4, 0), true);
  assert.equal(F.clear(list, 6, 0), false);
  assert.equal(F.clear(list, 10, -1), true);
  assert.equal(F.clear([], 0, 0), false);
});
test('clean ground (2026-12-01): no building of the node in colour around it; every map building is a grey NPC building outside the city', () => {
  const cells = []; for (let q = -12; q <= 12; q++) for (let r = -12; r <= 12; r++) if (Math.abs(q + r) <= 12) cells.push([q, r, 1, 'land']);
  const world = { cells: { list: cells, at: Object.fromEntries(cells.map((c) => [c[0] + ',' + c[1], c])) } };
  MC.landmarks(world);
  assert.equal(world.markList.filter((m) => !m.fog || m.town).length, 0, 'a retired town building is back');
  assert.ok(world.markList.length > 0 && world.markList.every((m) => m.fog), 'the NPC buildings stay');
  assert.ok(world.markList.every((m) => !world.city[m.q + ',' + m.r]), 'no NPC building stands in the city');
  assert.ok(world.city['0,0'] && !world.city['12,0'], 'the city is the square around the hall, not the whole map');
});
test('no chance in the fog', () => {
  assert.ok(!/Math\.random/.test(readFileSync(new URL('../../public/game/map_fog_layer.js', import.meta.url), 'utf8')));
});
test('draw lays the fog over the whole map, then cuts the clearings out of it', () => {
  const ops = [], rec = (name) => new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getContext' ? () => fogCtx : (...a) => ops.push(name + '.' + String(k) + ':' + (t.globalCompositeOperation || 'source-over'))), set: (t, k, v) => { t[k] = v; return true; } });
  const fogCtx = rec('fog'), g = rec('map');
  globalThis.document = { createElement: () => Object.assign(fogCtx, { width: 0, height: 0 }) };
  const H = { rgbOf: () => [10, 20, 30], mix: (a) => a, css: (c) => '#' + c.map((v) => ('0' + v.toString(16)).slice(-2)).join(''), T: { FRONT_DOOR: {}, NEUTRAL: {} } };
  const V = { world: { markList: [], cells: { at: {} } }, P: (q, r) => ({ x: q * 40, y: r * 40 }), turn: (x, y) => ({ x, y }), G: { k: 1, cx: 50, cy: 50 }, height: () => 0, HSTEP: 4, H };
  F.draw(g, V, { width: 100, height: 100 }, { q: 0, r: 0 });
  delete globalThis.document;
  const fill = ops.indexOf('fog.fillRect:source-over'), cut = ops.indexOf('fog.fill:destination-out'), lay = ops.indexOf('map.drawImage:source-over');
  assert.ok(fill >= 0 && cut > fill && lay > cut, ops.join(' '));
});
test('the way to the nearest guardian: nearest skips the node\'s own and the won, toward steps closer, ties are fixed (2026-11-15)', () => {
  const list = [{ id: 'doctor', q: 5, r: 0, fog: true }, { id: 'agora', q: 1, r: 0, fog: false }, { id: 'hostel', q: -3, r: 0, fog: true, won: true }, { id: 'choir', q: 0, r: 5, fog: true }];
  const n = F.nearest(list, { q: 0, r: 0 });
  assert.equal(n.m.id, 'choir'); assert.equal(n.d, 5, 'a tie at 5 goes to the lower q (choir 0,5 before doctor 5,0)');
  assert.equal(F.nearest([{ id: 'x', q: 2, r: 0, fog: false }], { q: 0, r: 0 }), null, 'no guardian, no pointer');
  assert.deepEqual(F.toward({ q: 0, r: 0 }, { q: 3, r: 0 }).slice(0, 1), ['east']);
  assert.deepEqual(F.toward({ q: 0, r: 0 }, { q: 0, r: -4 }).slice(0, 1), ['north-west']);
  let w = { q: 0, r: 0 }; const D = { east: [1, 0], 'north-east': [1, -1], 'north-west': [0, -1], west: [-1, 0], 'south-west': [-1, 1], 'south-east': [0, 1] };
  let n7 = 0; while ((w.q !== 4 || w.r !== -7) && n7 < 12) { const d = D[F.toward(w, { q: 4, r: -7 })[0]]; w = { q: w.q + d[0], r: w.r + d[1] }; n7++; }
  assert.deepEqual(w, { q: 4, r: -7 }, 'the greedy walk arrives on an open floor'); assert.equal(n7, 7, 'in exactly the hex distance');
});
