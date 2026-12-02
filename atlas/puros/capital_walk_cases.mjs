// capital_walk_cases.mjs · the way to the Capital (public/game/capital_walk.js, Lanternsea R2 2026-12-02): the crab walks
// there one hex per tick through the map controls (never a teleport), arrives, says a blocked way and stops on a second
// press; state() tells an agent the same. Stub controls and a manual clock; no DOM, no network.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url), TP = req('../../public/game/town_plan.js');
const DIRS = { e: [1, 0], ne: [1, -1], nw: [0, -1], w: [-1, 0], sw: [-1, 1], se: [0, 1] };
let tick = null, said = [];
function world(opts = {}) {
  const w = { q: 0, r: 0 }, moves = [];
  globalThis.AtlasTownPlan = TP;
  globalThis.setInterval = (fn) => { tick = fn; return 1; }; globalThis.clearInterval = () => { tick = null; };
  globalThis.AtlasMapFog = { toward: (a, t) => Object.keys(DIRS).sort((x, y) => TP.hexDist([a.q + DIRS[x][0], a.r + DIRS[x][1]], [t.q, t.r]) - TP.hexDist([a.q + DIRS[y][0], a.r + DIRS[y][1]], [t.q, t.r])) };
  const controls = { walker: () => ({ q: w.q, r: w.r }), step: (d) => { if (opts.blocked) return; const v = opts.teleport ? [TP.CAPITAL.q - w.q, TP.CAPITAL.r - w.r] : DIRS[d]; const from = [w.q, w.r]; w.q += v[0]; w.r += v[1]; moves.push(TP.hexDist(from, [w.q, w.r])); } };
  globalThis.AtlasOpenworldView = opts.noCrab ? () => null : () => ({ controls });
  globalThis.AtlasPreceptorTalk = { view: { news: (t) => said.push(t) } };
  delete req.cache[req.resolve('../../public/game/capital_walk.js')]; const W = req('../../public/game/capital_walk.js');
  return { W, w, moves };
}
const oneHexEach = (moves) => moves.every((d) => d === 1);
function run(W) { let n = 0; while (tick && n < 200) { tick(); n++; } return n; }

test('state: where the Capital is and how far the crab is; null steps before the crab is on the map', () => {
  let { W } = world(); assert.deepEqual(W.state(), { q: TP.CAPITAL.q, r: TP.CAPITAL.r, steps: TP.hexDist([0, 0], [TP.CAPITAL.q, TP.CAPITAL.r]), walking: false });
  ({ W } = world({ noCrab: true })); assert.equal(W.state().steps, null);
  assert.match(W.walk(), /^NO_DATA: the crab is not on the map yet/);
});
test('from spawn the crab walks one hex per tick and arrives at the Capital', () => {
  said = []; const { W, w, moves } = world(); const start = W.state().steps;
  assert.match(W.walk(), /^Walking to the Capital · \d+ hexes\.$/); assert.equal(W.state().walking, true);
  const ticks = run(W);
  assert.ok(oneHexEach(moves), 'a step of more than one hex'); assert.equal(moves.length, start - 1);
  assert.ok(ticks <= start, 'too many ticks: ' + ticks); assert.ok(TP.hexDist([w.q, w.r], [TP.CAPITAL.q, TP.CAPITAL.r]) <= 1);
  assert.equal(W.state().walking, false); assert.match(said[said.length - 1], /^You are in the Capital/);
});
test('a blocked way says so and stops; a second press stops a walk', () => {
  said = []; let { W } = world({ blocked: true }); W.walk(); run(W);
  assert.match(said[said.length - 1], /^NO_DATA: the way is blocked/); assert.equal(W.state().walking, false);
  ({ W } = world()); W.walk(); tick(); assert.equal(W.state().walking, true);
  assert.equal(W.walk(), 'Stopped on the way to the Capital.'); assert.equal(W.state().walking, false);
});
test('sabotage: a teleport is caught by the one-hex-per-tick law', () => {
  const { W, moves } = world({ teleport: true }); W.walk(); run(W);
  assert.equal(oneHexEach(moves), false, 'teleport not caught');
});
test('the piece reads only: no network, no storage, no raw colour', () => {
  const src = readFileSync(new URL('../../public/game/capital_walk.js', import.meta.url), 'utf8');
  assert.ok(!/fetch\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB/.test(src));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(src));
});
// compass (owner 2026-12-02: the city could not be seen from spawn): a disc at the map's edge points to the Capital while
// it is off the map, stays inside the canvas, and is gone once the Capital is in view or the crab stands in it.
function view(W, H, pan) {
  const ops = [], g = { canvas: { width: W, height: H }, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, closePath() {}, fill() { ops.push('fill'); }, stroke() { ops.push('stroke'); } };
  const V = { G: { k: 1, cx: W / 2 + pan[0], cy: H / 2 + pan[1] }, P: (q, r) => ({ x: 20 * q + 10 * r, y: 17 * r }), turn: (x, y) => ({ x, y }),
    H: { css: (c) => c, rgbOf: (c) => c, T: { NEUTRAL: { ink: 'ink', paper: 'paper' } } } };
  return { g, V, ops };
}
test('compass: an edge disc toward the Capital while it is off the map, inside the canvas; none when it is in view', () => {
  const { W } = world(), K = TP.CAPITAL;
  let { g, V, ops } = view(390, 600, [0, 0]); const d = W.compass(g, V, { q: 0, r: 0 }, 2);
  assert.ok(d && ops.includes('fill'), 'no disc from spawn');
  assert.ok(d.x - d.r >= 0 && d.x + d.r <= 390 && d.y - d.r >= 0 && d.y + d.r <= 600, 'disc past the edge');
  const c = V.P(K.q, K.r), toward = Math.sign(c.x) === Math.sign(d.x - 195) && Math.sign(c.y) === Math.sign(d.y - 300);
  assert.ok(toward, 'disc does not point to the Capital');
  assert.ok(d.r >= 44 / 2, 'tap target under 44 px');
  ({ g, V } = view(390, 600, [-c.x, -c.y])); assert.equal(W.compass(g, V, { q: 0, r: 0 }, 2), null, 'disc while the Capital is in view');
  ({ g, V } = view(390, 600, [0, 0])); assert.equal(W.compass(g, V, { q: K.q, r: K.r }, 2), null, 'disc while in the Capital');
});
test('sabotage: a compass that ignores the edge is caught', () => {
  const src = readFileSync(new URL('../../public/game/capital_walk.js', import.meta.url), 'utf8').replace('ex = cx + dx * t, ey = cy + dy * t', 'ex = x, ey = y');
  const m = { exports: {} }; new Function('module', 'globalThis', 'window', src)(m, globalThis, undefined);
  const { g, V } = view(390, 600, [0, 0]); const d = m.exports.compass(g, V, { q: 0, r: 0 }, 2);
  assert.ok(!(d.x - d.r >= 0 && d.x + d.r <= 390 && d.y - d.r >= 0 && d.y + d.r <= 600), 'sabotage not caught');
});
