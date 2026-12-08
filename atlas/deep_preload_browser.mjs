// deep_preload_browser.mjs · the second wave (public/game/deep_preload.js) on the real /openworld/, capital view as the
// public site serves it, in real Chromium. Laws: every /game/ script or style that a plain visit loads after the page's
// own is in DEEP (the list does not drift); no game piece is fetched twice; from the page, no piece sits more than four
// requests deep (it was eight). RTT/KBPS emulate a link and print timings (a measure, not a law).
// SABOTAJE=hueco removes the last DEEP entry: red.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome } from './chrome_launch.mjs';
const PUBLIC=fileURLToPath(new URL('../public/',import.meta.url)), wait=ms=>new Promise(r=>setTimeout(r,ms));
const failures=[], results=[], assert=(condition,message)=>{if(!condition)failures.push(message)};
let server,chrome,ws,seq=0;const pending=new Map();
async function main(){
 server=createServer((req,res)=>{try{let name=new URL(req.url,'http://local').pathname;if(name.endsWith('/'))name+='index.html';let f=resolve(PUBLIC,'.'+name);if(!f.startsWith(PUBLIC))throw Error('traversal');let bytes=readFileSync(f);
   if(process.env.SABOTAJE==='nofocus'&&name==='/game/echo_conch.js')bytes=Buffer.from(String(bytes).split('row.firstChild.focus();').join(''));
   res.writeHead(200,{'Content-Type':{'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'}[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes)}catch{res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));chrome=launchChrome(0);let targets=null;
 for(let i=0;i<70&&!targets&&!chrome.failure();i++){await wait(200);try{targets=await(await fetch('http://127.0.0.1:'+await chrome.debugPort()+'/json')).json()}catch{}}
 if(!targets)throw Error(chrome.diagnostic());
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.addEventListener('open',r);ws.addEventListener('error',j)});
 ws.addEventListener('message',e=>{let x=JSON.parse(e.data);if(x.id&&pending.has(x.id)){pending.get(x.id)(x);pending.delete(x.id)}});
 const cmd=(method,params={})=>new Promise(r=>{let id=++seq;pending.set(id,r);ws.send(JSON.stringify({id,method,params}))});
 const ev=async code=>{let x=await cmd('Runtime.evaluate',{expression:code,returnByValue:true,awaitPromise:true});if(x.result?.exceptionDetails)throw Error(x.result.exceptionDetails.text+': '+x.result.exceptionDetails.exception?.description);return x.result?.result?.value};
 const until=async(expression,ms=9000)=>{let n=Math.ceil(ms/150);for(let j=0;j<n;j++){if(await ev(expression))return true;await wait(150)}return false};
 const metrics=()=>ev(`JSON.stringify((()=>{const d=document,c=d.getElementById('fa'),b=d.querySelector('[data-fa-next]'),v=d.getElementById('visitor-play'),p=d.getElementById('visitor-beacon');return {controllerCount:d.querySelectorAll('#fa').length,markerCount:d.querySelectorAll('#fa-bang').length,scriptCount:d.querySelectorAll('script[src*="/game/first_adventure.js"]').length,headScripts:d.querySelectorAll('script[src*="/game/talk_head.js"]').length,step:c?.dataset.step,now:window.AtlasFirstAdventure?.now(),marker:b?.id||b?.dataset.cat||null,beaconVisible:!!p&&!p.hidden&&p.getClientRects().length>0,voicesHidden:d.getElementById('voices')?.hidden,voicesCategory:d.getElementById('voices')?.dataset.activeCategory,summonVisible:!!d.getElementById('visitor-summon-tc1')?.offsetParent,summonDisabled:d.getElementById('visitor-summon-tc1')?.disabled,resources:v?.textContent?.match(/Copper \\d+ · Light \\d+ · Step \\d+ · Troops \\d+/)?.[0]||null,jsErrorCount:0}})())`);
 await cmd('Runtime.enable');await cmd('Page.enable');

 const W=+(process.env.W||390),H=+(process.env.H||844),out={viewport:[W,H]};
 await cmd('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:W<600});
 await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 await cmd('Emulation.setFocusEmulationEnabled',{enabled:true});
 const SAB=process.env.SABOTAJE||null;
 if(SAB==='hueco'){const orig=server.listeners('request')[0];server.removeAllListeners('request');server.on('request',(req,res)=>{if(new URL(req.url,'http://l').pathname==='/game/deep_preload.js'){let t=readFileSync(resolve(PUBLIC,'game/deep_preload.js'),'utf8');t=t.replace(/,\s*'silent_tide\.js'/,'');res.writeHead(200,{'content-type':'text/javascript'});res.end(t);return}orig(req,res)});}
 await cmd('Network.enable');if(process.env.RTT)await cmd('Network.emulateNetworkConditions',{offline:false,latency:+process.env.RTT,downloadThroughput:(+(process.env.KBPS||6400))*128,uploadThroughput:750*128});
 const REQ=new Map(),COUNT=new Map();ws.addEventListener('message',m=>{const d=JSON.parse(m.data);if(d.method!=='Network.requestWillBeSent')return;let u;try{u=new URL(d.params.request.url)}catch{return}if(u.protocol==='data:')return;const p=u.pathname;COUNT.set(p,(COUNT.get(p)||0)+1);const st=d.params.initiator&&d.params.initiator.stack;const f=st&&(st.callFrames[0]||(st.parent&&st.parent.callFrames[0]));let par=null;try{par=f?new URL(f.url).pathname:d.params.initiator&&d.params.initiator.url?new URL(d.params.initiator.url).pathname:null}catch{}if(!REQ.has(p))REQ.set(p,par)});
 await cmd('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/openworld/?capital-only=1'});
 await wait(+(process.env.WAITMS||9000));
 const html=readFileSync(resolve(PUBLIC,'openworld/index.html'),'utf8'),page=new Set([...html.matchAll(/src="(\/game\/[^"]+)"/g)].map(m=>m[1]));
 const deep=JSON.parse(await ev("JSON.stringify(window.AtlasDeepPreload?AtlasDeepPreload.DEEP:null)"));assert(deep,'the second wave never loaded');
 const listed=new Set((deep||[]).map(u=>'/game/'+u));
 const loose=[...REQ.keys()].filter(p=>/^\/game\/.+\.(js|css)$/.test(p)&&!page.has(p)&&!listed.has(p)&&p!=='/game/deep_preload.js'&&!/\/game\/(openworld_online|landing)\.css$/.test(p));
 out.loose=loose;assert(!loose.length,'pieces loaded after the page that the second wave does not name: '+loose.join(' '));
 out.twice=[...COUNT.entries()].filter(([p,n])=>n>1&&p.startsWith('/game/')).map(([p,n])=>p+'×'+n);assert(!out.twice.length,'game pieces fetched twice: '+out.twice.join(' '));
 const depth=u=>{let d=0,x=u,seen=new Set();while(REQ.get(x)&&!seen.has(x)){seen.add(x);x=REQ.get(x);d++;}return d};
 out.maxDepth=Math.max(...[...REQ.keys()].filter(p=>p.startsWith('/game/')).map(depth));assert(out.maxDepth<=4,'a game piece sits '+out.maxDepth+' requests deep');
 const t=JSON.parse(await ev("JSON.stringify((()=>{const n=performance.getEntriesByType('navigation')[0],e=performance.getEntriesByType('resource').filter(x=>new URL(x.name).pathname.startsWith('/game/'));return {dcl:Math.round(n.domContentLoadedEventEnd),lastGame:Math.round(Math.max(...e.map(x=>x.responseEnd)))}})())"));out.timing=t;
 console.log(JSON.stringify({piece:'deep_preload_browser',sabotage:SAB,out,failures,receipt:failures.length?'RED':'GREEN'}));
 process.exitCode=failures.length?1:0;
}
main().catch(e=>{console.log(JSON.stringify({piece:'deep_preload_browser',error:String(e&&e.stack||e).slice(0,600)}));process.exitCode=1}).finally(()=>{try{ws&&ws.close()}catch{}try{chrome&&chrome.close()}catch{}try{server&&server.close()}catch{}setTimeout(()=>process.exit(process.exitCode||0),200)});
