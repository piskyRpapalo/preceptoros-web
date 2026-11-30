// Army Master in a real browser (Mesa #62 #7292254414 and ORC03's final guards, 2026-11-30): no floating gestation on the
// map (open or closed), a static indicator on the Army button, the odds whole and in sight under the four summons, the
// hatch never over the map, and Army closed WHILE the reveal is still loading leaves nothing running: no reveal frame
// loop, no keydown listener, no paint listener, no observer. Then 30 open/close cycles add nothing either.
// Uso: node atlas/army_master_browser.mjs  (Chrome headless por CDP)
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { launchChrome } from './chrome_launch.mjs';
import { fileURLToPath } from 'node:url';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
// Static server on port 0: a fixed range collides with services on the node (measured 2026-10-26).
function sirve(raiz) {
  const tipos = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const s = createServer((req, res) => {
    try {
      let ruta = decodeURIComponent(new URL(req.url, 'http://local').pathname); if (ruta.endsWith('/')) { ruta += 'index.html'; }
      const f = resolve(raiz, '.' + ruta); if (!f.startsWith(resolve(raiz))) { res.writeHead(403); res.end(); return; }
      const cuerpo = readFileSync(f); res.writeHead(200, { 'Content-Type': tipos[extname(f)] || 'text/plain', 'Cache-Control': 'no-store' }); res.end(cuerpo);
    } catch { res.writeHead(404); res.end(); }
  });
  return new Promise((r) => s.listen(0, '127.0.0.1', () => r(s)));
}

