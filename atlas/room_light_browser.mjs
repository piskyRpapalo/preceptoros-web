// The Hostel's lit room in a real Chrome (Lanternsea R03, owner 2026-12-06): Places → Hostel opens the sheet onto the
// room drawn with light (room_light.js + room_hostel.js) over the SVG strip of interior_scene.js. Checks:
//   - the room is painted and live while the sheet is open;
//   - its seals are the cards' own (○ LIVE, □ NO_DATA);
//   - the keyboard lights each card's piece (data-lit = the focused option);
//   - Day or night colours repaint it;
//   - reduced motion stops every frame, and Close pauses it;
//   - a building without a lit room keeps its strip, and nothing overflows.
// Isolated: no network, no service worker. SABOTAGE=1 serves no room_light.js and must turn the receipt red.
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
  if (p === '/sw.js' || p.startsWith('/api/') || (sabotage && p === '/game/room_light.js')) { r.writeHead(404).end(); return; }
  const f = path.resolve(web, '.' + p), m = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.wasm': 'application/wasm' };
  try { if (!f.startsWith(web)) { throw Error(); } r.writeHead(200, { 'content-type': m[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f)); } catch { r.writeHead(404).end(); }
});
await new Promise((r) => s.listen(0, '127.0.0.1', r));
const root = 'http://127.0.0.1:' + s.address().port, port = 22600 + process.pid % 200, ch = launchChrome(port), fallos = [], medidas = {};
const ok = (c, why) => { if (!c) { fallos.push(why); } };
const BOX = "document.querySelector('#building-sheet .bs-scene')";
// A small fingerprint of the canvas: distinct colours on a 16×10 grid, and a hash of them.
const PRINT = `(()=>{const b=${BOX},c=b&&b.querySelector('canvas');if(!c)return null;const g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height).data,seen=new Set();let h=0;
  for(let j=0;j<10;j++)for(let i=0;i<16;i++){const x=Math.floor((i+.5)*c.width/16),y=Math.floor((j+.5)*c.height/10),k=(y*c.width+x)*4,v=d[k]<<16|d[k+1]<<8|d[k+2];seen.add(v);h=(h*31+v)>>>0;}
  return {colours:seen.size,hash:h}})()`;
