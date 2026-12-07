// echo_conch_cases.mjs · the Echo Conch (public/game/echo_conch.js, step «know»). Laws: the lineup holds your wave's
// real outline once and two others with a different number of points, always the same for the same troop; every Acho
// syllable of the scene and the card stays under 1,024 bytes; once chosen, yours is filled and wears a badge for every
// role; the piece stores and sends nothing, and paints with bands only. Sabotage: a lineup blind to the point count is red.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url), G = req('../../public/game/gacha.js'), K = req('../../public/game/canon.js');
globalThis.AtlasGacha = G; globalThis.AtlasCanon = K; globalThis.AtlasAcho = req('../../public/game/acho_language.js');
const E = req('../../public/game/echo_conch.js'), SRC = readFileSync(new URL('../../public/game/echo_conch.js', import.meta.url), 'utf8');
function load(src) { const m = { exports: {} }; new Function('module', 'window', src)(m, undefined); return m.exports; }
const troops = Array.from({ length: 120 }, (_, j) => ({ tc: 'tc' + (1 + j % 4), semilla: K.sha('ec:' + j) }));
test('your outline once, two others with other point counts, the same lineup for the same troop', () => {
  troops.forEach((t) => {
    const L = E.lineup(t), me = G.tirada(t.semilla, t.tc);
    assert.equal(L.length, 3); assert.equal(L.filter((o) => o.mine).length, 1);
    assert.deepEqual(L.find((o) => o.mine).arm, me.armonicos); assert.equal(new Set(L.map((o) => o.n)).size, 3, 'two outlines share a point count');
    assert.deepEqual(E.lineup(t), L);
  });
});
test('every syllable under 1,024 bytes, before and after the choice, for every role', () => {
  let max = 0;
  troops.forEach((t) => { const L = E.lineup(t), k = L.findIndex((o) => o.mine);
    [null, ...E.BADGE].forEach((r) => E.frames(L, r ? k : null, r).forEach((f) => { const b = Buffer.byteLength(JSON.stringify(f)); max = Math.max(max, b); assert.ok(b <= 1024, f.id + ' ' + b + ' B'); assert.equal(f.v, 'preceptoros.acho/1'); }));
    assert.doesNotThrow(() => E.frames(L, k, 'current').forEach((f) => globalThis.AtlasAcho.compile(f))); });
  assert.ok(max > 0);
});
test('once chosen, yours is filled (near) and wears its badge; the others stay line only (far)', () => {
  const L = E.lineup(troops[0]), k = L.findIndex((o) => o.mine);
  const fs = E.frames(L, k, 'pincer'), yours = fs[1 + k].atoms[0].i, other = fs[1 + (k + 1) % 3].atoms[0].i;
  assert.equal(yours[0].d, 0); assert.ok(yours[0].f); assert.ok(yours.length > 2, 'no badge'); assert.equal(other[0].d, 2); assert.equal(other[0].f, null);
  assert.equal(E.frames(L, null, null)[1 + k].atoms[0].i[0].d, 2, 'yours is given away before the choice');
});
test('the piece stores and sends nothing, and paints with bands only', () => {
  assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|WebSocket|Math\.random/.test(SRC));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b(?![-\w])|rgba?\(|hsla?\(/.test(SRC.replace(/'#[a-z-]+'|"#[a-z-]+"|#[a-z]+-[a-z]+|#ec\b|#stage|#surface/g, '')), 'a raw colour');
});
test('sabotage: a lineup blind to the point count is caught', () => {
  const B = load(SRC.replace("if (!seen[d.aristas]) { seen[d.aristas] = 1; out.push", 'if (true) { out.push'));
  assert.ok(troops.some((t) => new Set(B.lineup(t).map((o) => o.n)).size < 3), 'sabotage not caught');
});
