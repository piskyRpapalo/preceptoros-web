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

const P = require('../../public/game/army_plates.js');
const C = require('../../public/game/garrison_card.js');
const V = require('../../public/game/values.js');
const wave = { tc: 'tc2', prefijo: 'solar', sufijo: 'abismo', stats: { vida: 13, armadura: 4, profundidad: 5, velocidad: 6 }, aristas: 10, armonicos: [[1, 24, 24, 0], [-3, 9, 9, 10], [9, 2, 2, 44], [5, 1, 1, 1]] };

test('My Waves counts against the declared capacity and the fight limit the battle enforces (values.js)', () => {
  assert.equal(V.army_tope, 30); assert.equal(V.combate.tropas_max, 10);
  assert.equal(P.capacity(3, V), '3 of 30 waves · a fight takes up to 10');
  assert.equal(P.capacity(0, null), '0 of NO_DATA waves · a fight takes up to NO_DATA');
});

test('Workshop: the math is the wave\'s own, its skills are its affixes with the declared ranges, its upgrades the signed rule', () => {
  assert.equal(P.math(wave), 'tc2 · 10 edges · 4 harmonics · [1, 24, 24, 0] [-3, 9, 9, 10] [9, 2, 2, 44] …');
  assert.deepEqual(P.skills(wave, V).map((x) => x.line), ['Prefix solar · Life +2–4 (this wave 13) · Armour +1–3 (this wave 4)', 'Suffix abismo · Depth +2–6 (this wave 5)']);
  assert.deepEqual(P.skills({ stats: {} }, V), [], 'no affix, no invented power');
  const up = P.upgrades(wave, V);
  assert.deepEqual(up.map((x) => x.stat), V.taller.lija.stats);
  assert.equal(up[0].line, 'Speed 6 · +1 per level, up to level 5 · levels 1–5 cost 4, 8, 12, 16, 20 g of residue');
  assert.match(up[3].line, /^Stealth NO_DATA/, 'a stat the wave does not hold is NO_DATA, never 0');
});

test('a captured card only for a building the ledger holds; Heal says why it cannot run', () => {
  const key = (s) => s; const marks = [{ id: 'choir', q: 16, r: -3 }, { id: 'hostel', q: 0, r: 14 }];
  const k = key('b:choir:16,-3');
  assert.equal(C.held(marks, '0,14', [{ id: k, waves: 2, life: 950 }], key), null, 'the NPC building is not shown as captured');
  assert.deepEqual(C.held(marks, '16,-3', [{ id: k, waves: 2, life: 950 }], key).holding, { id: k, waves: 2, life: 950 });
  assert.equal(C.held(marks, undefined, [], key), null);
  assert.equal(C.why(1000, 5, { copper: 99, biomass: 99 }), 'Full life');
  assert.equal(C.why(500, 50, { copper: 10, biomass: 99 }), 'Not enough copper');
  assert.equal(C.why(500, 5, { copper: 10, biomass: 1 }), 'Not enough biomass');
  assert.equal(C.why(500, 5, { copper: 10, biomass: 9 }), '');
  assert.deepEqual(C.lines('Choir', marks[0], { waves: 1, life: 950 }), ['Identity · Choir at 16, -3', 'Owner · you, for this visit (won in a fight; the ledger holds it)', 'Garrison · 1 wave · life 95 %']);
  const gc = read('garrison_card.js');
  assert.match(gc, /Reinforce · NO_DATA\(ledger_has_no_reinforce\)/, 'no simulated reinforcement');
  assert.doesNotMatch(gc, /\.conquer\(|setInterval|setTimeout|fetch\(|localStorage/, 'the card never captures, times, fetches or stores');
});

test('sabotage: an open state that ignores the category, or a waiting line for zero, is caught', () => {
  assert.notEqual(A.isOpen(false, 'Profile'), true);
  assert.notEqual(A.waiting(0), '0 new waves to meet in Army');
});
test('ORC03 B: lines that are not repainted every second hold no countdown (they read as a frozen clock)', () => {
  const toast = read('gestation_toast.js'), guide = play.slice(play.indexOf('function next(s)'), play.indexOf('if (nextText && nextText.textContent !== t)'));
  assert.ok(guide.length > 50 && !/remaining|s to hatch/.test(guide), 'the guide line holds a countdown that only the open panel redraws');
  assert.ok(!/hatches in ' \+ clock/.test(toast) && / in all\. It hatches by itself/.test(toast), 'the start status reads as a live countdown');
});
