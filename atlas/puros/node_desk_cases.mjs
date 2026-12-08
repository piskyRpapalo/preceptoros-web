// node_desk_cases.mjs · the node's desk (public/game/node_desk.js, 2026-12-08). Laws: four tabs in order — Dashboard,
// Wallet, Metrics, Lore (API Keys return with their button only after a verified AI-to-AI key connection); example
// text only on loopback with ?node-sample=1; the wallet is the owner's text, shown as published, never checked or
// connected; what the map does not give is NO_DATA with its cause; no address lookup, storage or network in the piece.
// Sabotage: examples that leak to the public site are red.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url), D = req('../../public/game/node_desk.js'), P = req('../../public/game/node_page.js');
const SRC = readFileSync(new URL('../../public/game/node_desk.js', import.meta.url), 'utf8');
function load(src) { const m = { exports: {} }; new Function('module', 'window', src)(m, undefined); return m.exports; }
const A = { id: 'kelp-forge', seal: 'LIVE', since: '2026-11-23', cedula: 'example.1', q: 2, r: -1 }, B = { id: 'tide-bell', seal: 'STALE', q: -1, r: 2 };
const MAP = { near: { name: 'MCP Gate', d: 2 }, capital: 2, guardians: 3, guardian: { name: 'Clerk Barnacle the Quiet', quirk: 'stamps everything twice, even you', yields: 'Stamped. Stamped again. The note may pass.', house: 'customs', d: 4 } };
const flat = (m) => JSON.stringify(m);
test('soft words, NO_DATA kept: every state has a kind reading and NO_DATA still says NO_DATA', () => { assert.match(D.SAY.NO_DATA, /NO_DATA$/); ['MEASURED', 'REPORTED', 'SAMPLE', 'DESIGNED'].forEach((k) => assert.ok(D.SAY[k] && D.SAY[k] === D.SAY[k].toLowerCase(), k)); });
test('four tabs, in order; no API Keys and no Boxes for now', () => { assert.deepEqual(D.TABS.map((t) => t[1]), ['Overview', 'Purse', 'Pulse', 'Lore']); assert.deepEqual(D.TABS.map((t) => t[0]), ['dashboard', 'wallet', 'metrics', 'lore']); assert.doesNotMatch(SRC, /pk_sample|'keys'|'boxes'/); });
test('example text only on loopback with ?node-sample=1', () => {
  assert.equal(D.sampleOn({ hostname: '127.0.0.1', search: '?node-sample=1' }), true);
  assert.equal(D.sampleOn({ hostname: 'preceptoros.org', search: '?node-sample=1' }), false);
  assert.equal(D.sampleOn({ hostname: 'localhost', search: '?node-sample=0' }), false);
});
test('the wallet is the owner\'s text: REPORTED as written, cleaned by the profile, never checked or connected', () => {
  assert.deepEqual(D.model(A, { wallet: 'my-address' }).wallet[0], { label: 'Its address', note: 'published by the node\'s owner', value: 'my-address', state: 'REPORTED' });
  assert.equal(D.model(A, { sample: true }).wallet[0].state, 'SAMPLE'); assert.match(D.model(A, { sample: true }).wallet[0].value, /not a real one/);
  assert.equal(D.model(A, {}).wallet[0].cause, 'wallet_not_published');
  assert.equal(P.clean({ v: 'preceptoros.node-profile/1', wallet: '<b>0xabc</b>\u0007' + 'x'.repeat(200) }).profile.wallet.length, P.MAX.wallet);
  assert.doesNotMatch(P.clean({ v: 'preceptoros.node-profile/1', wallet: '<script>' }).profile.wallet, /[<>]/);
  assert.match(D.model(A, {}).wallet[1].value, /never links it, checks a balance or connects anything/);
});
test('game metrics from the heartbeat, the admission and the map; NO_DATA when the map is not ready', () => {
  const m = D.model(A, { today: '2026-12-08', map: MAP });
  assert.deepEqual(m.metrics.map((x) => x.label + ': ' + x.value + ' ' + x.state), ['Heartbeat: beating MEASURED', 'On the map: 15 days since 2026-11-23 REPORTED', 'From the Capital: 2 hexes MEASURED', 'Guardians nearby: 3 within 6 hexes MEASURED']);
  assert.deepEqual(D.model(B, {}).metrics.slice(1).map((x) => x.cause), ['admission_date_unknown', 'map_not_ready', 'map_not_ready']);
  assert.equal(D.hexDist({ q: 2, r: -1 }, { q: 0, r: 0 }), 2); assert.equal(D.days('2026-12-08', '2026-12-01'), null);
});
test('Lore: the neighbour guardian, its note, the lantern that is lit only by a heartbeat', () => {
  const l = D.model(A, { map: MAP }).lore;
  assert.match(l[0].value, /^Clerk Barnacle the Quiet · stamps everything twice/); assert.match(l[1].value, /«Stamped\. Stamped again\. The note may pass\.»/);
  assert.match(l[2].value, /^Lit/); assert.match(D.model(B, {}).lore[2].value, /^Dark/); assert.equal(D.model(B, {}).lore[0].cause, 'no_guardian_near');
});
test('nothing looked up, stored or sent; no raw colour', () => {
  assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|WebSocket|Math\.random|ethereum|connectWallet|eth_/.test(SRC));
  assert.ok(!/\b\d{1,3}(\.\d{1,3}){3}\b|https?:\/\//.test(SRC), 'an address or endpoint');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(SRC), 'a raw colour in the script');
  assert.doesNotMatch(flat(D.model(A, { sample: true, map: MAP })), /undefined|NaN/);
});
test('sabotage: examples that leak to the public site are caught', () => {
  const S = load(SRC.replace("/^(127\\.0\\.0\\.1|localhost)$/.test(loc.hostname || '') && ", ''));
  assert.equal(S.sampleOn({ hostname: 'preceptoros.org', search: '?node-sample=1' }), true, 'sabotage not caught');
});
