// The Silent Tide · Chapter 1 (silent_tide.js) and its short (tide_short.js): the story follows the seals, never a clock,
// says the same state on every channel, stays in English and adds no rule of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const T = require('../../public/game/silent_tide.js');
const S = require('../../public/game/tide_short.js');
const G = require('../../public/game/guardian_challenges.js');

test('the acts follow the seals: prologue, one note, the Lab at three, Babel at five', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 9].map(T.actOf), [0, 1, 1, 2, 2, 3, 3]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(T.toNext), [1, 2, 1, 2, 1, 0]);
  assert.deepEqual(T.lights(2), { lab: false, babel: false });
  assert.deepEqual(T.lights(3), { lab: true, babel: false });
  assert.deepEqual(T.lights(5), { lab: true, babel: true });
  assert.match(T.state(0), /^The Silent Tide · Prologue .* · 1 more seal to the next act$/);
  assert.match(T.state(5), /Act III · Babel sings · chapter complete$/);
});

test('the first note is the Sonar the rules already teach: the story claims no ability the rules do not give', () => {
  assert.equal(T.ACTS[1].at, 1); assert.match(T.ACTS[1].lines[0], /Sonar/);
  assert.deepEqual(G.abilities(1).map((a) => a.id), ['sonar']);
  assert.deepEqual(G.abilities(5).map((a) => a.id), ['sonar'], 'if the rules learn more abilities, the story must be told again');
});

test('every guardian house has a family; a house key always names the same guardian', () => {
  for (const id of ['tower', 'doctor', 'customs', 'workshop', 'agora', 'coliseum', 'choir', 'hostel', 'visitor-house']) {
    const a = T.guardian(id, 'b:' + id + ':3,-2'); assert.ok(a && a.name && a.quirk && /note/.test(a.yields), id + ': a name, a quirk and the words it yields its note with');
    assert.deepEqual(a, T.guardian(id, 'b:' + id + ':3,-2'));
  }
  assert.equal(T.guardian('lighthouse', 'b:lighthouse:0,0'), null);
  const names = new Set(Array.from({ length: 24 }, (_, i) => T.guardian('hostel', 'b:hostel:' + i + ',' + (-i)).name));
  assert.ok(names.size > 3, 'the eight-ish guardians of one kind are not all called the same: ' + [...names]);
});

test('the next note: the nearest guardian house not sealed in this visit, ties broken the same way every time', () => {
  const marks = [{ id: 'choir', q: 3, r: 0, fog: true }, { id: 'hostel', q: -1, r: 0, fog: true }, { id: 'tower', q: 0, r: 0, fog: false },
    { id: 'lighthouse', q: 0, r: 1, fog: true }, { id: 'agora', q: 1, r: 0, fog: true }];
  assert.equal(T.nextNote(marks, { q: 0, r: 0 }, []).mark.id, 'hostel', 'a tie at one hex goes to the lower q');
  assert.equal(T.nextNote(marks, { q: 0, r: 0 }, ['b:hostel:-1,0']).mark.id, 'agora', 'a sealed house is not the next note');
  assert.equal(T.nextNote(marks, { q: 0, r: 0 }, ['b:hostel:-1,0', 'b:agora:1,0']).hexes, 3);
  assert.equal(T.nextNote(marks, { q: 0, r: 0 }, ['b:hostel:-1,0', 'b:agora:1,0', 'b:choir:3,0']), null, 'no house with a family left: null, never a made-up one');
});

test('the short: five scenes in twenty seconds, a still frame inside each scene', () => {
  assert.equal(S.LEN, 20000); assert.equal(S.SCENES.length, 5); assert.equal(S.SCENES.at(-1).to, S.LEN);
  S.SCENES.forEach((s, i) => { assert.equal(S.sceneAt(S.stillAt(i)), i); assert.ok(s.say.length > 20); });
  assert.equal(S.sceneAt(0), 0); assert.equal(S.sceneAt(19999), 4); assert.equal(S.sceneAt(99999), 4);
});

test('the short is heard as well as seen: every scene has its sound, all inside the twenty seconds', () => {
  const n = S.score();
  assert.ok(n.every(([hz, t, len, g]) => hz > 20 && hz < 5000 && t >= 0 && t + len <= S.LEN / 1000 && g > 0 && g <= 0.25), 'a note out of range');
  S.SCENES.forEach((sc, i) => { const a = i ? S.SCENES[i - 1].to / 1000 : 0; assert.ok(n.some(([, t]) => t >= a && t < sc.to / 1000), 'scene ' + i + ' is silent'); });
});

test('served in English, no clock in the story, no forbidden word (red when sabotaged)', () => {
  const law = (src) => {
    const bad = [];
    if (/[ñáéíóú¿¡]/i.test(src)) bad.push('not English');
    if (/setInterval|setTimeout\([^,]+,\s*[1-9]\d{3,}/.test(src)) bad.push('a clock drives the story');
    if (/oraculo|notario|depin|\btoken|moneda|clearing|magia/i.test(src)) bad.push('forbidden word');
    return bad;
  };
  for (const f of ['silent_tide.js', 'tide_short.js']) {
    const src = readFileSync(new URL('../../public/game/' + f, import.meta.url), 'utf8');
    assert.deepEqual(law(src), [], f);
  }
  assert.deepEqual(law("var x = 'Capítulo';"), ['not English'], 'sabotage: Spanish text turns red');
  assert.deepEqual(law('setInterval(next, 1000)'), ['a clock drives the story'], 'sabotage: a timer turns red');
});
