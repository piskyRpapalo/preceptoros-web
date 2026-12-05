// P3 [1a] in a real browser: the preserved Atlantis/Zombie faces load the comic letters and draw their place names with
// them, at half size, with no exception. Uso: node atlas/visitor_conquest_browser.mjs  (Chrome headless por CDP)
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

  await cmd('Page.navigate', { url: `http://127.0.0.1:${port}/openworld/?colony=alone` });
  ok(await hasta('!!document.getElementById("surface")', 10000), 'map loaded');
  ok(await hasta('!!document.getElementById("visitor-start")',10000),'visitor controls available');
  await ev('document.getElementById("visitor-start").click()');
  // One HITL (2026-11-24): the start button only reopens the single entry; the visit needs its explicit signature.
  await espera(250);
  ok(await ev('(document.getElementById("welcome-play") && document.getElementById("welcome-play").offsetParent && (document.getElementById("welcome-play").click(), true)) || false'), 'HITL entry signed');
  ok(await hasta('!!document.getElementById("visitor-beacon")',10000),'visit started without Identity');
  await ev('document.getElementById("visitor-beacon").click()');
  ok(await hasta('document.getElementById("visitor-beacon").disabled && !document.getElementById("visitor-summon-tc1").disabled',10000),'beacon granted once');
  await ev('document.getElementById("visitor-summon-tc1").click()');
  ok(await hasta('document.getElementById("visitor-play").textContent.includes("Egg 1")', 10000),'paid egg exists');
  await ev(`(async()=>{for(let i=0;i<20;i++){document.getElementById('visitor-play').dispatchEvent(new CustomEvent('visitor:advance')) /* the crab walks one hex */;await new Promise(r=>setTimeout(r,0));}})()`);
  await ev(`(()=>{window.AtlasVisitorEggs.clock.skip(120000);document.getElementById('visitor-play').dispatchEvent(new CustomEvent('visitor:tick'));return 1;})()`); // gestation is time now: skip it
  ok(await hasta('!document.getElementById("visitor-hatch-1") && /Troops [1-9]/.test(document.getElementById("visitor-play").textContent)', 10000), 'the ready egg hatched by itself into the army (no sign step)');
  ok(await hasta('document.getElementById("visitor-play").textContent.includes("Troops 1")',10000),'adopted troop available');
  // Army Master (Mesa #62 #7292254414, 2026-11-30): no hatch window over the map; the wave waits, marked on Army, and its
  // reveal plays inside the Army panel when Army opens (army_master.js; visitor_play keeps the one hatch).
  ok(await hasta('document.querySelector("#gamepad [data-cat=Army]").dataset.am === "1" && !document.querySelector(".revela")', 10000), 'the hatched wave does not wait in Army, or a reveal opened over the map');
  await ev(`(()=>{const v=document.getElementById('voices');if(v.hidden||v.dataset.activeCategory!=='Army'){document.querySelector('#gamepad [data-cat=Army]').click()}return 1})()`);
  ok(await hasta('!!document.querySelector("#am-gest .revela.inline canvas.revela-lienzo") && !!window.AtlasRevela',10000),'the egg opens inside Army: the reveal shows the hatched troop');
  ok(await hasta('["Normal","Magic","Rare","Leviathan"].some(x => document.querySelector(".revela").textContent.includes(x))', 8000), 'the reveal rarity is not in English');
  await ev(`document.querySelector('#am-gest .revela-ok').click()`);
  ok(await hasta('!document.querySelector(".revela") && !document.querySelector("#gamepad [data-cat=Army]").dataset.am', 5000), 'Continue did not clear the waiting wave');
  await ev(`document.getElementById('visitor-play').addEventListener('visitor:battle',e=>window.measuredBattle=e.detail,{once:true})`);
  await ev(`(async()=>{const V=AtlasMapPainter.view(),mk=V.world.markList.find(m=>m.fog);window.retado=mk;AtlasBuildingSheet.open(mk.id);await new Promise(r=>setTimeout(r,400));document.getElementById('surface').dataset.sel=mk.q+','+mk.r;for(let i=0;i<40&&!document.getElementById('bs-challenge');i++)await new Promise(r=>setTimeout(r,100));const gl=document.getElementById('bs-goal');window.challengeGoal=gl&&{text:gl.textContent,kind:gl.dataset.kind};document.getElementById('bs-challenge').click();return 1})()`) /* C2: challenge a grey NPC building from its card (fog-and-conquest.md) */;
  ok(await hasta('!!document.getElementById("visitor-battle-result")',10000),'existing wave scene opens over the map');
  // Campaign slice 1: the card named the guardian's challenge, and the result says whether it was met.
  ok(await ev(`(()=>{const g=window.challengeGoal;return !!g&&/^Challenge · win /.test(g.text)&&['swift','untouched'].includes(g.kind)})()`),'the guardian card names its challenge');
  ok(await ev('!!document.getElementById("surface") && document.querySelectorAll("#surface").length===1'),'one persistent map');
  const battle=await ev('window.measuredBattle');
  ok(!!battle && battle.frames.length>0,'session replay has frames');
  ok(!!battle && !!battle.challenge && typeof battle.challenge.met==='boolean' && /^ · Challenge (met|not met) \(win /.test(battle.challenge.line),'the fight carries its challenge verdict: '+JSON.stringify(battle&&battle.challenge));
  ok(battle.frames.every(f=>Buffer.byteLength(JSON.stringify(f))<1024),'bounded round frames');
  ok(await ev(`(async()=>{const a=await AtlasVisitorAccount.create(true),i=a.info();const x=await AtlasVisitorBattle.run('arrecife',[{tc:'tc1',semilla:'a'.repeat(64)}],i.seed);const y=await AtlasVisitorBattle.run('arrecife',[{tc:'tc1',semilla:'a'.repeat(64)}],i.seed);if(JSON.stringify(x)!==JSON.stringify(y))return false;x.frames[0].commits[0]='0'.repeat(64);return !await AtlasVisitorBattle.verify(x,i.seed)})()`),'determinism twice and changed commitment rejected');
  await ev('document.querySelector("#stage > dialog[open] button, #visitor-play dialog[open] button").click()');
  const conquest=await ev(`(async()=>{
    const a=await AtlasVisitorAccount.create(true), info=a.info();
    const game={state:()=>({step:21})};const box=document.getElementById('visitor-play');
    box.dispatchEvent(new CustomEvent('visitor:render',{detail:{account:a,game,state:{troops:[],busy:false},controls:document.createElement('div')}}));
    let won=null;
    for(let i=0;i<50&&!won;i++){const x=await AtlasVisitorBattle.run('arrecife',[{tc:'tc1',semilla:await AtlasVisitorAccount.digest('case'+i)},{tc:'tc1',semilla:await AtlasVisitorAccount.digest('pair'+i)}],info.seed);if(x.combat.gana==='asalto')won=x;}
    if(!won)return false;
    const dialog=document.createElement('dialog');box.append(dialog);dialog.showModal();
    box.dispatchEvent(new CustomEvent('visitor:battle',{detail:won}));
    // The handler appends to the first dialog in the box, and an earlier real 'asalto' leaves its own #visitor-conquer: click the newest one, then wait for its async verify.
    const conquer=[...box.querySelectorAll('#visitor-conquer')].pop();conquer.click();
    for(let t=0;t<5000&&conquer.textContent==='Record this local conquest';t+=50){await new Promise(r=>setTimeout(r,50));}
    const recorded=document.getElementById('visitor-conquests').textContent.includes('step 21');
    const radius=AtlasNiebla.niebla(won.frames[0].coordinate[0],won.frames[0].coordinate[1],[{x:won.frames[0].coordinate[0],y:won.frames[0].coordinate[1],r:200}])===0;
    box.dispatchEvent(new Event('visitor:end'));dialog.close();dialog.remove();
    return recorded&&radius&&document.getElementById('visitor-conquests').children.length===0;
  })()`);
  ok(conquest===true,'verified practice victory records a session conquest and end clears it');
  const saved=await ev(`(async()=>{const x=await AtlasArmy.cajaWeb('atlas-army','army','mia',true).lee();return x;})()`);
  const result={record:saved[0].adopcion,signature:saved[0].firma,publicKey:saved[0].adopcion.clave_publica};
  ok(await ev('typeof Identity === "undefined"'),'no persistent identity used');
  const sizes=await ev('Array.from(document.querySelectorAll("#visitor-play button")).map(x=>x.getBoundingClientRect().height)');
  ok(sizes.filter(x=>x>0).every(x=>x>=44),'accessible controls');
  const { createPublicKey, verify } = await import('node:crypto');
  const { spawnSync } = await import('node:child_process');
  const { mkdtempSync, writeFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const folder=mkdtempSync(tmpdir()+'/visitor-public-');
  try {
    const der=Buffer.concat([Buffer.from('302a300506032b6570032100','hex'),Buffer.from(result.publicKey,'hex')]);
    const pem=createPublicKey({key:der,type:'spki',format:'der'}).export({type:'spki',format:'pem'});
    writeFileSync(folder+'/public.pem',pem);writeFileSync(folder+'/message',JSON.stringify(result.record));writeFileSync(folder+'/signature',Buffer.from(result.signature.slice(8),'hex'));
    const checked=spawnSync('openssl',['pkeyutl','-verify','-pubin','-inkey',folder+'/public.pem','-rawin','-in',folder+'/message','-sigfile',folder+'/signature']);
    ok(checked.status===0,'browser signature independently verifies with OpenSSL');
    medidas.openssl=checked.status===0;
  } finally { rmSync(folder,{recursive:true,force:true}); }
  await cmd('Page.reload');
  ok(await hasta('!!document.getElementById("visitor-start")',10000),'reload requires a fresh visit');
  console.log(JSON.stringify({piece:'JN-5',medidas,fallos}));
}
main().catch(e=>{fallos.push(String(e));console.log(JSON.stringify({fallos}));}).finally(()=>{try{ws?.close();}catch{}ch?.close();srv?.close();process.exitCode=fallos.length?1:0;});
