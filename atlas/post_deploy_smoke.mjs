// post_deploy_smoke.mjs · after a deploy, the live site serves what main sealed (2026-12-11). Read-only GETs, no
// credentials. Laws: the served sw.js carries the VERSION sealed in public/sw.js (retried while the edge settles);
// the key files answer 200 with a body; /api/world-state answers as the worker (JSON with its schema). A 503 from
// /api/world-state with a NO_DATA cause is the world publisher speaking, not the deploy: it is reported as a warning.
// Usage: BASE=https://preceptoros.org node atlas/post_deploy_smoke.mjs   (EXPECT=<version> overrides the sealed one)
import { readFileSync } from 'node:fs';
const BASE = (process.env.BASE || '').replace(/\/$/, '');
if (!/^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(BASE)) { console.error('post_deploy_smoke: BASE must be an origin'); process.exit(2); }
const sealed = process.env.EXPECT || (/const VERSION = '([^']+)'/.exec(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')) || [])[1];
const TRIES = +(process.env.TRIES || 12), PAUSE = +(process.env.PAUSE_MS || 10000), bust = Date.now().toString(36);
const KEY = ['/', '/openworld/', '/sw.js', '/sw-listas.js', '/manifest.webmanifest', '/game/openworld_page.js', '/game/welcome_card.js', '/game/panel_sheet.css', '/assets/openworld.css'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(path) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
  try { const r = await fetch(BASE + path + (path.includes('?') ? '&' : '?') + 'smoke=' + bust, { signal: ctl.signal, headers: { 'cache-control': 'no-cache' }, redirect: 'follow' }); return { status: r.status, type: r.headers.get('content-type') || '', body: await r.text() }; }
  catch (e) { return { status: 0, type: '', body: '', error: String(e && e.name || e) }; } finally { clearTimeout(t); }
}
const fails = [], notes = [];
if (!sealed) fails.push('no sealed VERSION found in public/sw.js');
let served = null;
for (let i = 1; i <= TRIES && sealed; i++) {
  const r = await get('/sw.js'); served = (/const VERSION = '([^']+)'/.exec(r.body) || [])[1] || `HTTP ${r.status}${r.error ? ' ' + r.error : ''}`;
  if (served === sealed) break;
  if (i < TRIES) { console.log(`sw.js serves ${served}, waiting for ${sealed} (${i}/${TRIES})`); await wait(PAUSE); }
}
if (sealed && served !== sealed) fails.push(`sw.js serves ${served}, main sealed ${sealed}`);
for (const p of KEY) { const r = await get(p); if (r.status !== 200 || !r.body.length) fails.push(`${p} answered ${r.status || r.error} with ${r.body.length} B`); }
const ws = await get('/api/world-state'); let doc = null; try { doc = JSON.parse(ws.body); } catch {}
if (!doc || typeof doc !== 'object' || !doc.esquema || !/json/.test(ws.type)) fails.push(`/api/world-state answered ${ws.status || ws.error} without the worker's JSON`);
else if (ws.status === 200) notes.push(`/api/world-state 200 · ${(doc.colonia && doc.colonia.nodes || []).length} node(s)`);
else if (ws.status === 503 && doc.cobertura && doc.cobertura.estado === 'NO_DATA') { notes.push(`/api/world-state 503 NO_DATA(${doc.cobertura.causa})`); if (process.env.GITHUB_ACTIONS) console.log(`::warning::world-state NO_DATA(${doc.cobertura.causa}): the publisher is quiet, the deploy is not at fault`); }
else fails.push(`/api/world-state answered ${ws.status}`);
console.log(`post_deploy_smoke ${BASE} · sealed ${sealed} · served ${served} · ${KEY.length} key files · ${notes.join(' · ')}`);
if (fails.length) { console.error('post_deploy_smoke: RED\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('post_deploy_smoke: green');
