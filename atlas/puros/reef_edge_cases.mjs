// reef_edge_cases.mjs · the territory edge (town_plan.wall, Lanternsea v2 P0 «soft territorial boundaries»): one soft
// closed reef line, never the hex sawtooth. Measured on the real edge points of the territory: after soft() the turn
// between consecutive segments stays small; the raw hex outline turns sharply. Sabotage: soft() as identity ⇒ red.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const TP = createRequire(import.meta.url)('../../public/game/town_plan.js');
const P = (q, r) => ({ x: 1.5 * q * 20, y: Math.sqrt(3) * (r + q / 2) * 20 });
function outline(soft) {
  const m = (a, b, c) => [(a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3], pts = [];
  TP.edges(TP.TERR).forEach((e) => { const A = P(...e[0]), B = P(...e[1]); pts.push(m(A, B, P(...e[2])), m(A, B, P(...e[3]))); });
  pts.sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  return soft(soft(pts));
}
function sharpest(pts) {
  let worst = 0; const n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n];
    const u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(c[1] - b[1], c[0] - b[0]); let d = Math.abs(v - u); if (d > Math.PI) d = 2 * Math.PI - d; worst = Math.max(worst, d); }
  return worst;
}
test('the reef line turns gently all the way round', () => {
  const pts = outline(TP.soft); assert.ok(pts.length >= 12);
  assert.ok(sharpest(pts) < 0.8, 'a sharp turn on the reef: ' + sharpest(pts).toFixed(2) + ' rad');
});
test('sabotage: without soft() the hex sawtooth comes back and is caught', () => {
  assert.ok(sharpest(outline((p) => p)) >= 0.8, 'sawtooth not caught');
});
