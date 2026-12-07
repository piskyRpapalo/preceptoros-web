// rare_life_cases.mjs · rare life (public/game/rare_life.js, owner 2026-12-07). Laws: every species lives somewhere,
// as many times as its table says, in its own habitat, never on a kept hex, never within 8 hexes of another creature;
// the same sea gives the same places; a first find counts once and a second meeting says so; the piece reads only.
// Sabotage: a placement that ignores the spacing is red.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url), LA = req('../../public/game/land_art.js'), R = req('../../public/game/rare_life.js');
const SRC = readFileSync(new URL('../../public/game/rare_life.js', import.meta.url), 'utf8');
function load(src) { const m = { exports: {} }; new Function('module', 'window', 'globalThis', src)(m, undefined, {}); return m.exports; }
const cells = []; for (let q = -30; q <= 30; q++) for (let r = -30; r <= 30; r++) if (Math.abs(q + r) <= 30) cells.push([q, r, 1, 'floor']);
const d = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
test('every species lives in the sea, as many as its table says, apart and off the town', () => {
  const s = R.place(cells, LA), n = {}; s.forEach((x) => { n[x.species] = (n[x.species] || 0) + 1; });
  assert.deepEqual(n, { nautilus: 2, octopus: 2, seadragon: 2, turtle: 2, 'glass-chain': 2, whale: 1 });
  s.forEach((a) => { assert.equal(LA.kept(a.q, a.r), false, a.id + ' on a kept hex'); s.forEach((b) => { if (a !== b) assert.ok(d(a, b) >= 8, a.id + ' near ' + b.id); }); });
  const w = s.find((x) => x.species === 'whale'); assert.ok(d(w, { q: 0, r: 0 }) > 14, 'the whale lives far out');
});
test('the same sea gives the same places; water is never a home', () => {
  assert.deepEqual(R.place(cells, LA), R.place(cells.slice(), LA));
  assert.equal(R.place(cells.map((c) => [c[0], c[1], 1, 'water']), LA).length, 0);
});
test('a first find counts once; meeting the same species again says so', () => {
  const s = R.place(cells, LA), a = s.filter((x) => x.species === 'turtle');
  assert.equal(R.find(a[0]), true); assert.equal(R.find(a[1]), false); assert.deepEqual(R.found(), ['turtle']);
});
test('the piece reads only: no network, no storage, no chance, no raw colour', () => {
  assert.ok(!/fetch\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|Math\.random/.test(SRC));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(SRC));
});
test('sabotage: a placement blind to the spacing is caught', () => {
  const B = load(SRC.replace('return dist(o, c[i]) < 8;', 'return false;'));
  const s = B.place(cells, LA); let close = false; s.forEach((a) => s.forEach((b) => { if (a !== b && d(a, b) < 8) close = true; }));
  assert.ok(close, 'sabotage not caught');
});
