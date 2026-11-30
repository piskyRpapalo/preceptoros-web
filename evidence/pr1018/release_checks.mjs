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
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `window.__grants=0;document.addEventListener('visitor:render',()=>{},true);` });
  const start = async () => {
    await cmd('Page.navigate', { url: `http://127.0.0.1:${port}/openworld/?colony=alone` });
    ok(await hasta('!!document.getElementById("visitor-start") && !!window.AtlasArmyMaster', 15000), 'page');
    await ev(`(()=>{const b=document.getElementById('visitor-play');b.addEventListener('visitor:render',e=>{window.__s=e.detail&&e.detail.state;window.__d=e.detail});return 1})()`);
    await ev('document.getElementById("visitor-start").click()'); await espera(300);
    await ev('document.getElementById("welcome-play").click()');
    ok(await hasta('!!window.__s && window.__s.claimed', 10000), 'visit');
  };
  const army = `document.querySelector('#gamepad [data-cat=Army]')`;
  const openArmy = `(()=>{const v=document.getElementById('voices');if(v.hidden||v.dataset.activeCategory!=='Army'){${army}.click()}return 1})()`;
  const closeArmy = `(()=>{const v=document.getElementById('voices');if(!v.hidden&&v.dataset.activeCategory==='Army'){${army}.click()}return 1})()`;
  // A · beacon exactly once
  await start();
  medidas.beacon = await ev(`(async()=>{const s0=JSON.parse(JSON.stringify(window.__s));${openArmy};await new Promise(r=>setTimeout(r,300));const b=document.getElementById('visitor-beacon');const dis=b.disabled;b.click();b.dispatchEvent(new MouseEvent('click',{bubbles:true}));document.getElementById('visitor-play').dispatchEvent(new CustomEvent('visitor:tick'));await new Promise(r=>setTimeout(r,500));return {copper_at_start:s0.copper,claimed:s0.claimed,button_disabled:dis,copper_after_two_presses:window.__s.copper}})()`);
  ok(medidas.beacon.copper_at_start === 100 && medidas.beacon.copper_after_two_presses === 100 && medidas.beacon.button_disabled, 'beacon not exactly once ' + JSON.stringify(medidas.beacon));
  medidas.fights = []; medidas.visits = 0;
  let won = null;
  for (let visit = 1; visit <= 5 && !won; visit++) {
    if (visit > 1) { await start(); } medidas.visits = visit;
  // B · real capture through the battle event, then the card, then a real Heal
    await ev(`(document.getElementById('visitor-summon-tc1').click(),1)`); await espera(400); await ev(openArmy); await espera(300);
    await ev(`(document.getElementById('visitor-summon-tc1').click(),1)`); await espera(400);
    await ev(`(()=>{window.AtlasVisitorEggs.clock.skip(300000);document.getElementById('visitor-play').dispatchEvent(new CustomEvent('visitor:tick'));return 1})()`);
    ok(await hasta('window.__s && window.__s.troops.length===2', 15000), 'two troops');
    await ev(closeArmy); await espera(300);
    for (let i = 0; i < 6 && !won; i++) { // one visit: up to six fights
      const r = await ev(`(async()=>{const V=AtlasMapPainter.view(),marks=V.world.markList.filter(m=>m.fog);const mk=marks[${i}%marks.length];if(!mk)return null;
        const got=new Promise(res=>document.getElementById('visitor-play').addEventListener('visitor:battle',e=>res(e.detail),{once:true}));
        AtlasBuildingSheet.open(mk.id);await new Promise(r=>setTimeout(r,400));document.getElementById('surface').dataset.sel=mk.q+','+mk.r;
        for(let j=0;j<40&&!document.getElementById('bs-challenge');j++)await new Promise(r=>setTimeout(r,100));const c=document.getElementById('bs-challenge');if(!c)return {mark:mk.id,err:'no challenge'};c.click();
        const d=await Promise.race([got,new Promise(r=>setTimeout(()=>r(null),20000))]);if(!d)return {mark:mk.id,err:'no battle event'};
        return {mark:mk.id,q:mk.q,r:mk.r,place:d.place,gana:d.combat&&d.combat.gana,practice:!!d.practice,attackers:(d.attackers||[]).length}})()`);
      medidas.fights.push(Object.assign({ visit }, r));
      if (r && r.gana === 'asalto' && !r.practice) { won = r; }
      for (let k = 0; k < 20; k++) { const left = await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Return to the map|Close|Continue/.test(x.textContent)&&x.offsetParent&&x.closest('#visitor-battle-result,dialog,.revela'));if(b){b.click();return 1}return 0})()`); if (!left) break; await espera(300); }
      await espera(800);
    }
  }
  medidas.won = won;
  if (won) {
    // a conquest may need its own confirmation step (visitor-conquer) in the battle result: press it when shown
    await espera(500);
    medidas.ledger_after_win = await ev(`JSON.stringify(AtlasHoldings.api.holdings())`);
    medidas.card = await ev(`(async()=>{const s=document.getElementById('surface');s.dataset.sel='${won.q},${won.r}';AtlasBuildingSheet.open('${won.mark}');await new Promise(r=>setTimeout(r,700));const c=document.getElementById('gc-card');return c?{text:[...c.querySelectorAll('h3,p')].map(e=>e.textContent),acts:[...c.querySelectorAll('.gc-act')].map(b=>[b.textContent,b.disabled]),bal:AtlasHoldings.api.balances(),life:c.querySelector('meter').value}:null})()`);
    ok(!!medidas.card, 'a real captured building shows no card');
    // walk a few steps so the ledger ticks (raids, yield), then a real Heal when it is payable
    for (let k = 0; k < 25; k++) { await ev(`(document.getElementById('visitor-play').dispatchEvent(new CustomEvent('visitor:advance')),1)`); }
    medidas.heal = await ev(`(async()=>{const s=document.getElementById('surface');document.querySelector('#building-sheet .bs-tool:last-of-type').click();await new Promise(r=>setTimeout(r,200));s.dataset.sel='${won.q},${won.r}';AtlasBuildingSheet.open('${won.mark}');await new Promise(r=>setTimeout(r,700));
      const led=AtlasHoldings.api,h0=led.holdings(),b0=led.balances(),btn=document.querySelector('#gc-card .gc-act');if(!btn)return {err:'no card'};const label=btn.textContent,dis=btn.disabled;btn.click();await new Promise(r=>setTimeout(r,200));
      const h1=led.holdings(),b1=led.balances();const again=document.querySelector('#gc-card .gc-act');return {label,disabled:dis,before:{h:h0,b:b0},after:{h:h1,b:b1},next_label:again&&again.textContent}})()`);
  }
  // C · 30 waves: real gacha rolls as the army (a render fixture), timed with Army open, then nothing while closed
  await ev(`(document.querySelector('#building-sheet .bs-tool:last-of-type')&&document.querySelector('#building-sheet .bs-tool:last-of-type').click(),1)`); await espera(300);
  medidas.gallery = await ev(`(async()=>{const G=AtlasGacha,box=document.getElementById('visitor-play');
    const army=[];for(let i=0;i<30;i++){const t=G.tirada(await AtlasVisitorAccount.digest('fixture-'+i),'tc'+(1+i%4));army.push({adopcion:{tropa:t}})}
    const real=window.__d;if(!real||!real.account||!real.controls)return {err:'no real visitor:render detail to copy'};const ev=(troops)=>new CustomEvent('visitor:render',{detail:Object.assign({},real,{state:Object.assign({},real.state,{troops})})});
    const v=document.getElementById('voices');if(v.hidden||v.dataset.activeCategory!=='Army'){document.querySelector('#gamepad [data-cat=Army]').click()}await new Promise(r=>setTimeout(r,500));
    let t0=performance.now();box.dispatchEvent(ev(army));const open_ms=performance.now()-t0;
    const n=document.querySelectorAll('#ap-waves .ap-wave canvas').length,cap=document.querySelector('#ap-waves .ap-cap').textContent,first=document.querySelector('#ap-waves canvas');
    t0=performance.now();box.dispatchEvent(ev(army));const same_ms=performance.now()-t0;
    document.querySelector('#gamepad [data-cat=Army]').click();await new Promise(r=>setTimeout(r,300));
    const army2=army.slice(1);t0=performance.now();for(let k=0;k<10;k++)box.dispatchEvent(ev(army2));const closed_ms=performance.now()-t0;
    const untouched=document.querySelector('#ap-waves canvas')===first&&document.querySelectorAll('#ap-waves .ap-wave').length===30;
    const raf0=performance.now();let frames=0;await new Promise(r=>{const f=()=>{frames++;if(performance.now()-raf0<1000)requestAnimationFrame(f);else r()};requestAnimationFrame(f)});
    const anim=document.getAnimations().filter(a=>a.effect&&a.effect.target&&a.effect.target.closest&&a.effect.target.closest('#voices')).length;
    return {waves:n,cap,open_render_ms:+open_ms.toFixed(1),unchanged_render_ms:+same_ms.toFixed(2),closed_10_renders_ms:+closed_ms.toFixed(2),closed_untouched:untouched,animations_in_panel_closed:anim}})()`);
  ok(medidas.gallery.waves === 30 && /^30 of 30 waves · a fight takes up to 10$/.test(medidas.gallery.cap) && medidas.gallery.closed_untouched && medidas.gallery.animations_in_panel_closed === 0, 'gallery 30 ' + JSON.stringify(medidas.gallery));
  console.log(JSON.stringify({ piece: 'release_checks_7877bc8a', head: process.env.HEAD_SHA || null, at: new Date().toISOString(), medidas, fallos }));
}
main().catch(e=>{fallos.push(String(e));console.log(JSON.stringify({medidas,fallos}));}).finally(()=>{try{ws?.close();}catch{}ch?.close();srv?.close();process.exitCode=fallos.length?1:0;});
