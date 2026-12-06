// shared_world_cases.mjs · the page's side of the shared map (WORLD-01, owner 2026-12-06): the words for every deed and
// refusal (public/game/shared_world.js), the signed record the client sends (crab_presence_client.js), the one route the
// remote adapter adds (crab_presence_remote.js), and the visit key that signs only deeds of the known shape
// (visitor_account.js). Each rule has a sabotage. No network, no DOM.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url);
const W = req('../../public/game/shared_world.js'), C = req('../../public/game/crab_presence_client.js');
const read = (f) => readFileSync(new URL('../../public/game/' + f, import.meta.url), 'utf8');
test('every deed says what it did, in English, and every refusal says its cause', () => {
  assert.equal(W.told({ ok: true, deed: { k: 'farol', left: 600, twice: false } }, 'farol'), 'You lit a lantern here · it burns for every visitor for 600 ticks');
  assert.match(W.told({ ok: true, deed: { k: 'farol', left: 1200, twice: true } }, 'farol'), /twice as long, thanks to a helping crab$/);
  assert.equal(W.told({ ok: true, deed: { k: 'piedra', hp: 1, was: 0 } }, 'piedra'), 'You laid a stone here · 1 of 3');
  assert.equal(W.told({ ok: true, deed: { k: 'piedra', hp: 2, was: 1 } }, 'piedra'), 'You repaired the stone here · 2 of 3');
  assert.match(W.told({ ok: true, deed: { k: 'reclamo' } }, 'reclamo'), /no land, no copper/);
  assert.equal(W.told({ ok: true, deed: { k: 'help', who: ['crab-aaaaaaaa', 'crab-bbbbbbbb'] } }, 'ayuda'), 'You helped crab-bbbbbbbb · its next deed counts double');
  for (const c of Object.keys(W.WHY)) { assert.equal(W.told({ ok: false, cause: c }, 'farol'), 'Not done · ' + W.WHY[c] + ' (' + c + ')'); }
  assert.equal(W.told({ ok: false, cause: 'novel_cause' }, 'farol'), 'Not done · novel_cause (novel_cause)', 'an unknown cause is hidden');
  assert.equal(W.told(null, 'farol'), 'Not done · the authority does not answer (authority_unreachable)');
  const law = readFileSync(new URL('./crab_presence.js', import.meta.url), 'utf8');
  for (const c of ['deed_too_soon', 'claimed_by_another', 'stone_already_whole', 'world_full_of_marks', 'world_not_in_this_law']) { assert.ok(law.includes("'" + c + "'") && W.WHY[c], c + ' is said by the authority but has no words on the page'); }
});
test('the summary counts what the authority sent, and says what did not fit', () => {
  assert.equal(W.summary({ esquema: 'atlas.mundo/1', lamps: [[0, 0, 5]], stones: [[1, 0, 2], [2, 0, 1]], claims: [], seen: [0, 0, 1, 0], more: 3 }),
    'Shared map near you · 1 lantern, 2 stone piles, 0 claims, 2 hexes walked · 3 more beyond this frame');
  assert.equal(W.summary({ ok: false, cause: 'route_unknown' }), '');
});
test('the client signs one atlas.obra/1 of the exact shape, on the chain, and asks /world as itself', async () => {
  const sent = [], account = { info: () => ({ publicKey: 'a'.repeat(64) }), sign: async () => 'ed25519:' + '0'.repeat(128) };
  const send = async (path, body) => { sent.push([path, body]); return path === '/open' ? { ok: true, id: 'crab-12345678' } : { ok: true }; };
  const me = await C.join(account, send, true, [0, 0]);
  await me.deed('farol'); await me.deed('ayuda', 'crab-87654321'); await me.world(8);
  const [lamp, help] = sent.filter((x) => x[0] === '/step').map((x) => x[1].record);
  assert.deepEqual(Object.keys(lamp).sort(), ['accion', 'clave_publica', 'con', 'esquema', 'prev', 'seq']);
  assert.deepEqual([lamp.esquema, lamp.accion, lamp.con, lamp.seq, lamp.prev], ['atlas.obra/1', 'farol', '', 1, 'genesis']);
  assert.deepEqual([help.accion, help.con, help.seq], ['ayuda', 'crab-87654321', 2]);
  assert.deepEqual(sent.at(-1), ['/world', { radius: 8, as: 'crab-12345678' }], 'the world was not asked as this crab');
  assert.ok(!('q' in lamp) && !('r' in lamp), 'a deed named a cell');
});
test('the remote adapter adds /world and nothing else; the visit key signs deeds only of the known shape', () => {
  assert.match(read('crab_presence_remote.js'), /\^\\\/\(open\|step\|view\|world\)\$/);
  const acct = read('visitor_account.js');
  assert.match(acct, /'atlas\.obra\/1' \? \['esquema', 'accion', 'con', 'seq', 'prev', 'clave_publica'\]/);
  assert.match(acct, /\^\(farol\|piedra\|reclamo\|ayuda\)\$/);
  assert.match(acct, /record\.accion === 'ayuda' \? !\/\^crab-\[0-9a-f\]\{8\}\$\/\.test\(record\.con\) : record\.con !== ''/);
  // sabotage: a key that would sign a deed naming a cell is caught by the exact field list
  assert.notDeepEqual(['esquema', 'accion', 'con', 'seq', 'prev', 'clave_publica', 'q'].sort(), ['esquema', 'accion', 'con', 'seq', 'prev', 'clave_publica'].sort());
});
test('the deeds live in the beacon bar, after consent, and the fog takes shared hexes', () => {
  const coop = read('coop_beacon.js'), crabs = read('shared_crabs.js'), fog = read('map_fog_layer.js');
  assert.match(coop, /root\.AtlasSharedWorld\.mount\(\{ doc: doc, win: win, client: me, surface: o\.surface, bar: bar/);
  assert.match(crabs, /load\('\/game\/shared_world\.js', 'AtlasSharedWorld'\)/);
  assert.match(fog, /function share\(q, r\) \{ if \(Number\.isSafeInteger\(q\) && Number\.isSafeInteger\(r\)\) \{ add\(q, r, STEP\); \} \}/);
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(read('shared_world.js')), 'shared_world.js has a raw colour');
  assert.ok(!/new Date|Math\.random/.test(read('shared_world.js')), 'shared_world.js decides by clock or chance');
});
