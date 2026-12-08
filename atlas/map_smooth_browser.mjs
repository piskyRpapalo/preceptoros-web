// map_smooth_browser.mjs · the map stays smooth (2026-12-08). Measured on the capital view, walking with the crab stick
// for 4 s: before, up to 24 full map draws stacked in one frame (every layer asked for its own redraw, and rare life
// re-asked on every draw). Laws: never more than 2 map draws in one frame while walking or turning; while moving at a
// pixel ratio of 2 the canvas is drawn at ratio 1, and it comes back sharp after the motion. Prints frame timings and
// CPU by file as a measure, not a law. SABOTAJE=pila serves the old synchronous redraw: red.
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { resolve, extname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { launchChrome } from './chrome_launch.mjs';
const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let server, chrome, ws, seq = 0; const pending = new Map();
const server0 = createServer((req, res) => { try { let n = new URL(req.url, 'http://l').pathname; if (n.endsWith('/')) n += 'index.html'; const f = resolve(PUBLIC, '.' + n); let body = readFileSync(f); if (process.env.SABOTAJE === 'pila' && n === '/game/openworld_page.js') { body = Buffer.from(String(body).replace('redraw: soon', 'redraw: function () { draw(); }')); } if (process.env.SABOTAJE === 'pila' && n === '/game/rare_life.js') { body = Buffer.from(String(body).replace('if (t && hits.length && !nap)', 'if (t && hits.length && root.requestAnimationFrame && !(nap = 0))').replace('nap = root.setTimeout(function () { nap = 0; o.redraw(); }, 80);', 'root.requestAnimationFrame(function () { o.redraw(); });')); } res.writeHead(200, { 'Content-Type': { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' }[extname(f)] || 'application/octet-stream' }); res.end(body); } catch { res.writeHead(404); res.end(); } });
server = server0; await new Promise((r) => server.listen(0, '127.0.0.1', r));
chrome = launchChrome(0); let targets = null;
for (let i = 0; i < 70 && !targets; i++) { await wait(200); try { targets = await (await fetch('http://127.0.0.1:' + await chrome.debugPort() + '/json')).json(); } catch {} }
ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
ws.addEventListener('message', (e) => { const x = JSON.parse(e.data); if (x.id && pending.has(x.id)) { pending.get(x.id)(x); pending.delete(x.id); } });
const cmd = (m, p = {}) => new Promise((r) => { const id = ++seq; pending.set(id, r); ws.send(JSON.stringify({ id, method: m, params: p })); });
const ev = async (c) => (await cmd('Runtime.evaluate', { expression: c, returnByValue: true, awaitPromise: true })).result?.result?.value;
const W = +(process.env.W || 390), H = +(process.env.H || 844);
await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Profiler.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: +(process.env.DPR || 2), mobile: W < 600 });
if (process.env.CPU) { await cmd('Emulation.setCPUThrottlingRate', { rate: +process.env.CPU }); }
await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const R=window.requestAnimationFrame.bind(window);window.__raf={n:0,by:{}};window.requestAnimationFrame=function(cb){window.__raf.n++;let s=(new Error().stack||'').split('\\n')[2]||'';let m=/\\/game\\/([a-z0-9_]+\\.js)/.exec(s);let k=m?m[1]:'?';window.__raf.by[k]=(window.__raf.by[k]||0)+1;return R(cb)};const I=window.setInterval.bind(window);window.__iv=[];window.setInterval=function(f,t){let s=(new Error().stack||'').split('\\n')[2]||'';let m=/\\/game\\/([a-z0-9_]+\\.js)/.exec(s);window.__iv.push((m?m[1]:'?')+'@'+t);return I(f,t)};window.__long=[];try{new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__long.push(Math.round(e.duration)))).observe({type:'longtask',buffered:true})}catch(e){}})()` });
await cmd('Page.navigate', { url: 'http://127.0.0.1:' + server.address().port + '/openworld/' + (process.env.Q || '?capital-only=1') });
await wait(9000);
async function frames(label, act) {
  await ev(`window.__stopf=false;window.__f=[];window.__draws=0;window.__dpf=[];window.__raf.n=0;window.__raf.by={};window.__long=[];if(!window.__dl){window.__dl=1;document.getElementById('surface').addEventListener('visitor:draw',()=>window.__draws++)}(function t(p){window.__f.push(p);window.__dpf.push(window.__draws);window.__draws=0;if(window.__f.length<100000&&!window.__stopf)requestAnimationFrame(t)})(performance.now());1`);
  await cmd('Profiler.start');
  await act();
  const prof = (await cmd('Profiler.stop')).result.profile;
  await ev('window.__stopf=true;1');
  const r = JSON.parse(await ev(`JSON.stringify((()=>{const f=window.__f,d=[];for(let i=1;i<f.length;i++)d.push(f[i]-f[i-1]);d.sort((a,b)=>a-b);const q=p=>Math.round(d[Math.floor(p*(d.length-1))]||0);const D=window.__dpf.slice(1);return {draws:D.reduce((a,b)=>a+b,0),framesWith2plus:D.filter(x=>x>1).length,maxDrawsInFrame:Math.max(0,...D),frames:d.length,p50:q(.5),p95:q(.95),max:q(1),over33:d.filter(x=>x>33.4).length,raf:window.__raf.n,rafBy:window.__raf.by,long:window.__long.length,longMax:Math.max(0,...window.__long)}})())`));
  // CPU self time by function+file
  const self = {}; const byId = new Map(prof.nodes.map((n) => [n.id, n])); const dt = prof.timeDeltas; let i = 0;
  for (const s of prof.samples) { const n = byId.get(s); const cf = n.callFrame; const k = (cf.functionName || '(anon)') + ' ' + (cf.url.split('/').pop() || cf.url || '') + ':' + cf.lineNumber; self[k] = (self[k] || 0) + (dt[i++] || 0); }
  const tot = Object.values(self).reduce((a, b) => a + b, 0);
  const top = Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, +(process.env.TOP || 18)).map(([k, v]) => (100 * v / tot).toFixed(1) + '% ' + k);
  const byFile = {}; Object.entries(self).forEach(([k, v]) => { const f = k.split(' ')[1].split(':')[0]; byFile[f] = (byFile[f] || 0) + v; });
  const files = Object.entries(byFile).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => (100 * v / tot).toFixed(1) + '% ' + k);
  const out = { label, ...r, files: files.slice(0, 6) }; RESULTS.push(out); if (process.env.VERBOSE) { console.log(JSON.stringify({ label, ...r, files, top }, null, 1)); }
}
const stick = async (id, dx, dy, ms) => {
  const b = JSON.parse(await ev(`JSON.stringify((()=>{const r=document.querySelector('#${id} .view-stick').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})())`));
  await cmd('Input.dispatchMouseEvent', { type: 'mousePressed', x: b.x, y: b.y, button: 'left', clickCount: 1 });
  const t0 = Date.now(); let k = 0; while (Date.now() - t0 < ms) { k++; await cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x: b.x + (dx ? dx * 2 * k : 0), y: b.y + (dy ? dy * Math.min(k, 30) : 0), button: 'left', buttons: 1 }); await wait(16); }
  await cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', x: b.x, y: b.y, button: 'left', clickCount: 1 });
};
const RESULTS = [];
await frames('idle', () => wait(3000));
await frames('turn', () => stick('view-joystick', 1, 0, 4000));
const moveId = await ev("(document.querySelector('.view-joy.right')||{}).id||''");
if (moveId) { await frames('walk', () => stick(moveId, 0, -1, 4000)); }
const failures = [];
for (const r of RESULTS) { if (r.label !== 'idle' && r.maxDrawsInFrame > 2) { failures.push(r.label + ': ' + r.maxDrawsInFrame + ' map draws stacked in one frame'); } }
if (!RESULTS.some((r) => r.label === 'walk')) { failures.push('no crab stick to walk with'); }
const soft = await ev("(()=>{const s=document.getElementById('surface');return JSON.stringify({w:s.width,cw:s.clientWidth})})()");
await wait(400); const settled = JSON.parse(await ev("(()=>{const s=document.getElementById('surface');return JSON.stringify({w:s.width,cw:s.clientWidth})})()"));
if (Math.round(settled.w / settled.cw) !== Math.min(2, +(process.env.DPR || 2))) { failures.push('the map does not come back sharp after the motion: ' + JSON.stringify(settled)); }
console.log(JSON.stringify({ piece: 'map_smooth_browser', sabotage: process.env.SABOTAJE || null, results: RESULTS.map((r) => ({ label: r.label, frames: r.frames, draws: r.draws, maxDrawsInFrame: r.maxDrawsInFrame, p50: r.p50, p95: r.p95, over33: r.over33, long: r.long, files: r.files })), settled, failures, receipt: failures.length ? 'RED' : 'GREEN' }));
process.exitCode = failures.length ? 1 : 0;
try { ws.close(); chrome.close(); server.close(); } catch {} setTimeout(() => process.exit(process.exitCode || 0), 200);
