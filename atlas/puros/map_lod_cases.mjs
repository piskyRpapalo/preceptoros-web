// map_lod_cases.mjs · moving sharpness (public/game/map_lod.js, 2026-12-08). Laws: the map is softer only while the
// view moves (camera or crab), never for ambient life; never above 2; a ratio-1 screen is untouched; after the motion
// one timer draws it sharp again (no loop); the page caps its ratio with it and draws once per frame.
// Sabotage: a lod that softens a still view is red.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url), L = req('../../public/game/map_lod.js');
const SRC = readFileSync(new URL('../../public/game/map_lod.js', import.meta.url), 'utf8'), PAGE = readFileSync(new URL('../../public/game/openworld_page.js', import.meta.url), 'utf8');
function load(src) { const m = { exports: {} }; new Function('module', 'window', src)(m, undefined); return m.exports; }
test('softer only while the view moves', () => {
  assert.equal(L.ratio(false, 2), 2); assert.equal(L.ratio(true, 2), 1); assert.equal(L.ratio(true, 3), 1); assert.equal(L.ratio(false, 3), 2);
  assert.equal(L.ratio(true, 1), 1); assert.equal(L.ratio(true, 1.2), 1.2);
});
test('the view is the camera and the crab, nothing ambient', () => {
  const a = { angle: '10', panx: '0', pany: '0', zoom: '1.00', tilt: '1', youx: '3', youy: '4' }, w = { q: 2, r: -1 };
  assert.equal(L.view(a, w), L.view({ ...a, look: 'aura', doors: 'x', youx: '600', youy: '900' }, w), 'an ambient field or the crab\'s screen pixels moved the view');
  ['angle', 'panx', 'pany', 'zoom', 'tilt'].forEach((k) => assert.notEqual(L.view(a, w), L.view({ ...a, [k]: '9' }, w), k));
  assert.notEqual(L.view(a, w), L.view(a, { q: 3, r: -1 }), 'the crab\'s step');
});
test('one settle timer, no loop; the page caps its ratio with it and draws once per frame', () => {
  assert.match(SRC, /setTimeout/); assert.doesNotMatch(SRC, /requestAnimationFrame|setInterval/);
  assert.match(PAGE, /raiz\.AtlasMapLod \? raiz\.AtlasMapLod\(\) : 2/); assert.match(PAGE, /redraw: soon/); assert.match(PAGE, /function soon\(\) \{ if \(!want\)/);
});
test('sabotage: a lod that softens a still view is caught', () => {
  const B = load(SRC.replace('dpr > 1.25 && moving', 'dpr > 1.25'));
  assert.notEqual(B.ratio(false, 2), L.ratio(false, 2), 'sabotage not caught');
});
