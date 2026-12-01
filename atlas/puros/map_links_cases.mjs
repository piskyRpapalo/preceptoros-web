// Predefined links: every link the site hands out (the app's shortcuts, the collaborators' first steps) is a known route.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const D = createRequire(import.meta.url)('../../public/game/map_links.js');
const read = (p) => readFileSync(new URL('../../public/' + p, import.meta.url), 'utf8');
test('parse keeps only known routes and real buildings; nothing is guessed', () => {
  assert.deepEqual(D.parse('?go=chat'), { go: 'chat', id: null, ask: null });
  assert.deepEqual(D.parse('?go=building&id=agora'), { go: 'building', id: 'agora', ask: null });
  assert.deepEqual(D.parse('?go=building&id=castle'), { go: null, id: null, ask: null });
  assert.deepEqual(D.parse('?go=sign&ask=%20'), { go: null, id: null, ask: null });
  assert.equal(D.parse('?ask=' + 'x'.repeat(601)).ask, null);
  assert.equal(D.parse('?go=guide&ask=How%20do%20I%20move%3F').ask, 'How do I move?');
});
test('the buildings a link may open are exactly the nine of the contract', () => {
  const ids = JSON.parse(read('game/building_interiors.json')).buildings.map((b) => b.id).sort();
  assert.deepEqual([...D.BUILDINGS].sort(), ids);
});
test('every shortcut of the Android app and every first-step link is a route the map knows', () => {
  const urls = JSON.parse(read('manifest.webmanifest')).shortcuts.map((s) => s.url);
  const page = read('get-the-app/index.html');
  for (const m of page.matchAll(/href="(\/openworld\/\?[^"]+)"/g)) { urls.push(m[1].replace(/&amp;/g, '&')); }
  assert.ok(urls.length >= 12, urls.length);
  urls.filter((u) => u.includes('?')).forEach((u) => { const r = D.parse(u.slice(u.indexOf('?'))); assert.ok(r.go || r.ask, u); });
});
test('a link never sends, signs or plays: no submit, no click on Play, no chance, no clock', () => {
  const src = read('game/map_links.js');
  assert.ok(!/requestSubmit|\.submit\(|welcome-play|play-now|Math\.random|Date\.now/.test(src));
});
test('a node\'s own page has an address: ?go=node&id=<node id>; a malformed id is dropped, never guessed', () => {
  assert.deepEqual(D.parse('?go=node&id=tank-3'), { go: 'node', id: 'tank-3', ask: null });
  assert.deepEqual(D.parse('?go=node&id=primer-ancla'), { go: 'node', id: 'primer-ancla', ask: null });
  for (const id of ['node_2.test', 'x'.repeat(64)]) assert.deepEqual(D.parse('?go=node&id=' + id), { go: 'node', id, ask: null });
  for (const bad of ['', 'Tank-3', '-x', 'a b', '<script>', '../x', 'x'.repeat(65), 'constructor', '__proto__']) assert.deepEqual(D.parse('?go=node&id=' + encodeURIComponent(bad)), { go: null, id: null, ask: null }, bad);
});
test('a node link opens the page only of a node the map really shows', () => {
  const seen = [], doc = { dispatchEvent: (e) => seen.push(e.detail.node.id) };
  globalThis.CustomEvent = class { constructor(t, o) { this.type = t; this.detail = o.detail; } };
  globalThis.AtlasNodeBeacon = { nodes: () => [{ id: 'tank-3' }] };
  assert.equal(D.open(doc, { go: 'node', id: 'tank-3' }), true); assert.deepEqual(seen, ['tank-3']);
  assert.equal(D.open(doc, { go: 'node', id: 'ghost-node' }), false); assert.deepEqual(seen, ['tank-3'], 'an unknown node opened a page');
  globalThis.AtlasNodeBeacon = { nodes: () => [{ id: 'tank-3' }, { id: 'tank-3' }] };
  assert.equal(D.open(doc, { go: 'node', id: 'tank-3' }), false, 'duplicate destination must not open');
  globalThis.AtlasNodeBeacon = { nodes: () => [{ id: 'constructor' }] };
  assert.equal(D.open(doc, { go: 'node', id: 'constructor' }), false, 'direct intent must obey identifier grammar');
  assert.deepEqual(seen, ['tank-3']);
  delete globalThis.AtlasNodeBeacon; assert.equal(D.open(doc, { go: 'node', id: 'tank-3' }), false, 'opened before the map knew its nodes');
});
