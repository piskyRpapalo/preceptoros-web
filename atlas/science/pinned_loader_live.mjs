// Evidence, not a gate (it needs the network and an authenticated gh): the trusted loader reads every pinned public
// source of ORC03's adapter from GitHub, recomputes each Git blob id, and runs ORC03's exact verifyPublicScience.
// Prints one JSON receipt. Exit 0 only if every pin verified and every ORC03 assertion passed.
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { prefetch, reader, ghHost } from './pinned_loader.mjs';
import * as api from './public_science_adapter.mjs';
const require = createRequire(import.meta.url);
const F = require('../puros/state_frames.js'), A = require('../puros/acho.js');
const src = fs.readFileSync(new URL('./public_science_adapter.mjs', import.meta.url), 'utf8');
const lit = (name) => JSON.parse(src.split('const ' + name + ' = Object.freeze(')[1].split(');')[0]);
const TOPICS = lit('TOPICS'), BENCH = lit('BENCH');
const sources = [BENCH, ...Object.values(TOPICS).map(({ repository, path, commit, blob }) => ({ repository, path, commit, blob }))];
const { cache, refused } = await prefetch(sources, ghHost((args) => execFileSync('gh', args, { maxBuffer: 1 << 22 })));
const read = reader(cache), ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(new URL('./verify_public_science.js', import.meta.url), 'utf8'), ctx);
let passed = [], error = null;
try { passed = ctx.verifyPublicScience(api, read, F, A); } catch (e) { error = String(e.message || e); }
const views = api.scienceViews(read, F, A), topics = Object.keys(TOPICS).map((t) => [t, api.cityTopic({ topic: t }, read).state]);
const out = { piece: 'science-loader-live', at: new Date().toISOString(), verified: cache.size, of: sources.length,
  refused: refused.map((r) => ({ path: r.source.repository + ':' + r.source.path, cause: r.cause })), orc03_assertions: passed, error,
  science: views.state === 'DECLARED' ? { text: views.text, points: views.plot.points, bytes: views.bytes } : views, topics };
console.log(JSON.stringify(out));
process.exit(!error && passed.length === 8 && refused.length === 0 ? 0 : 1);