let t = null;
try {
  let lista = null; for (let i = 0; i < 60 && !lista; i++) { await espera(250); try { lista = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch {} }
  t = await attach(lista.find((x) => x.type === 'page').webSocketDebuggerUrl);
  await t.cmd('Emulation.setFocusEmulationEnabled', { enabled: true }); // focus events fire as in a focused window
  await t.cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 800 });
  await t.cmd('Page.navigate', { url: root + '/openworld/' });
  const until = async (x, n = 120) => { for (let i = 0; i < n; i++) { if (await t.ev(x)) { return true; } await espera(100); } return false; };
  const hostel = async (name) => {
    await t.ev(`(()=>{const s=document.getElementById('building-sheet');if(s&&!s.hidden){const bk=s.querySelector('.bs-tool');if(bk&&!bk.hidden)bk.click();}else{document.getElementById('gp-town').click();}return 1})()`); await espera(500);
    await t.ev(`(()=>{const c=[...document.querySelectorAll('#building-sheet .bs-card')].find(x=>x.firstChild.textContent.startsWith(${JSON.stringify(name + ' · ')}));c&&c.click();return !!c})()`);
  };
  ok(await until("!!document.getElementById('gp-town')"), 'the OpenWorld did not load'); await espera(1200);
  await hostel('Hostel');
  const ready = await until(`!!${BOX}?.dataset.ready`, 60); await espera(800);
  const box = await t.ev(`(()=>{const b=${BOX},sh=document.getElementById('building-sheet'),r=b.getBoundingClientRect(),q=sh.getBoundingClientRect(),c=b.querySelector('canvas');
    return {room:b.dataset.room,lit:b.classList.contains('bs-room'),hidden:b.getAttribute('aria-hidden'),svg:!!b.querySelector('svg'),canvas:!!c,h:r.height,w:r.width,inside:r.left>=q.left-1&&r.right<=q.right+1,
      state:b.dataset.state,frames:b.__room&&b.__room.frames(),seals:b.__room&&b.__room.state.seals,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,
      cards:Object.fromEntries([...sh.querySelectorAll('.bs-card[data-option]')].map(c=>[c.dataset.option,c.dataset.seal]))}})()`);
  medidas.open = box;
  ok(ready && box.lit && box.canvas && box.svg && box.hidden === 'true', 'the Hostel does not open onto its lit room over the kept strip, as a picture: ' + JSON.stringify(box));
  ok(box.h >= 140 && box.inside && !box.overflow, 'the room is too small, cut by the sheet, or the page overflows: ' + JSON.stringify([box.h, box.inside, box.overflow]));
  const p1 = await t.ev(PRINT); medidas.print = p1;
  ok(p1 && p1.colours >= 12, 'the room is not painted: ' + JSON.stringify(p1));
  await espera(700); const f2 = await t.ev(`${BOX}.__room.frames()`);
  ok(box.state === 'live' && f2 > box.frames, 'the room does not move while the sheet is open: ' + JSON.stringify([box.state, box.frames, f2]));
  ok(box.seals && Object.keys(box.cards).length >= 2 && Object.entries(box.cards).every(([k, v]) => box.seals[k] === v) && Object.values(box.seals).every((v) => v === 'LIVE' || v === 'NO_DATA'),
    'the room’s seals are not the cards’ own: ' + JSON.stringify([box.seals, box.cards]));
  // The keyboard: focus the first option card, then Tab; every option card lights its own piece.
  await t.ev("(document.querySelector('#building-sheet .bs-card[data-option]').focus(),1)"); await espera(150);
  const walk = [];
  for (let i = 0; i < 6; i++) {
    walk.push(await t.ev(`(()=>{const a=document.activeElement;return [a&&a.dataset.option||null,${BOX}.dataset.lit||null]})()`));
    await t.cmd('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await t.cmd('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); await espera(120);
  }
  medidas.keyboard = walk;
  const lit = walk.filter((w) => w[0]);
  ok(lit.length >= 2 && lit.every((w) => w[0] === w[1]) && new Set(lit.map((w) => w[1])).size >= 2, 'Tab does not light each card’s own piece: ' + JSON.stringify(walk));
  // Day or night colours: the room repaints from the page's bands.
  await t.ev("(AtlasNight.theme('light'),1)"); await espera(600); const day = await t.ev(PRINT);
  await t.ev("(AtlasNight.theme('dark'),1)"); await espera(600); const night = await t.ev(PRINT);
  medidas.theme = [day, night];
  ok(day && night && day.hash !== night.hash && day.colours >= 12, 'Day or night colours do not repaint the room: ' + JSON.stringify([day, night]));
  // Reduced motion: one picture, no frame at all.
  await t.cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await espera(400);
  const s1 = await t.ev(`[${BOX}.dataset.state,${BOX}.__room.frames()]`), h1 = await t.ev(PRINT); await espera(600);
  const s2 = await t.ev(`[${BOX}.dataset.state,${BOX}.__room.frames()]`), h2 = await t.ev(PRINT);
  medidas.still = [s1, s2];
  ok(s1[0] === 'still' && s1[1] === s2[1] && h1 && h2 && h1.hash === h2.hash, 'reduced motion still moves the room: ' + JSON.stringify([s1, s2, h1, h2]));
  await t.cmd('Emulation.setEmulatedMedia', { features: [] }); await espera(500);
  // Close: the room rests while nobody sees it.
  await t.ev("(document.querySelector('#building-sheet .bs-bar button:last-child').click(),1)"); await espera(500);
  const c1 = await t.ev(`(()=>{const b=document.querySelector('.bs-room');return b?[b.dataset.state,b.__room.frames()]:null})()`); await espera(600);
  const c2 = await t.ev(`(()=>{const b=document.querySelector('.bs-room');return b?[b.dataset.state,b.__room.frames()]:null})()`);
  medidas.closed = [c1, c2];
  ok(c1 && c2 && c1[1] === c2[1], 'the room keeps drawing behind a closed sheet: ' + JSON.stringify([c1, c2]));
  // A building without a lit room keeps its strip.
  await hostel('Coliseum'); await espera(600);
  const col = await t.ev(`(()=>{const b=${BOX};return b?{room:b.dataset.room,lit:b.classList.contains('bs-room'),svg:!!b.querySelector('svg')}:null})()`);
  medidas.coliseum = col;
  ok(col && col.room === 'coliseum' && !col.lit && col.svg, 'the Coliseum lost its strip or took the Hostel’s light: ' + JSON.stringify(col));
  const exc = await t.ev('window.__roomErrors || []'); ok(!exc.length, 'page errors: ' + JSON.stringify(exc));
} catch (e) { fallos.push(String(e && e.message || e)); }
finally { if (t) { t.close(); } ch.close && ch.close(); s.close(); }
const receipt = fallos.length ? 'ROJO' : 'VERDE';
console.log(JSON.stringify({ piece: 'room_light', chrome: width + 'x' + height, sabotage, receipt, medidas, fallos }));
if (sabotage ? !fallos.length : fallos.length) { process.exit(1); }
