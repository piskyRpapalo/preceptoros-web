// BEAUTY03 · the invertible 2.5D camera (public/game/hex_projection.js): mathematical invariants, against the code
// that really draws (colony_page geometry, map_zoom anchors) and against brute force. Deterministic: a seeded PRNG.
// SABOTAJE=old-dirof swaps in the pre-BEAUTY03 direction picker (squashed angle vs labels at 0°, 60°, …): it must go RED.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const P = require('../../public/game/hex_projection.js');
const CP = require('../../public/game/colony_page.js');
const Z = require('../../public/game/map_zoom.js');
const MC = require('../../public/game/map_chunks.js');

if (process.env.SABOTAJE === 'old-dirof') {
  const SIX = [['east', 0], ['north-east', 60], ['north-west', 120], ['west', 180], ['south-west', 240], ['south-east', 300], ['east', 360]];
  P.dirOf = (dx, dy, deg, q) => { q = q || 1; const vy = dy / q, th = -(deg || 0) * Math.PI / 180;
    const ux = dx * Math.cos(th) - vy * Math.sin(th), uy = (dx * Math.sin(th) + vy * Math.cos(th)) * q, a = (Math.atan2(-uy, ux) * 180 / Math.PI + 360) % 360;
    return SIX.reduce((b, d) => Math.abs(a - d[1]) < Math.abs(a - b[1]) ? d : b)[0]; };
}
let seed = 20261201;
const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
const between = (a, b) => a + (b - a) * rnd();
const SQ = P.SQUASH;
function view() { return { cx: between(-400, 1400), cy: between(-400, 1400), k: between(0.2, 5), deg: between(0, 360), tilt: between(0.6, 1.8) }; }
// canvasOf(v): a fake canvas whose dataset makes colony_page geometry() produce the view v (zoom carries k).
function geometryOf(v) {
  const W = 1000, H = 800, k0 = Math.min(1.6, (W / 2 - 80) / 1), deg = Math.round(v.deg);
  const c = { width: W, height: H, dataset: { zoom: String(v.k / k0), panx: String(v.cx - W / 2), pany: String(v.cy - H / 2), angle: String(deg), tilt: String(v.tilt) } };
  return { G: CP.geometry({ tiles: [] }, c), v: { ...v, deg } };
}

test('one formula: the camera places every point exactly where the renderer (colony_page geometry().at) draws it', () => {
  for (let i = 0; i < 2000; i++) {
    const { G, v } = geometryOf(view()), cam = P.camera(v), x = between(-5000, 5000), y = between(-5000, 5000);
    const a = G.at(x, y), b = cam.at(x, y);
    assert.ok(Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6, JSON.stringify({ v, a, b }));
  }
});

test('invertible: ground(at(p)) = p for 10,000 random points and views (relative error < 1e-9)', () => {
  let worst = 0;
  for (let i = 0; i < 10000; i++) {
    const cam = P.camera(view()), x = between(-1e4, 1e4), y = between(-1e4, 1e4), s = cam.at(x, y), g = cam.ground(s.x, s.y);
    worst = Math.max(worst, Math.hypot(g.x - x, g.y - y) / Math.max(1, Math.hypot(x, y)));
  }
  assert.ok(worst < 1e-9, 'worst relative error ' + worst);
});

test('exact picking: every drawn cell centre picks its own cell, at every view', () => {
  for (let i = 0; i < 60; i++) {
    const cam = P.camera(view());
    for (let q = -20; q <= 20; q++) for (let r = -20; r <= 20; r++) {
      const c = P(q, r), s = cam.at(c.x, c.y), got = cam.cell(s.x, s.y);
      assert.deepEqual(got, { q, r });
    }
  }
});

test('exact picking is the Voronoi cell: cell(px, py) is the nearest centre on the ground (20,000 taps vs brute force)', () => {
  const ground = (x, y) => [x, y / SQ];
  for (let i = 0; i < 20000; i++) {
    const cam = P.camera(view()), px = between(-200, 1200), py = between(-200, 1000), g = cam.ground(px, py), G = ground(g.x, g.y);
    const got = cam.cell(px, py), gc = P(got.q, got.r), dg = Math.hypot(...ground(gc.x, gc.y).map((v, j) => v - G[j]));
    for (const [, dq, dr] of P.DIRS) {
      const n = P(got.q + dq, got.r + dr), dn = Math.hypot(...ground(n.x, n.y).map((v, j) => v - G[j]));
      assert.ok(dg <= dn + 1e-7, JSON.stringify({ px, py, got, dg, dn }));
    }
  }
});

test('the ground lattice is regular: equal axes 60° apart, so a 60° turn lands each cell on a cell', () => {
  const a = P(1, 0), b = P(0, 1), A = [a.x, a.y / SQ], B = [b.x, b.y / SQ], la = Math.hypot(...A), lb = Math.hypot(...B);
  assert.ok(Math.abs(la - lb) < 1e-9);
  assert.ok(Math.abs(Math.acos((A[0] * B[0] + A[1] * B[1]) / (la * lb)) - Math.PI / 3) < 1e-12);
  const turn = (x, y) => { const u = y / SQ, c = Math.cos(Math.PI / 3), s = Math.sin(Math.PI / 3); return [x * c - u * s, (x * s + u * c) * SQ]; };
  for (let q = -6; q <= 6; q++) for (let r = -6; r <= 6; r++) {
    const p = P(q, r), [x, y] = turn(p.x, p.y), f = x / 48, rr = (y - 12 * f) / 24;
    assert.ok(Math.abs(f - Math.round(f)) < 1e-9 && Math.abs(rr - Math.round(rr)) < 1e-9, q + ',' + r);
  }
});

