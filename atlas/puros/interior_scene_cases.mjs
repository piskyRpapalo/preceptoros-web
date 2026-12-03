// interior_scene_cases.mjs · the walk-in rooms (public/game/interior_scene.js, Lanternsea R4 2026-12-02): every Capital
// building has a room; each room is a picture only (aria-hidden, no button, no text, no link), coloured by classes that
// the skin's tokens paint (no raw colour), and the sheet's actions are untouched. Minimal SVG DOM double; no network.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url);
function node(name) { return { name, attrs: {}, kids: [], setAttribute(k, v) { this.attrs[k] = String(v); }, appendChild(c) { this.kids.push(c); return c; } }; }
globalThis.document = { createElementNS: (ns, n) => node(n) };
const S = req('../../public/game/interior_scene.js');
const all = (n) => [n].concat(...n.kids.map(all));
const SKINS = ['hostel', 'coliseum', 'choir', 'customs', 'workshop', 'agora', 'visitor-house', 'doctor', 'tower'];
test('every Capital building has its own room, a picture only', () => {
  const seen = new Set();
  for (const k of SKINS) {
    const s = S.scene(k); assert.ok(s, 'no room for ' + k);
    assert.equal(s.attrs['aria-hidden'], 'true'); assert.equal(s.attrs.focusable, 'false');
    const ns = all(s); assert.ok(ns.every((n) => ['svg', 'path', 'circle', 'ellipse'].includes(n.name)), k + ': not a picture');
    assert.ok(ns.filter((n) => /sc-(acc|line|glow|flag)/.test(n.attrs.class || '')).length >= 3, k + ': an empty room');
    const sig = ns.map((n) => n.attrs.d || n.attrs.cx).join('|'); assert.ok(!seen.has(sig), k + ': the same room as another'); seen.add(sig);
  }
  assert.equal(S.scene('no-such-building'), null);
});
test('the rooms are coloured by the skin tokens, never a raw colour; still under reduced motion', () => {
  const js = readFileSync(new URL('../../public/game/interior_scene.js', import.meta.url), 'utf8');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|fill:|stroke:/.test(js));
  const css = readFileSync(new URL('../../public/game/building_skins.css', import.meta.url), 'utf8');
  assert.match(css, /prefers-reduced-motion:reduce\)\{[^}]*\.bs-scene :is\(\.sc-ray,\.sc-bub,\.sc-kelp\)\{animation:none\}/);
  assert.match(css, /forced-colors:active\)\{\.bs-scene\{/);
});
test('sabotage: a room that grows a button is caught', () => {
  const s = S.scene('hostel'); s.appendChild(node('foreignObject'));
  assert.equal(all(s).every((n) => ['svg', 'path', 'circle', 'ellipse'].includes(n.name)), false);
});
