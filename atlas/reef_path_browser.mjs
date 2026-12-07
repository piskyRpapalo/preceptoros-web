// reef_path_browser.mjs · the reef path (Super Prompt V2.1, 2026-12-07) on the real game, in real Chromium: sign the
// visit, take the beacon, summon one wave, wait for the real hatch (20 s, tc1), and meet the Echo Conch. Laws: the conch
// opens after the hatch with focus on the first choice; a wrong outline says both point counts and the path goes to
// Recover; the right one fills in, names the role from reef_roles.js and the path moves to «meet»; Events (echo_feed)
// holds the path's lines; Escape gives focus back; the panel never covers the top third of the screen. Then the
// threshold of a guardian house shows the guardian, their roles and one piece of advice. SABOTAJE=nofocus is red. Then the fight at the pilot house, the recovery loop played to a win, the loot and Continue (LOOP=0 stops at the threshold).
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
 await cmd('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/openworld/'});
 assert(await until('!!window.AtlasFirstAdventure&&!!document.getElementById("visitor-start")',12000),'no visitor entry');
 assert(await until('!!window.AtlasReefPath&&!!window.AtlasEchoConch&&!!window.AtlasGuardianRitual',15000),'the reef path pieces did not load');
 out.atStart=await ev('JSON.parse(document.getElementById("surface").dataset.path||"{}").main');
 await ev('document.getElementById("visitor-start").click()');await wait(250);
 await ev('document.getElementById("welcome-play").click()');
 assert(await until("document.getElementById('fa')?.dataset.step==='meet'",12000),'no meet after Play');
 await ev("document.getElementById('fa-ok').click()");
 assert(await until("document.getElementById('visitor-play')?.textContent?.includes('Copper 100')",9000),'no beacon copper');
 if(await ev("!document.getElementById('visitor-summon-tc1')||!document.getElementById('visitor-summon-tc1').offsetParent"))await ev("document.querySelector('.cats [data-cat=Army]')?.click()");
 await until("!!document.getElementById('visitor-summon-tc1')",4000);
 await ev("document.getElementById('visitor-summon-tc1').click()");
 assert(await until("document.getElementById('visitor-play')?.textContent?.includes('Copper 50 ·')",7000),'no summon');
 out.afterSummon=await ev('JSON.parse(document.getElementById("surface").dataset.path||"{}").main');
 // the real hatch: 20 s for tc1; its card is pressed as a player would
 let hatched=false;for(let i=0;i<70&&!hatched;i++){await wait(500);const r=await ev("(()=>{const b=document.querySelector('#stage > .revela .revela-ok');if(b){b.click();return 'pressed'}return document.getElementById('ec')?'conch':''})()");if(r==='conch')hatched=true;}
 assert(hatched,'the Echo Conch never opened after the hatch'); await wait(300);
 const ec=JSON.parse(await ev(`JSON.stringify((()=>{const p=document.getElementById('ec'),r=p.getBoundingClientRect(),a=document.activeElement;return {state:p.dataset.ecState,focus:a&&a.dataset&&a.dataset.pick||a&&a.id||a&&a.tagName,top:Math.round(r.top),bottom:Math.round(r.bottom),h:innerHeight,w:Math.round(r.width),picks:[...p.querySelectorAll('.ec-pick')].map(b=>Math.round(b.getBoundingClientRect().height)),hscroll:document.scrollingElement.scrollWidth>document.scrollingElement.clientWidth}})())`));
 out.conch=ec;
 assert(ec.state==='asking','the conch does not ask: '+ec.state);assert(ec.focus==='A','focus is not on the first choice: '+ec.focus);
 assert(ec.top>=Math.round(H/3)-4,'the conch covers the top third of the map: top '+ec.top);assert(ec.bottom<=H,'the conch falls off the screen');
 assert(ec.picks.every(x=>x>=48),'a choice is under 48 px: '+ec.picks);assert(!ec.hscroll,'horizontal scroll');
 // Later is never lost: Escape before choosing leaves «Echo Conch» in the Army panel, and Enter on it asks again
 const key=async k=>{for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',Object.assign({type,key:k,code:k,windowsVirtualKeyCode:k==='Escape'?27:13},k==='Enter'&&type==='keyDown'?{text:'\r'}:{}));};
 await key('Escape');await wait(150);
 out.later=JSON.parse(await ev("JSON.stringify({gone:!document.getElementById('ec'),again:!!document.querySelector('#voices #ec-open'),focus:document.activeElement&&(document.activeElement.id||document.activeElement.tagName)})"));
 assert(out.later.gone&&out.later.again,'after Later there is no way back to the conch: '+JSON.stringify(out.later));assert(out.later.focus&&out.later.focus!=='BODY','focus is lost after Later');
 await ev("document.getElementById('ec-open').focus()");await key('Enter');await wait(500);
 out.again=await ev("(()=>{const p=document.getElementById('ec'),a=document.activeElement;return p?p.dataset.ecState+':'+(a&&a.dataset&&a.dataset.pick||a&&a.id):'none'})()");
assert(out.again==='asking:A','the conch does not open again from Army: '+out.again);
 // the wrong one first, then the right one: which is which is known from the conch's own pure lineup of the real troop
 const pickWrong=await ev(`(()=>{const p=document.getElementById('ec');for(const b of p.querySelectorAll('.ec-pick')){b.click();if(p.dataset.ecState==='missed')return b.dataset.pick;if(p.dataset.ecState==='known')return 'known:'+b.dataset.pick}return null})()`);
 out.firstTry=pickWrong;
 if(!/^known/.test(pickWrong||'')){
  out.missedSay=await ev("document.querySelector('#ec .ec-say').textContent");
  assert(/has \d+ points; your card has \d+/.test(out.missedSay),'a miss does not say both point counts: '+out.missedSay);
  out.pathOnMiss=JSON.parse(await ev('document.getElementById("surface").dataset.path')).state;
  assert(out.pathOnMiss==='Recover','a miss does not put the path in Recover: '+out.pathOnMiss);
  await ev(`(()=>{const p=document.getElementById('ec');for(const b of p.querySelectorAll('.ec-pick')){b.click();if(p.dataset.ecState==='known')return 1}})()`);
 }
 await wait(100);
 const known=JSON.parse(await ev(`JSON.stringify((()=>{const p=document.getElementById('ec');return {state:p.dataset.ecState,role:p.dataset.role,say:p.querySelector('.ec-say').textContent,cap:p.querySelector('.ec-cap').textContent,picksOff:[...p.querySelectorAll('.ec-pick')].map(b=>b.disabled?(b.getAttribute('aria-pressed')==='true'?'yours':'off'):'on').join(','),focus:document.activeElement&&document.activeElement.id,path:JSON.parse(document.getElementById('surface').dataset.path)}})())`));
 out.known=known;
 assert(known.state==='known'&&/^(shell|pincer|current|ink|singer)$/.test(known.role||''),'the right outline does not name a role: '+JSON.stringify(known));
 assert(/Role: (Shell|Pincer|Current|Ink|Singer) · Skill: /.test(known.say),'the words do not say role and skill: '+known.say);assert(/^(off|yours),(off|yours),(off|yours)$/.test(known.picksOff)&&known.picksOff.split('yours').length===2,'after the choice the outlines still look pickable: '+known.picksOff);assert(/role: (Shell|Pincer|Current|Ink|Singer)$/.test(known.cap),'the card still says the role is unknown: '+known.cap);
 assert(known.focus==='ec-done','focus does not move to Continue');assert(known.path.main==='meet','the path did not move to meet: '+JSON.stringify(known.path));
 const shot=await cmd('Page.captureScreenshot',{format:'png'});if(process.env.SHOT)(await import('node:fs')).writeFileSync(process.env.SHOT,Buffer.from(shot.result.data,'base64'));
 await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 out.closed=await ev("!document.getElementById('ec')");assert(out.closed,'Escape does not close the conch');
 out.focusBack=await ev("document.activeElement&&(document.activeElement.id||document.activeElement.tagName)");assert(out.focusBack&&out.focusBack!=='BODY','focus is lost after closing: '+out.focusBack);
 out.events=await ev("(window.AtlasEchoFeed&&AtlasEchoFeed.list?AtlasEchoFeed.list():[]).filter(e=>e.kind==='path').map(e=>e.line)");
 assert((out.events||[]).length>=3,'Events does not hold the path lines: '+JSON.stringify(out.events));
 // the threshold: open the Customs from Places (the sheet), the ritual block is there with roles and advice
 await ev("document.getElementById('gp-town')?.click()");await wait(600);
 await ev(`(()=>{const c=[...document.querySelectorAll('#building-sheet .bs-card')].find(x=>/^Customs/.test(x.textContent));c&&c.click();return !!c})()`);
 await until("!!document.getElementById('bs-ritual')",6000);
 out.ritual=await ev("(()=>{const r=document.getElementById('bs-ritual');return r?{state:r.dataset.ritual,house:r.dataset.house,counsel:r.dataset.counsel,text:r.textContent.slice(0,300)}:null})()");
 assert(out.ritual&&out.ritual.state==='threshold'&&/Threshold · /.test(out.ritual.text)&&/Their waves: /.test(out.ritual.text),'no threshold ritual at the Customs: '+JSON.stringify(out.ritual));
 if(process.env.LOOP!=='0'){ // LOOP=0 stops at the threshold (the other widths)
 // the fight, with the one rule engine (visitor_battle.js): a loss is never a dead end, a win leaves copper and the path moves on
 await ev("window.__vb=null;document.getElementById('visitor-play').addEventListener('visitor:battle',e=>{window.__vb=e.detail||{}},{once:true});document.getElementById('bs-challenge')?.click();1");
 let vb=null;for(let i=0;i<80&&!vb;i++){await wait(500);vb=await ev("window.__vb&&JSON.stringify({won:!!(__vb.combat&&__vb.combat.gana==='asalto'),practice:!!__vb.practice,loot:__vb.lootLine||null})");}
 assert(vb,'the guardian challenge never ended in a result');vb=vb?JSON.parse(vb):{};out.fight=vb;await wait(400);
 out.afterFight=JSON.parse(await ev("document.getElementById('surface').dataset.path||'{}'"));
 assert(vb.won?['loot','continue'].includes(out.afterFight.main)||out.afterFight.done>=6:out.afterFight.main==='fight'&&out.afterFight.state==='Recover','the path does not follow the fight: '+JSON.stringify(out.afterFight));
 await ev("document.getElementById('gp-town')?.click()");await wait(600);
 await ev(`(()=>{const c=[...document.querySelectorAll('#building-sheet .bs-card')].find(x=>/^Customs/.test(x.textContent));c&&c.click();return !!c})()`);await wait(600);
 out.ritualAfter=await ev("(()=>{const r=document.getElementById('bs-ritual');return r?r.dataset.ritual+' · '+r.textContent.slice(0,200):null})()");
 assert(out.ritualAfter&&(vb.won?/^after/.test(out.ritualAfter):/^recover/.test(out.ritualAfter)),'the threshold does not read the fight: '+out.ritualAfter);
 // the recovery loop, played: claim quest copper, summon more waves, let them hatch, and challenge again until a win
 const copper=async()=>+(await ev("(/Copper (\\d+)/.exec(document.getElementById('visitor-play')?.textContent||'')||[0,0])[1]"));
 const challenge=async()=>{await ev("document.getElementById('gp-town')?.click()");await wait(600);
   await ev(`(()=>{const c=[...document.querySelectorAll('#building-sheet .bs-card')].find(x=>/^Customs/.test(x.textContent));c&&c.click();return !!c})()`);await wait(600);
   if(!(await ev("!!document.getElementById('bs-challenge')")))return {none:true};
   await ev("window.__vb=null;document.getElementById('visitor-play').addEventListener('visitor:battle',e=>{window.__vb=e.detail||{}},{once:true});document.getElementById('bs-challenge')?.click();1");
   let r=null;for(let i=0;i<80&&!r;i++){await wait(500);r=await ev("window.__vb&&JSON.stringify({won:!!(__vb.combat&&__vb.combat.gana==='asalto'),loot:__vb.lootLine||null})");}return r?JSON.parse(r):null;};
 out.tries=[];let won=vb.won;
 for(let a=0;a<5&&!won;a++){
   if(await ev("!document.getElementById('visitor-summon-tc1')||!document.getElementById('visitor-summon-tc1').offsetParent"))await ev("document.querySelector('.cats [data-cat=Army]')?.click()");await wait(300);
   await ev("[...document.querySelectorAll('li.quest.ready button')].forEach(b=>b.click());1");await wait(300);
   let n=0;while(n<3&&await copper()>=50){await ev("document.getElementById('visitor-summon-tc1')?.click()");await wait(700);n++;}
   for(let i=0;i<56;i++){await wait(500);const r=await ev("(()=>{const b=document.querySelector('#stage > .revela .revela-ok');if(b){b.click();return 'pressed'}const h=document.querySelector('[id^=visitor-hatch-]:not([disabled])');if(h){h.click();return 'hatch'}return ''})()");if(i>44&&!r)break;}
   await ev("[...document.querySelectorAll('li.quest.ready button')].forEach(b=>b.click());1");
   const r=await challenge();out.tries.push({summoned:n,copper:await copper(),won:r&&r.won,loot:r&&r.loot,none:r&&r.none});if(r&&r.won)won=true;
 }
 out.won=won;await wait(500);
 out.end=JSON.parse(await ev("document.getElementById('surface').dataset.path||'{}'"));
 assert(won,'the recovery loop never wins the pilot guardian: '+JSON.stringify(out.tries));
 assert(won&&out.end.done>=6&&['continue',null].includes(out.end.main),'a win does not reach loot: '+JSON.stringify(out.end));
 out.after=await ev("(()=>{document.getElementById('gp-town')?.click();return 1})()");await wait(600);
 await ev(`(()=>{const c=[...document.querySelectorAll('#building-sheet .bs-card')].find(x=>/^Customs/.test(x.textContent));c&&c.click();return !!c})()`);await wait(600);
 out.after=await ev("(()=>{const r=document.getElementById('bs-ritual');return r?r.dataset.ritual+' · '+r.textContent.slice(-160):null})()");
 assert(/^after/.test(out.after||''),'the threshold does not read the win: '+out.after);
 await ev("document.querySelector('#building-sheet .bs-bar > .bs-tool:last-child')?.click();1");await wait(300);
 out.next=await ev("(()=>{const b=document.getElementById('fa-ok');if(b&&b.offsetParent){b.focus();return 'fa-ok'}const q=document.getElementById('tb-quest');return q?'tb-quest':null})()");
 if(out.next==='fa-ok')await key('Enter');else await ev("document.getElementById('tb-quest')?.click();1");await wait(400);
 out.closedLoop=JSON.parse(await ev("document.getElementById('surface').dataset.path||'{}'"));
 assert(out.closedLoop.main===null&&out.closedLoop.done===7,'the loop does not close on continue: '+JSON.stringify(out.closedLoop)+' via '+out.next);
 out.lines=await ev("(window.AtlasEchoFeed&&AtlasEchoFeed.list?AtlasEchoFeed.list():[]).filter(e=>e.kind==='path').map(e=>e.line)");
 }
 console.log(JSON.stringify({piece:'reef_path_browser',sabotage:process.env.SABOTAJE||null,out,failures,receipt:failures.length?'RED':'GREEN'}));
 process.exitCode=failures.length?1:0;
}
main().catch(e=>{console.log(JSON.stringify({piece:'reef_path_browser',error:String(e&&e.stack||e).slice(0,600)}));process.exitCode=1}).finally(()=>{try{ws&&ws.close()}catch{}try{chrome&&chrome.close()}catch{}try{server&&server.close()}catch{}setTimeout(()=>process.exit(process.exitCode||0),200)});
