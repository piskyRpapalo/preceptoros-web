// LANTERNSEA-ARTE-R02 · the wave table mockup in a real Chrome, keyboard only. One happy case (Reef wave: read →
// chosen → studied, the challenge met) and one recoverable failure (Abyss wave: chosen → blocked → recover → chosen →
// studied), at 320×640, 360×740 and 1440×900. It checks the Tab order, a visible focus ring, the live result line,
// the caption, the cycle, no horizontal overflow and no animation, and writes the four states as screenshots.
// Run: CHROME_BINARY=/path/to/chrome node preview/lanternsea-r02/check.mjs  (no network; the page is a local file).
import fs from 'node:fs';
import { launchChrome } from '../../atlas/chrome_launch.mjs';
const page = new URL('./wave-table.html', import.meta.url).href, out = new URL('./', import.meta.url).pathname;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function attach(wsUrl) {
  const ws = new WebSocket(wsUrl), pend = new Map(); let id = 0;
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', () => j(new Error('CDP'))); });
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } });
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => { const r = await cmd('Runtime.evaluate', { expression: `JSON.stringify((${e}))`, returnByValue: true }); const v = r.result?.result?.value; return v === undefined ? null : JSON.parse(v); };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  return { cmd, ev, close: () => ws.close() };
}
const KEYS = { Tab: [9, ''], Enter: [13, '\r'], Space: [32, ' '], ArrowDown: [40, ''] };
const report = { page: 'preview/lanternsea-r02/wave-table.html', runs: [], fallos: [] };
const port = 23700 + process.pid % 200, ch = launchChrome(port);
let lista = null; for (let i = 0; i < 60 && !lista; i++) { await espera(250); try { lista = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch {} }
const t = await attach(lista.find((x) => x.type === 'page').webSocketDebuggerUrl);
async function key(k, shift) {
  const [code, text] = KEYS[k], mod = shift ? 8 : 0;
  await t.cmd('Input.dispatchKeyEvent', { type: 'keyDown', key: k === 'Space' ? ' ' : k, code: k === 'Space' ? 'Space' : k, windowsVirtualKeyCode: code, text: text || undefined, modifiers: mod });
  await t.cmd('Input.dispatchKeyEvent', { type: 'keyUp', key: k === 'Space' ? ' ' : k, code: k === 'Space' ? 'Space' : k, windowsVirtualKeyCode: code, modifiers: mod }); await espera(60);
}
const look = `(()=>{const a=document.activeElement,cs=a?getComputedStyle(a):null,lab=a&&a.closest('.wave');const ring=lab?getComputedStyle(lab).outlineStyle:cs.outlineStyle;
  return {view:document.body.dataset.view,focus:a?(a.id||(a.value?'wave:'+a.value:a.tagName)):null,ring:ring!=='none',result:document.getElementById('result').textContent,
  kind:document.getElementById('result').dataset.kind,cap:document.getElementById('cap').textContent,step:[...document.querySelectorAll('.cycle li')].findIndex(l=>l.getAttribute('aria-current')==='step'),
  overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,anims:document.getAnimations().length,recover:!document.getElementById('recover').hidden}})()`;
async function shot(name) {
  const r = await t.cmd('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }); fs.writeFileSync(out + name + '.png', Buffer.from(r.result.data, 'base64'));
  if (!/^state-/.test(name)) { return; } // the drawing alone, from the same frame: the art of that state
  const b = await t.ev(`(()=>{const r=document.getElementById('table').getBoundingClientRect();return {x:r.left+scrollX,y:r.top+scrollY,w:r.width,h:r.height}})()`);
  const c = await t.cmd('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: b.x, y: b.y, width: b.w, height: b.h, scale: 2 } });
  fs.writeFileSync(out + 'art-' + name.replace(/^state-/, '').replace(/-360$/, '') + '.png', Buffer.from(c.result.data, 'base64'));
}
for (const [w, h] of [[320, 640], [360, 740], [1440, 900]]) {
  const run = { size: w + 'x' + h, steps: [] }, ok = (c, why) => { if (!c) { report.fallos.push(run.size + ': ' + why); } };
  await t.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w < 800 });
  await t.cmd('Page.navigate', { url: page }); await espera(700);
  const s0 = await t.ev(look); run.steps.push(['read', s0]);
  ok(s0.view === 'read' && /NO_DATA/.test(s0.cap) && s0.step === 1, 'the table does not open still, with NO_DATA and Research as the step');
  if (w === 360) { await shot('state-1-read-360'); }
  // Happy case: Tab to the first wave, Space chooses it, Tab to Study, Enter.
  await key('Tab'); let s = await t.ev(look); ok(s.focus === 'wave:reef' && s.ring, 'Tab does not reach the first wave with a visible ring: ' + s.focus);
  await key('Space'); s = await t.ev(look); run.steps.push(['chosen', s]);
  ok(s.view === 'chosen' && /Reef wave chosen/.test(s.result), 'choosing the Reef wave is not said');
  if (w === 360) { await shot('state-2-chosen-360'); }
  await key('Tab'); s = await t.ev(look); ok(s.focus === 'study' && s.ring, 'Tab from the waves does not reach Study: ' + s.focus);
  await key('Enter'); s = await t.ev(look); run.steps.push(['studied', s]);
  ok(s.view === 'studied' && s.kind === 'met' && /Would meet the challenge: 9 rounds/.test(s.result) && s.step === 2, 'the happy study is not met, said and carried to Expedition');
  if (w === 360) { await shot('state-3-studied-360'); }
  // Recoverable failure: back to the waves (Shift+Tab), arrow down twice to the Abyss egg, Study, then Recover.
  await key('Tab', true); await key('ArrowDown'); await key('ArrowDown'); s = await t.ev(look);
  ok(s.focus === 'wave:abyss' && s.view === 'chosen', 'the arrows do not reach the Abyss wave: ' + s.focus);
  await key('Tab'); await key('Enter'); s = await t.ev(look); run.steps.push(['blocked', s]);
  ok(s.view === 'blocked' && s.kind === 'blocked' && /still an egg \(0:42 left in Gestation\)/.test(s.result) && s.recover && s.focus === 'recover' && s.ring,
    'the blocked study does not say why, show Recover and put the focus on it: ' + JSON.stringify(s));
  ok(s.step === 1, 'a blocked study does not keep Research as the step');
  if (w === 360) { await shot('state-4-blocked-360'); }
  await key('Enter'); s = await t.ev(look); run.steps.push(['recovered', s]);
  ok(s.view === 'chosen' && s.focus === 'wave:reef' && !s.recover, 'Recover does not bring the focus back to a hatched wave: ' + JSON.stringify(s));
  await key('Tab'); await key('Enter'); s = await t.ev(look); run.steps.push(['studied again', s]);
  ok(s.view === 'studied' && s.kind === 'met', 'the study after recovering is not met');
  ok(run.steps.every(([, x]) => !x.overflow), 'the page scrolls sideways');
  ok(run.steps.every(([, x]) => x.anims === 0), 'something animates');
  if (w !== 360) { await shot('studied-' + w); }
  report.runs.push({ size: run.size, path: run.steps.map(([n, x]) => n + ':' + x.view + (x.kind !== 'none' ? '/' + x.kind : '')).join(' → '), focusAfterBlock: run.steps[3][1].focus });
}
t.close(); ch.close && ch.close();
report.receipt = report.fallos.length ? 'ROJO' : 'VERDE';
console.log(JSON.stringify(report, null, 1));
process.exit(report.fallos.length ? 1 : 0);
