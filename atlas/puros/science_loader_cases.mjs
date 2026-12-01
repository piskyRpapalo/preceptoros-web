// The trusted host loader (atlas/science/pinned_loader.mjs) under ORC03's science adapter, offline. The live positive
// path (real public LAB bytes, ORC03's exact verifyPublicScience) is atlas/science/pinned_loader_live.mjs, evidence only.
// SABOTAJE=echo-loader: a loader that echoes the pin without reading bytes must go RED (it accepts forged bytes).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { gitBlobId, prefetch, reader } from '../science/pinned_loader.mjs';
import * as api from '../science/public_science_adapter.mjs';
const require = createRequire(import.meta.url);
const F = require('./state_frames.js'), A = require('./acho.js');
const here = (p) => new URL(p, import.meta.url);

const BENCH = { repository: 'piskyRpapalo/lab', path: 'benchmarks/bench_20261011/bench_20261011_resultados.json',
  commit: '41a89d59121f4b1e7341a4bcc08a5b3dfcb1191c', blob: '52550ef86f0e0c49be3aec716ab7bd201beefa83' };
// A synthetic benchmark shaped like the real one: right shape, wrong bytes. Every pin check must refuse it.
const forged = Buffer.from(JSON.stringify({ fecha: '2026-10-11', modelos: [{ modelo: 'embeddinggemma-2 Q8_0', estado: 'MEDIDO',
  pp512_tok_s: { ngl99: 9000, ngl0: 9000 }, como: 'llama-bench -p 512 -n 0 -r 2 --embeddings 1' }] }));
function host(over = {}) {
  return { visibility: async () => 'public', treeBlob: async () => BENCH.blob, bytes: async () => forged, ...over };
}
let build = (cache) => reader(cache);
if (process.env.SABOTAJE === 'echo-loader') {
  build = () => (s) => ({ visibility: 'public', commit: s.commit, blob: s.blob, content: forged.toString() });
}

test('the Git blob id is recomputed from bytes: the pinned Acho and state_frames modules are exactly their pins', () => {
  assert.equal(gitBlobId(fs.readFileSync(here('./acho.js'))), '9d3bbbd920e5f4018a27504287c58985dd2e1e16');
  assert.equal(gitBlobId(fs.readFileSync(here('./state_frames.js'))), '51c3d1d15898ca8179e3c7c108ef0f7f7720ef12');
  assert.equal(gitBlobId(Buffer.from('')), 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391');
});

test('forged bytes with matching metadata are refused: the card stays NO_DATA (the gap ORC03 left to the host)', async () => {
  const { cache, refused } = await prefetch([BENCH], host());
  assert.deepEqual(refused.map((x) => x.cause), ['bytes_not_this_blob']);
  const read = build(cache);
  assert.equal(api.labComparison(read).state, 'NO_DATA');
  assert.equal(api.scienceViews(read, F, A).state, 'NO_DATA');
});

test('a private repository, another blob at the commit, a malformed pin or a failing host are each refused', async () => {
  const cases = [
    [host({ visibility: async () => 'private' }), BENCH, 'repository_not_public'],
    [host({ treeBlob: async () => 'f'.repeat(40) }), BENCH, 'path_not_this_blob_at_commit'],
    [host(), { ...BENCH, path: '../secrets.json' }, 'pin_malformed'],
    [host(), { ...BENCH, commit: 'main' }, 'pin_malformed'],
    [host({ bytes: async () => { throw Error('offline'); } }), BENCH, 'host_read_failed']
  ];
  for (const [h, s, cause] of cases) {
    const { cache, refused } = await prefetch([s], h);
    assert.equal(cache.size, 0); assert.equal(refused[0].cause, cause);
  }
});

test('a verified source is served only for its exact pin; a caller-built record is never accepted', async () => {
  const bytes = fs.readFileSync(here('./acho.js')), pin = { repository: 'piskyRpapalo/preceptoros-web', path: 'atlas/puros/acho.js',
    commit: 'bd5b78ac943feb00e40e8bd98e6734fa44fe3ae1', blob: gitBlobId(bytes) };
  const { cache } = await prefetch([pin], host({ treeBlob: async () => pin.blob, bytes: async () => bytes }));
  const read = reader(cache);
  assert.equal(read(pin).content, bytes.toString());
  assert.equal(read({ ...pin, blob: '0'.repeat(40) }), null);
  assert.equal(read({ ...pin, commit: '1'.repeat(40) }), null);
  read(pin).content = 'changed'; assert.equal(read(pin).content, bytes.toString(), 'a reader result cannot mutate the cache');
});

test('ORC03 correction holds: scienceViews takes a loader, never a card; no loader, no science', () => {
  const card = { state: 'HISTORICAL', points: [{ id: 'fake', value: 9000 }], sentence: 'fake', source: BENCH, unit: 'tokens/s' };
  assert.equal(api.scienceViews(card, F, A).state, 'NO_DATA');
  assert.equal(api.scienceViews(null, F, A).state, 'NO_DATA');
  assert.equal(api.cityTopic({ topic: 'lab' }, null).state, 'NO_DATA');
  assert.equal(api.cityTopic({ topic: '__proto__' }, () => null).state, 'NO_DATA');
});

test('ORC03 exact assertion function is present byte for byte (verify_public_science.js, sha256 73439be8…)', async () => {
  const { createHash } = await import('node:crypto');
  const b = fs.readFileSync(here('../science/verify_public_science.js'));
  assert.equal(createHash('sha256').update(b).digest('hex'), '73439be8b59038642a2becb4122b12a9f258c0917024d49d1ae8e77af0cbfdf7');
  const ctx = vm.createContext({}); vm.runInContext(b.toString(), ctx);
  assert.equal(typeof ctx.verifyPublicScience, 'function');
});
