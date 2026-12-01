// BEAUTY03 · SWARM K R1 counterexamples (#7323502234) on the real map_zoom.js, with K's synthetic fixture: canvas
// 800×600, empty dataset, a listener registry, reduced motion on. Plus inverse picking under DPR, resize and ties.
// SABOTAJE=nan-input: the pre-fix setter (no finite check) must go RED.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
globalThis.matchMedia = () => ({ matches: true });
const Z = require('../../public/game/map_zoom.js');
const P = require('../../public/game/hex_projection.js');

function canvas(rect = { left: 0, top: 0, width: 800, height: 600 }) {
  const on = {}, c = { width: 800, height: 600, dataset: {}, getBoundingClientRect: () => rect,
    addEventListener: (t, f) => { (on[t] = on[t] || []).push(f); }, setPointerCapture() {}, releasePointerCapture() {} };
  c.fire = (t, e = {}) => { let stopped = false; const ev = { pointerId: 1, clientX: 10, clientY: 10, button: 0, preventDefault() {},
    stopImmediatePropagation() { stopped = true; }, getCoalescedEvents: null, ...e };
    for (const f of on[t] || []) { if (stopped) break; f(ev); } return stopped; };
  c.zoom = Z.crea(c, {}); if (process.env.SABOTAJE === 'nan-input') { c.zoom.set = (v) => { c.dataset.zoom = Math.max(0.6, Math.min(3, v)).toFixed(2); }; }
  return c;
}
const down = (c, id, x, y) => c.fire('pointerdown', { pointerId: id, clientX: x, clientY: y });
const up = (c, id, t = 'pointerup') => c.fire(t, { pointerId: id });

test('K-R1-01: a stationary two-pointer gesture never becomes a selection, nor does a repeated accidental click', () => {
  const c = canvas(); down(c, 1, 10, 10); down(c, 2, 20, 10); up(c, 2); up(c, 1);
  assert.equal(c.fire('click'), true, 'the click after two fingers was not stopped');
  assert.equal(c.zoom.isGestureClick(), true);
  assert.equal(c.fire('click'), true, 'a second accidental click got through');
});
test('a fresh single tap after a gesture is a tap again', () => {
  const c = canvas(); down(c, 1, 10, 10); down(c, 2, 20, 10); up(c, 2); up(c, 1); c.fire('click');
  down(c, 3, 50, 50); up(c, 3); assert.equal(c.fire('click'), false);
});
test('a cancelled or lost pointer is a gesture, never a tap', () => {
  for (const t of ['pointercancel', 'lostpointercapture']) { const c = canvas(); down(c, 1, 10, 10); up(c, 1, t); assert.equal(c.fire('click'), true, t); }
});
test('reduced motion: a 60° turn snaps at once', () => {
  const c = canvas(); c.zoom.turn(1); assert.equal(c.dataset.angle, '60');
});
test('K-R1-02: tilt without an anchor tilts around the centre, never NaN', () => {
  const c = canvas(); c.zoom.tilt(1.2);
  assert.equal(c.dataset.tilt, '1.20'); assert.ok(Number.isFinite(Number(c.dataset.pany)), 'pany ' + c.dataset.pany);
});
test('K-R1-03: invalid numbers are refused and the last valid view stays', () => {
  const c = canvas(); c.zoom.set(2, 100, 100); c.zoom.rotate(30); c.zoom.tilt(1.5, 400, 300);
  const keep = JSON.stringify(c.dataset);
  const same = (what) => assert.equal(JSON.stringify(c.dataset), keep, what);
  for (const bad of [NaN, Infinity, -Infinity, -1, 0, null, undefined, '2']) { c.zoom.set(bad); same('set ' + String(bad)); c.zoom.tilt(bad); same('tilt ' + String(bad)); }
  for (const bad of [NaN, Infinity, -Infinity, null, undefined, '2']) { c.zoom.rotate(bad); same('rotate ' + String(bad)); } // -1° and 0° are real turns
  c.zoom.set(1.5, NaN, 7); assert.ok(['panx', 'pany'].every((k) => Number.isFinite(Number(c.dataset[k]))), 'an invalid anchor became the centre');
});
test('tilt keeps the ground point under its anchor (exact inverse camera)', () => {
  for (let i = 0; i < 500; i++) {
    const c = canvas(), mx = (i * 37) % 800, my = (i * 53) % 600, t0 = 0.7 + (i % 9) / 10, f = 0.7 + (i % 7) / 8;
    c.dataset.tilt = t0.toFixed(2); c.dataset.pany = String((i * 11) % 200 - 100);
    const cam = () => P.camera({ cx: 400 + Number(c.dataset.panx || 0), cy: 300 + Number(c.dataset.pany), k: 2, deg: 17, tilt: Number(c.dataset.tilt) });
    const g = cam().ground(mx, my); c.zoom.tilt(f, mx, my); const s = cam().at(g.x, g.y);
    assert.ok(Math.abs(s.x - mx) < 1e-9 && Math.abs(s.y - my) <= 0.5 + 1e-9, 'tilt anchor drift ' + (s.y - my)); // pan is whole pixels
  }
});
test('inverse picking under DPR and resize: the client point over a drawn centre names that cell', () => {
  for (const dpr of [1, 1.5, 2, 2.75, 3]) for (const [cw, ch] of [[360, 640], [1145, 690], [390, 844]]) {
    const W = Math.round(cw * dpr), H = Math.round(ch * dpr), rect = { left: 13, top: 57, width: cw, height: ch };
    const cam = P.camera({ cx: W / 2 + 21, cy: H / 2 - 9, k: 1.6 * dpr, deg: 137, tilt: 1.3 });
    for (let q = -6; q <= 6; q++) for (let r = -6; r <= 6; r++) {
      const c = P(q, r), s = cam.at(c.x, c.y), cx = rect.left + s.x * (cw / W), cy = rect.top + s.y * (ch / H); // what the browser reports
      const lx = (cx - rect.left) * (W / rect.width), ly = (cy - rect.top) * (H / rect.height); // map_zoom local()
      assert.deepEqual(cam.cell(lx, ly), { q, r }, `dpr ${dpr} ${cw}×${ch} cell ${q},${r}`);
    }
  }
});
test('ties: a point on the edge between two cells always names the same one of them', () => {
  const cam = P.camera({ cx: 400, cy: 300, k: 2, deg: 0, tilt: 1 });
  for (const [, dq, dr] of P.DIRS) {
    const a = P(0, 0), b = P(dq, dr), s = cam.at((a.x + b.x) / 2, (a.y + b.y) / 2), x = cam.cell(s.x, s.y);
    assert.ok(P.dist(x, { q: 0, r: 0 }) + P.dist(x, { q: dq, r: dr }) === 1, 'the edge point named a third cell');
    for (let i = 0; i < 5; i++) assert.deepEqual(cam.cell(s.x, s.y), x);
  }
});
