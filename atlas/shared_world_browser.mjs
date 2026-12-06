// The shared map on the real page (WORLD-01, owner 2026-12-06). Two Chromium crabs on /openworld/ at 360×716, one TEST
// authority with the real baked floor and a law that names the shared world. Nothing is published; nothing is granted.
// Each deed is checked on both pages: the words, the machine event and the mark the other crab draws.
//   1. after consent the bar offers the deeds (44 px); A lights a lantern → A says so → B draws the lamp at A's cell
//   2. A lays a stone; B walks to A's hex and lays one there → «repaired · 2 of 3», and both draw a pile of 2
//   3. A claims the hex; B on the same hex claims → refused, with its cause; B draws A's pennant
//   4. B, next to A, is offered «Help crab-…»; B helps → A's next lantern burns twice as long
//   5. the hexes A walked lift B's fog (map_fog_layer share), where B never went
// Sabotages, each must turn the receipt red: SABOTAJE=sin-marca (the lamps are never drawn) and SABOTAJE=sin-niebla (the
// shared hexes never reach the fog). Uso: node atlas/shared_world_browser.mjs
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome } from './chrome_launch.mjs';
import { authority, realFloor } from './crab_presence_authority.mjs';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const SAB = process.env.SABOTAJE || '';
const TICK_MS = 500, POLL_MS = 300, BEAT_MS = 1000;
// Experiment parameters, not policy.
const LAW = { stale_after: 12, gone_after: 24, max_visits: 8, beat_gap: 1, meet_radius: 1, coop_radius: 2, coop_wait: 40,
  farol_ticks: 600, piedra_max: 3, piedra_wear: 600, deed_gap: 1, help_window: 120, seen_max: 400, marks_max: 64 };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const fallos = [], medidas = { clients: 'two Chromium processes at 360x716', law: LAW };
