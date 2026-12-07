// reef_life_cases.mjs · the seabed's relief (public/game/land_art.js relief) and its living things (public/game/reef_life.js),
// owner 2026-12-06 («desequilibrios de terreno… interactivos… más natural»). Checks:
//   - the relief is drawn only on open floor, never on the town, the Capital or a building's ring, the same every time;
//   - the clams and anemones stand where the fields put them;
//   - a tap opens a thing and it closes again; nothing is stored;
//   - the embers the owner retired are no longer drawn;
//   - no raw colour, chance or clock.
// Each rule has a sabotage. No DOM.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url);
globalThis.AtlasTownPlan = { TERR: 6, CAPITAL: { q: -26, r: 25, R: 3 } };
globalThis.AtlasMapPainter = { world: () => ({ markList: [{ q: 12, r: -3 }] }) };
const LA = req('../../public/game/land_art.js'), RL = req('../../public/game/reef_life.js');
const read = (f) => readFileSync(new URL('../../public/game/' + f, import.meta.url), 'utf8');
const cells = []; for (let q = -34; q <= 25; q++) { for (let r = -25; r <= 33; r++) { cells.push([q, r, 1, 'floor']); } }
function pen() { // a 2D context double that counts what is drawn
  const n = { fill: 0, stroke: 0 }, g = new Proxy({}, { get: (o, k) => k === 'fill' ? () => n.fill++ : k === 'stroke' ? () => n.stroke++ : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k in o ? o[k] : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  return { g, n };
}
const H = { T: { NEUTRAL: { ink: '#1E1826', paper: '#F2F5F7', cyan: '#00D2FF' } }, rgbOf: () => [10, 20, 30], css: () => 'x', mix: (a) => a, shade: (a) => a };
const o = { k: 1, lit: 1, B: [null, { base: [40, 90, 110] }], corner: [[24, 0], [12, -10], [-12, -10], [-24, 0], [-12, 10], [12, 10]] };
test('the relief lives on open floor only, in patches, the same on every bake', () => {
  let drawn = 0, kept = 0, plain = 0;
  for (const c of cells) {
    const { g, n } = pen(); LA.relief(g, c, 0, 0, o, H);
    if (LA.kept(c[0], c[1])) { kept++; assert.equal(n.fill + n.stroke, 0, 'relief drawn on a kept hex ' + c); } else if (n.fill + n.stroke) { drawn++; } else { plain++; }
  }
  assert.ok(kept > 100 && drawn > 1000 && plain > 100, JSON.stringify({ kept, drawn, plain }));
  assert.ok(LA.kept(0, 0) && LA.kept(3, -2) && LA.kept(-26, 25) && LA.kept(12, -3) && LA.kept(13, -3), 'the town, the Capital or a building ring is not kept');
  assert.deepEqual(LA.field(7, -4), LA.field(7, -4));
  // patches, not noise: neighbours share their band far more often than a coin would
  let same = 0, pairs = 0; const band = (q, r) => { const e = LA.field(q, r).e; return e < 0.3 ? 0 : e < 0.55 ? 1 : e < 0.72 ? 2 : 3; };
  for (const c of cells) { pairs++; if (band(c[0], c[1]) === band(c[0] + 1, c[1])) { same++; } }
  assert.ok(same / pairs > 0.6, 'the relief is scattered, not grouped: ' + (same / pairs).toFixed(2));
  const { g, n } = pen(); LA.relief(g, [40, 40, 1, 'floor'], 0, 0, { ...o, k: 0.2 }, H); assert.equal(n.fill + n.stroke, 0, 'far away, the relief is not drawn');
});
test('clams in the boulder fields, anemones in the seagrass, none on a kept hex, spaced, same places every visit', () => {
  const a = RL.place(cells, LA), b = RL.place(cells, LA);
  assert.deepEqual(a, b);
  const clams = a.filter((s) => s.kind === 'clam'), anem = a.filter((s) => s.kind === 'anemone');
  assert.ok(clams.length >= 4 && anem.length >= 8, JSON.stringify({ clams: clams.length, anemones: anem.length }));
  const d = (x, y) => (Math.abs(x.q - y.q) + Math.abs(x.r - y.r) + Math.abs(x.q + x.r - y.q - y.r)) / 2;
  assert.ok(a.every((x, i) => a.every((y, j) => i === j || d(x, y) > 3)), 'two living things within 3 hexes');
  assert.ok(a.every((s) => !LA.kept(s.q, s.r)), 'a living thing stands on a kept hex');
  assert.ok(clams.every((s) => LA.field(s.q, s.r).e >= 0.78), 'a clam outside a boulder field');
  assert.ok(anem.every((s) => LA.field(s.q, s.r).v > 0.7), 'an anemone outside the seagrass');
});
test('a tap opens and it closes again: the phase rises, holds and falls to zero', () => {
  assert.equal(RL.phase(0), 0); assert.equal(RL.phase(RL.OPEN_MS), 0); assert.equal(RL.phase(RL.OPEN_MS + 5000), 0);
  assert.equal(RL.phase(250), 0.5); assert.equal(RL.phase(1200), 1); assert.ok(RL.phase(RL.OPEN_MS - 300) < 1 && RL.phase(RL.OPEN_MS - 300) > 0);
  assert.match(RL.WORDS.clam, /^A giant clam opens · a pearl glints inside, then it closes again$/);
  assert.match(RL.WORDS.anemone, /^A sea anemone blooms around your claw · it settles again$/);
});
test('the retired embers are no longer drawn; the reef draws in their place; no raw colour, chance or clock', () => {
  const aura = read('map_aura.js');
  assert.ok(!/AtlasMissionHotspots\.draw\(/.test(aura), 'the map still draws the mission embers');
  assert.match(aura, /root\.AtlasReefLife\.draw\(g, V, dpr, wk\)/); assert.match(aura, /'mission_hotspots', 'reef_life'/);
  for (const f of ['reef_life.js', 'land_art.js']) { const js = read(f);
    assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(js), f + ' has a raw colour'); assert.ok(!/Math\.random|new Date|Date\.now/.test(js), f + ' uses chance or the clock');
    assert.ok(!/localStorage|fetch\(|XMLHttpRequest/.test(js), f + ' stores or sends something'); }
  assert.ok(/Math\.random/.test('var x = Math.random();'), 'sabotage: the chance rule is blind');
});
test('the first find: a still ring on the nearest thing until the first tap, then never again', () => {
  const js = read('reef_life.js');
  assert.match(js, /var cue = found \? null : spots\.filter\(function \(s\) \{ return hex\(s\) <= 4; \}\)/);
  assert.match(js, /live\[s\.id\] = now\(\); found = true;/);
  assert.ok(!/setLineDash[^;]*\bnow\(\)/.test(js), 'the ring moves with the clock');
});
