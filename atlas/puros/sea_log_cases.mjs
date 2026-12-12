// sea_log_cases.mjs · the Song of the Shell and the AI player's eye (public/game/sea_log.js, sea_agent.js, 2026-12-12).
// Laws: a note comes from its seal's key alone (same key, same note, k from 2 to 9); the song's line, its partials and
// its outline come from one list, so the three views agree (the outline swells exactly k times for one note, and as many
// times as the line says); a silent shell is a circle and says so; the history ends on the visit's own tide; the
// player's lobes() counts what the outline shows. Sabotage: a song whose line drops a harmonic is red.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url), S = req('../../public/game/sea_log.js'), A = req('../../public/game/sea_agent.js');
const SRC = readFileSync(new URL('../../public/game/sea_log.js', import.meta.url), 'utf8');
function load(src) { const m = { exports: {} }; new Function('module', 'window', src)(m, undefined); return m.exports; }
const ring = (notes, n = 360) => Array.from({ length: n }, (_, i) => S.radius(notes, 2 * Math.PI * i / n));
const KEYS = ['b:customs:2,-1', 'b:workshop:-1,2', 'b:tower:0,0', 'b:choir:1,1', 'b:hostel:-2,1'];
test('a note comes from its key alone', () => {
  KEYS.forEach((k) => { const a = S.noteOf(k), b = S.noteOf(k); assert.deepEqual(a, b); assert.ok(a.k >= 2 && a.k <= 9, k); assert.equal(a.hz, S.BASE * a.k); assert.ok(a.a > 0 && a.a < 0.1); });
  assert.equal(S.noteOf('b:customs:2,-1').house, 'customs');
  assert.notDeepEqual(S.noteOf('b:customs:2,-1'), S.noteOf('b:customs:3,-1'), 'two houses gave one note');
});
test('one note: the outline swells exactly k times, and the line says k', () => {
  KEYS.forEach((k) => { const st = S.song([k]), n = st.notes[0]; assert.equal(A.lobes(ring(st.notes)), n.k, k); assert.equal(st.lobes, n.k); assert.match(st.line, new RegExp('harmonics ' + n.k + ' · ' + n.k + ' lobes$')); });
});
test('the line, the partials and the notes are one list', () => {
  for (let i = 0; i <= KEYS.length; i++) {
    const st = S.song(KEYS.slice(0, i)), m = /harmonics ([\d, ]+) ·/.exec(st.line);
    assert.equal(st.partials.length, i); assert.match(st.line, new RegExp(' ' + Math.min(i, 5) + ' of 5 notes'));
    assert.deepEqual(m ? m[1].split(', ').map(Number) : [], st.notes.map((n) => n.k));
    assert.deepEqual(st.partials.map((p) => p[0]), st.notes.map((n) => n.hz));
    assert.equal(st.lobes, A.lobes(ring(st.notes)), 'the line\'s lobes are not the drawn rim\'s');
  }
});
test('a silent shell is a circle and says so', () => {
  const st = S.song([]); assert.equal(st.lobes, 0); assert.match(st.line, /the shell is silent$/);
  ring([]).forEach((r) => assert.equal(r, 1));
});
test('the history ends on the visit\'s own tide', () => {
  assert.equal(S.HISTORY[S.HISTORY.length - 1][2], '', 'the last entry must be filled in by the page');
  S.HISTORY.slice(0, -1).forEach((h) => { assert.equal(h.length, 3); assert.ok(h[2].length > 20 && h[2].length < 280); });
  assert.ok(!/oraculo|notario|depin|\btoken|moneda|clearing|magia/i.test(SRC), 'a forbidden word');
});
test('the player counts lobes the way the eye does', () => {
  assert.equal(A.lobes([1, 2, 1, 2, 1, 2]), 3); assert.equal(A.lobes([1, 1, 1]), 0); assert.equal(A.lobes([1, 2, 2, 1]), 1);
});
test('sabotage: a line that drops a harmonic is caught', () => {
  const bad = load(SRC.replace("notes.map(function (x) { return x.k; }).join(', ')", "notes.slice(1).map(function (x) { return x.k; }).join(', ')"));
  const st = bad.song(KEYS.slice(0, 2)), m = /harmonics ([\d, ]+) ·/.exec(st.line);
  assert.notDeepEqual(m[1].split(', ').map(Number), st.notes.map((n) => n.k));
});