// Counts, by the piece that asked: animation frames, listeners added minus removed, observers observing minus disconnected.
const PROBE = `(() => { const P = window.__am = { raf: {}, ls: {}, mo: {} };
  const who = () => { const s = (new Error().stack || '').split('\\n').slice(2).join(' '); const m = s.match(/game\\/(summon_reveal|hatch_reveal|army_master)\\.js/); return m ? m[1] : null; };
  const ra = window.requestAnimationFrame; window.requestAnimationFrame = function (f) { const w = who(); if (w) { P.raf[w] = (P.raf[w] || 0) + 1; } return ra.call(window, f); };
  const ad = EventTarget.prototype.addEventListener, rm = EventTarget.prototype.removeEventListener;
  const kept = (x) => x === window || x === document || (x && x.id && x.isConnected); // an element taken out of the page takes its listeners with it
  EventTarget.prototype.addEventListener = function (t, f, o) { const w = who(); if (w && kept(this)) { const k = w + ':' + t; P.ls[k] = (P.ls[k] || 0) + 1; } return ad.call(this, t, f, o); };
  EventTarget.prototype.removeEventListener = function (t, f, o) { const w = who(); if (w && kept(this)) { const k = w + ':' + t; P.ls[k] = (P.ls[k] || 0) - 1; } return rm.call(this, t, f, o); };
  const ob = MutationObserver.prototype.observe, dc = MutationObserver.prototype.disconnect;
  MutationObserver.prototype.observe = function (n, o) { const w = who(); if (w && !this.__w) { this.__w = w; P.mo[w] = (P.mo[w] || 0) + 1; } return ob.call(this, n, o); };
  MutationObserver.prototype.disconnect = function () { if (this.__w) { P.mo[this.__w]--; this.__w = null; } return dc.call(this); };
})();`;
const fallos = [], medidas = {};
const ok = (cond, que) => { if (!cond) { fallos.push(que); } };
let ws = null, ch = null, srv = null, id = 0;
const pend = new Map();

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
    if (d.method === 'Runtime.exceptionThrown') {
      const x = d.params.exceptionDetails, f = (x.stackTrace?.callFrames || [])[0] || x;
      const que = 'exception: ' + String(x.exception?.description || x.text).split('\n')[0].slice(0, 80) + ' @ ' + String(f.url || '').split('/').pop() + ':' + ((f.lineNumber ?? 0) + 1);
      if (!fallos.includes(que)) { fallos.push(que); }
    }
  });
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => (await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value ?? null;
  const hasta = async (e, ms) => { for (let t = 0; t < ms; t += 250) { if (await ev(e)) { return true; } await espera(250); } return false; };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: PROBE });
  await cmd('Network.enable'); await cmd('Network.setBypassServiceWorker', { bypass: true }); // the page's own requests, so Fetch can hold one
  await cmd('Page.navigate', { url: `http://127.0.0.1:${port}/openworld/?colony=alone` });
  ok(await hasta('!!window.AtlasArmyMaster && !!document.getElementById("am-gest")', 15000), 'Army Master did not mount');
  ok(await hasta('!!document.getElementById("visitor-start")', 10000), 'visitor controls available');
  await ev('document.getElementById("visitor-start").click()'); await espera(250);
  ok(await ev('(document.getElementById("welcome-play") && document.getElementById("welcome-play").offsetParent && (document.getElementById("welcome-play").click(), true)) || false'), 'HITL entry signed');
  ok(await hasta('!!document.getElementById("visitor-beacon")', 10000), 'visit started');
  const army = `document.querySelector('#gamepad [data-cat=Army]')`;
  const openArmy = `(()=>{const v=document.getElementById('voices');if(v.hidden||v.dataset.activeCategory!=='Army'){${army}.click()}return !v.hidden&&v.dataset.activeCategory==='Army'})()`;
  const closeArmy = `(()=>{const v=document.getElementById('voices');if(!v.hidden&&v.dataset.activeCategory==='Army'){${army}.click()}return v.hidden||v.dataset.activeCategory!=='Army'})()`;
  await ev('document.getElementById("visitor-beacon").click()');
  ok(await hasta('!document.getElementById("visitor-summon-tc1").disabled', 10000), 'beacon granted');
  await ev(openArmy); await espera(400);
  // the odds: whole and in sight under the four summons
  medidas.odds = await ev(`(()=>{const a=document.querySelector('#visitor-play .call .odds-all');if(!a)return null;const l=[...a.querySelectorAll('.odds')];return {lines:l.length,seen:l.filter(p=>p.offsetParent&&p.getBoundingClientRect().height>4).length,folded:!!a.closest('details:not([open])')}})()`);
  ok(medidas.odds && medidas.odds.lines === 4 && medidas.odds.seen === 4 && !medidas.odds.folded, 'the odds are not whole and in sight ' + JSON.stringify(medidas.odds));
  await ev('document.getElementById("visitor-summon-tc1").click()');
  ok(await hasta(`${army}.dataset.amEgg === '1'`, 8000), 'the Army button has no static gestation indicator');
  const pill = `(()=>{const g=document.getElementById('gestation');return !g||g.hidden||getComputedStyle(g).display==='none'||!g.getClientRects().length})()`;
  ok(await ev(pill), 'a floating gestation shows on the map with Army closed');
  medidas.desc = await ev(`document.getElementById('am-desc').textContent`);
  ok(medidas.desc === '1 egg gestating' && await ev(`${army}.getAttribute('aria-describedby')==='am-desc'`), 'the indicator is not said: ' + medidas.desc);
  ok(await ev(`getComputedStyle(${army}).animationName === 'none'`), 'the Army indicator animates');
  await ev(openArmy); await espera(300);
  ok(await ev(pill), 'a floating gestation shows on the map with Army open');
  ok(await ev(`document.querySelectorAll('#am-gest .am-egg').length === 1 && !document.getElementById('am-gest').hidden`), 'the egg is not in Army');
  await ev(closeArmy);
  // hatch while closed: no window over the map, the wave waits on the Army button
  await ev(`(()=>{window.AtlasVisitorEggs.clock.skip(120000);document.getElementById('visitor-play').dispatchEvent(new CustomEvent('visitor:tick'));return 1})()`);
  ok(await hasta(`${army}.dataset.am === '1' && !${army}.dataset.amEgg`, 10000), 'the hatched wave does not wait on the Army button');
  ok(await ev('!document.querySelector(".revela")'), 'a hatch window opened over the map');
  ok(await ev('!window.AtlasRevela'), 'the reveal was already loaded: the async close cannot be measured');
  // close Army WHILE the reveal loads: its script is held at the network (CDP Fetch) until Army is closed
  let held = null; const onPause = (m) => { const d = JSON.parse(m.data); if (d.method === 'Fetch.requestPaused') { held = d.params.requestId; } };
  ws.addEventListener('message', onPause);
  await cmd('Fetch.enable', { patterns: [{ urlPattern: '*summon_reveal.js*' }] });
  await ev(openArmy);
  for (let i = 0; i < 40 && !held; i++) { await espera(100); }
  ok(!!held, 'the reveal script was never requested on opening Army');
  await ev(closeArmy); await espera(200);
  if (held) { await cmd('Fetch.continueRequest', { requestId: held }); }
  await cmd('Fetch.disable'); ws.removeEventListener('message', onPause);
  ok(await hasta('!!window.AtlasRevela', 10000), 'the reveal never loaded');
  await espera(1200);
  const quiet = async (when) => {
    await ev(`(window.__am.raf={},1)`); await espera(1500);
    const p = JSON.parse(await ev('JSON.stringify(window.__am)'));
    const live = Object.entries(p.ls).filter(([k, n]) => n > 0 && !/^army_master:(visitor:hatched|acho:event)$/.test(k)); // the two event-driven listeners Army keeps by design
    medidas[when] = { raf: p.raf, listeners: p.ls, observers: p.mo, revela: await ev('document.querySelectorAll(".revela").length') };
    ok(!Object.keys(p.raf).length, when + ': a reveal or Army frame loop still runs ' + JSON.stringify(p.raf));
    ok(!live.length, when + ': listeners left behind ' + JSON.stringify(live));
    ok(!p.mo.summon_reveal && !p.mo.hatch_reveal && (p.mo.army_master || 0) <= 1, when + ': observers left behind ' + JSON.stringify(p.mo));
    ok(medidas[when].revela === 0, when + ': a reveal stays in the page');
  };
  await quiet('closed_during_load');
  ok(await ev(`${army}.dataset.am === '1'`), 'the wave was lost when Army closed during the load');
  // reopen: the waiting reveal plays inside Army; Continue clears it
  await ev(openArmy);
  ok(await hasta('!!document.querySelector("#am-gest .revela.inline canvas.revela-lienzo")', 8000), 'the waiting reveal does not play inside Army');
  // close mid-reveal, then 30 open/close cycles: nothing accumulates
  await ev(closeArmy); await espera(300);
  for (let i = 0; i < 30; i++) { await ev(openArmy); await espera(120); await ev(closeArmy); await espera(120); }
  await espera(600);
  await quiet('after_30_cycles');
  await ev(openArmy);
  ok(await hasta('!!document.querySelector("#am-gest .revela-ok")', 8000), 'the reveal is not restored on reopening');
  await ev(`document.querySelector('#am-gest .revela-ok').click()`);
  ok(await hasta(`!document.querySelector('.revela') && !${army}.dataset.am`, 5000), 'Continue did not clear the waiting wave');
  await ev(closeArmy); await espera(400);
  await quiet('after_continue');
  console.log(JSON.stringify({ piece: 'army_master', medidas, fallos }));
}
main().catch(e=>{fallos.push(String(e));console.log(JSON.stringify({fallos}));}).finally(()=>{try{ws?.close();}catch{}ch?.close();srv?.close();process.exitCode=fallos.length?1:0;});
