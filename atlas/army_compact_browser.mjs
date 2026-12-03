// Compact Army v2 in a real browser (owner 2026-12-03: «the normal Army experience should fit within one visible panel
// on mobile… Measure actual content height against available height at 360×740, 390×844 and 1440×900»). For each size
// and each of the three groups (Summon · Fights · Waves, army_master.js): the panel's content height is at most its
// visible height (no scroll), every visible button or summary is at least 44 px, the bar says which group is shown
// (aria-pressed), the purse is on every group, the odds are whole and in sight on Summon, and each control the panel
// had before is still reachable on one of the three. Measured on a fresh visit (no waves yet).
// Sabotage: SABOTAJE=sin-grupos (the bar's choice is dropped, every group shows at once) ⇒ red.
// Uso: node atlas/army_compact_browser.mjs
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome } from './chrome_launch.mjs';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url)), SAB = process.env.SABOTAJE || null;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
function sirve(raiz) {
  const tipos = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
  const s = createServer((req, res) => {
    try {
      let ruta = decodeURIComponent(new URL(req.url, 'http://local').pathname); if (ruta.endsWith('/')) { ruta += 'index.html'; }
      const f = resolve(raiz, '.' + ruta); if (!f.startsWith(resolve(raiz)) || ruta === '/sw.js') { res.writeHead(404); res.end(); return; }
      const cuerpo = readFileSync(f); res.writeHead(200, { 'Content-Type': tipos[extname(f)] || 'text/plain', 'Cache-Control': 'no-store' }); res.end(cuerpo);
    } catch { res.writeHead(404); res.end(); }
  });
  return new Promise((r) => s.listen(0, '127.0.0.1', () => r(s)));
}
const fallos = [], medidas = {};
const ok = (cond, que) => { if (!cond) { fallos.push(que); } };
let ws = null, ch = null, srv = null, id = 0;
const pend = new Map();
const SIZES = [[360, 740], [390, 844], [1440, 900]], GROUPS = ['summon', 'fights', 'waves'];
// Every control the Army panel offered before v2: each must be visible on at least one group.
const CONTROLS = ['#visitor-summon-tc1', '#visitor-summon-tc2', '#visitor-summon-tc3', '#visitor-summon-tc4', '#house-guardian', '#house-coliseum', '#visitor-beacon', '#visitor-end', '#visitor-play details.tech > summary', '#visitor-play details.am-fights > summary'];

