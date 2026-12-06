// WORLD-01 · the shared map, the authority's law (atlas/puros/crab_presence.js; owner 2026-12-06: «que los cangrejos
// interactúen y modifiquen el mapa»). Real Ed25519 keys and signatures, one authority, several visitors. Checks:
//   - a lantern burns for everyone and goes out;
//   - a stone is laid, repaired by another crab, wears away;
//   - a claim lasts only while its crab does;
//   - help makes the other crab's next deed count double;
//   - the hexes walked lift the fog for all;
//   - every deed is done where the AUTHORITY holds the crab.
// Every way to cheat is refused. Uso: node --test atlas/puros/shared_world_law_cases.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { webcrypto as wc } from 'node:crypto';
const require = createRequire(import.meta.url);
const P = require('./crab_presence.js'), WALK = require('../../public/game/visitor_walk.js');
const enc = new TextEncoder();
const hex = (b) => Array.from(new Uint8Array(b), (v) => v.toString(16).padStart(2, '0')).join('');
const unhex = (h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16));
const digest = async (t) => hex(await wc.subtle.digest('SHA-256', enc.encode(t)));
async function verify(keyHex, text, signature) {
  try { const k = await wc.subtle.importKey('raw', unhex(keyHex), 'Ed25519', false, ['verify']); return await wc.subtle.verify('Ed25519', k, unhex(signature.slice(8)), enc.encode(text)); } catch { return false; }
}
const cells = { at: {} };
for (let q = -4; q <= 4; q++) { for (let r = -4; r <= 4; r++) { cells.at[q + ',' + r] = [q, r, 1, 'floor']; } }
const deps = { verify, digest, walk: WALK, cells };
// A FIXTURE for these cases, not the Sovereign's numbers.
const LAW = { stale_after: 6, gone_after: 12, max_visits: 8, meet_radius: 1, farol_ticks: 10, piedra_max: 3, piedra_wear: 5, deed_gap: 1, help_window: 6, seen_max: 6, marks_max: 4 };
const PRESENCE_ONLY = { stale_after: 6, gone_after: 12, max_visits: 8 };

async function visitor() {
  const keys = await wc.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
  const key = hex(await wc.subtle.exportKey('raw', keys.publicKey));
  let seq = 0, prev = 'genesis';
  return { key, async rec(fields, change) {
    const record = { ...fields, seq: seq + 1, prev, clave_publica: key }, text = JSON.stringify(record);
    const signature = 'ed25519:' + hex(await wc.subtle.sign('Ed25519', keys.privateKey, enc.encode(text)));
    return { record: change ? change(record) : record, signature, commit: async () => { seq++; prev = await digest(text); } };
  } };
}
async function worldOf(n, law = LAW) {
  let state = P.empty(); const vs = [];
  for (let i = 0; i < n; i++) { const v = await visitor(); const o = await P.open(state, { key: v.key, consent: true, tick: 0 }, law, deps); assert.equal(o.ok, true); state = o.state; vs.push(v); }
  return { state, vs, law };
}
async function send(w, v, fields, tick, change) {
  const m = await v.rec(fields, change), r = await P.step(w.state, { record: m.record, signature: m.signature, tick }, w.law, deps);
  if (r.ok) { w.state = r.state; await m.commit(); }
  return r;
}
const step = (w, v, dir, t) => send(w, v, { esquema: P.SCHEMA, dir }, t);
const deed = (w, v, accion, t, con = '') => send(w, v, { esquema: P.DEED, accion, con }, t);
const id = (w, v) => w.state.visits[v.key].id;
const look = (w, t, q = 0, r = 0, radius = 4) => P.world(w.state, t, w.law, { q, r, radius });

