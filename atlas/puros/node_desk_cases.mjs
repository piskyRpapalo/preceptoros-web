// node_desk_cases.mjs · the node's desk (public/game/node_desk.js, local prototype 2026-12-08). Laws: five tabs in
// order; examples only on loopback with ?node-sample=1; the same node always shows the same example, two nodes show
// different ones; without examples every value of Wallet, Metrics, Boxes and Keys is NO_DATA with its cause; what the
// owner declares is REPORTED and wins over examples; keys are never whole; no wallet connects; no address, endpoint,
// storage or network in the piece. Sabotage: examples that leak to the public site are red.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url), D = req('../../public/game/node_desk.js');
const SRC = readFileSync(new URL('../../public/game/node_desk.js', import.meta.url), 'utf8');
function load(src) { const m = { exports: {} }; new Function('module', 'window', src)(m, undefined); return m.exports; }
const A = { id: 'kelp-forge', seal: 'LIVE', since: '2026-11-23', cedula: 'example.1', q: 2, r: -1 }, B = { id: 'tide-bell', seal: 'STALE', q: -1, r: 2 };
const flat = (m) => JSON.stringify(m);
test('five tabs, in order', () => { assert.deepEqual(D.TABS.map((t) => t[1]), ['Dashboard', 'Wallet', 'Metrics', 'Boxes', 'API Keys']); });
test('examples only on loopback with ?node-sample=1', () => {
  assert.equal(D.sampleOn({ hostname: '127.0.0.1', search: '?node-sample=1' }), true);
  assert.equal(D.sampleOn({ hostname: 'localhost', search: '?a=1&node-sample=1' }), true);
  assert.equal(D.sampleOn({ hostname: 'preceptoros.org', search: '?node-sample=1' }), false);
  assert.equal(D.sampleOn({ hostname: '127.0.0.1', search: '?node-sample=0' }), false);
});
test('the same node, the same example; two nodes, two examples; every example says SAMPLE or MOCK', () => {
  assert.equal(flat(D.model(A, { sample: true })), flat(D.model(A, { sample: true })));
  assert.notEqual(flat(D.model(A, { sample: true }).wallet), flat(D.model(B, { sample: true }).wallet));
  const m = D.model(A, { sample: true });
  ['wallet', 'metrics', 'boxes'].forEach((k) => m[k].filter((x) => x.state !== 'DESIGNED').forEach((x) => assert.equal(x.state, 'SAMPLE', k + ' ' + x.label)));
  assert.equal(m.keys[0].state, 'MOCK'); assert.match(m.keys[0].value, /^pk_sample_•{12}[0-9a-f]{4}$/);
  m.metrics.forEach((x) => { assert.equal(x.series.length, 12); assert.ok(x.series.every((v) => Number.isInteger(v) && v >= 0)); });
});
test('without examples: NO_DATA with its cause; the heartbeat is MEASURED and the gateway REPORTED', () => {
  const m = D.model(B, {});
  assert.deepEqual(m.metrics.map((x) => x.state + ' · ' + x.cause), Array(3).fill('NO_DATA · node_metrics_not_published'));
  assert.equal(m.wallet[0].cause, 'wallet_not_connected'); assert.equal(m.boxes[0].cause, 'node_services_not_published'); assert.equal(m.keys[0].cause, 'keys_live_in_the_app');
  assert.equal(m.dashboard[0].state, 'MEASURED'); assert.match(m.dashboard[0].value, /^Asleep/); assert.equal(m.dashboard[1].state, 'REPORTED');
  assert.doesNotMatch(flat(m), /SAMPLE|MOCK/);
});
test('what the owner declares is REPORTED, even with examples on', () => {
  const m = D.model(A, { sample: true, services: ['Map chunks'] });
  assert.deepEqual(m.dashboard[2].list, [{ value: 'Map chunks', state: 'REPORTED' }]);
  assert.equal(D.model(A, { services: ['Map chunks'] }).boxes[0].state, 'REPORTED');
  assert.deepEqual(D.model(A, { sample: true, services: ['Map chunks'] }).boxes.map((b) => b.label + ' ' + b.state), ['Map chunks REPORTED']);
});
test('no key whole, no wallet connection, no address, endpoint, storage or network in the piece', () => {
  assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|WebSocket|Math\.random|ethereum|connectWallet/.test(SRC));
  assert.ok(!/\b\d{1,3}(\.\d{1,3}){3}\b|https?:\/\/(?!www\.w3\.org)/.test(SRC), 'an address or endpoint');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(SRC), 'a raw colour in the script');
  [A, B].forEach((n) => assert.doesNotMatch(flat(D.model(n, { sample: true })), /pk_(?!sample_•)/));
});
test('sabotage: examples that leak to the public site are caught', () => {
  const S = load(SRC.replace("/^(127\\.0\\.0\\.1|localhost)$/.test(loc.hostname || '') && ", ''));
  assert.equal(S.sampleOn({ hostname: 'preceptoros.org', search: '?node-sample=1' }), true, 'sabotage not caught');
});