// Report layout evidence only on overflow; keep the pass/fail criteria unchanged.
function overflowLayout() {
  const panel = document.getElementById('voices');
  const box = (el) => {
    const rect = el.getBoundingClientRect(), css = getComputedStyle(el);
    return {
      tag: el.tagName, id: el.id, classes: el.className,
      box: [rect.x, rect.y, rect.width, rect.height].map(Math.round),
      display: css.display, font: css.font, grid: css.gridTemplateColumns,
      scrollHeight: el.scrollHeight,
    };
  };
  const visible = (el) => !!(el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  return {
    viewport: { innerWidth, innerHeight, devicePixelRatio, visualWidth: visualViewport?.width, visualHeight: visualViewport?.height, short: matchMedia('(max-height: 760px)').matches },
    fonts: { status: document.fonts.status, faces: [...document.fonts].map(({family, status}) => ({family, status})) },
    panel: box(panel),
    layout: [...panel.querySelectorAll(':scope > *, #visitor-play, #visitor-play > *, #visitor-play .deck > *, #visitor-play .odds-all, #visitor-play .purse')].filter(visible).map(box),
  };
}

async function main() {
  srv = await sirve(PUBLIC);
  const port = srv.address().port;
  ch = launchChrome(0);
  const cdpPort = await ch.debugPort();
  let lista = null;
  for (let i = 0; i < 60 && !lista && !ch.failure(); i++) { await espera(250); try { lista = await (await fetch(`http://127.0.0.1:${cdpPort}/json`)).json(); } catch {} }
  if (!lista) { throw new Error(ch.diagnostic()); }
  ws = new WebSocket(lista.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', () => j(new Error('WebSocket CDP'))); });
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
    if (d.method === 'Runtime.exceptionThrown') { const x = d.params.exceptionDetails; const que = 'exception: ' + String(x.exception?.description || x.text).split('\n')[0].slice(0, 100); if (!fallos.includes(que)) { fallos.push(que); } }
  });
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => (await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value ?? null;
  const hasta = async (e, ms) => { for (let t = 0; t < ms; t += 250) { if (await ev(e)) { return true; } await espera(250); } return false; };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  const seen = {};
  for (const [W, H] of SIZES) {
    await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: W < 900 });
    await cmd('Page.navigate', { url: `http://127.0.0.1:${port}/openworld/?colony=alone` });
    ok(await hasta('!!window.AtlasArmyMaster && !!document.getElementById("am-tabs")', 15000), W + '×' + H + ': the Army bar did not mount');
    ok(await hasta('!!document.getElementById("visitor-start")', 10000), 'visitor controls available');
    await ev('document.getElementById("visitor-start").click()'); await espera(300);
    await ev('(document.getElementById("welcome-play") && document.getElementById("welcome-play").offsetParent && document.getElementById("welcome-play").click(), 1)');
    ok(await hasta('!!document.getElementById("visitor-beacon")', 10000), 'visit started');
    await ev(`(()=>{const v=document.getElementById('voices');if(v.hidden||v.dataset.activeCategory!=='Army'){document.querySelector('.cats [data-cat=Army]').click()}return 1})()`);
    ok(await hasta(`(()=>{const v=document.getElementById('voices');return !v.hidden&&v.dataset.activeCategory==='Army'})()`, 5000), W + '×' + H + ': Army did not open');
    await espera(500);
    for (const g of GROUPS) {
      const m = await ev(`(async()=>{const b=document.querySelector('#am-tabs [data-tab=${g}]');b.click();${SAB === 'sin-grupos' ? "delete document.getElementById('voices').dataset.amTab;" : ''}
        await new Promise(r=>setTimeout(r,300));const V=document.getElementById('voices'),vis=(e)=>!!(e&&e.offsetParent&&e.getClientRects().length);
        const small=[...V.querySelectorAll('button,summary')].filter(vis).filter(e=>e.getBoundingClientRect().height<43.5).map(e=>e.id||e.textContent.trim().slice(0,24));
        const odds=[...V.querySelectorAll('#visitor-play .call .odds-all .odds')];
        const shown=${JSON.stringify(CONTROLS)}.filter(s=>vis(document.querySelector(s)));
        return {content:V.scrollHeight,visible:V.clientHeight,small,pressed:[...document.querySelectorAll('#am-tabs [aria-pressed=true]')].map(x=>x.dataset.tab),
          purse:vis(V.querySelector('#visitor-play .purse')),odds:odds.filter(vis).length,shown};})()`);
      const k = W + 'x' + H + ':' + g; medidas[k] = { content: m.content, visible: m.visible, odds: m.odds };
      ok(m.content <= m.visible + 1, k + ' scrolls: content ' + m.content + ' px in ' + m.visible + ' px');
      if (m.content > m.visible + 1) {
        try {
          const layout = await ev('(' + overflowLayout.toString() + ')()');
          console.log(JSON.stringify({ piece: 'army_compact_overflow_layout', case: k, layout }));
        } catch { console.warn('Army overflow layout unavailable for ' + k); }
      }
      ok(!m.small.length, k + ': controls under 44 px ' + JSON.stringify(m.small));
      ok(m.pressed.length === 1 && m.pressed[0] === g, k + ': the bar does not say the shown group ' + JSON.stringify(m.pressed));
      ok(m.purse, k + ': the purse is not in sight');
      if (g === 'summon') { ok(m.odds === 4, k + ': the odds are not whole and in sight (' + m.odds + ' of 4)'); }
      m.shown.forEach((s) => { seen[s] = true; });
    }
  }
  CONTROLS.forEach((s) => ok(seen[s], 'a control is reachable on no group: ' + s));
  console.log(JSON.stringify({ piece: 'army_compact', sabotaje: SAB, receipt: fallos.length ? 'ROJO' : 'VERDE', medidas, fallos }));
}
main().catch((e) => { fallos.push(String(e)); console.log(JSON.stringify({ fallos })); }).finally(() => { try { ws?.close(); } catch {} ch?.close(); srv?.close(); process.exitCode = fallos.length ? 1 : 0; });
