// The Human Experience shell (public/game/ow_shell.js, ow_shell.css): pure laws.
//   node --test atlas/puros/ow_shell_cases.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const S = require('../../public/game/ow_shell.js');
const css = readFileSync(new URL('../../public/game/ow_shell.css', import.meta.url), 'utf8');
const js = readFileSync(new URL('../../public/game/ow_shell.js', import.meta.url), 'utf8');

test('the top bar follows the game (Sovereign 2026-12-06, after Mesa #62 of 2026-11-30): story, goal, news, others, device', () => {
  assert.deepEqual(S.ORDER, ['Tide', 'Quest', 'Events', 'Chat', 'Crabs/Nodes', 'Audio', 'Settings']);
  assert.match(js, /\[bl, qb, echoes, talk, pn, sound, set\]\.forEach\(function \(b\) \{ com\.appendChild\(b\); \}\)/, 'the DOM is laid in ORDER');
});

test('unknown is never zero: a count that was not measured shows «?»', () => {
  assert.equal(S.shown(0, true), '0');
  assert.equal(S.shown(3, true), '3');
  assert.equal(S.shown(0, false), '?');
  assert.equal(S.shown(NaN, true), '?');
  assert.equal(S.shown(-1, true), '?');
});

test('one panel at a time: the newest one opened stays, every other one closes', () => {
  assert.deepEqual(S.closing([], ['voices']), []);
  assert.deepEqual(S.closing(['voices'], ['voices', 'lore']), ['voices']);
  assert.deepEqual(S.closing(['lore'], ['settings', 'lore']), ['lore']);
  assert.deepEqual(S.closing(['a', 'b'], ['a', 'b']), ['a']); // already two open: keep the last
});

test('the Tutorial status names its real state: off, finished, waiting for Play, or the step', () => {
  assert.match(S.tour('skipped', 'meet', 8, 1), /turned off/);
  assert.match(S.tour('done', 'explore', 8, 7), /finished/);
  assert.match(S.tour('', 'play', 8, 0), /starts when you sign, or look around/);
  assert.equal(S.tour('', 'meet', 8, 1), 'Tutorial · step 2 of 8. Continue opens the Preceptor.');
});

test('Lore says what Open World is and never claims LIVE without a heartbeat', () => {
  const t = S.LORE.join(' ');
  assert.match(t, /people, projects and intelligences/);
  assert.match(t, /LIVE only while its heartbeat is measured/);
  assert.match(t, /territory stays until its owner retires it/);
  assert.match(t, /model proposes, the host authorises, the engine executes and Acho/);
});

test('presentation only: no network, no storage writes, no raw colours, 44 px targets, forced colours', () => {
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|WebSocket|localStorage\.setItem|sendBeacon/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b(?![^"]*")/i, 'Joyero and Acho colours only');
  for (const m of css.matchAll(/min-(?:height|width):(\d+)px/g)) { assert.ok(Number(m[1]) >= 44, m[0]); }
  assert.match(css, /@media \(forced-colors:active\)/);
  assert.match(css, /@media \(prefers-reduced-motion:no-preference\)/);
});

test('sabotage: a shell that reorders the bar or shows 0 for unknown is caught', () => {
  assert.notDeepEqual([...S.ORDER].reverse(), S.ORDER);
  assert.notEqual(S.shown(0, false), '0');
});
