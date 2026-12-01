// ORC03 BEAUTY04 finding C: after End visit no live line may still speak for the ended visit. The Quest line follows the
// claimable count both ways (ow_topbar.ready), so «3 ready to claim» cannot outlive its claims or its visit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const buttons = [], quest = { dataset: {}, label: '', setAttribute(k, v) { this.label = v; } }, line = { textContent: '' };
globalThis.document = { head: null, body: null, querySelectorAll: () => buttons, getElementById: (id) => ({ 'tb-quest': quest, 'tb-line': line })[id] || null };
const T = createRequire(import.meta.url)('../../public/game/ow_topbar.js');
const set = (n, off = 0) => { buttons.length = 0; for (let i = 0; i < n + off; i++) buttons.push({ disabled: i >= n }); return T.ready(); };

test('the Quest line says a new claim, follows the count down, and is empty at zero', () => {
  assert.equal(set(1), 1); assert.equal(line.textContent, '1 ready to claim · in Quest');
  assert.equal(set(3), 3); assert.equal(line.textContent, '3 ready to claim · in Quest');
  assert.equal(set(2, 1), 2); assert.equal(line.textContent, '2 ready to claim · in Quest', 'one claimed: the count follows');
  assert.equal(set(0, 3), 0); assert.equal(line.textContent, '', 'visit ended or all claimed: no stale count');
  assert.equal(quest.label, 'Quest · missions and resources · none ready');
});
test('a line that holds other news is not erased by a falling count', () => {
  set(2); line.textContent = 'Shared · the beacon needs two crabs'; set(1); assert.equal(line.textContent, 'Shared · the beacon needs two crabs');
});