test('hex distance is a metric: zero, symmetric, translation invariant, triangle inequality; ring n has 6n cells', () => {
  const cells = []; for (let i = 0; i < 300; i++) cells.push({ q: Math.floor(between(-50, 50)), r: Math.floor(between(-50, 50)) });
  for (const a of cells) {
    assert.equal(P.dist(a, a), 0);
    for (const [, dq, dr] of P.DIRS) assert.equal(P.dist(a, { q: a.q + dq, r: a.r + dr }), 1);
  }
  for (let i = 0; i < 3000; i++) {
    const [a, b, c] = [0, 1, 2].map(() => cells[Math.floor(rnd() * cells.length)]), t = { q: 7, r: -3 };
    assert.equal(P.dist(a, b), P.dist(b, a));
    assert.equal(P.dist(a, b), P.dist({ q: a.q + t.q, r: a.r + t.r }, { q: b.q + t.q, r: b.r + t.r }));
    assert.ok(P.dist(a, c) <= P.dist(a, b) + P.dist(b, c));
  }
  for (let n = 1; n <= 12; n++) { let k = 0; for (let q = -n; q <= n; q++) for (let r = -n; r <= n; r++) if (P.dist({ q: 0, r: 0 }, { q, r }) === n) k++; assert.equal(k, 6 * n); }
});

test('navigation: aiming at a neighbour\'s drawn centre steps onto that neighbour, at every turn and tilt (6/6)', () => {
  const misses = [];
  for (let deg = 0; deg < 360; deg += 7) for (const tilt of [0.6, 1, 1.4, 1.8]) {
    const cam = P.camera({ cx: 500, cy: 400, k: 1.3, deg, tilt }), o = cam.at(0, 0);
    for (const [name, dq, dr] of P.DIRS) {
      const c = P(dq, dr), s = cam.at(c.x, c.y), got = MC.dirOf(s.x - o.x, s.y - o.y, deg, SQ, tilt);
      if (got !== name) misses.push(`${deg}° tilt ${tilt}: ${name}→${got}`);
    }
  }
  assert.deepEqual(misses.slice(0, 6), [], misses.length + ' misses');
});

test('navigation keeps the old laws: right is east, left is west, half a turn makes right west', () => {
  assert.equal(MC.dirOf(20, 0, 0, SQ), 'east');
  assert.equal(MC.dirOf(-20, 0, 0, SQ), 'west');
  assert.equal(MC.dirOf(20, 0, 180, SQ), 'west');
  assert.equal(MC.dirOf(0, -20, 0, SQ), 'north-west', 'straight up the screen is the cell drawn straight above');
  assert.equal(MC.dirOf(0, 20, 0, SQ), 'south-east', 'straight down the screen is the cell drawn straight below');
});

test('pinch and twist keep the ground point under the fingers (map_zoom anchors), through the exact inverse', () => {
  for (let i = 0; i < 3000; i++) {
    const W = 1000, H = 800, v = { w: W, h: H, zoom: between(0.6, 3), panx: between(-300, 300), pany: between(-300, 300), tilt: between(0.6, 1.8) };
    const deg = Math.round(between(0, 359)), mx = between(0, W), my = between(0, H), k0 = 2;
    const camOf = (vv, d, z) => P.camera({ cx: W / 2 + vv.panx, cy: H / 2 + vv.pany, k: k0 * z, deg: d, tilt: v.tilt });
    const before = camOf(v, deg, v.zoom).ground(mx, my);
    const f = between(0.5, 2), zp = Z.zoomAt(v, v.zoom * f, mx, my), zoomed = camOf({ panx: zp.panx, pany: zp.pany }, deg, v.zoom * f).ground(mx, my);
    assert.ok(Math.hypot(zoomed.x - before.x, zoomed.y - before.y) < 1e-6, 'zoom anchor drift');
    const d = Math.round(between(-90, 90)), tp = Z.turnAt(v, d, mx, my), after = camOf({ panx: tp.panx, pany: tp.pany }, deg + d, v.zoom).at(before.x, before.y);
    assert.ok(Math.hypot(after.x - mx, after.y - my) < 1e-6, 'twist anchor drift ' + Math.hypot(after.x - mx, after.y - my));
  }
});

test('stable index: the same tap always names the same cell; neighbouring taps never skip a cell', () => {
  const cam = P.camera({ cx: 333, cy: 222, k: 1.7, deg: 41, tilt: 1.3 });
  const key = (c) => c.q + ',' + c.r, seen = new Map();
  for (let y = 0; y < 600; y += 1) {
    let prev = null;
    for (let x = 0; x < 900; x += 1) {
      const c = cam.cell(x, y), k2 = key(c);
      if (seen.has(x + ':' + y)) assert.equal(seen.get(x + ':' + y), k2);
      if (prev) assert.ok(P.dist(prev, c) <= 1, 'a one-pixel move jumped ' + P.dist(prev, c) + ' cells');
      prev = c; if (y % 50 === 0) seen.set(x + ':' + y, k2);
    }
  }
  for (const [p, k2] of seen) { const [x, y] = p.split(':').map(Number); assert.equal(key(cam.cell(x, y)), k2); }
});
