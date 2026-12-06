// crowd_cases.mjs · crowds, not piles (2026-11-15): crabs on one hex stand side by side (shared_crabs.js slot), the
// near building name has one label (map_chunks.js yields to map_aura.js), and preceptor news docks at the map's foot.
import { readFileSync } from 'node:fs'; import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const S = createRequire(import.meta.url)('../public/game/shared_crabs.js');
const src = (f) => readFileSync(new URL('../public/game/' + f, import.meta.url), 'utf8');
// Owner 2026-12-06: the crowd stands in a ring around the own crab (rings of six, flat like the floor), not in a row
// whose tags overlap; a silent (STALE) crab is a shadow without a tag.
test('slot: the own crab keeps the centre; the others stand in rings of six around it — every place distinct and apart', () => {
  const s = Array.from({ length: 14 }, (_, i) => S.slot(i));
  assert.deepEqual(s[0], [0, 0]);
  const d = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) / 0.6);
  for (let i = 0; i < s.length; i++) { for (let j = i + 1; j < s.length; j++) { assert.ok(d(s[i], s[j]) > 0.5, 'two crabs on one place: ' + i + ', ' + j); } }
  const ringOf = (p) => Math.hypot(p[0] / 1.15, p[1] / 0.6);
  assert.ok(s.slice(1, 7).every((p) => Math.abs(ringOf(p) - 1) < 1e-9) && s.slice(7, 13).every((p) => Math.abs(ringOf(p) - 2) < 1e-9), 'the crowd is not in rings of six around the own crab');
  assert.ok(Math.max(...s.map((p) => Math.abs(p[1]))) < Math.max(...s.map((p) => Math.abs(p[0]))), 'the ring is not flat like the floor');
});
test('a silent crab is a shadow without a tag', () => {
  assert.ok(/if \(stale\) \{ drawn\.push\(\{[^}]*tag: null \}\); return; \}/.test(src('shared_crabs.js')));
});
test('slot is deterministic and has no chance: the order is by id, never random', () => {
  assert.ok(!/Math\.random/.test(src('shared_crabs.js')));
  assert.ok(/a\.id < b\.id/.test(src('shared_crabs.js')), 'the crowd is ordered by id');
});
test('one name per near building: the small label yields where the aura draws the tappable one', () => {
  assert.ok(/dd <= 2 && root\.AtlasMapAura/.test(src('map_chunks.js')));
});
test('preceptor news docks at the foot, above the beacon bar; it never floats over the crabs', () => {
  const t = src('preceptor_talk.js');
  assert.ok(/var dock = news \|\|/.test(t)); assert.ok(/st\.height - h - 8 - foot/.test(t));
});
test('a near name that would sit over the crab moves under its building (the rule the small label had)', () => {
  assert.ok(/over the crab → under the building/.test(src('map_aura.js')));
  assert.ok(/sf\.dataset\.youx/.test(src('map_aura.js')));
});
