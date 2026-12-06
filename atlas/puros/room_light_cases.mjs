// room_light_cases.mjs · the Hostel's lit room (public/game/room_light.js + room_hostel.js, Lanternsea R03 2026-12-06).
// These cases check that:
//   - the room's four pieces are the Hostel's four options, in the order of building_interiors.json;
//   - the room is drawn in the house's bands, not raw colours;
//   - its light stays light in the night palette;
//   - it never reads the clock;
//   - the mote pool keeps its slots packed;
//   - the governor steps once, down when slow (to rest), back up when easy;
//   - the building sheet names each card's option for the room;
//   - the interior strip stays for every other building.
// Each rule has a sabotage that must fail. No DOM, no network.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url);
const L = req('../../public/game/room_light.js'), H = req('../../public/game/room_hostel.js');
const read = (f) => readFileSync(new URL('../../public/game/' + f, import.meta.url), 'utf8');
const data = JSON.parse(read('building_interiors.json'));
const CRUDO = /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/, CLOCK = /new Date|Date\.now|getHours|toLocaleTimeString/;
const piecesMatch = (room, b) => room.pieces.map((p) => p.option).join() === b.options.map((o) => o.id).join();
test('the four pieces are the Hostel options, in order, each placed in the room', () => {
  const b = data.buildings.find((x) => x.id === 'hostel'); assert.ok(b, 'no Hostel in building_interiors.json');
  assert.ok(piecesMatch(H, b), 'pieces ' + H.pieces.map((p) => p.option) + ' vs options ' + b.options.map((o) => o.id));
  for (const p of H.pieces) {
    const [x, y, w, h] = p.box; assert.ok(x >= 0 && y >= 0 && x + w <= H.W && y + h <= H.H, p.option + ' stands outside the room');
    assert.ok(p.tag[1] >= H.roi[1] && p.tag[1] <= H.roi[1] + H.roi[3], p.option + ': its seal hangs outside the frame');
  }
  assert.equal(globalThis.AtlasRooms.hostel, H, 'the room does not register itself');
});
test('sabotage: a room whose pieces drift from the options is caught', () => {
  const b = data.buildings.find((x) => x.id === 'hostel');
  assert.equal(piecesMatch({ pieces: H.pieces.slice().reverse() }, b), false);
});
test('drawn in the house bands: no raw colour, no clock, none of the forbidden words', () => {
  for (const f of ['room_light.js', 'room_hostel.js']) {
    const js = read(f);
    assert.ok(!CRUDO.test(js), f + ' has a raw colour'); assert.ok(!CLOCK.test(js), f + ' reads the clock');
    assert.ok(!/oraculo|notario|depin|\btoken|moneda|clearing|magia/i.test(js), f + ' uses a forbidden word');
  }
  assert.ok(CRUDO.test(read('room_light.js') + ' ctx.fillStyle = "#1d1b26";'), 'sabotage: the raw-colour rule is blind');
  assert.ok(CLOCK.test('var h = new Date().getHours();'), 'sabotage: the clock rule is blind');
});
test('every role is a band the page paints, and light stays light at night', () => {
  const night = read('acho_night.js'), pairs = {}; (night.match(/[0-9a-f]{12}/g) || []).forEach((p) => { pairs[p.slice(0, 6)] = p.slice(6); });
  const lum = (h) => { const n = parseInt(h, 16); return 0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255); };
  for (const [role, hex] of Object.entries(L.ROLE)) { assert.ok(pairs[hex], role + ': ' + hex + ' is not a band with a night value'); }
  for (const role of ['beam', 'bubble', 'glow']) {
    const [day, nightBand] = L.LIGHT[role]; assert.ok(pairs[day] && pairs[nightBand], role + ': not a band');
    assert.ok(lum(pairs[nightBand]) > 110, role + ' goes dark at night: ' + pairs[nightBand]);
  }
  assert.ok(lum(pairs[L.ROLE.card]) < 110, 'sabotage: the card band is dark at night, so a light painted with it would be caught');
});
test('the mote pool stays packed: kill swaps the last one in, spawn stops at capacity', () => {
  const P = L.pool(3);
  assert.equal(P.spawn(0, 1, 1, 0, 0, 1, 1), 0); P.spawn(1, 2, 2, 0, 0, 1, 1); P.spawn(2, 3, 3, 0, 0, 1, 1);
  assert.equal(P.spawn(0, 9, 9, 0, 0, 1, 1), -1, 'spawned past capacity');
  P.kill(0); assert.equal(P.n, 2); assert.equal(P.kind[0], 2); assert.equal(P.x[0], 3, 'the last mote did not move into the freed slot');
  P.kill(1); assert.equal(P.n, 1); assert.equal(P.x[0], 3);
});
test('the governor: one step at a time, down to rest when slow, back up when easy', () => {
  assert.deepEqual(L.govern([1, 30], 0.5, 60, 33.3), [0.875, 30]);
  assert.deepEqual(L.govern([0.5, 30], 0.5, 60, 33.3), [0.5, 20]);
  assert.deepEqual(L.govern([0.5, 20], 0.5, 90, 50), [0.5, 15]);
  assert.deepEqual(L.govern([0.5, 15], 0.5, 120, 66.7), [0.5, 0], 'a slow page does not rest the room');
  assert.deepEqual(L.govern([0.5, 15], 0.5, 60, 66.7), [0.5, 20]);
  assert.deepEqual(L.govern([0.5, 30], 0.5, 31, 33.3), [0.625, 30]);
  assert.deepEqual(L.govern([0.75, 30], 12, 31, 33.3), [0.625, 30], 'a heavy frame does not step down');
});
test('the sheet names each card’s option, and only the Hostel is lit; the others keep their strip', () => {
  assert.match(read('building_sheet.js'), /b\.dataset\.option = it\.id/);
  const S = read('interior_scene.js');
  assert.match(S, /var LIT = \{ hostel: 1 \};/); assert.match(S, /'\/game\/room_light\.js'/);
  const sw = read('../sw-listas.js'); for (const f of ['room_light.js', 'room_hostel.js']) { assert.ok(sw.includes("'/game/" + f + "'"), f + ' is not cached for offline'); }
  const css = read('building_skins.css');
  assert.match(css, /forced-colors:active\)\{\.bs-room canvas\{display:none\}/, 'forced colours do not fall back to the strip');
});
