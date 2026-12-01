// The sea of the one map (public/game/map_sea.js): pure laws of the seabed. node --test atlas/puros/map_sea_cases.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const S = require('../../public/game/map_sea.js');
const MP = require('../../public/game/map_painter.js');
const N = require('../../public/game/acho_night.js').NIGHT_MAP;
const C = MP.color;
const day = (h) => '#' + h, night = (h) => '#' + (N[h] || h);
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

test('day and night are two different seabeds, both from live Acho colours', () => {
  const d = S.seabed(day, C, false), n = S.seabed(night, C, true);
  assert.notDeepEqual(d.land, n.land);
  assert.ok(lum(d.land) > lum(n.land), 'the day shelf is lighter than the night one');
});
test('the open sea is always darker than the walkable floor (a hex never reads as water)', () => {
  for (const [read, isNight] of [[day, false], [night, true]]) {
    const s = S.seabed(read, C, isNight);
    assert.ok(lum(s.water) < lum(s.land) - 20, JSON.stringify(s));
  }
});
test('the piece owns no colour: every value comes from the Acho colours it reads', () => {
  const seen = [];
  S.seabed((h) => { seen.push(h); return day(h); }, C, false);
  S.seabed((h) => { seen.push(h); return night(h); }, C, true);
  for (const h of seen) { assert.ok(N[h], h + ' is an Acho colour with a night value'); }
});
test('the painter takes the seabed when present and keeps its old floor otherwise', () => {
  const was = MP.bands()[1].base;
  globalThis.AtlasMapSea = { now: () => ({ land: [1, 2, 3], water: [4, 5, 6] }) };
  try { assert.deepEqual(MP.bands()[1].base, [1, 2, 3]); assert.deepEqual(MP.bands()[0].base, [4, 5, 6]); }
  finally { delete globalThis.AtlasMapSea; }
  assert.deepEqual(MP.bands()[1].base, was);
});
test('the unexplored haze is sea, never grey, and deeper than the walkable floor in both themes', () => {
  const sat = (c) => Math.max(...c) - Math.min(...c);
  for (const [read, isNight] of [[day, false], [night, true]]) {
    const s = S.seabed(read, C, isNight);
    assert.ok(sat(s.haze) > 40, 'haze has colour ' + s.haze);
    assert.ok(s.haze[2] > s.haze[0], 'haze leans blue ' + s.haze);
    assert.ok(lum(s.haze) < lum(s.land), 'haze deeper than the floor');
  }
});
test('the reef edge (the territory wall) stands out from the floor and the haze in both themes', () => {
  for (const [read, isNight] of [[day, false], [night, true]]) {
    const s = S.seabed(read, C, isNight);
    assert.ok(Math.abs(lum(s.reef) - lum(s.land)) > 45, 'reef vs floor ' + s.reef + ' ' + s.land);
    assert.ok(Math.abs(lum(s.reef) - lum(s.haze)) > 30, 'reef vs haze ' + s.reef + ' ' + s.haze);
  }
});
test('sabotage: a seabed whose sea is lighter than its floor is caught', () => {
  const bad = { land: [10, 10, 10], water: [200, 200, 200] };
  assert.ok(!(lum(bad.water) < lum(bad.land) - 20));
});