test('a lantern burns for every visitor where the crab stands, and goes out', async () => {
  const w = await worldOf(2), [a, b] = w.vs;
  assert.equal((await step(w, a, 'east', 1)).ok, true);
  const r = await deed(w, a, 'farol', 2);
  assert.equal(r.ok, true); assert.deepEqual(r.deed, { k: 'farol', cell: '1,0', by: id(w, a), left: 10, twice: false });
  assert.deepEqual(look(w, 3, 0, 0).lamps, [[1, 0, 9]], 'B does not see the lantern');
  assert.deepEqual(look(w, 12).lamps, [], 'the lantern does not go out');
  void b;
});
test('a stone is laid, repaired by another crab, wears away and is gone', async () => {
  const w = await worldOf(2), [a, b] = w.vs;
  assert.equal((await deed(w, a, 'piedra', 1)).deed.hp, 1);
  const rb = await deed(w, b, 'piedra', 2); assert.equal(rb.ok, true); assert.equal(rb.deed.hp, 2); assert.equal(rb.deed.was, 1, 'B did not repair A’s stone');
  assert.equal((await deed(w, a, 'piedra', 3)).deed.hp, 3);
  assert.equal((await deed(w, b, 'piedra', 4)).cause, 'stone_already_whole');
  assert.deepEqual(look(w, 7).stones, [[0, 0, 3]], 'a stone wore before piedra_wear ticks since its last repair');
  assert.deepEqual(look(w, 8).stones, [[0, 0, 2]], 'a stone did not wear one point in piedra_wear ticks');
  assert.deepEqual(look(w, 3 + 15).stones, [], 'a worn-out stone is still there');
});
test('a claim lasts while its crab does, one per crab, and nobody takes it from a crab still here', async () => {
  const w = await worldOf(2), [a, b] = w.vs;
  assert.equal((await deed(w, a, 'reclamo', 1)).ok, true);
  assert.equal((await deed(w, b, 'reclamo', 1)).cause, 'claimed_by_another');
  assert.equal((await step(w, a, 'east', 2)).ok, true);
  assert.equal((await deed(w, a, 'reclamo', 3)).ok, true);
  assert.deepEqual(look(w, 3).claims, [[1, 0, id(w, a)]], 'a crab holds two claims');
  assert.equal((await deed(w, b, 'reclamo', 4)).ok, true, 'B cannot claim the hex A left');
  for (let t = 5; t <= 16; t += 3) { await send(w, b, { esquema: P.BEAT }, t); } // B stays; A falls silent and is forgotten
  assert.deepEqual(look(w, 16).claims.map((c) => c[2]), [id(w, b)], 'a forgotten crab’s claim is still on the map');
});
test('help: a LIVE crab within reach, and its next deed counts double, once', async () => {
  const w = await worldOf(2), [a, b] = w.vs;
  const h = await deed(w, a, 'ayuda', 1, id(w, b));
  assert.equal(h.ok, true); assert.equal(h.deed.k, 'help'); assert.deepEqual(h.deed.who, [id(w, a), id(w, b)]);
  const lit = await deed(w, b, 'farol', 2); assert.equal(lit.deed.left, 20); assert.equal(lit.deed.twice, true);
  assert.equal((await step(w, b, 'east', 3)).ok, true);
  assert.equal((await deed(w, b, 'farol', 4)).deed.left, 10, 'the help counted twice');
  assert.equal((await deed(w, a, 'ayuda', 5, id(w, a))).cause, 'not_the_partner');
  assert.equal((await step(w, b, 'east', 6)).ok, true);
  assert.equal((await deed(w, a, 'ayuda', 7, id(w, b))).cause, 'partner_too_far');
  assert.equal((await deed(w, a, 'ayuda', 8, 'crab-00000000')).cause, 'partner_unknown');
});
test('the fog lifts for all where any crab walked, oldest first out', async () => {
  const w = await worldOf(2), [a] = w.vs;
  for (const [d, t] of [['east', 1], ['east', 2], ['south-east', 3]]) { assert.equal((await step(w, a, d, t)).ok, true); }
  const seen = look(w, 4).seen; assert.equal(seen.length, 6); assert.deepEqual(seen.slice(0, 2), [1, 0]);
  for (const [d, t] of [['west', 5], ['west', 6], ['west', 7], ['west', 8], ['west', 9]]) { await step(w, a, d, t); }
  assert.ok(w.state.world.seen.length <= LAW.seen_max, 'the remembered hexes grow without bound');
});
test('sabotage: a deed cannot name its own cell, skip the chain, come too soon, or fill the world', async () => {
  const w = await worldOf(2, { ...LAW, piedra_wear: 50 }), [a, b] = w.vs;
  assert.equal((await send(w, a, { esquema: P.DEED, accion: 'farol', con: '', q: 3, r: 3 }, 1)).cause, 'record_scope_rejected', 'a deed named a cell');
  assert.equal((await send(w, a, { esquema: P.DEED, accion: 'farol', con: id(w, b) }, 1)).cause, 'record_scope_rejected', 'a lantern carried a partner');
  assert.equal((await send(w, a, { esquema: P.DEED, accion: 'tower', con: '' }, 1)).cause, 'record_scope_rejected', 'an unknown deed was accepted');
  assert.equal((await send(w, a, { esquema: P.DEED, accion: 'farol', con: '' }, 1, (r) => ({ ...r, accion: 'piedra' }))).cause, 'signature_rejected', 'an altered deed was accepted');
  const m = await a.rec({ esquema: P.DEED, accion: 'farol', con: '' }), ok1 = await P.step(w.state, { record: m.record, signature: m.signature, tick: 1 }, w.law, deps);
  assert.equal(ok1.ok, true); w.state = ok1.state; await m.commit();
  assert.equal((await P.step(w.state, { record: m.record, signature: m.signature, tick: 2 }, w.law, deps)).cause, 'replayed_step', 'a deed was replayed');
  assert.equal((await deed(w, a, 'piedra', 1)).cause, 'deed_too_soon');
  // marks_max = 4: lantern (a), stone (a), claim (a), lantern (b) at another cell, then nothing new fits
  assert.equal((await deed(w, a, 'piedra', 3)).ok, true); assert.equal((await deed(w, a, 'reclamo', 5)).ok, true);
  assert.equal((await step(w, b, 'west', 6)).ok, true); assert.equal((await deed(w, b, 'farol', 7)).ok, true);
  assert.equal((await deed(w, b, 'piedra', 9)).cause, 'world_full_of_marks');
  assert.equal((await deed(w, b, 'farol', 9)).ok, true, 'relighting a lantern that is there is not a new mark');
});
test('a law that does not name the world keeps presence as it was: deeds refused, nothing remembered', async () => {
  const w = await worldOf(1, PRESENCE_ONLY), [a] = w.vs;
  assert.equal((await deed(w, a, 'farol', 1)).cause, 'world_not_in_this_law');
  assert.equal((await step(w, a, 'east', 2)).ok, true);
  assert.deepEqual(w.state.world.seen, []);
  assert.equal(P.worldLaw(PRESENCE_ONLY), false); assert.equal(P.worldLaw(LAW), true);
});
test('the world view fits one frame however full the world is, nearest first, and counts the rest', async () => {
  const w = await worldOf(1, { ...LAW, seen_max: 400, marks_max: 400 }), [a] = w.vs;
  const big = { lamps: {}, stones: {}, claims: {}, seen: [], helped: {}, last: {} };
  for (let q = -9; q <= 9; q++) { for (let r = -9; r <= 9; r++) { big.seen.push(q + ',' + r); if ((q + r) % 3 === 0) { big.stones[q + ',' + r] = { hp: 2, at: 0, by: 'crab-00000000' }; } } }
  w.state.world = big;
  const v = P.world(w.state, 1, w.law, { q: 0, r: 0, radius: 9 });
  assert.ok(Buffer.byteLength(JSON.stringify(v)) < P.LIMIT, 'the world view broke the frame');
  assert.ok(v.more > 0 && v.stones.length > 0, 'nothing was said to be left out');
  assert.deepEqual(v.stones[0].slice(0, 2), [0, 0], 'the nearest mark is not first');
  assert.ok(!/[0-9a-f]{64}/.test(JSON.stringify(v)), 'a key left the authority');
  void a;
});
