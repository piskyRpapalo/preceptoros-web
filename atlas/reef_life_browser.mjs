// Reef life in a real Chrome (owner 2026-12-06): the production map at 1440×900, the seabed's relief baked in, the clams
// and anemones that answer a tap. A real mouse tap on a clam on screen checks that:
//   - it opens (pixels change in its box);
//   - it says so in one sentence and one «acho:event»;
//   - surface.dataset.reef names it;
//   - it closes again (pixels back);
//   - it does not move the crab.
// Reduced motion checks that the opened state is shown still, then the closed one.
// Isolated: no network, no service worker. SABOTAGE=1 serves a reef that never answers and must turn the receipt red.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { launchChrome } from './chrome_launch.mjs';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const web = new URL('../public/', import.meta.url).pathname, sabotage = process.env.SABOTAGE === '1';
async function attach(wsUrl) {
  const ws = new WebSocket(wsUrl), pend = new Map(); let id = 0;
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', () => j(new Error('WebSocket CDP'))); });
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } });
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => { const r = await cmd('Runtime.evaluate', { expression: `(async () => JSON.stringify(await (${e})))()`, awaitPromise: true, returnByValue: true }); const v = r.result?.result?.value; return v === undefined ? null : JSON.parse(v); };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  return { ev, cmd, close: () => { try { ws.close(); } catch {} } };
}
const s = http.createServer((q, r) => {
  let p = new URL(q.url, 'http://127.0.0.1').pathname; if (p.endsWith('/')) { p += 'index.html'; }
  if (p === '/sw.js' || p.startsWith('/api/')) { r.writeHead(404).end(); return; }
  const f = path.resolve(web, '.' + p), m = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.wasm': 'application/wasm' };
  try {
    if (!f.startsWith(web)) { throw Error(); }
    let body = fs.readFileSync(f);
    if (sabotage && p === '/game/reef_life.js') { body = Buffer.from(String(body).replace('e.stopImmediatePropagation(); wake(h.s);', 'void h;')); }
    r.writeHead(200, { 'content-type': m[path.extname(f)] || 'application/octet-stream' }).end(body);
  } catch { r.writeHead(404).end(); }
});
await new Promise((r) => s.listen(0, '127.0.0.1', r));
const root = 'http://127.0.0.1:' + s.address().port, fallos = [], medidas = {};
const ok = (c, why) => { if (!c) { fallos.push(why); } };
// The box's luminance on a coarse grid; two pictures differ by their mean absolute difference (the sea itself moves a little).
const BOX = (h) => `(()=>{const c=document.getElementById('surface'),g=c.getContext('2d'),x=Math.max(0,Math.round(${h.x0})),y=Math.max(0,Math.round(${h.y0} - 20)),w=Math.round(${h.x1 - h.x0}),hh=Math.round(${h.y1 - h.y0} + 20);const d=g.getImageData(x,y,w,hh).data,out=[];for(let i=0;i<d.length;i+=32){out.push(Math.round(0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2]));}return out})()`;
const diff = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
async function run(reduced, port) {
  const ch = launchChrome(port); let t = null;
  try {
    let lista = null; for (let i = 0; i < 60 && !lista; i++) { await espera(250); try { lista = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch {} }
    t = await attach(lista.find((x) => x.type === 'page').webSocketDebuggerUrl);
    await t.cmd('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    if (reduced) { await t.cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); }
    await t.cmd('Page.navigate', { url: root + '/openworld/' });
    const until = async (x, n = 150) => { for (let i = 0; i < n; i++) { if (await t.ev(x)) { return true; } await espera(100); } return false; };
    ok(await until("window.AtlasReefLife && AtlasReefLife.hits().length > 0"), (reduced ? 'still: ' : '') + 'no clam or anemone on the first screen');
    await espera(1200);
    await t.ev(`(window.__reef = [], document.addEventListener('acho:event', (e) => { if (/^reef\\//.test(e.detail.id)) { window.__reef.push(e.detail.id); } }), true)`);
    const hits = await t.ev('AtlasReefLife.hits().map((h) => ({ id: h.s.id, kind: h.s.kind, x0: h.x0, x1: h.x1, y0: h.y0, y1: h.y1 }))');
    const h = hits.find((x) => x.kind === 'clam') || hits[0]; medidas[reduced ? 'still' : 'live'] = { on_screen: hits.length, tapped: h };
    if (!h) { return; }
    const cue0 = await t.ev('AtlasReefLife.cue()');
    const walker0 = await t.ev('(() => { const w = AtlasOpenworldView().controls.walker(); return w ? [w.q, w.r] : null; })()');
    const before = await t.ev(BOX(h)), cx = (h.x0 + h.x1) / 2, cy = (h.y0 + h.y1) / 2;
    const rect = await t.ev(`(()=>{const c=document.getElementById('surface'),r=c.getBoundingClientRect();return {l:r.left,t:r.top,s:r.width/c.width}})()`);
    const px = rect.l + cx * rect.s, py = rect.t + cy * rect.s;
    for (const type of ['mousePressed', 'mouseReleased']) { await t.cmd('Input.dispatchMouseEvent', { type, x: px, y: py, button: 'left', clickCount: 1 }); }
    await espera(900);
    const open = await t.ev(BOX(h)), reef = await t.ev(`JSON.parse(document.getElementById('surface').dataset.reef || 'null')`), heard = await t.ev('window.__reef');
    const said = await t.ev(`[...document.querySelectorAll('[aria-live]')].some((e) => e.textContent.includes(${JSON.stringify(h.kind === 'clam' ? 'A giant clam opens' : 'A sea anemone blooms')}))`);
    await espera(2600); const after = await t.ev(BOX(h));
    const walker1 = await t.ev('(() => { const w = AtlasOpenworldView().controls.walker(); return w ? [w.q, w.r] : null; })()');
    const dOpen = diff(before, open), dAfter = diff(before, after);
    const cue1 = await t.ev('AtlasReefLife.cue()');
    Object.assign(medidas[reduced ? 'still' : 'live'], { cue: [cue0, cue1], reef, heard, said, d_open: +dOpen.toFixed(2), d_after: +dAfter.toFixed(2), walker: [walker0, walker1] });
    const tag = reduced ? 'reduced motion: ' : '';
    ok(reef && reef.id === h.id, tag + 'the tap did not reach the ' + h.kind + ': ' + JSON.stringify(reef));
    ok(heard && heard.includes('reef/' + h.id), tag + 'no acho:event for the tap');
    ok(said, tag + 'the sentence was not said in the live region');
    ok(cue0 === true && cue1 === false, tag + 'the first-find ring did not wait for, then end with, the first tap: ' + JSON.stringify([cue0, cue1]));
    ok(dOpen > 6, tag + 'the ' + h.kind + ' did not open in pixels: ' + dOpen.toFixed(2));
    ok(dAfter < dOpen / 3, tag + 'the ' + h.kind + ' did not close again: ' + JSON.stringify([dOpen, dAfter]));
    ok(JSON.stringify(walker0) === JSON.stringify(walker1), tag + 'the tap moved the crab: ' + JSON.stringify([walker0, walker1]));
  } catch (e) { fallos.push(String(e && e.message || e)); }
  finally { if (t) { t.close(); } ch.close && ch.close(); }
}
await run(false, 22900 + process.pid % 200);
await run(true, 23150 + process.pid % 200);
s.close();
const receipt = fallos.length ? 'ROJO' : 'VERDE';
console.log(JSON.stringify({ piece: 'reef_life', sabotage, receipt, medidas, fallos }));
if (sabotage ? !fallos.length : fallos.length) { process.exit(1); }
