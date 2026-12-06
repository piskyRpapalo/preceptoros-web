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
// Owner 2026-12-02 11:20 WET: no floating BEACON label and no persistent beacon message on the map. The beacon (two crabs
// light it together) stays as a mechanic: its bar appears only with something to do (Ask, Yes, a pending ask) or an
// outcome, and only a lit beacon writes its result on the canvas.
test('the idle beacon writes nothing on the map: no canvas label, no bottom message', async () => {
  const { readFileSync } = await import('node:fs'), src = readFileSync(new URL('../../public/game/coop_beacon.js', import.meta.url), 'utf8');
  assert.match(src, /var at = L \? tag\(/, 'the canvas label is drawn without a lit beacon');
  // WORLD-01 (owner 2026-12-06): the shared map's deeds are something to do, so they keep the bar; the idle beacon itself
  // still says nothing, and the world's summary is read (aria-label), never written on the map.
  assert.match(src, /var coop = fx \|\| isLit \|\| !askB\.hidden \|\| !yesB\.hidden \|\| !!mine, deeds = !!\(world && world\.state\(\)\.deeds\.length\);/, 'the bar shows when idle');
  // Owner 2026-12-06 («el mensaje en negro de Beacon… es realmente tóxico»): not even the distance line; with no words
  // the bar draws no band, only its buttons.
  assert.match(src, /if \(!isLit && !toMe && !mine && !fx\) \{ say\(''\); \}/, 'the idle beacon writes a message');
  assert.ok(!/'Beacon · ' \+ where/.test(src), 'the beacon\u2019s distance line is back');
  assert.match(src, /bar\.style\.background = bare \? 'transparent' : 'var\(--bg\)'/, 'a bar without words still draws its band');
  assert.match(src, /show\(coop \|\| deeds\);/, 'the bar shows without something to do');
  const world = readFileSync(new URL('../../public/game/shared_world.js', import.meta.url), 'utf8');
  assert.ok(!/line\.textContent = s;/.test(world), 'the world writes its summary on the map');
  assert.match(src, /bar\.style\.display = on \? 'flex' : 'none'/, 'hidden alone loses to the inline display:flex');
});
