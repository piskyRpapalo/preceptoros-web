'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');const crypto=require('node:crypto');
const game=path.resolve(__dirname,'../../../../public/game');
const town=require(game+'/town_plan.js'), chunks=require(game+'/map_chunks.js');
const digest=(bytes)=>crypto.createHash('sha256').update(bytes).digest('hex');
const dir=path.resolve(game,'../map');
const chart=JSON.parse(fs.readFileSync(path.join(dir,'chart.json')));
const list=chart.chunks.flatMap(entry=>{
  const bytes=fs.readFileSync(path.join(dir,'chunks',entry.id+'.'+entry.sha256.slice(0,8)+'.json'));
  assert.equal(bytes.length,entry.bytes);assert.equal(digest(bytes),entry.sha256);
  return JSON.parse(bytes).cells;
});
const world=()=>({cells:{list,at:Object.fromEntries(list.map(c=>[c[0]+','+c[1],c]))}});
const tuples=(marks)=>marks.map(({q,r,id})=>[q,r,id]);
const loopback=new URL('http://127.0.0.1:8123/openworld/?capital-preview=1');
const legacyWeb=new URL('https://preview.invalid/openworld/?capital-preview=1');
const canonicalWeb=new URL('https://preceptoros.org/openworld/');
function globals(url,built,installed=true) {
  Object.defineProperty(global,'location',{configurable:true,value:url});
  const audit=[];
  global.localStorage={getItem(key){ audit.push(key);assert.equal(key,'preceptoros.built');return built === undefined ? null : JSON.stringify(built); },
    setItem(){throw Error('migration must not write storage');},removeItem(){throw Error('migration must not delete storage');}};
  global.AtlasCapitalCity={installed};
  return audit;
}
test('activation only on canonical HTTPS origin or explicit loopback, with renderer installed',()=>{
  for(const candidate of [legacyWeb,new URL('http://127.0.0.1:8123/?capital-preview=0'),new URL('http://127.0.0.1.evil.invalid/?capital-preview=1'),new URL('file:///teardown?capital-preview=1')]) {
    assert.equal(town.cityPreview(candidate),false);
  }
  assert.equal(town.cityPreview(loopback),true);
  assert.equal(town.cityPreview(canonicalWeb),true);
  globals(legacyWeb,[]);const w=world();chunks.landmarks(w);
  assert.equal(w.markList.filter(m=>m.capital).length,9);assert.equal(w.capitalPreview,undefined);
  globals(canonicalWeb,[],false);const waiting=world();chunks.landmarks(waiting);
  assert.equal(waiting.markList.filter(m=>m.capital).length,9);assert.equal(waiting.capitalPreview,undefined);
  globals(canonicalWeb,[],true);chunks.landmarks(waiting);
  assert.equal(waiting.markList.filter(m=>m.capital).length,0);assert.equal(waiting.capitalPreview,true);
});
test('cold and returning clients show 0 old placements; all 72 NPC tuples and Node 0 remain',()=>{
  globals(legacyWeb,[]);
  const returned=world();chunks.landmarks(returned);
  const old=structuredClone(returned.markList.filter(m=>m.capital));
  assert.equal(digest(JSON.stringify(tuples(old))),'3a66255fb8125bef0e938addc5fa24d3a7b1903c8e7cbaf53308a674c4a684a0');
  const npc=returned.markList.find(m=>m.fog);npc.won=true;npc.fog=false;
  const oldSquare=returned.city['0,0'];
  const built=Object.freeze([...old.map(Object.freeze),Object.freeze({q:2,r:1,id:'hostel',own:true})]);
  const before=JSON.stringify(built), audit=globals(loopback,built);
  chunks.landmarks(returned);
  const fresh=world();chunks.landmarks(fresh);
  for(const w of [fresh,returned]) {
    assert.equal(w.capitalPreview,true);assert.equal(w.capitalPreviewCause,'');
    assert.equal(w.markList.filter(m=>m.capital).length,0);
    assert.equal(w.city['-26,25'],1);assert.equal(w.city['0,0'],oldSquare);
    assert.equal(w.marks['0,0'],undefined); // real node tower is not a map-landmark record
    assert.equal(w.marks['2,1'].own,true);assert.equal(w.marks['2,1'].id,'hostel');
    assert.equal(digest(JSON.stringify(tuples(w.markList.filter(m=>!m.own)))),'b2ed08932b7493f7828867e52a17a1e4f4928927d7ab004c468f7128457f9685');
  }
  const wonKey=npc.q+','+npc.r;assert.equal(returned.marks[wonKey].won,true);assert.equal(fresh.marks[wonKey].won,undefined);
  assert.equal(JSON.stringify(built),before);
  const retained=returned.marks; chunks.landmarks(returned); assert.equal(returned.marks,retained);assert.equal(audit.length,2);
});
test('an exact owned or unmarked old-slot collision keeps the preview off instead of silently archiving it',()=>{
  for(const save of [{q:-29,r:28,id:'hostel',own:true},{q:-29,r:28,id:'hostel'}]) {
    globals(loopback,[save]);const w=world();chunks.landmarks(w);
    assert.equal(w.capitalPreview,false);assert.equal(w.capitalPreviewCause,'retired_placement_ambiguous');
    assert.equal(w.markList.filter(m=>m.capital).length,9);
  }
});
test('trusted render hook does not paint an unresolved migration',()=>{
  const renderer=require(game+'/capital-preview.js');
  assert.equal(renderer.draw(null,{world:{capitalPreview:false}}),false);
  assert.equal(renderer.draw(null,{world:{}}),false);
});
test('Places relabels exactly the eight canonical places as services without losing their actions or custom places',()=>{
  const sheet=require(game+'/building_sheet.js');
  const doc=structuredClone(require(game+'/building_interiors.json'));
  doc.buildings.push({id:'visitor-garden',name:'My garden',role:'visitor destination',options:[]});
  const ordinary=sheet.model(doc,null,false), preview=sheet.model(doc,null,true);
  assert.equal(ordinary.items.filter(x=>x.service).length,0);
  assert.equal(preview.items.filter(x=>x.service).length,8);
  assert.deepEqual(preview.items.map(x=>x.id),ordinary.items.map(x=>x.id));
  assert.deepEqual(preview.items.at(-1),ordinary.items.at(-1));
  assert.equal(preview.title,'Capital · places and services');
  for(const entry of preview.items.filter(x=>x.service)) {
    assert.match(entry.label,/ · service · /);const old=sheet.model(doc,entry.id,false);
    const menu=sheet.model(doc,entry.id,true,true);
    assert.deepEqual(menu.items,old.items);
    assert.match(menu.title,/ · service$/);
    assert.equal(sheet.model(doc,entry.id,true,false).title,old.title); // direct non-Capital map entry retained
  }
  const customRole={id:'hostel',name:'Custom hostel destination',role:'guest place',options:[]};
  const custom=sheet.model({buildings:[customRole]},null,true).items[0];
  assert.equal(custom.service,false);assert.equal(custom.name,customRole.name);
});
test('Only the Claude v2 tower and dome paint, without effects even without reduced motion',()=>{
  const vm=require('node:vm');
  const src=fs.readFileSync(game+'/capital-preview.js','utf8');
  const {createHash}=require('node:crypto');
  const gradient={addColorStop(...args){calls.push(['stop',...args]);}};
  const calls=[];
  const ctx=()=>new Proxy({canvas:{width:900,height:700}}, {get(t,k){
    if(k in t) return t[k];
    if(k.toString().startsWith('create'))return (...a)=>{calls.push([k,...a]);return gradient;};
    return (...args)=>calls.push([k,...args]);
  },set(t,k,v){calls.push(['set',k,typeof v==='object'?'gradient':v]);return Reflect.set(t,k,v);}});
  let frames=0, clockReads=0, baseDraws=0, reduce=false;
  const root={AtlasComicTokens:require(game+'/comic_tokens.js'),AtlasTownPlan:town,AtlasMapFog:{draw(){baseDraws++;return 'base';}},
    requestAnimationFrame(){frames++;},performance:{now(){clockReads++;return clockReads*1123;}},
    matchMedia:()=>({matches:reduce}),document:{documentElement:{dataset:{acho:'dark'}},
      createElement(tag){assert.equal(tag,'canvas');return {getContext:ctx};}}};
  vm.runInNewContext(src,{window:root});
  const city=root.AtlasCapitalCity, Q=town.CAPITAL.q, R=town.CAPITAL.r;
  const V={P:(q,r)=>({x:(q-Q)*40,y:(r-R)*40}),turn:(x,y)=>({x,y}), G:{cx:450,cy:350,k:1},
    world:{...world(),capitalPreview:true},height:()=>0,HSTEP:2};
  const output=ctx();
  assert.equal(root.AtlasMapFog.draw(output,V),'base');
  assert.equal(city.cache.bakes,1); assert.ok(calls.length>100);
  const fingerprint=()=>createHash('sha256').update(JSON.stringify(calls.map(([k,...a])=>[k,...a.map(v=>typeof v==='object'?'canvas':v)]))).digest('hex');
  // Same ordered paths, CSS colour strings and canvas operations as the approved pre-token painter.
  assert.equal(fingerprint(),'a7401f7a84c367e8efbb4a37f8e3773cfc7b8270b8f5349a3aa343649965182f');
  assert.equal(calls.filter(([op])=>op==='createRadialGradient').length,2); // one drop shadow per block
  assert.ok(calls.filter(([op])=>op==='stop').every(([, ,c])=>c.startsWith('rgba(3,12,22,')));
  assert.equal(calls.filter(([op])=>op==='arc').length,1); // only the dome's specular geometry
  assert.ok(!calls.some(([op])=>op==='fillText'||op==='strokeText'));
  calls.length=0;assert.equal(root.AtlasMapFog.draw(output,V),'base');
  const ordinary=calls.map(([k,...a])=>[k,...a.map(v=>typeof v==='object'?'canvas':v)]);
  reduce=true;calls.length=0;assert.equal(root.AtlasMapFog.draw(output,V),'base');
  assert.deepEqual(calls.map(([k,...a])=>[k,...a.map(v=>typeof v==='object'?'canvas':v)]),ordinary);
  assert.equal(city.cache.bakes,1);assert.equal(baseDraws,3);assert.equal(frames,0);assert.equal(clockReads,0);
});

