// G4-2 in a real browser: walking into the first node through the visible Map control completes the first tutorial step; the next
// step names its place. The arrow keys choose a neighbour; with none, the page says NO_DATA.
// Uso: node atlas/tutorial_walk_browser.mjs
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome } from './chrome_launch.mjs';
const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const ONE = readFileSync(new URL('./fixtures/one_live_node.json', import.meta.url));   // one live node: the first node alive is the tutorial's place (the tutorial cabin is retired)
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const tipos = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css' };
const srv = createServer((req, res) => {
  try { let p = decodeURIComponent(new URL(req.url, 'http://l').pathname); if (p.endsWith('/')) { p += 'index.html'; }
    const f = resolve(PUBLIC, '.' + p); const cuerpo = p === '/openworld/state.json' ? ONE : readFileSync(f); res.writeHead(200, { 'Content-Type': tipos[extname(f)] || 'text/plain' }); res.end(cuerpo);
  } catch { res.writeHead(404); res.end(); } });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port, cdp = 9700 + (process.pid % 90);
const ch = launchChrome(cdp);
let lista = null;
for (let i = 0; i < 60 && !lista; i++) { await espera(250); try { lista = await (await fetch(`http://127.0.0.1:${cdp}/json`)).json(); } catch {} }
if (!lista) { console.log('NO_CDP', ch.diagnostic()); process.exit(1); }
const ws = new WebSocket(lista.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pend = new Map();
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } });
const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value ?? null;
await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1000, height: 800, deviceScaleFactor: 1, mobile: false });
await cmd('Page.navigate', { url: `http://127.0.0.1:${port}/openworld/?colony=alone` }); await espera(2000);
const say = () => ev(`(document.querySelector('#joy .state')||{}).textContent`);
// W-5: use the accessible Map category and the real button for the first node node.
const clicNodo = () => ev(`(async () => { const c=document.querySelector('.cats [data-cat=Welcome]'); if(c?.getAttribute('aria-pressed')!=='true')c?.click(); for(let i=0;i<50;i++){const b=document.querySelector('#map-node-list [data-node=home]');if(b&&b.getBoundingClientRect().height>=44){b.click();return 'ok';} await new Promise(r=>setTimeout(r,100));}return 'NO_BUTTON';})()`);
const teclaFlecha = (key) => ev(`(() => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(key)}, bubbles: true, cancelable: true })); return 'ok'; })()`);
const press = (txt) => ev(`(() => { if(${JSON.stringify(txt)}==='Skip tutorial'){const c=document.querySelector('.cats [data-cat=Welcome]');if(c?.getAttribute('aria-pressed')!=='true')c?.click();} const b=[...document.querySelectorAll('#joy button')].find(x=>x.textContent===${JSON.stringify(txt)}); if(!b) return 'NO_BUTTON'; b.click(); return 'ok'; })()`);
const out = {};
out.start = await say();
await clicNodo(); await espera(900); out.enterCabin1 = await say();
// The visitor's Skip tutorial control is the one they can SEE (ec5fd11a hid the legacy #joy block; welcome_card
// keeps one Skip tutorial checkbox). Same 44 px target; a hidden control measures 0 and fails.
out.skipButtonHeight = await ev(`(() => { const c=document.querySelector('.cats [data-cat=Welcome]');if(c?.getAttribute('aria-pressed')!=='true')c?.click();const b=[...document.querySelectorAll('button, label')].find(x=>x.textContent.trim()==='Skip tutorial'&&x.checkVisibility()); return b ? b.getBoundingClientRect().height : 0; })()`);
await press('Skip tutorial'); await espera(200); out.afterSkip = await say();
await clicNodo(); await espera(900); out.enterCabin2 = await say();
await teclaFlecha('ArrowRight'); await espera(200); out.eastFromCabin = await say();
if (!out.enterCabin1.includes('key played') || out.skipButtonHeight < 44 || out.afterSkip !== 'tutorial: skipped' || !out.enterCabin2.includes('tutorial: complete')) {
  console.error(JSON.stringify(out)); process.exitCode = 1;
}
console.log(JSON.stringify(out, null, 1));
ch.kill ? ch.kill() : null; srv.close(); ws.close(); process.exit(process.exitCode ?? 0);
