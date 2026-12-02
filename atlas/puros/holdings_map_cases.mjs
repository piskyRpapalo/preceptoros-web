// holdings_map.js · the garrisons on the map: the bar's tone and percent, and what a ledger reading says changed.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const M = createRequire(import.meta.url)('../../public/game/holdings_map.js');
test('pct and tone follow the ledger\'s thousandths: 950 → 95 % green, 400 → gold, 200 → red', () => {
  assert.equal(M.pct(950), 95); assert.equal(M.pct(1200), 100); assert.equal(M.pct(-5), 0);
  assert.equal(M.tone(950), 'LIVE.base'); assert.equal(M.tone(400), 'PROPUESTA.base'); assert.equal(M.tone(200), 'FIRMADO.base');
});
test('diff: a raid is a loss of at least 100 (the C8 10 %), a missing id is a building lost', () => {
  assert.deepEqual(M.diff({ 1: 950, 2: 600 }, { 1: 850, 2: 600 }), { raided: ['1'], lost: [] });
  assert.deepEqual(M.diff({ 1: 950 }, {}), { raided: [], lost: ['1'] });
  assert.deepEqual(M.diff({ 1: 950 }, { 1: 949 }), { raided: [], lost: [] }); // oxygen wear is not a raid
});
test('sabotage: a raid of 99 points is not told as a raid', () => {
  assert.equal(M.diff({ 7: 900 }, { 7: 801 }).raided.length, 0);
});
// J's isolated projection regression (Mesa #77 7358866983): unknown is not lost, an ended visit tells no win, and a
// practice battle or an already-held building is never announced as a new holding. Fake DOM, ledger and timer queue.
import { readFileSync } from 'node:fs';
function rig(src) {
  const req = createRequire(import.meta.url), path = req.resolve('../../public/game/holdings_map.js'), q = [], said = [], ls = {};
  const box = { addEventListener: (t, f) => { ls[t] = f; } }, mark = { id: 'workshop', q: 3, r: 1, won: true, fog: false };
  const led = { rows: [{ id: 7, life: 950 }], estado: 'LIVE', holdings() { return this.rows; } };
  Object.assign(globalThis, {
    setTimeout: (f) => { q.push(f); return q.length; }, clearTimeout() {}, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o.detail; } },
    document: { dispatchEvent: (e) => said.push(e.detail.event.kind), getElementById: (id) => (id === 'visitor-play' ? box : null) },
    AtlasHoldings: { api: led }, AtlasHoldingsLive: { key: () => 7 }, AtlasMapPainter: { view: () => ({ world: { markList: [mark] } }) },
  });
  delete req.cache[path];
  const M = src ? (() => { const m = { exports: {} }; new Function('module', 'window', src)(m, undefined); return m.exports; })() : req(path);
  M.mount(globalThis.document);
  const fire = (t, d) => ls[t]({ detail: d }), flush = () => { while (q.length) { q.shift()(); } };
  const battle = (practice) => fire('visitor:battle', { place: 'b:workshop:3,1', practice: !!practice, combat: { gana: 'asalto' } });
  return { led, mark, said, fire, flush, battle };
}
test('J: a won building is told once; a measured removal sends it back to the fog', () => {
  const r = rig(); r.battle(); r.flush(); assert.deepEqual(r.said, ['holding.won']);
  r.led.rows = []; r.fire('visitor:advance'); r.flush();
  assert.deepEqual(r.said, ['holding.won', 'holding.lost']); assert.equal(r.mark.fog, true); assert.equal(r.mark.won, false);
});
test('J: an unknown (NO_DATA) reading is not a loss', () => {
  const r = rig(); r.battle(); r.flush(); r.led.estado = 'NO_DATA'; r.led.rows = []; r.fire('visitor:advance'); r.flush();
  assert.deepEqual(r.said, ['holding.won']); assert.equal(r.mark.fog, false); assert.equal(r.mark.won, true);
});
test('J: a battle whose visit ended before it was read tells no win', () => {
  const r = rig(); r.battle(); r.fire('visitor:end'); r.flush(); assert.deepEqual(r.said, []);
});
test('J: a practice battle, or a second battle on a held building, is not another win', () => {
  const r = rig(); r.battle(); r.flush(); r.battle(true); r.flush(); r.battle(); r.flush(); assert.deepEqual(r.said, ['holding.won']);
});
test('sabotage: without the visit generation, an ended visit still tells a win', () => {
  const src = readFileSync(new URL('../../public/game/holdings_map.js', import.meta.url), 'utf8').replace('if (g0 !== gen) { return; }', '');
  const r = rig(src); r.battle(); r.fire('visitor:end'); r.flush(); assert.deepEqual(r.said, ['holding.won']);
});
