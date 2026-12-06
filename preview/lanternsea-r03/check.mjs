// LANTERNSEA-ARTE-R03 · the Hostel room mockup in a real Chrome, keyboard only, at 320×640, 360×740 and 1440×900.
// It checks that:
//   - the room paints, and the caption names it;
//   - Tab lights each option's piece with a visible focus ring;
//   - Enter pins one option, says it in the status and throws a ring;
//   - the arrows change the time of day, and the bunk lamps switch with it;
//   - still mode stops every frame (the canvas is the same 600 ms later, no requestAnimationFrame);
//   - nothing overflows sideways.
// At 1440 it also reads the frame time under a 4× CPU slowdown.
// It saves the art of each state as screenshots.
// Run: CHROME_BINARY=/path/to/chrome node preview/lanternsea-r03/check.mjs  (no network; the page is a local file).
import fs from 'node:fs';
import crypto from 'node:crypto';
import { launchChrome } from '../../atlas/chrome_launch.mjs';
const page = new URL('./hostel-room.html', import.meta.url).href, out = new URL('./', import.meta.url).pathname;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function attach(wsUrl) {
  const ws = new WebSocket(wsUrl), pend = new Map(); let id = 0;
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', () => j(new Error('CDP'))); });
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } });
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => { const r = await cmd('Runtime.evaluate', { expression: `Promise.resolve((${e})).then(JSON.stringify)`, returnByValue: true, awaitPromise: true }); const v = r.result?.result?.value; return v === undefined ? null : JSON.parse(v); };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  return { cmd, ev, close: () => ws.close() };
}
const KEYS = { Tab: [9, ''], Enter: [13, '\r'], Space: [32, ' '], ArrowDown: [40, ''] };
const report = { page: 'preview/lanternsea-r03/hostel-room.html', runs: [], fallos: [] };
const port = 23900 + process.pid % 200, ch = launchChrome(port);
let lista = null; for (let i = 0; i < 60 && !lista; i++) { await espera(250); try { lista = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch {} }
const t = await attach(lista.find((x) => x.type === 'page').webSocketDebuggerUrl);
async function key(k) {
  const [code, text] = KEYS[k], name = k === 'Space' ? ' ' : k, c = k === 'Space' ? 'Space' : k;
  await t.cmd('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code: c, windowsVirtualKeyCode: code, text: text || undefined });
  await t.cmd('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code: c, windowsVirtualKeyCode: code }); await espera(80);
}
const look = `(()=>{const a=document.activeElement,cs=a?getComputedStyle(a):null,pk=a&&a.closest('.pick');const ring=pk?getComputedStyle(pk).outlineStyle:cs.outlineStyle;
  const H=window.HostelRoom;return {focus:a?(a.id||(a.name?a.name+':'+a.value:a.tagName)):null,ring:ring!=='none',lit:H.state.lit,pinned:H.state.pinned,time:H.state.time,still:H.state.still,
  pressed:[...document.querySelectorAll('#opts button')].map(b=>b.getAttribute('aria-pressed')),cap:document.getElementById('cap').textContent,status:document.getElementById('status').textContent,
  motes:H.motes(),rings:H.rings(),meter:document.getElementById('meter').textContent,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,
  small:[...document.querySelectorAll('button,.pick')].filter(e=>{const r=e.getBoundingClientRect();return r.height<44||r.width<44}).length}})()`;
const pixels = `(()=>{const c=document.getElementById('room');return c.toDataURL('image/png')})()`;
const hash = async () => crypto.createHash('sha1').update(await t.ev(pixels)).digest('hex').slice(0, 12);
async function art(name) {
  const b = await t.ev(`(()=>{const r=document.getElementById('room-fig').getBoundingClientRect();return {x:r.left+scrollX,y:r.top+scrollY,w:r.width,h:r.height}})()`);
  const c = await t.cmd('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: b.x, y: b.y, width: b.w, height: b.h, scale: 1 } });
  fs.writeFileSync(out + name + '.png', Buffer.from(c.result.data, 'base64'));
}
async function full(name) { const r = await t.cmd('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }); fs.writeFileSync(out + name + '.png', Buffer.from(r.result.data, 'base64')); }
for (const [w, h] of [[320, 640], [360, 740], [1440, 900]]) {
  const run = { size: w + 'x' + h, steps: [] }, ok = (c, why) => { if (!c) { report.fallos.push(run.size + ': ' + why); } };
  await t.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w < 800 });
  await t.cmd('Page.navigate', { url: page }); await espera(1400);
  let s = await t.ev(look); run.steps.push(['open', s]);
  ok(/^The Hostel room at /.test(s.cap) && s.lit === -1 && !s.overflow && s.small === 0, 'the room does not open unlit, captioned, inside the width, with 44 px targets');
  ok(s.motes > 0, 'no motes after a second and a half');
  const h1 = await hash(); await espera(300); ok(h1 !== await hash(), 'the live room does not move');
  // 1 → 4 by Tab: each lights its own piece and says so in the caption
  for (let i = 0; i < 4; i++) {
    await key('Tab'); s = await t.ev(look);
    ok(s.focus === 'opt-' + ['play-without-account', 'what-you-need', 'welcome-again', 'fog'][i] && s.ring && s.lit === i && new RegExp('Lit now: ' + (i + 1)).test(s.cap), 'Tab ' + (i + 1) + ' does not light its piece: ' + s.focus + ' lit ' + s.lit);
  }
  // Enter on 4 pins the porthole, says where it leads, and throws a ring from it
  await key('Enter'); s = await t.ev(look); run.steps.push(['pinned-4', s]);
  ok(s.pinned === 3 && s.pressed[3] === 'true' && /fog_of_war\.js \(mission I4\)/.test(s.status) && s.rings === 1, 'Enter does not pin the porthole with its piece and a ring');
  if (w === 1440) { await espera(500); await art('live-ring-1440'); }
  // into the time of day: Live → Day → Dusk → Night with the arrows; the bunk lamps follow
  await key('Tab'); s = await t.ev(look); ok(s.focus === 'time:live' && s.ring, 'Tab from the options does not reach the time of day: ' + s.focus);
  await key('ArrowDown'); s = await t.ev(look); ok(s.time === 'day' && /at day\./.test(s.cap) && /lamps shuttered/.test(s.cap), 'Day is not said, with shuttered lamps');
  await key('ArrowDown'); await key('ArrowDown'); s = await t.ev(look); run.steps.push(['night', s]);
  ok(s.time === 'night' && /at night\./.test(s.cap) && /lamps lit/.test(s.cap), 'Night is not said, with lit lamps');
  ok(s.lit === 3 && s.pinned === 3, 'leaving the options does not keep the pinned piece lit');
  // the Look toggles, then Still: Tab 5 checkboxes, then the still box; Space turns it on
  for (let i = 0; i < 6; i++) { await key('Tab'); }
  s = await t.ev(look); ok(s.focus === 'still' && s.ring, 'the still box is not after the five Look toggles: ' + s.focus);
  await key('Space'); await espera(150); s = await t.ev(look); run.steps.push(['still', s]);
  const a = await hash(); await espera(600); const b = await hash();
  const calls = await t.ev(`(()=>{let n=0;const o=requestAnimationFrame;window.requestAnimationFrame=f=>{n++;return o(f)};return new Promise(r=>setTimeout(()=>r(n),400))})()`);
  ok(s.still && a === b && /^Still/.test(s.meter), 'still mode still moves');
  ok(calls === 0, 'still mode still asks for animation frames: ' + calls);
  ok(!s.overflow, 'the page overflows sideways at the end');
  if (w === 360) {
    // the four lit pieces and three times of day, as still art (the page's own still mode, so the pictures are exact)
    for (const tm of ['day', 'dusk', 'night']) {
      await t.ev(`(()=>{const r=document.querySelector('input[name=time][value=${tm}]');r.click();return 1})()`); await espera(120);
      for (const i of [0, 1, 2, 3]) {
        if (tm !== 'dusk' && i > 0) { break; }
        await t.ev(`(()=>{document.getElementById('opt-${['play-without-account', 'what-you-need', 'welcome-again', 'fog'][i]}').focus();return 1})()`); await espera(120);
        await art(`room-${tm}-${i + 1}`);
      }
    }
    await full('page-360');
  }
  if (w === 320) { await full('page-320'); }
  if (w === 1440) {
    await full('page-1440');
    // frame time: live mode, everything on, with the CPU four times slower
    await t.ev(`(()=>{const s=document.getElementById('still');s.click();document.querySelector('input[name=time][value=dusk]').click();return 1})()`);
    await espera(2500); const u0 = await t.ev('window.HostelRoom.frames()'); await espera(3000); const fps1 = ((await t.ev('window.HostelRoom.frames()')) - u0) / 3;
    run.steps.push(['unthrottled-before', { meter: (await t.ev(look)).meter, fps: fps1 }]);
    await t.cmd('Emulation.setCPUThrottlingRate', { rate: 4 }); await espera(7000); // the governor takes one step a second
    const f0 = await t.ev('window.HostelRoom.frames()'); await espera(3000); const fps = ((await t.ev('window.HostelRoom.frames()')) - f0) / 3;
    s = await t.ev(look); run.steps.push(['throttle-4x', { meter: s.meter, fps }]);
    ok(fps >= 24, 'fewer than 24 frames a second delivered under 4× slowdown: ' + fps.toFixed(1));
    await t.cmd('Emulation.setCPUThrottlingRate', { rate: 1 }); await espera(2200);
    run.steps.push(['unthrottled', { meter: (await t.ev(look)).meter }]);
    
  }
  report.runs.push(run);
}
report.receipt = report.fallos.length ? 'ROJO' : 'VERDE';
fs.writeFileSync(out + 'check-report.json', JSON.stringify(report, null, 1));
console.log(report.receipt, report.fallos);
t.close(); ch.kill?.(); process.exit(report.fallos.length ? 1 : 0);
