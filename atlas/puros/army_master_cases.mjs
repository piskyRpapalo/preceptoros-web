// Army Master (public/game/army_master.js, army_master.css; Mesa #62 #7292254414): pure laws.
//   node --test atlas/puros/army_master_cases.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const A = require('../../public/game/army_master.js');
const G = require('../../public/game/gestation_toast.js');
const read = (f) => readFileSync(new URL('../../public/game/' + f, import.meta.url), 'utf8');
const js = read('army_master.js'), css = read('army_master.css'), play = read('visitor_play.js'), shell = read('ow_shell.js');

test('Army is open only when the panel is shown on the Army category', () => {
  assert.equal(A.isOpen(false, 'Army'), true);
  assert.equal(A.isOpen(true, 'Army'), false);
  assert.equal(A.isOpen(false, 'Communication'), false);
  assert.equal(A.isOpen(false, undefined), false);
});

test('a hatched wave that waits is said in words; none waiting says nothing', () => {
  assert.equal(A.waiting(0), '');
  assert.equal(A.waiting(1), '1 new wave to meet in Army');
  assert.equal(A.waiting(3), '3 new waves to meet in Army');
  assert.equal(A.badge(0, 0), '');
  assert.equal(A.badge(1, 0), '1 egg gestating');
  assert.equal(A.badge(2, 1), '2 eggs gestating · 1 new wave to meet in Army');
});

test('the egg card speaks the one clock: its words and share come from gestation_toast', () => {
  assert.equal(A.egg({ seq: 2, words: '0:12 · tc1', share: 40 }), 'Egg 2 · 0:12 · tc1 · 40 % gestated');
  assert.equal(typeof G.view, 'function');
  assert.deepEqual(G.view(), []); // no egg, no card
});

test('one clock, one hatch: Army starts no timer and never hatches; the reveal goes inside Army', () => {
  assert.doesNotMatch(js, /setInterval|setTimeout|\.hatch\(|fetch\(|localStorage|requestAnimationFrame/);
  assert.match(js, /AtlasGestation[\s\S]*view\(\)/);
  assert.match(js, /removeEventListener\('gestation:paint', paint\)/, 'closing Army removes its paint listener');
  assert.match(js, /h\.cierra\(\)/, 'closing Army stops a running reveal');
  assert.match(play, /root\.AtlasArmyMaster\) \{ box\.dispatchEvent\(new CustomEvent\('visitor:hatched'/, 'visitor_play keeps the hatch and hands the reveal to Army');
  assert.doesNotMatch(shell, /army_master|AtlasArmyMaster|gestation:paint/, 'ow_shell.js carries no Army logic');
});

test('presentation: no raw colours, 44 px targets, motion only while Army is open and allowed, forced colours', () => {
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i);
  for (const m of css.matchAll(/min-(?:height|width): (\d+)px/g)) { assert.ok(Number(m[1]) >= 44, m[0]); }
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*html\.am-open \.am-egg svg/);
  assert.match(css, /html\.am #stage > #gestation#gestation \{ display: none !important/, 'no floating gestation on the map, open or closed');
  assert.doesNotMatch(css, /\[data-am-egg\][^{]*\{[^}]*animation/, 'the button indicator is static');
  assert.match(css, /@media \(forced-colors: active\)/);
});

test('the summon odds stay whole and in sight: one compact block, never folded away', () => {
  const view = read('visitor_view.js');
  assert.match(view, /all\.className = 'odds-all'/);
  assert.doesNotMatch(view, /createElement\('details'\), sum/, 'odds are never folded in a closed details');
  assert.doesNotMatch(css, /\.odds[^{]*\{[^}]*(clip-path|display: none)/, 'odds are never hidden from sight');
});

test('sabotage: an open state that ignores the category, or a waiting line for zero, is caught', () => {
  assert.notEqual(A.isOpen(false, 'Profile'), true);
  assert.notEqual(A.waiting(0), '0 new waves to meet in Army');
});
