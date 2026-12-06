// Guardian challenges and the crab's first ability (Sovereign 2026-12-05, docs/openworld-campaign-proposal-20261205.md
// slice 1). Each NPC building's guardian offers one challenge on top of the plain win, read from the same deterministic
// fight (combat_ticks.js: rondas, vida_por_mil): no extra roll, no clock, no chance. The kind and its bound come from the
// building's key, so every visitor meets the same challenge there. A met challenge leaves a seal for this visit (like the
// conquest itself: page memory only, never stored or sent). The first seal teaches the crab Sonar: map_fog_layer.js
// opens one more hex of sight around each step. Proposed values, pending the Sovereign's numbers.
(function (root) {
  'use strict';
  var seals = {}, SONAR = 1;
  // Pure: hash(key) → a small unsigned integer, the same for the same key (FNV-1a, 32 bits).
  function hash(key) { var h = 2166136261; key = String(key || ''); for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
  // Pure: challengeOf(key) → { kind, bound, text } for the guardian at that building key.
  function challengeOf(key) {
    var h = hash(key), step = (h >>> 3) % 3;
    if (h % 2 === 0) { var r = 8 + 2 * step; return { kind: 'swift', bound: r, text: 'win in ' + r + ' rounds or fewer' }; }
    var x = 500 + 100 * step; return { kind: 'untouched', bound: x, text: 'win keeping ' + x / 10 + ' % of your squad\'s life or more' };
  }
  // Pure: met(ch, combat) → true when the win also meets the challenge. combat is atlas.combate/1; the visitor is the
  // 'asalto' side, index 1 of vida_por_mil.
  function met(ch, combat) {
    if (!ch || !combat || combat.gana !== 'asalto') { return false; }
    if (ch.kind === 'swift') { return Number.isSafeInteger(combat.rondas) && combat.rondas <= ch.bound; }
    if (ch.kind === 'untouched') { var v = combat.vida_por_mil && combat.vida_por_mil[1]; return Number.isSafeInteger(v) && v >= ch.bound; }
    return false;
  }
  // Pure: abilities(n) → the abilities a crab with n seals holds, in order of learning.
  function abilities(n) { return n >= 1 ? [{ id: 'sonar', name: 'Sonar', text: 'you see one hex further in the fog' }] : []; }
  // Pure: line(n) → the sentence the Army panel shows and says.
  function line(n) {
    var a = abilities(n);
    return 'Seals ' + n + ' · ' + (a.length ? a.map(function (x) { return x.name + ': ' + x.text; }).join(' · ') : 'next ability: Sonar at 1 seal');
  }
  function count() { return Object.keys(seals).length; }
  // seal(key) → true when this building's seal is new in this visit.
  function seal(key) { if (!key || seals[key]) { return false; } seals[key] = 1; return true; }
  function reset() { seals = {}; }
  // keys() → the houses sealed in this visit, in the order they were won (the story names the last guardian: silent_tide.js).
  function keys() { return Object.keys(seals); }
  // sight() → extra hexes of sight per step, read by map_fog_layer.js.
  function sight() { return count() >= 1 ? SONAR : 0; }
  var api = { hash: hash, challengeOf: challengeOf, met: met, abilities: abilities, line: line, count: count, seal: seal, reset: reset, keys: keys, sight: sight };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasGuardianChallenges = api;
})(typeof window !== 'undefined' ? window : globalThis);