test('Places launcher identifies services only in a resolved preview; prefix is preserved',()=>{
  const vm=require('node:vm');
  const src=fs.readFileSync(game+'/capital-preview.js','utf8');
  const old='Capital: the way there and its buildings';
  const next='Capital: the way there and its services';
  const button={title:old,label:'Places · '+old,getAttribute(){return this.label;},setAttribute(_,v){this.label=v;}};
  const root={AtlasMapFog:{draw(){}},document:{getElementById(id){assert.equal(id,'gp-town');return button;}}};
  vm.runInNewContext(src,{window:root});
  root.AtlasCapitalCity.draw(null,{world:{capitalPreview:true}});
  assert.equal(button.title,next);assert.equal(button.label,'Places · '+next);
  root.AtlasCapitalCity.draw(null,{world:{capitalPreview:false}});
  assert.equal(button.title,old);assert.equal(button.label,'Places · '+old);
});

test('unreadable legacy saves keep the map on known behavior instead of losing records',()=>{
  globals(canonicalWeb,{old:true});const w=world();chunks.landmarks(w);
  assert.equal(w.capitalPreview,false);assert.equal(w.capitalPreviewCause,'legacy_save_unavailable');
  assert.equal(w.markList.filter(m=>m.capital).length,9);
  globals(canonicalWeb,[]);global.localStorage.getItem=()=>{throw new Error('unavailable');};
  const u=world();chunks.landmarks(u);
  assert.equal(u.capitalPreview,false);assert.equal(u.capitalPreviewCause,'legacy_save_unavailable');
});
