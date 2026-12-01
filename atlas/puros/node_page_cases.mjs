// Each node is a living page (public/game/node_page.js): pure laws. node --test atlas/puros/node_page_cases.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const P = require('../../public/game/node_page.js');
const n = { id: 'tank-3', q: 3, r: 0, seal: 'LIVE', since: '2026-11-30', cedula: 'nodo.3.tank-3' };

test('real fields only; no profile → every owner part is NO_DATA with its cause', () => {
  const s = P.sections(n, 'casa-tank-3', undefined);
  assert.equal(s[0].h, 'Presence');
  assert.match(s[0].lines.join(' '), /LIVE · its heartbeat is measured now/);
  assert.match(s[0].lines.join(' '), /card nodo\.3\.tank-3 · parcel 3, 0/);
  assert.match(s[0].lines.join(' '), /Main building · casa-tank-3/);
  assert.match(s[0].lines.join(' '), /grants nobody this machine/);
  for (const part of s.slice(1, -1)) { assert.equal(part.cause, 'node_profile_not_published', part.h); }
  assert.deepEqual(s.at(-1), { h: 'Talk', lines: [], cause: 'no_public_ai_route_declared' });
});
test('asleep keeps its place; a missing building is NO_DATA, never invented', () => {
  const s = P.sections({ ...n, seal: 'STALE' }, undefined, undefined);
  assert.match(s[0].lines[0], /^Asleep · no heartbeat now; its place stays on the map/);
  assert.match(s[0].lines[2], /NO_DATA \(persistent_building_projection_not_published\)/);
});
test('a declared route reaches the rack assistant, never presented as the node\'s own AI', () => {
  const s = P.sections(n, 'x', 'Node 0');
  assert.equal(s.at(-1).talk, true);
  assert.match(s.at(-1).lines[0], /rack assistant\. It is not this node's own AI.*NO_DATA \(model_or_rag_provenance_unverified\)/);
  assert.equal(s.at(-1).cause, 'per_node_ai_route_not_verified');
  assert.doesNotMatch(JSON.stringify(s), /Node 0 answers|Hexelion/);
});
test('the profile is plain text: tags, controls and over-long fields are cut', () => {
  const c = P.clean({ v: 'preceptoros.node-profile/1', name: '<b>Ana</b>\u0007', about: 'x'.repeat(900), projects: ['<script>a</script>', '', 'ok'] });
  assert.equal(c.profile.name, 'b Ana /b');
  assert.doesNotMatch(JSON.stringify(c.profile), /[<>\u0007]/);
  assert.equal(c.profile.about.length, P.MAX.about);
  assert.deepEqual(c.profile.projects, ['script a /script', 'ok']);
});
test('links: https on the allow-list only; no credentials in the URL, no javascript:, no other hosts', () => {
  assert.equal(P.link('https://github.com/x'), 'https://github.com/x');
  assert.equal(P.link('https://www.linkedin.com/in/x'), 'https://www.linkedin.com/in/x');
  for (const bad of ['http://github.com/x', 'javascript:alert(1)', 'https://evil.example/x', 'https://u:p@github.com/x', 'https://github.com.evil.example/', 'data:text/html,x', 42]) {
    assert.equal(P.link(bad), '', String(bad));
  }
});
test('an unknown or missing profile version is refused, not guessed', () => {
  assert.deepEqual(P.clean({ name: 'x' }), { cause: 'node_profile_unknown_version' });
  assert.deepEqual(P.clean(null), { cause: 'node_profile_not_published' });
});
test('a published profile fills About and its parts, and links survive cleaning', () => {
  const s = P.sections({ ...n, profile: { v: 'preceptoros.node-profile/1', name: 'Tank', role: 'Builder', links: [{ label: 'Code', url: 'https://github.com/x' }, { url: 'https://evil.example' }], missions: ['Map'] } }, 'b', undefined);
  assert.deepEqual(s[1].lines, ['Tank', 'Builder']);
  assert.deepEqual(s[1].links, [{ label: 'Code', url: 'https://github.com/x' }]);
  assert.deepEqual(s.find((x) => x.h === 'Missions').lines, ['Map']);
  assert.equal(s.find((x) => x.h === 'Projects').cause, 'none_published');
});
test('the gateway row wins: card, parcel, since and the one main building; two claims are NO_DATA, not a pick', () => {
  const last = { nodes: [{ id: 'tank-3', q: 3, r: 0, since: '2026-11-30', cedula: 'nodo.3.tank-3' }], buildings: [{ id: 'casa-tank-3', node: 'tank-3' }, { id: 'obs', node: 'primer-ancla' }] };
  const t = P.truth({ id: 'tank-3', q: 8, r: 9, seal: 'LIVE', since: '2026-12-01' }, last);
  assert.deepEqual([t.node.q, t.node.r, t.node.since, t.node.cedula, t.node.seal, t.building], [3, 0, '2026-11-30', 'nodo.3.tank-3', 'LIVE', 'casa-tank-3']);
  last.buildings.push({ id: 'dup', node: 'tank-3' });
  assert.match(P.truth({ id: 'tank-3' }, last).building, /^NO_DATA \(2 buildings claim this node\)$/);
  assert.equal(P.truth({ id: 'x', q: 1, r: 2 }, null).building, '');
});
test('sabotage: a link sanitizer that lets any https host through is caught', () => {
  const loose = (u) => (/^https:/.test(u) ? u : '');
  assert.notEqual(loose('https://evil.example/x'), P.link('https://evil.example/x'));
});
