// Clerk Barnacle's door in a real Chrome (LANTERNSEA-ARTE-R01): the production map (capital-only), Quest → Show me on
// the map, the door's three channels (the map's data-doors, the sheet's figure and its caption, the canvas' name), the
// challenge met through the existing seal, and the seven Tide controls untouched (#1081). Isolated: no network, no
// service worker. SABOTAGE=1 serves no barnacle_door.js and must turn the receipt red.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { launchChrome } from './chrome_launch.mjs';
const [width, height] = (process.env.VIEW || '360x740').split('x').map(Number);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function attach(wsUrl) {
  const ws = new WebSocket(wsUrl), pend = new Map(); let id = 0;
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', () => j(new Error('WebSocket CDP'))); });
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } });
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => { const r = await cmd('Runtime.evaluate', { expression: `(async () => JSON.stringify(await (${e})))()`, awaitPromise: true, returnByValue: true }); const v = r.result?.result?.value; return v === undefined ? null : JSON.parse(v); };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  return { ev, cmd, close: () => { try { ws.close(); } catch {} } };
}
const web = new URL('../public/', import.meta.url).pathname, sabotage = process.env.SABOTAGE === '1';
const s = http.createServer((q, r) => {
  let p = new URL(q.url, 'http://127.0.0.1').pathname; if (p.endsWith('/')) { p += 'index.html'; }
  if (p === '/sw.js' || p.startsWith('/api/') || (sabotage && p === '/game/barnacle_door.js')) { r.writeHead(404).end(); return; }
  const f = path.resolve(web, '.' + p), m = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.wasm': 'application/wasm' };
  try { if (!f.startsWith(web)) { throw Error(); } r.writeHead(200, { 'content-type': m[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f)); } catch { r.writeHead(404).end(); }
});
await new Promise((r) => s.listen(0, '127.0.0.1', r));
const root = 'http://127.0.0.1:' + s.address().port, port = 22400 + process.pid % 200, ch = launchChrome(port), fallos = [], medidas = {};
const ok = (c, why) => { if (!c) { fallos.push(why); } };
let t = null;
try {
  let lista = null; for (let i = 0; i < 60 && !lista; i++) { await espera(250); try { lista = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch {} }
  t = await attach(lista.find((x) => x.type === 'page').webSocketDebuggerUrl);
  await t.cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 800 });
  await t.cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await t.cmd('Page.navigate', { url: root + '/openworld/?capital-only=1&capital-preview=1' });
  const until = async (x, n = 120) => { for (let i = 0; i < n; i++) { if (await t.ev(x)) { return true; } await espera(100); } return false; };
  ok(await until("window.AtlasMapChunks?.capitalArt && AtlasMapPainter.world().markList.filter(m=>m.capital&&m.name).length===9"), 'the Capital did not load');
  const loaded = await until("!!document.getElementById('surface').dataset.doors", 40);
  const doors = await t.ev("document.getElementById('surface').dataset.doors || ''");
  medidas.doors = doors;
  ok(loaded && /(^| )0,-8:locatable( |$)/.test(doors), 'the gate house the Quest names (0,-8) is not locatable on the map: ' + doors);
  ok(/:undiscovered/.test(doors) && !/:met/.test(doors), 'the other gate houses are not undiscovered under the haze: ' + doors);
  // Quest → Show me on the map, by keyboard: the sheet's figure, its caption and the canvas' name say the same.
  await t.ev("(document.getElementById('tb-quest').click(),true)"); await espera(400);
  await t.ev("([...document.querySelectorAll('.tide-quest button')].find(b=>/Show me/.test(b.textContent)).focus(),true)");
  await t.cmd('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await t.cmd('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await until("!!document.getElementById('bs-door')", 30); await espera(400);
  const fig = await t.ev(`(()=>{const f=document.getElementById('bs-door');if(!f)return null;const c=f.querySelector('canvas'),r=c.getBoundingClientRect(),sh=document.getElementById('building-sheet').getBoundingClientRect();return {state:f.dataset.doorState,cap:f.querySelector('figcaption').textContent,name:c.getAttribute('aria-label'),role:c.getAttribute('role'),inside:r.left>=sh.left-0.5&&r.right<=sh.right+0.5,focusInSheet:document.getElementById('building-sheet').contains(document.activeElement)}})()`);
  medidas.sheet = fig;
  ok(fig && fig.state === 'locatable' && /· Locatable ·/.test(fig.cap), 'the sheet does not show the locatable door: ' + JSON.stringify(fig));
  ok(fig && fig.role === 'img' && fig.name === fig.cap, 'the reader does not hear what the caption says');
  ok(fig && fig.inside, 'the door is cut by the sheet’s edge');
  ok(fig && fig.focusInSheet, 'the keyboard is not in the sheet after Show me');
  // The challenge met, through the existing seal of this visit: the door opens, on the map and in the sheet.
  await t.ev("(AtlasGuardianChallenges.seal('b:customs:0,-8'),AtlasOpenworldView().redraw(),true)"); await espera(300);
  const doors2 = await t.ev("document.getElementById('surface').dataset.doors || ''"); medidas.doorsMet = doors2;
  ok(/(^| )0,-8:met( |$)/.test(doors2), 'the sealed gate house does not show the met door: ' + doors2);
  await t.ev("(document.getElementById('surface').dataset.sel='',true)"); await espera(50);
  await t.ev("(document.getElementById('surface').dataset.sel='0,-8',true)"); await until("document.getElementById('bs-door')?.dataset.doorState==='met'", 30);
  const met = await t.ev("document.getElementById('bs-door')?.querySelector('figcaption').textContent || ''"); medidas.metCaption = met;
  ok(/· Challenge met ·/.test(met), 'the sheet does not say the challenge was met: ' + met);
  // The seven Tide controls stay as #1081 left them: order, 44 px, nothing cut. Settings' source glyph paints nothing
  // while its icon mask is drawn (font-size 0), so it is not read as cut: the same rule as infant_browser.mjs R4.
  const bar = await t.ev(`[...document.getElementById('map-communication').querySelectorAll(':scope>button')].map(b=>{const r=b.getBoundingClientRect();const cs=getComputedStyle(b),mask=getComputedStyle(b,'::before').webkitMaskImage,glyph=b.id==='gp-letters'&&cs.fontSize==='0px'&&mask&&mask!=='none';return [b.id||b.className.split(' ').pop(),Math.round(r.width)>=44&&Math.round(r.height)>=44,glyph||b.scrollWidth<=b.clientWidth+1]})`);
  medidas.tide = bar;
  ok(JSON.stringify(bar.map((b) => b[0])) === JSON.stringify(['tb-lore', 'tb-quest', 'tb-echoes', 'tb-talk', 'tb-pn', 'tb-sound', 'gp-letters']), 'the seven Tide controls moved: ' + JSON.stringify(bar));
  ok(bar.every((b) => b[1] && b[2]), 'a Tide control is under 44 px or cut: ' + JSON.stringify(bar));
} catch (e) { fallos.push(String(e && e.message || e)); }
finally { if (t) { t.close(); } ch.close && ch.close(); s.close(); }
const receipt = fallos.length ? 'ROJO' : 'VERDE';
console.log(JSON.stringify({ piece: 'barnacle_door', chrome: width + 'x' + height, sabotage, receipt, medidas, fallos }));
if (sabotage ? !fallos.length : fallos.length) { process.exit(1); }
