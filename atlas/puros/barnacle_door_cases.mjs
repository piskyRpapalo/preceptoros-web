// Clerk Barnacle's door (barnacle_door.js, LANTERNSEA-ARTE-R01): three states, each read from an existing state of the
// game, the same sentence on every channel, English only, and no raw colour or clock of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../../public/game/barnacle_door.js');

test('the state comes from the facts the game already keeps: sealed, the next note, the haze; met first', () => {
  assert.equal(D.stateOf({ sealed: true, next: true, hidden: true }), 'met');
  assert.equal(D.stateOf({ sealed: false, next: true, hidden: true }), 'locatable', 'the Quest knows where it is, even under the haze');
  assert.equal(D.stateOf({ sealed: false, next: false, hidden: true }), 'undiscovered');
  assert.equal(D.stateOf({ sealed: false, next: false, hidden: false }), null, 'in plain sight and not the next note: no sign, the land_art door stays');
});

test('every state says what it means in English, with the guardian\'s name', () => {
  for (const st of ['undiscovered', 'locatable', 'met']) {
    const t = D.line(st, 'Clerk Barnacle the Quiet');
    assert.match(t, /^Clerk Barnacle the Quiet’s door · (Undiscovered|Locatable|Challenge met) · /);
    assert.ok(!/[ñáéíóú¿¡]/i.test(t), st + ': English only');
  }
  assert.match(D.line('locatable'), /Quest → Show me on the map/);
  assert.equal(D.line(null), '');
  assert.equal(D.keyOf({ id: 'customs', q: 0, r: -8 }), 'b:customs:0,-8', 'the key the challenges and the seals use');
});

test('the drawing differs by shape, not colour alone, and holds still on request', () => {
  const calls = (st, o) => { const log = []; const g = new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a) => log.push(k + ':' + a.length)), set: () => true });
    D.draw(g, 100, 100, 100, st, o); return log; };
  const u = calls('undiscovered', { still: true }), l = calls('locatable', { still: true }), m = calls('met', { still: true });
  assert.notDeepEqual(u, l); assert.notDeepEqual(l, m); assert.notDeepEqual(u, m);
  assert.deepEqual(calls('locatable', { still: true, t: 0 }), calls('locatable', { still: true, t: 99999 }), 'reduced motion: the lantern does not breathe');
  assert.ok(calls(null, { still: true }).length < calls('undiscovered', { still: true }).length, 'no state: no sign is drawn');
});

test('served piece: English, no raw colour, no clock, no forbidden word (red when sabotaged)', () => {
  const law = (src) => {
    const bad = [];
    if (/[ñáéíóú¿¡]/i.test(src)) bad.push('not English');
    if (/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(src)) bad.push('raw colour');
    if (/setInterval|setTimeout\([^,]+,\s*[1-9]\d{3,}/.test(src)) bad.push('a clock');
    if (/oraculo|notario|depin|\btoken|moneda|clearing|magia/i.test(src)) bad.push('forbidden word');
    return bad;
  };
  assert.deepEqual(law(readFileSync(new URL('../../public/game/barnacle_door.js', import.meta.url), 'utf8')), []);
  assert.deepEqual(law("g.fillStyle = 'rgba(1,2,3,1)';"), ['raw colour'], 'sabotage: a raw colour turns red');
  assert.deepEqual(law('setInterval(blink, 1000)'), ['a clock'], 'sabotage: a timer turns red');
});
