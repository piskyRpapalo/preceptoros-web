// Real local Chromium widths, keyboard and hit testing; no production requests.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {launchChrome} from './chrome_launch.mjs';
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
async function local(port, url, reduced, width, height) {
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
const s=http.createServer((q,r)=>{
 let p=new URL(q.url,'http://127.0.0.1').pathname;if(p.endsWith('/'))p+='index.html';
 const f=path.resolve(web,'.'+p);
 const m={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
 try{if(p==='/sw.js'||!f.startsWith(web))throw Error();const raw=fs.readFileSync(f);r.writeHead(200,{'content-type':m[path.extname(f)]||'application/octet-stream'}).end(raw);}catch{r.writeHead(404).end();}
});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const root='http://127.0.0.1:'+s.address().port;
const tabs=[];
async function until(t,x){for(let i=0;i<80;i++){const v=await t.ev(x);if(v)return v;await new Promise(r=>setTimeout(r,80));}throw Error(x);}
const stats=`(()=>{const rect=(e)=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};};
const all=[...document.querySelectorAll('#gamepad :is(.view-stick,.gp-mid button)')].filter(e=>e.offsetWidth&&e.offsetHeight);
const wings=[...document.querySelectorAll('#gamepad>.view-joy')].filter(e=>e.offsetWidth).map(rect);
const value=all.map(e=>{const r=rect(e),hit=[[.5,.5],[.25,.5],[.75,.5],[.5,.25],[.5,.75]].every(([x,y])=>{const target=document.elementFromPoint(r.x+r.w*x,r.y+r.h*y);return target===e||e.contains(target);});return {id:e.id||e.dataset.cat||e.getAttribute('aria-label'),role:e.getAttribute('role')||'button',aria:e.getAttribute('aria-label'),type:e.classList.contains('view-stick')?'stick':'action',r,hit};});
const intersect=(a,b)=>a.x<b.right&&b.x<a.right&&a.y<b.bottom&&b.y<a.bottom;
const overlaps=value.filter(v=>v.type==='action').filter(v=>wings.some(w=>intersect(v.r,w))).map(v=>v.id);
return {overlaps,rects:value,stage:rect(document.getElementById('stage')),dock:rect(document.getElementById('gamepad')),wings,
 viewport:[innerWidth,innerHeight], body:document.documentElement.scrollWidth};
})()`;
const key=async(t,k,code,v)=>{for(const type of ['keyDown','keyUp'])await t.cmd('Input.dispatchKeyEvent',{type,key:k,code,windowsVirtualKeyCode:v});};
try{
 for(const [w,h] of [[320,740],[360,740],[390,844],[423,890],[430,900],[1280,900]]){
  const t=await local(22500+process.pid%200+tabs.length,root+'/openworld/',true,w,h);tabs.push(t);
  await until(t,`!!(document.querySelector('html.bh.sh #gp-town')?.offsetWidth && document.querySelector('#character-joystick .view-stick')?.offsetWidth && document.querySelector('#gp-play')?.offsetWidth)`);
  await new Promise(r=>setTimeout(r,80));
  const m=await t.ev(stats);
  console.log(JSON.stringify({w,overlap:m.overlaps,targets:m.rects.map(x=>[x.id,Math.round(x.r.w),Math.round(x.r.h),x.hit]),dock:[Math.round(m.dock.w),Math.round(m.dock.h)],stage:Math.round(m.stage.h),vw:m.viewport[0],scrollWidth:m.body}));
  if(process.env.MEASURE_ONLY==='1'){t.end();tabs.pop();continue;}
  assert.deepEqual(m.overlaps,[]);assert.ok(m.rects.length>=5);assert.ok(m.rects.every(x=>x.r.w>=44&&x.r.h>=44&&x.hit));assert.equal(m.body,w);
  assert.ok(m.rects.every(x=>x.r.x>=0&&x.r.right<=w&&x.r.y>=0&&x.r.bottom<=h));
  const ax=(await t.cmd('Accessibility.getFullAXTree')).result.nodes;
  assert.ok(m.rects.filter(x=>x.aria).every(x=>ax.some(n=>n.name?.value===x.aria)));
  await t.ev('(document.querySelector("#view-joystick .view-stick").focus(),true)');
  const tabbed=new Set();
  for(let i=0;i<30;i++){
    const name=await t.ev(`(()=>{const e=document.activeElement;if(!e?.closest('#gamepad'))return '';return e.id||e.dataset.cat||e.getAttribute('aria-label');})()`);
    if(name)tabbed.add(name);
    if(m.rects.every(x=>tabbed.has(x.id)))break;
    await key(t,'Tab','Tab',9);
  }
  assert.ok(m.rects.every(x=>tabbed.has(x.id)),'all bottom controls remain in sequential keyboard navigation');
  const old=await t.ev('document.querySelector("#surface").dataset.angle || "0"');
  await t.ev('(document.querySelector("#view-joystick .view-stick").focus(),true)');await key(t,'ArrowRight','ArrowRight',39);
  assert.notEqual(await t.ev('document.querySelector("#surface").dataset.angle || "0"'),old);
  await t.ev('(document.querySelector("#gp-town").focus(),true)');await key(t,' ','Space',32);
  await until(t,'document.querySelector("#building-sheet:not([hidden])")?.contains(document.activeElement)');
  await key(t,'Escape','Escape',27);await until(t,'!!document.querySelector("#building-sheet[hidden]")');
  assert.equal(await t.ev('document.activeElement.id'),'gp-town');
  const tutorial='#gamepad .gp-mid button[data-cat=Welcome]';
  await t.ev('(document.querySelector('+JSON.stringify(tutorial)+').focus(),true)');await key(t,' ','Space',32);
  await until(t,'!document.querySelector("#voices").hidden && document.querySelector("#voices").dataset.activeCategory==="Welcome"');
  await t.ev('(document.querySelector('+JSON.stringify(tutorial)+').focus(),true)');await key(t,' ','Space',32);
  await until(t,'document.querySelector("#voices").hidden');

  await t.ev('(document.querySelector("#gp-play").focus(),true)');await key(t,' ','Space',32);
  await until(t,'!!document.querySelector("#welcome-play")?.offsetParent');
  await t.ev('(document.querySelector("#welcome-play").focus(),true)');await key(t,' ','Space',32);
  await until(t,'!!document.querySelector("#visitor-end")');
  const moved=await t.ev('AtlasOpenworldView().controls.walker()');
  await t.ev('(document.querySelector("#character-joystick .view-stick").focus(),true)');await key(t,'ArrowRight','ArrowRight',39);
  const next=await t.ev('AtlasOpenworldView().controls.walker()');
  assert.notDeepEqual([moved.q,moved.r],[next.q,next.r]);
  console.log(JSON.stringify({w,keyboard:['Camera','Places','Escape focus return','Tutorial','Play and sign visit','Move']}));
  t.end();tabs.pop();
 }
}finally{for(const t of tabs)t.end();s.close();}
