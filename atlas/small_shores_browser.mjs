// small_shores_browser.mjs · the first visit fits a short phone (2026-12-11). Measured before: at 320x568, after Play,
// the welcome panel held "Sign HITL, and take a piece" below the panel's fold and "Look around" outside the screen, and
// the top bar cut "Tide" and "Settings" at the edges. Laws, at 320x568, 360x640 and 1440x900: after Play both welcome
// buttons are inside the screen and inside the panel, the topmost element at their centre is the button itself, the lore
// still comes first in reading order, the title and the first lines of lore are in view above the buttons when the
// welcome opens, no lore peeks under them, and it can be read to its end; the page never scrolls sideways; the top bar never
// scrolls, every word sits inside it, each button keeps 44 px by 44 px and its label fits its width.
// SABOTAJE=suelta serves the old CSS (no sticky actions, no narrow bar): red.
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { resolve, extname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { launchChrome } from './chrome_launch.mjs';
const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SAB = process.env.SABOTAJE === 'suelta';
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const server = createServer((req, res) => {
  try {
    let n = new URL(req.url, 'http://l').pathname; if (n.endsWith('/')) n += 'index.html';
    const f = resolve(PUBLIC, '.' + n); let body = readFileSync(f);
    if (SAB && n === '/game/panel_sheet.css') body = Buffer.from(String(body).replace('.acts{position:sticky;bottom:-16px;', '.acts{position:static;bottom:auto;'));
    if (SAB && n === '/game/welcome_card.js') body = Buffer.from(String(body).replace('if (l.top + 44 > a.top)', 'if (false)'));
    if (SAB && n === '/game/ow_bar.css') body = Buffer.from(String(body).replace(/@media \(max-width:340px\)\{[^\n]*\n/, ''));
    res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const chrome = launchChrome(0); let targets = null;
for (let i = 0; i < 70 && !targets; i++) { await wait(200); try { targets = await (await fetch('http://127.0.0.1:' + await chrome.debugPort() + '/json')).json(); } catch {} }
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
let seq = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const x = JSON.parse(e.data); if (x.id && pending.has(x.id)) { pending.get(x.id)(x); pending.delete(x.id); } });
const cmd = (m, p = {}) => new Promise((r) => { const id = ++seq; pending.set(id, r); ws.send(JSON.stringify({ id, method: m, params: p })); });
const ev = async (c) => (await cmd('Runtime.evaluate', { expression: c, returnByValue: true, awaitPromise: true })).result?.result?.value;
await cmd('Page.enable'); await cmd('Runtime.enable');
const fails = [];
const SIZES = (process.env.SIZES || '320x568,360x640,1440x900').split(',').map((s) => s.split('x').map(Number));
for (const [W, H] of SIZES) {
  await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 600 });
  await cmd('Page.navigate', { url: 'http://127.0.0.1:' + server.address().port + '/openworld/' + (process.env.Q || '?capital-only=1') });
  let ready = false;
  for (let i = 0; i < 60 && !ready; i++) { await wait(250); ready = await ev("!!(document.getElementById('gp-play')&&document.getElementById('gp-play').offsetParent&&document.querySelector('#map-communication.tb #gp-letters'))"); }
  if (!ready) { fails.push(`${W}x${H}: Play or the top bar never appeared`); continue; }
  await wait(600);
  const bar = JSON.parse(await ev(`JSON.stringify((()=>{const bar=document.querySelector('#map-communication.tb'),bb=bar.getBoundingClientRect(),cv=document.createElement('canvas').getContext('2d');
    const kids=[...bar.querySelectorAll(':scope>button,:scope>.bh-tut>button')].filter(k=>k.offsetParent&&!k.classList.contains('tb-line')).map(k=>{const b=k.getBoundingClientRect(),a=getComputedStyle(k,'::after');
      cv.font=a.fontWeight+' '+a.fontSize+' '+a.fontFamily;const txt=(a.content||'').replace(/^"|"$/g,'').replace(/\\\\a/g,'\\n').replace(/\\\\(.)/g,'$1');const lines=txt.split('\\n').map(s=>s.trim()).filter(Boolean);
      const ls=parseFloat(a.letterSpacing)||0;const tw=Math.max(0,...lines.map(s=>cv.measureText(s).width+ls*Math.max(0,s.length-1)));
      return {id:k.id||k.className,l:b.left,r:b.right,w:b.width,h:b.height,label:lines.join(' / '),tw:Math.round(tw*10)/10,room:k.clientWidth}});
    return {l:bb.left,r:bb.right,sw:bar.scrollWidth,cw:bar.clientWidth,kids}})())`));
  if (bar.sw > bar.cw + 0.5) fails.push(`${W}x${H}: the top bar scrolls (${bar.sw} > ${bar.cw})`);
  for (const k of bar.kids) {
    if (k.l < Math.max(0, bar.l) - 0.5 || k.r > Math.min(W, bar.r) + 0.5) fails.push(`${W}x${H}: ${k.label || k.id} sits outside the bar (${Math.round(k.l)}..${Math.round(k.r)} of ${Math.round(bar.l)}..${Math.round(bar.r)})`);
    if (k.w < 43.5 || k.h < 43.5) fails.push(`${W}x${H}: ${k.label || k.id} is ${k.w.toFixed(1)}x${k.h.toFixed(1)} px, under 44`);
    if (k.label && k.tw > k.room + 0.5) fails.push(`${W}x${H}: the label "${k.label}" is ${k.tw} px in ${k.room} px`);
  }
  await ev("document.getElementById('gp-play').click();1");
  let shown = false;
  for (let i = 0; i < 20 && !shown; i++) { await wait(150); shown = await ev("!!(document.getElementById('sheet-welcome')&&!document.getElementById('sheet-welcome').hidden&&document.getElementById('welcome-play').offsetParent)"); }
  if (!shown) { fails.push(`${W}x${H}: the welcome did not open after Play`); continue; }
  await wait(500);
  const w = JSON.parse(await ev(`JSON.stringify((()=>{const v=document.getElementById('voices'),vb=v.getBoundingClientRect();
    const one=id=>{const e=document.getElementById(id),b=e.getBoundingClientRect(),x=(b.left+b.right)/2,y=(b.top+b.bottom)/2,top=document.elementFromPoint(x,y);
      return {id,t:Math.round(b.top),b:Math.round(b.bottom),l:Math.round(b.left),r:Math.round(b.right),screen:b.top>=0&&b.left>=0&&b.bottom<=innerHeight&&b.right<=innerWidth,panel:b.top>=vb.top-0.5&&b.bottom<=vb.bottom+0.5,hit:!!top&&(top===e||e.contains(top)),on:top?(top.id||top.tagName)+'.'+String(top.className).slice(0,30):'none'}};
    const lore=document.getElementById('welcome-lore'),play=document.getElementById('welcome-play');
    const first=!!(lore.compareDocumentPosition(play)&Node.DOCUMENT_POSITION_FOLLOWING);
    const lb=lore.getBoundingClientRect(),ab=document.querySelector('#voices .welcome .acts').getBoundingClientRect(),hb=document.querySelector('#sheet-welcome h3').getBoundingClientRect();
    const foot=document.elementFromPoint((vb.left+vb.right)/2,vb.bottom-4);
    const at=(x,y,e)=>{const t=document.elementFromPoint(x,y);return !!t&&(t===e||e.contains(t))};const hh=document.querySelector('#sheet-welcome h3');
    const out={read:{head:at(hb.left+12,(hb.top+hb.bottom)/2,hh),lore:at(lb.left+12,lb.top+10,lore)&&lb.top+44<=ab.top+0.5,loreTop:Math.round(lb.top),actsTop:Math.round(ab.top)},peek:!!foot&&lore.contains(foot),play:one('welcome-play'),look:one('welcome-look'),first,desc:document.getElementById('sheet-welcome').getAttribute('aria-describedby'),side:document.documentElement.scrollWidth>innerWidth};
    v.scrollTop=v.scrollHeight;return out})())`));
  await wait(200);
  const end = JSON.parse(await ev(`JSON.stringify((()=>{const l=document.getElementById('welcome-lore').getBoundingClientRect(),a=document.querySelector('#voices .welcome .acts').getBoundingClientRect();return {loreBottom:Math.round(l.bottom),actsTop:Math.round(a.top)}})())`));
  for (const b of [w.play, w.look]) {
    if (!b.screen) fails.push(`${W}x${H}: #${b.id} is outside the screen (${b.t}..${b.b} of ${H})`);
    if (!b.panel) fails.push(`${W}x${H}: #${b.id} is outside the panel (${b.t}..${b.b})`);
    if (!b.hit) fails.push(`${W}x${H}: #${b.id} is covered at its centre by ${b.on}`);
  }
  if (!w.read.head || !w.read.lore) fails.push(`${W}x${H}: on opening, the title and two lines of lore are not in view above the buttons (lore ${w.read.loreTop}, buttons ${w.read.actsTop})`);
  if (w.peek) fails.push(`${W}x${H}: lore shows under the buttons at the panel's foot`);
  if (!w.first) fails.push(`${W}x${H}: the lore no longer comes before Sign`);
  if (w.desc !== 'welcome-lore') fails.push(`${W}x${H}: the welcome is no longer described by its lore`);
  if (w.side) fails.push(`${W}x${H}: the page scrolls sideways`);
  if (end.loreBottom > end.actsTop + 0.5) fails.push(`${W}x${H}: at the panel's end the lore runs under the buttons (${end.loreBottom} > ${end.actsTop})`);
  console.log(`${W}x${H}`, JSON.stringify({ sign: [w.play.t, w.play.b], look: [w.look.t, w.look.b], bar: bar.kids.map((k) => `${k.label}:${Math.round(k.w)}/${k.tw}`).join(' '), end }));
}
ws.close(); chrome.close(); server.close();
if (fails.length) { console.error((SAB ? 'SABOTAJE suelta ' : '') + 'small_shores_browser: RED\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('small_shores_browser: green' + (SAB ? ' (the sabotage did not bite)' : ''));
setTimeout(() => process.exit(0), 100);
