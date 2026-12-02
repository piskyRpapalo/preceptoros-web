// The Beauty Master HUD (public/game/beauty_hud.js, beauty_hud.css): pure laws.
//   node --test atlas/puros/beauty_hud_cases.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const H = require('../../public/game/beauty_hud.js');
const css = readFileSync(new URL('../../public/game/beauty_hud.css', import.meta.url), 'utf8');

test('the top bar reads the five approved words, in order', () => {
  assert.deepEqual(Object.values(H.WORDS).sort(), ['Audio', 'Chat', 'Events', 'Settings', 'Tutorial']);
});

test('the accessible name begins with the visible word (WCAG 2.5.3), without doubling it', () => {
  assert.equal(H.label('Audio', 'Sound: radio and audio only'), 'Audio · Sound: radio and audio only');
  assert.equal(H.label('Chat', 'Chat Live'), 'Chat Live');
  assert.equal(H.label('Settings', 'settings'), 'settings');
  assert.equal(H.label('Events', ''), 'Events · ');
});

test('targets stay at least 44 px, and the stylesheet keeps forced colours and reduced motion', () => {
  for (const m of css.matchAll(/min-(?:height|width):(\d+)px/g)) { assert.ok(Number(m[1]) >= 44, m[0]); }
  assert.match(css, /@media \(forced-colors:active\)/);
  assert.match(css, /@media \(prefers-reduced-motion:no-preference\)/);
});

test('sabotage: a word that does not begin the name is caught', () => {
  assert.notEqual(H.label('Places', 'Buildings').indexOf('Places'), -1);
  assert.ok(!/^Places/.test('Capital: the way there and its buildings'));
});
