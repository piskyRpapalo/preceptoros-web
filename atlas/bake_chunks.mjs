// P2 · the chunk oven (lab, never served). Writes public/map/chart.json (atlas.carta/1), one file per chunk
// public/map/chunks/<cq>_<cr>.<sha8>.json (atlas.chunk/1) and the art by id in public/art/<id>.json (atlas.asset/1).
// DETERMINISTIC: same seed, same bytes, same shas (no Math.random, no Date). Art is data: waves and palettes.
// Preceptor contract: study/05-contracts.md (digest measured, never invented from its tag).
// PS: propose-only + seal: atlas.carta/1 · atlas.chunk/1 · atlas.asset/1.
// Use: node atlas/bake_chunks.mjs [--check]   (--check fails if what is served is not what would be baked)
import { createHash } from 'node:crypto';
import { writeFileSync, readFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../public/game/map_chart.js');
const M = createRequire(import.meta.url)('../public/game/map_painter.js');
const R = 8, SEED = 20261101, RING = 1;            // ring 1 = the 7-chunk neighbourhood of the tutorial cabin
const CHUNK_B = 8192, NEIGHBOURHOOD_B = 65536;     // N7 · byte budget declared in the carta; checkCarta enforces it
const OUT = new URL('../public/', import.meta.url);

// Integer hash (xorshift-multiply on 32 bits): the floor detail comes from (seed, q, r) only.
function h32(seed, q, r) { let x = (seed ^ Math.imul(q, 374761393) ^ Math.imul(r, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return (x ^ (x >>> 16)) >>> 0; }
// One floor (Sovereign, 2026-11-14): one colour, no holes, no steps, so a crab can walk anywhere. The colour of the land
// now belongs to the node's own buildings (map_chunks.js city). [deprecated 2026-11-14] the water-and-heights floor
// below is kept only as the record of what was served before (DEPRECATED.json map.floor-water-heights).
function cell(q, r) { return [q, r, 1, 'floor']; }
// eslint-disable-next-line no-unused-vars
function cellWaterHeights(q, r) {
  const d = C.dist(q, r), n = h32(SEED, q, r) % 100;
  if (d <= 3) return [q, r, 1, 'floor'];
  const h = n < 22 + Math.min(d, 20) ? 0 : 1 + (n % 3);
  return [q, r, h, h === 0 ? 'water' : 'floor'];
}
const sha = (s) => createHash('sha256').update(s).digest('hex');
const json = (o) => JSON.stringify(o) + '\n';

export function bake() {
  const files = new Map();
  const palette = { v: 'atlas.asset/1', id: 'sea-palette', kind: 'palette',
    frame: { t: 'Sea palette', d: 'Four bands of the sunken forest: deep water, shallow water, sand and moss. Each band also has a pattern, so colour is never the only cue.', role: 'floor' },
    data: { bands: [{ kind: 'water', h: 0, var: '--sea-deep', pattern: 'waves' }, { kind: 'floor', h: 1, var: '--sea-sand', pattern: 'dots' }, { kind: 'floor', h: 2, var: '--sea-moss', pattern: 'hatch' }, { kind: 'floor', h: 3, var: '--sea-rock', pattern: 'cross' }] } };
  files.set('art/sea-palette.json', json(palette));
  const chunks = [];
  // The Capital (owner 2026-12-02, Lanternsea R2): its own parcel, the lattice tile (-2, 1) next to plots 4 and 5. Not a
  // node plot (those are the 7 of the neighbourhood); a public chunk every visitor loads, so asking for it says nothing.
  const CAPITAL = C.center(-2, 1, R);
  for (const c of C.neighbourhood([0, 0], R).concat([CAPITAL])) {
    const cells = [];
    for (let dq = -R; dq <= R; dq++) for (let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++) cells.push(cell(c[0] + dq, c[1] + dr));
    const water = cells.filter((x) => x[3] === 'water').length;
    const here = c[0] === 0 && c[1] === 0, cap = c[0] === CAPITAL[0] && c[1] === CAPITAL[1];
    const frame = { t: here ? 'Cabin chunk' : cap ? 'Capital chunk' : 'Sea chunk ' + C.key(c), d: (here ? 'The tutorial cabin clearing. ' : cap ? 'The public Capital, its own parcel. ' : '') + cells.length + ' cells: ' + water + ' water, ' + (cells.length - water) + ' floor.' };
    const floor = M.frameOf({ c, frame, cells }, 0, false);
    const body = json({ v: 'atlas.chunk/1', c, seed: SEED, frame, floor, cells, assets: ['sea-palette'] });
    const s = sha(body), name = 'map/chunks/' + C.key(c) + '.' + s.slice(0, 8) + '.json';
    files.set(name, body);
    chunks.push({ id: C.key(c), c, sha256: s, bytes: Buffer.byteLength(body), frame, file: '/' + name });
  }
  const carta = { v: 'atlas.carta/1', radius: R, seed: SEED, frame: { t: 'Sunken forest map', d: '7 hex chunks around the tutorial cabin, radius ' + R + ', and the public Capital chunk. Each chunk is asked for by its area key only; the Capital, the same for everyone, by every visitor.' }, public: [C.key(CAPITAL)], budget: { chunk_b: CHUNK_B, neighbourhood_b: NEIGHBOURHOOD_B, why: 'one chunk is one read on a weak phone; the 7-chunk neighbourhood is what the first screen loads' }, chunks: chunks.map(({ file, ...k }) => k) };
  files.set('map/chart.json', json(carta));
  return { files, carta, chunks };
}

const check = process.argv.includes('--check');
const { files, carta } = bake();
const err = C.checkCarta(carta); if (err) { console.error('carta: ' + err); process.exit(1); }
if (check) {
  const bad = [...files].filter(([f, b]) => !existsSync(new URL(f, OUT)) || readFileSync(new URL(f, OUT), 'utf8') !== b).map(([f]) => f);
  const served = existsSync(new URL('map/chunks/', OUT)) ? readdirSync(new URL('map/chunks/', OUT)).map((n) => 'map/chunks/' + n) : [];
  const stale = served.filter((f) => !files.has(f));
  const listas = readFileSync(new URL('sw-listas.js', OUT), 'utf8'), listed = [...listas.matchAll(/'\/(map\/chunks\/[^']+)'/g)].map((m) => m[1]);
  const want = [...files.keys()].filter((f) => f.startsWith('map/chunks/'));
  if (want.some((f) => !listed.includes(f)) || listed.some((f) => !want.includes(f))) { console.error('ROJO · sw-listas.js does not precache exactly the baked chunks'); process.exit(1); }
  if (bad.length || stale.length) { console.error('ROJO · oven differs from what is served: ' + bad.concat(stale).join(', ')); process.exit(1); }
  console.log('VERDE · ' + files.size + ' baked files = served'); process.exit(0);
}
rmSync(new URL('map/chunks/', OUT), { recursive: true, force: true });
for (const [f, b] of files) { mkdirSync(new URL('.', new URL(f, OUT)), { recursive: true }); writeFileSync(new URL(f, OUT), b); }
console.log(JSON.stringify({ files: files.size, bytes: [...files.values()].reduce((a, b) => a + Buffer.byteLength(b), 0), chunks: carta.chunks.map((c) => c.id + ':' + c.bytes) }));
