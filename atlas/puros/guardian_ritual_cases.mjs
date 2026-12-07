// guardian_ritual_cases.mjs · the threshold ritual (public/game/guardian_ritual.js, A4). Laws: every guardian house of
// the Silent Tide has a greeting; the advice reads the defenders' roles in a fixed order and says whether your squad
// holds the answer; a squad with no special role still gets a true line; the piece decides nothing (no fight, no
// storage, no network). Sabotage: advice that ignores your squad is red.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url), R = req('../../public/game/guardian_ritual.js');
const SRC = readFileSync(new URL('../../public/game/guardian_ritual.js', import.meta.url), 'utf8'), TIDE = readFileSync(new URL('../../public/game/silent_tide.js', import.meta.url), 'utf8');
function load(src) { const m = { exports: {} }; new Function('module', 'window', src)(m, undefined); return m.exports; }
test('every guardian house has one greeting, short and in quotes-free English', () => {
  const kin = [...TIDE.matchAll(/^\s+'?([a-z-]+)'?: \['/gm)].map((m) => m[1]).filter((k) => k !== 'undertow');
  kin.forEach((k) => assert.ok(R.GREET[k], 'no greeting for ' + k)); Object.values(R.GREET).forEach((g) => assert.ok(g.length <= 60 && !/[«»]/.test(g), g));
});
test('advice by role, in order, and whether you hold the answer', () => {
  assert.deepEqual(R.counsel({ shell: 2, singer: 1 }, { current: 1 }), { line: R.RULES[0][2], answer: 'current', have: true });
  assert.deepEqual(R.counsel({ shell: 2 }, { shell: 1 }), { line: R.RULES[1][2], answer: 'pincer', have: false });
  assert.equal(R.counsel({}, {}).answer, null); assert.match(R.counsel({}, {}).line, /faster squad moves first/);
});
test('the ritual decides nothing: no fight, no storage, no network', () => {
  assert.ok(!/\.run\(|battle\(|localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|WebSocket/.test(SRC));
});
test('sabotage: advice that ignores your squad is caught', () => {
  const B = load(SRC.replace('have: !!yours[RULES[i][1]]', 'have: true'));
  assert.notDeepEqual(B.counsel({ shell: 1 }, {}), R.counsel({ shell: 1 }, {}), 'sabotage not caught');
});