const ok = (c, que) => { if (!c) { fallos.push(que); } return !!c; };
const tipos = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.webp': 'image/webp' };
const SABS = {
  'sin-marca': ['/game/shared_world.js', 'view.lamps.forEach(function (l) {', 'view.lamps.slice(0, 0).forEach(function (l) {'],
  'sin-niebla': ['/game/shared_world.js', 'M.share(w.seen[i], w.seen[i + 1]);', 'void 0;']
};
function site() {
  const s = createServer((req, res) => {
    try {
      let ruta = decodeURIComponent(new URL(req.url, 'http://local').pathname); if (ruta.endsWith('/')) { ruta += 'index.html'; }
      const f = resolve(PUBLIC, '.' + ruta); if (!f.startsWith(resolve(PUBLIC))) { res.writeHead(403); res.end(); return; }
      if (ruta === '/sw.js') { res.writeHead(404); res.end(); return; }
      let cuerpo = readFileSync(f); const sb = SABS[SAB];
      if (sb && ruta === sb[0]) { const t = String(cuerpo); if (!t.includes(sb[1])) { fallos.push('sabotage line not found: ' + SAB); } cuerpo = Buffer.from(t.replace(sb[1], sb[2])); }
      res.writeHead(200, { 'Content-Type': tipos[extname(f)] || 'text/plain', 'Cache-Control': 'no-store' }); res.end(cuerpo);
    } catch { res.writeHead(404); res.end(); }
  });
  return new Promise((r) => s.listen(0, '127.0.0.1', () => r(s)));
}
async function attach(wsUrl) {
  const ws = new WebSocket(wsUrl), pend = new Map(); let id = 0;
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', () => j(new Error('WebSocket CDP'))); });
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } });
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => { const r = await cmd('Runtime.evaluate', { expression: `(async () => JSON.stringify(await (${e})))()`, awaitPromise: true, returnByValue: true }); const v = r.result?.result?.value; return v === undefined ? null : JSON.parse(v); };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  return { ev, cmd, close: () => { try { ws.close(); } catch {} } };
}
async function local(port, url) {
  const ch = launchChrome(port); let lista = null;
  for (let i = 0; i < 60 && !lista; i++) { await espera(250); try { lista = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch {} }
  if (!lista) { throw new Error('NO_DATA: Chrome did not start'); }
  const t = await attach(lista.find((x) => x.type === 'page').webSocketDebuggerUrl);
  await t.cmd('Emulation.setDeviceMetricsOverride', { width: 360, height: 716, deviceScaleFactor: 1, mobile: true });
  await t.cmd('Page.navigate', { url });
  return { ...t, name: 'chromium:' + port, end: () => { t.close(); ch.close && ch.close(); } };
}
const until = async (t, expr, ms = 15000, every = 150) => { const t0 = Date.now(); let v = null; while (Date.now() - t0 < ms) { v = await t.ev(expr); if (v) { return v; } await espera(every); } return v; };
const WORLD = `JSON.parse(document.getElementById('surface').dataset.world || 'null')`;
const SAID = `(document.getElementById('world-result') || {}).textContent || ''`;
const where = (t) => t.ev(`(() => { const w = AtlasOpenworldView().controls.walker(); return [w.q, w.r]; })()`);
const press = (t, k) => t.ev(`(() => { const b = document.getElementById('world-${k}'); if (!b || b.hidden) { return null; } const r = b.getBoundingClientRect(); b.click(); return { h: Math.round(r.height), w: Math.round(r.width), text: b.textContent }; })()`);

let A = null, B = null, srv = null, au = null;
async function main() {
  const cells = await realFloor();
  au = authority({ law: LAW, cells, tick_ms: TICK_MS });
  const auth = await au.listen(), authPort = Number(new URL(auth).port); srv = await site();
  const url = `http://127.0.0.1:${srv.address().port}/openworld/?colony=alone&presence=${authPort}&poll=${POLL_MS}&beat=${BEAT_MS}`;
  const base = 9700 + (process.pid % 80); [A, B] = await Promise.all([local(base, url), local(base + 1, url)]);
  const enter = async (t) => {
    await until(t, `document.readyState === 'complete'`, 30000);
    if (!ok(await until(t, `!!(window.AtlasSharedCrabs && window.AtlasSharedCrabs.mounted && document.getElementById('play-now'))`, 30000), t.name + ': the page did not mount shared crabs')) { throw new Error('NO_DATA: ' + t.name + ' cannot run'); }
    await t.ev(`(window.__acho = [], document.addEventListener('acho:event', (e) => window.__acho.push({ id: e.detail.id, ok: e.detail.ok })), true)`);
    await t.ev(`(document.getElementById('play-now').click(), true)`); await espera(200);
    await t.ev(`(document.getElementById('welcome-play') && document.getElementById('welcome-play').offsetParent && document.getElementById('welcome-play').click(), true)`);
    ok(await until(t, `(() => { const b = document.getElementById('shared-crabs-join'); return !!b && !b.hidden; })()`, 20000), t.name + ': no share button');
    ok(await t.ev(`!document.getElementById('world-deeds')`), t.name + ': the deeds must not exist before consent');
    await t.ev(`(document.getElementById('shared-crabs-join').click(), true)`);
    const id = await until(t, `AtlasSharedCrabs.mounted.state().id`, 20000);
    ok(/^crab-[0-9a-f]{8}$/.test(id || ''), t.name + ': the authority did not open the visit');
    return id;
  };
  const a = await enter(A), b = await enter(B);
  ok(a && b && a !== b, 'two pages must be two crabs'); medidas.crabs = { a, b };

  // 1 · The deeds are offered after consent, at 44 px; A lights a lantern; B draws it at A's cell.
  const offered = await until(A, `(() => { const b = document.getElementById('world-farol'); return b && !b.hidden && b.getBoundingClientRect().height >= 44 ? true : null; })()`, 15000);
  ok(offered, 'A is not offered the deeds after consent (44 px)');
  // A walks two hexes away from where both started, so its marks and its walked hexes are its own.
  const DIRS = { east: [1, 0], 'north-east': [1, -1], 'north-west': [0, -1], west: [-1, 0], 'south-west': [-1, 1], 'south-east': [0, 1] };
  const startB = await where(B), hiddenBefore = {};
  const walkA = [];
  const route = (from, to) => { // breadth-first on the floor the authority walks
    const key = (p) => p[0] + ',' + p[1], free = (q, r) => { const c = cells.at[q + ',' + r]; return !!c && c[3] !== 'water' && c[3] !== 'keepout'; };
    const prev = { [key(from)]: null }, queue = [from];
    while (queue.length) { const p = queue.shift(); if (p[0] === to[0] && p[1] === to[1]) { const out = []; let k = key(p); while (prev[k]) { out.unshift(prev[k][1]); k = key(prev[k][0]); } return out; }
      for (const d of Object.keys(DIRS)) { const n = [p[0] + DIRS[d][0], p[1] + DIRS[d][1]]; if (!(key(n) in prev) && free(n[0], n[1])) { prev[key(n)] = [p, d]; queue.push(n); } } }
    return null;
  };
  // The nearest hex that B still has under fog and A can reach: A walks there, so B's fog can be seen to lift.
  const fogged = await B.ev(`(() => { const out = []; for (let q = -14; q <= 14; q++) { for (let r = -14; r <= 14; r++) { if (AtlasMapFog.hidden({ q, r })) { out.push([q, r]); } } } return out; })()`);
  const from = await where(A); let plan = null;
  fogged.sort((x, y) => (Math.abs(x[0] - from[0]) + Math.abs(x[1] - from[1]) + Math.abs(x[0] + x[1] - from[0] - from[1])) - (Math.abs(y[0] - from[0]) + Math.abs(y[1] - from[1]) + Math.abs(y[0] + y[1] - from[0] - from[1])));
  for (const f of fogged.slice(0, 40)) { const r0 = route(from, f); if (r0 && r0.length <= 16) { plan = r0; medidas.fog_target = f; break; } }
  for (const d of plan || ['east', 'east', 'north-east', 'north-east']) {
    const p = await where(A), q = await A.ev(`(() => { const C = AtlasOpenworldView().controls; C.step(${JSON.stringify(d)}); const w = C.walker(); return [w.q, w.r]; })()`);
    if (q[0] !== p[0] || q[1] !== p[1]) { walkA.push(q); hiddenBefore[q.join(',')] = await B.ev(`AtlasMapFog.hidden({ q: ${q[0]}, r: ${q[1]} })`); }
    await until(A, `(() => { const s = AtlasSharedCrabs.mounted.state(), c = s.view && s.view.crabs.find((x) => x.id === ${JSON.stringify(a)}); return c && c.q === ${q[0]} && c.r === ${q[1]}; })()`, 5000, 60);
  }
  const at = await where(A); medidas.a_walked = walkA;
  ok(walkA.length >= 2, 'A could not walk away on this floor: ' + JSON.stringify(walkA));
  const lit = await press(A, 'farol'); medidas.lantern_button = lit;
  ok(lit && lit.h >= 44 && lit.w >= 44, 'the lantern button is under 44 px: ' + JSON.stringify(lit));
  const saidA = await until(A, `(() => { const t = ${SAID}; return /You lit a lantern here/.test(t) ? t : null; })()`, 8000);
  ok(saidA, 'A does not say it lit the lantern: ' + (await A.ev(SAID)));
  const seenB = await until(B, `(() => { const w = ${WORLD}; return w && w.marks.some((m) => m[0] === 'lamp' && m[1] === ${at[0]} && m[2] === ${at[1]}) ? w : null; })()`, 15000);
  ok(seenB, 'B does not draw A’s lantern at A’s hex ' + at + ': ' + JSON.stringify(await B.ev(WORLD)));
  ok(await A.ev(`window.__acho.some((e) => /^world\\//.test(e.id) && e.ok === true)`), 'the lantern did not reach machines as one acho:event');

  // 5 · B's fog lifted where A walked and B never went (checked now: B has not moved yet).
  await until(B, `(() => { const w = ${WORLD}; return w && w.seen >= ${walkA.length} ? true : null; })()`, 10000);
  const fog = {}; for (const q of walkA) { fog[q.join(',')] = { before: hiddenBefore[q.join(',')], after: await B.ev(`AtlasMapFog.hidden({ q: ${q[0]}, r: ${q[1]} })`) }; }
  medidas.fog_on_b = fog; medidas.b_start = startB;
  const wasHidden = Object.values(fog).filter((f) => f.before === true);
  if (wasHidden.length) { ok(wasHidden.every((f) => f.after === false), 'B’s fog did not lift where A walked: ' + JSON.stringify(fog)); }
  else { medidas.fog_note = 'NO_DATA: every hex A walked was already clear on B (start inside the territory)'; }

  // 2 · A lays a stone; B walks to A's hex and adds one: a repair, and both draw a pile of 2.
  await espera(TICK_MS * 2); await press(A, 'piedra');
  ok(await until(A, `(() => /You laid a stone here · 1 of 3/.test(${SAID}))()`, 8000), 'A does not say it laid a stone: ' + (await A.ev(SAID)));
  for (const d of route(await where(B), at) || []) {
    const q = await B.ev(`(() => { const C = AtlasOpenworldView().controls; C.step(${JSON.stringify(d)}); const w = C.walker(); return [w.q, w.r]; })()`);
    await until(B, `(() => { const s = AtlasSharedCrabs.mounted.state(), c = s.view && s.view.crabs.find((x) => x.id === ${JSON.stringify(b)}); return c && c.q === ${q[0]} && c.r === ${q[1]}; })()`, 5000, 60);
  }
  const bAt = await where(B); medidas.b_reached = bAt;
  ok(bAt[0] === at[0] && bAt[1] === at[1], 'B did not reach A’s hex: ' + bAt + ' vs ' + at);
  await until(B, `(() => { const b = document.getElementById('world-piedra'); return b && !b.hidden && !b.disabled; })()`, 8000);
  await press(B, 'piedra');
  const repaired = await until(B, `(() => { const t = ${SAID}; return /You repaired the stone here · 2 of 3/.test(t) ? t : null; })()`, 8000);
  ok(repaired, 'B does not repair A’s stone: ' + (await B.ev(SAID)));
  ok(await until(A, `(() => { const w = ${WORLD}; return w && w.marks.some((m) => m[0] === 'stone' && m[1] === ${at[0]} && m[2] === ${at[1]} && m[3] === 2); })()`, 15000), 'A does not draw the repaired pile of 2');

  // 3 · A claims the hex; B on the same hex is refused with its cause; B draws A's pennant.
  await press(A, 'reclamo');
  ok(await until(A, `(() => /You claimed this hex while you are here/.test(${SAID}))()`, 8000), 'A does not say it claimed the hex: ' + (await A.ev(SAID)));
  await espera(TICK_MS * 2); await press(B, 'reclamo');
  const refused = await until(B, `(() => { const t = ${SAID}; return /Not done · another crab holds this hex/.test(t) ? t : null; })()`, 8000);
  ok(refused, 'B is not told why its claim was refused: ' + (await B.ev(SAID)));
  ok(await B.ev(`window.__acho.some((e) => /^world\\//.test(e.id) && e.ok === false)`), 'the refusal did not reach machines as refused');
  ok(await until(B, `(() => { const w = ${WORLD}; return w && w.marks.some((m) => m[0] === 'claim' && m[3] === ${JSON.stringify(a)}); })()`, 15000), 'B does not draw A’s pennant');

  // 4 · B, next to A, helps; A's next lantern burns twice as long.
  const help = await until(B, `(() => { const b = document.getElementById('world-ayuda'); return b && !b.hidden && b.getBoundingClientRect().height >= 44 ? b.textContent : null; })()`, 10000);
  ok(help && help.includes(a), 'B is not offered to help A: ' + help);
  await espera(TICK_MS * 2); await press(B, 'ayuda');
  ok(await until(B, `(() => /You helped/.test(${SAID}))()`, 8000), 'B does not say it helped: ' + (await B.ev(SAID)));
  await espera(TICK_MS * 2); await press(A, 'farol');
  const twice = await until(A, `(() => { const t = ${SAID}; return /twice as long, thanks to a helping crab/.test(t) ? t : null; })()`, 8000);
  ok(twice, 'A’s helped lantern does not burn twice as long: ' + (await A.ev(SAID)));
  medidas.words = { a_lantern: saidA, b_repair: repaired, b_claim_refused: refused, a_helped_lantern: twice };
  medidas.overflow = { a: await A.ev(`document.documentElement.scrollWidth > document.documentElement.clientWidth`), b: await B.ev(`document.documentElement.scrollWidth > document.documentElement.clientWidth`) };
  ok(!medidas.overflow.a && !medidas.overflow.b, 'a page overflows sideways with the deeds bar');
  medidas.authority = { refused: au.counts.refused, world_looks: au.counts.world };
}
try { await main(); } catch (e) { fallos.push(String(e && e.message || e)); }
finally { for (const t of [A, B]) { try { t && t.end(); } catch {} } try { srv && srv.close(); } catch {} try { au && au.close(); } catch {} }
const receipt = fallos.length ? 'ROJO' : 'VERDE';
console.log(JSON.stringify({ piece: 'shared_world', sabotage: SAB || null, receipt, medidas, fallos }));
if (SAB ? !fallos.length : fallos.length) { process.exit(1); }
process.exit(0);
