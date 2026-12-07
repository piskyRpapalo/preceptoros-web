// reef_path_cases.mjs · the reef path (public/game/reef_path.js, Super Prompt V2.1, 2026-12-07). Laws: the nodes are the
// critical path in order (wake, invoke, know, meet, fight, loot, continue), each with conditions, a story line and a
// recovery; a node is Active only after the one before it is Completed; a failure turns the active node to Recover with
// its recovery; a block names its reason; one main objective, and the optional (the first molt) only once the loop is
// closed; the piece stores and sends nothing. Sabotage: a path that lets a later node be Active first is red.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url), P = req('../../public/game/reef_path.js');
const SRC = readFileSync(new URL('../../public/game/reef_path.js', import.meta.url), 'utf8');
function load(src) { const m = { exports: {} }; new Function('module', 'window', src)(m, undefined); return m.exports; }
const ALL = { arrived: 1, summoned_wave: 1, role_known: 1, met_guardian: 1, guardian_won: 1, loot_taken: 1, continued: 1 };
test('the critical path, in order, each node complete with conditions, story and recovery', () => {
  assert.deepEqual(P.IDS, ['wake', 'invoke', 'know', 'meet', 'fight', 'loot', 'continue']);
  P.NODES.forEach((n) => { assert.ok(n.conditions.length && n.story.length > 10 && n.recovery.length > 10 && Array.isArray(n.actions), n.id); assert.ok(n.story.length <= 140, n.id + ' story too long'); });
});
test('one node at a time: the first not completed is Active, the rest Available', () => {
  let c = P.current({}); assert.equal(c.main, 'wake'); assert.equal(c.states.wake.state, 'Active'); assert.equal(c.states.fight.state, 'Available');
  c = P.current({ arrived: 1, summoned_wave: 1 }); assert.equal(c.main, 'know'); assert.equal(c.done, 2);
  assert.equal(P.current({ arrived: 1, guardian_won: 1 }).states.fight.state, 'Completed', 'a fact is a fact, even out of order');
  assert.equal(P.current({ arrived: 1, guardian_won: 1 }).main, 'invoke');
});
test('a loss is never a dead end: the active node goes to Recover with its recovery; a block says why', () => {
  const f = { ...ALL, guardian_won: 0, loot_taken: 0, continued: 0, failed: { fight: true } };
  const s = P.current(f).states.fight; assert.equal(s.state, 'Recover'); assert.match(s.reason, /A loss costs nothing/); assert.match(s.reason, /same squad meets the same fight/, 'the recovery hides that the fight is deterministic');
  assert.deepEqual(P.current({ ...f, failed: {}, blocked: { fight: 'blocked_by_authority' } }).states.fight, { state: 'Blocked', reason: 'blocked_by_authority' });
});
test('one main objective; the optional appears only when the loop is closed', () => {
  assert.equal(P.current({ arrived: 1 }).optional, null);
  const c = P.current(ALL); assert.equal(c.main, null); assert.equal(c.optional, 'molt_seen'); assert.equal(P.current({ ...ALL, molt_seen: 1 }).optional, null);
});
test('local and quiet: no storage, no network, no clock in the piece', () => {
  assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|WebSocket|Date\.now|Math\.random/.test(SRC));
  assert.match(SRC, /scope: 'local'/);
});
test('sabotage: a path where a later node can be Active first is caught', () => {
  const B = load(SRC.replace("var i = IDS.indexOf(n.id), prev = i > 0 ? status(NODES[i - 1], f).state === 'Completed' : true;", 'var prev = true;'));
  assert.notEqual(B.current({}).states.fight.state, 'Available', 'sabotage not caught');
});
