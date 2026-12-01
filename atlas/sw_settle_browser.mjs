// SW settling (2026-12-01): a deploy reaches every edge location within about 30 s, and meanwhile the new sw.js can be
// served beside older statics. The real public/sw.js runs in Chromium against a local server that first serves an OLD
// copy of one static, then the NEW one; SETTLE is shortened to 3 s for the test (the only change to the served sw.js).
// It must: serve the stored copy at once (offline keeps working), refresh a copy stored inside the window once the
// window has passed, and leave a copy stored after the window alone (no network churn).
// Sabotage: SABOTAJE=sin-refresco serves a sw.js that never refreshes → ROJO.
// Uso: node atlas/sw_settle_browser.mjs
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome } from './chrome_launch.mjs';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SAB = process.env.SABOTAJE || null, PROBE = '/game/town_plan.js', SETTLE_MS = 3000;
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };
let edition = 'old', probeHits = 0;
const fails = [], ok = (c, what) => { if (!c) { fails.push(what); } };
const srv = createServer((req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://l').pathname); if (p.endsWith('/')) { p += 'index.html'; }
    const f = resolve(PUBLIC, '.' + p); if (!f.startsWith(resolve(PUBLIC))) { throw 0; }
    let body = readFileSync(f);
    if (p === '/sw.js') {
      let t = body.toString('utf8');
      const a = t.replace('const SETTLE = 120000', 'const SETTLE = ' + SETTLE_MS);
      if (a === t) { throw new Error('sw.js has no SETTLE window'); }
      t = a; if (SAB === 'sin-refresco') { t = t.replace('unsettled(guardada, at, Date.now())', 'false'); }
      body = Buffer.from(t);
    }
    if (p === PROBE) { probeHits++; body = Buffer.concat([body, Buffer.from('\n/* edition:' + edition + ' */\n')]); }
    res.writeHead(200, { 'Content-Type': types[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body);
  } catch (e) { res.writeHead(404); res.end(String(e && e.message || '')); }
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + srv.address().port, port = 9500 + (process.pid % 90), ch = launchChrome(port);
let list = null; for (let i = 0; i < 60 && !list; i++) { await wait(250); try { list = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch {} }
if (!list) { console.log(JSON.stringify({ piece: 'sw-settle', receipt: 'NO_DATA', cause: 'chrome_not_started' })); process.exit(2); }
const ws = new WebSocket(list.find((x) => x.type === 'page').webSocketDebuggerUrl), pend = new Map(); let id = 0;
await new Promise((r) => ws.addEventListener('open', r));
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } });
const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value ?? null;
const read = () => ev(`fetch('${PROBE}').then((r) => r.text()).then((t) => (t.match(/edition:(\\w+)/) || [])[1] || 'none')`);
const m = { sabotage: SAB };
try {
  await cmd('Runtime.enable'); await cmd('Page.navigate', { url: origin + '/openworld/?colony=alone' }); await wait(2000);
  const ctl = await ev(`(async () => { await navigator.serviceWorker.ready; for (let i = 0; i < 100 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 100)); return !!navigator.serviceWorker.controller; })()`);
  ok(ctl === true, 'the service worker never controlled the page');
  // 1 · inside the window: the edge still serves the OLD copy; it is stored, and served again while the window lasts.
  await ev(`caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('obra-')).map((k) => caches.open(k).then((c) => c.delete('${PROBE}')))))`);
  m.first = await read(); edition = 'new'; m.inside = await read();
  ok(m.first === 'old' && m.inside === 'old', 'inside the window the stored copy was not served as is: ' + JSON.stringify([m.first, m.inside]));
  // 2 · after the window: the next use still answers at once from the store, and refreshes behind; then the NEW copy.
  await wait(SETTLE_MS + 400);
  m.after = await read(); await wait(600); m.settled = await read();
  ok(m.after === 'old', 'the first use after the window did not answer from the store: ' + m.after);
  ok(m.settled === 'new', 'a copy stored inside the window was never refreshed: ' + m.settled);
  // 3 · a settled copy stays: a later edition does not reach this version (cache-first until the next seal).
  edition = 'later'; const hits = probeHits; m.later = await read(); await wait(600); m.later2 = await read();
  ok(m.later === 'new' && m.later2 === 'new' && probeHits === hits, 'a settled copy was fetched again: ' + JSON.stringify([m.later, m.later2, probeHits - hits]));
} catch (e) { fails.push('error: ' + String(e && e.message || e)); }
const receipt = fails.length ? 'ROJO' : 'VERDE';
console.log(JSON.stringify({ piece: 'sw-settle', receipt, measures: m, fails }));
ws.close(); ch.close && ch.close(); srv.close();
process.exit(SAB ? (receipt === 'ROJO' ? 0 : 1) : (receipt === 'VERDE' ? 0 : 1));
