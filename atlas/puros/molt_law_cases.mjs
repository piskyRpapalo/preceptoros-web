// molt_law_cases.mjs · the molt law (public/game/molt_law.js, owner 2026-12-07). Laws: the table is fixed and public;
// a molt needs 25·n·(n−1) experience; a first find counts once per species and an MCP receipt once per tool; unknown
// shapes are skipped and counted as skipped, never guessed in; the shell wears one ring per title after the first.
// Sabotage: a law that counts a repeated find twice is red.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url), M = req('../../public/game/molt_law.js');
const SRC = readFileSync(new URL('../../public/game/molt_law.js', import.meta.url), 'utf8');
function load(src) { const m = { exports: {} }; new Function('module', 'window', 'globalThis', src)(m, undefined, {}); return m.exports; }
test('the curve: molt n needs 25·n·(n−1); the edges fall on the right side', () => {
  assert.deepEqual([0, 49, 50, 149, 150, 299, 300].map((x) => M.molt(x).level), [1, 1, 2, 2, 3, 3, 4]);
  assert.equal(M.molt(1e9).level, M.MAX); assert.equal(M.molt(1e9).to, null); assert.equal(M.molt(-5).level, 1);
  const m = M.molt(100); assert.equal(m.from, 50); assert.equal(m.to, 150); assert.equal(m.share, 0.5);
});
test('titles and rings: Hatchling to Tide Lord, one ring per title after the first', () => {
  assert.deepEqual([1, 3, 6, 10, 15, 20].map((n) => M.molt(M.need(n)).title), ['Hatchling', 'Molter', 'Shellwright', 'Reefwarden', 'Tide Lord', 'Tide Lord']);
  assert.deepEqual([1, 2, 3, 6, 10, 15, 20].map(M.marks), [0, 0, 1, 2, 3, 4, 4]);
});
test('what counts: seals, deeds by kind, first finds once, MCP receipts once per tool; the rest is skipped', () => {
  const r = M.xpOf([{ kind: 'seal' }, { kind: 'deed', act: 'farol' }, { kind: 'deed', act: 'ayuda' }, { kind: 'deed', act: 'dance' },
    { kind: 'find', species: 'whale' }, { kind: 'find', species: 'whale' }, { kind: 'mcp', tool: 'web.validate_acho' }, { kind: 'mcp', tool: 'web.validate_acho' }, null, { kind: 'coins' }]);
  assert.equal(r.xp, 30 + 10 + 20 + 40 + 50); assert.equal(r.skipped, 3); assert.equal(r.counted, 7);
});
test('no clock, no chance, no storage, no network in the law', () => {
  assert.ok(!/Date\.|Math\.random|localStorage|indexedDB|fetch\(|XMLHttpRequest/.test(SRC));
});
test('sabotage: a law that counts a repeated find twice is caught', () => {
  const B = load(SRC.replace("if (!seen['f:' + e.species]) { seen['f:' + e.species] = 1; v = XP.find; } else { v = 0; }", 'v = XP.find;'));
  assert.notEqual(B.xpOf([{ kind: 'find', species: 'whale' }, { kind: 'find', species: 'whale' }]).xp, 40, 'sabotage not caught');
});
