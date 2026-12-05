// Isolated Chrome projection + existing loopback presence /open contract. No production service or users.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {launchChrome} from './chrome_launch.mjs';
import {authority,realFloor} from './crab_presence_authority.mjs';
import {generateKeyPairSync} from 'node:crypto';
const [width,height]=(process.env.VIEW||'360x740').split('x').map(Number);
// Reused browser test pattern from WEB atlas/coop_beacon_browser.mjs.

const espera=ms=>new Promise(r=>setTimeout(r,ms));
async function attach(wsUrl) {
  const ws = new WebSocket(wsUrl), pend = new Map(); let id = 0;
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', () => j(new Error('WebSocket CDP'))); });
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } });
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => { const r = await cmd('Runtime.evaluate', { expression: `(async () => JSON.stringify(await (${e})))()`, awaitPromise: true, returnByValue: true }); const v = r.result?.result?.value; return v === undefined || v === null ? null : JSON.parse(v); };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  return { ev, cmd, close: () => { try { ws.close(); } catch {} } };
}
async function local(port, url, reduced) {
  const ch = launchChrome(port); let lista = null;
  for (let i = 0; i < 60 && !lista && !ch.failure(); i++) { await espera(250); try { lista = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch {} }
  if (!lista) { throw new Error(ch.diagnostic()); }
  const t = await attach(lista.find((x) => x.type === 'page').webSocketDebuggerUrl);
  await t.cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width<800 });
  if (reduced) { await t.cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); }
  await t.cmd('Page.navigate', { url });
  return { ...t, name: 'chromium:' + port + (reduced ? ':reduced-motion' : ''), end: () => { t.close(); ch.close && ch.close(); } };
}

