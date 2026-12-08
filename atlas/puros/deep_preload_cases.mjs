// deep_preload_cases.mjs · the second wave (public/game/deep_preload.js, 2026-12-07). Laws: every entry is a real
// script or style of public/game, named once; every entry is precached (sw-listas.js), so a second visit costs no
// network; nothing is asked for when the visitor saves data or on the landing card; the page's first script starts it
// only on /openworld/. Sabotage: a plan that ignores Save-Data is red.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync, existsSync } from 'node:fs';
const req = createRequire(import.meta.url), P = req('../../public/game/deep_preload.js');
const SRC = readFileSync(new URL('../../public/game/deep_preload.js', import.meta.url), 'utf8');
const SW = readFileSync(new URL('../../public/sw-listas.js', import.meta.url), 'utf8'), ST = readFileSync(new URL('../../public/game/semantic_table.js', import.meta.url), 'utf8');
function load(src) { const m = { exports: {} }; new Function('module', 'window', src)(m, undefined); return m.exports; }
test('real pieces, named once, scripts and styles only, all precached', () => {
  assert.ok(P.DEEP.length >= 40); assert.equal(new Set(P.DEEP).size, P.DEEP.length, 'a piece named twice');
  P.DEEP.forEach((u) => { assert.match(u, /^[a-z0-9_]+\.(js|css)$/, u); assert.ok(existsSync(new URL('../../public/game/' + u, import.meta.url)), 'missing ' + u); assert.ok(SW.includes("'/game/" + u + "'"), 'not precached ' + u); });
  assert.ok(SW.includes("'/game/deep_preload.js'"), 'the second wave itself is not precached');
});
test('the plan: all of it on /openworld/, nothing when saving data or on the landing card', () => {
  assert.equal(P.plan({ path: '/openworld/' }).length, P.DEEP.length); assert.equal(P.plan({ path: '/openworld' }).length, P.DEEP.length);
  assert.deepEqual(P.plan({ path: '/openworld/', saveData: true }), []); assert.deepEqual(P.plan({ path: '/openworld/', search: '?landing=1' }), []);
  assert.deepEqual(P.plan({ path: '/' }), []); assert.equal(P.kind('/game/a.css'), 'style'); assert.equal(P.kind('/game/a.js'), 'script');
});
test('started by the first page script, only on /openworld/; low priority; never twice', () => {
  assert.match(ST, /\/\^\\\/openworld\\\/\?\$\/\.test\(at/); assert.match(ST, /dp\.src = '\/game\/deep_preload\.js'/);
  assert.match(SRC, /fetchPriority = 'low'/); assert.match(SRC, /link\[href="' \+ u \+ '"\], script\[src="' \+ u \+ '"\]/);
});
test('sabotage: a plan that ignores Save-Data is caught', () => {
  const B = load(SRC.replace('env.saveData || ', ''));
  assert.notDeepEqual(B.plan({ path: '/openworld/', saveData: true }), [], 'sabotage not caught');
});