const web=new URL('../public/',import.meta.url).pathname;
const old={ok:true,nodes:[{id:'legacy-rack-fixture',q:0,r:0,alive:true,seal:'LIVE'}],buildings:[{id:'old-hall-fixture',node:'legacy-rack-fixture'}],principalBuildings:[{id:'old-hall-fixture',node:'legacy-rack-fixture',q:0,r:0,estado:'OFFLINE'}],principalBuildingsCoverage:{estado:'MEDIDO',valor:1}};
let worldCalls=0, servedFixtures=0;
const s=http.createServer((q,r)=>{
 let p=new URL(q.url,'http://127.0.0.1').pathname;if(p.endsWith('/'))p+='index.html';
 if(p==='/api/world-state'){worldCalls++;r.writeHead(200,{'content-type':'application/json'}).end(JSON.stringify({esquema:'preceptoros.openworld-estado/2',cobertura:{estado:'MEDIDO',fuente:'node_heartbeats'},colonia:{nodes:old.nodes,buildings:old.buildings,units:[]},edificios_principales:old.principalBuildings}));return;}
 if(p==='/openworld/state.json')servedFixtures++;
 if(p==='/sw.js'){r.writeHead(404).end();return;}
 const f=path.resolve(web,'.'+p);
 const m={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
 try{if(!f.startsWith(web))throw Error();r.writeHead(200,{'content-type':m[path.extname(f)]||'application/octet-stream'}).end(fs.readFileSync(f));}catch{r.writeHead(404).end();}
});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const root='http://127.0.0.1:'+s.address().port;
const tabs=[];
async function until(t,x){for(let i=0;i<80;i++){const v=await t.ev(x);if(v)return v;await new Promise(r=>setTimeout(r,80));}throw Error(x);}
function WALK(){return 'window.AtlasOpenworldView?.().controls.walker()';}
try{
 const t=await local(22100+process.pid%200,root+'/openworld/?capital-only=1&fixture=sintetica&capital-preview=1',true);tabs.push(t);
 await until(t,`${WALK()}?.q===0 && ${WALK()}?.r===0`);
 await until(t,"window.AtlasMapChunks?.capitalArt && AtlasMapPainter.world().markList.filter(m=>m.capital&&m.name).length===9"); // the nine districts drawn by capital_art.js (2026-12-05)
 const start=await t.ev(WALK());assert.equal(start.node,'capital');assert.equal(start.on,null);
 const w=await t.ev(`AtlasMapPainter.world().markList.filter(m=>m.fog).map(m=>[m.q,m.r,m.id,`+'\x60b:\${m.id}:\${m.q},\${m.r}\x60'+`,m.roof,m.tone]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])`);
 const digest=createHash('sha256').update(JSON.stringify(w)).digest('hex');
 assert.equal(digest,'10fa5e1d2c2b520d7daddc15339e1da9d96820a40d567e88f156b9097aba02f8');
 assert.equal(await t.ev('document.querySelector("#state").dataset.live'),'-');
 const played=await t.ev(`(document.querySelector('#gp-play').click(),true)`);assert.ok(played);
 const opt=await until(t,`!!(document.querySelector('#welcome-play')?.offsetParent)`);
 assert.ok(opt);await t.ev(`(document.querySelector('#welcome-play').click(),true)`);
 await until(t,`document.querySelector('#visitor-end')`);
 let signed=await t.ev(WALK());assert.deepEqual([signed.q,signed.r],[0,0]); // the Capital at the world's centre (Sovereign 2026-12-05)
 await t.ev('(AtlasOpenworldView().controls.step("east"),true)');const moved=await t.ev(WALK());assert.notDeepEqual([moved.q,moved.r],[0,0]);
 await t.ev('(document.dispatchEvent(new CustomEvent("world:nodes",{detail:'+JSON.stringify(old)+'})), true)');
 assert.deepEqual(await t.ev(WALK()),moved);
 assert.equal(worldCalls,0);assert.equal(servedFixtures,0);
 const proof=await t.ev(`(()=>{const u=document.querySelector('#online-nodes-state'); return {line:u.textContent,machine:JSON.parse(u.dataset.world),state:document.querySelector('#state').textContent,select:[...document.querySelector('#online-node-select').options].map(x=>x.value),vault:window.AtlasNodeBeacon?.nodes()||[],html:document.body.innerText,follow:!!window.AtlasOpenworldFollow};})()`);
 assert.deepEqual(proof.machine.liveNodes,[]);assert.deepEqual(proof.machine.principalBuildings,[]);assert.deepEqual(proof.select,['']);assert.deepEqual(proof.vault,[]);assert.equal(proof.follow,false);assert.doesNotMatch(proof.html,/legacy-rack-fixture|old-hall-fixture|Node 0 is the rack/i);
 await t.ev('(document.querySelector("#visitor-end").click(),true)');await until(t,`${WALK()}?.q===0 && ${WALK()}?.r===0`);
 const nodePanel=await t.ev('(document.getElementById("online-nodes-toggle").click(),true)');assert.ok(nodePanel);
 const ax=(await t.cmd('Accessibility.getFullAXTree')).result.nodes;
 assert.ok(ax.some(n=>n.name?.value===proof.line));
 assert.ok(!ax.some(n=>/legacy-rack-fixture|old-hall-fixture/.test(n.name?.value||'')));
 console.log(JSON.stringify({chrome:width+'x'+height,spawn:[start.q,start.r],signed:[signed.q,signed.r],walked:[moved.q,moved.r],lateIdNotVisible:true,machineLegacyCount:0,capPersistent:proof.state,nodeList:proof.line,ClaudeCapitalActuallyDrawn:true,canonicalNPC:w.length,digest,worldCalls,servedFixtures,endResetsToCapital:true}));
}finally{for(const t of tabs)t.end();s.close();}

const cells=await realFloor();
assert.deepEqual(cells.at['-26,25'],[-26,25,1,'floor']);
const a=authority({law:{stale_after:3,gone_after:6,max_visits:8,meet_radius:1,coop_radius:2,coop_wait:4},cells,genesis:true});
const authorityUrl=await a.listen();
const pub=()=>generateKeyPairSync('ed25519').publicKey.export({format:'der',type:'spki'}).subarray(-32).toString('hex');
const open=(key,consent,start)=>fetch(authorityUrl+'/open',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key,consent,start})}).then(r=>r.json());
try{
 assert.equal((await open(pub(),false,[-26,25])).cause,'consent_required');
 assert.equal((await open(pub(),true,[-260,250])).cause,'start_not_on_the_floor');
 const center=await open(pub(),true,[-26,25]);
 assert.equal(center.ok,true);assert.match(center.genesis,/^[0-9a-f]{64}$/);assert.equal(a.crabs().length,1);const c=a.crabs()[0];assert.deepEqual([c.q,c.r],[-26,25]); console.log(JSON.stringify({loopbackGateway:'PASS',center:[c.q,c.r],requiresConsent:true,invalidCellRejected:true,genesisVerified:true,productionPOST:false}));
}finally{await a.close();}
