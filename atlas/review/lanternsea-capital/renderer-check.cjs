const {readFileSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=readFileSync(process.argv[2],'utf8');
let frame=0, calls=0, base=0, time=0, still=true;
function ctx(canvas){let gradient={addColorStop(){}};return new Proxy({canvas}, {get(t,k){if(k in t)return t[k]; if(k.toString().startsWith('create'))return ()=>gradient; return (...args)=>{assert.ok(args.filter(x=>typeof x==='number').every(Number.isFinite),[k,...args]); if(k==='ellipse'){assert.ok(args[2]>0 && args[3]>0, ['invalid ellipse radius',...args]);} calls++;};}});}
const root={AtlasTownPlan:{CAPITAL:{q:-26,r:25}}, AtlasMapFog:{draw(){base++;return 13;}},performance:{now:()=>time},matchMedia:()=>({matches:still}),requestAnimationFrame:()=>frame++,document:{documentElement:{dataset:{acho:'dark'}},createElement(t){assert.equal(t,'canvas');return {width:0,height:0,getContext(){return ctx(this);}};}}};
vm.runInNewContext(src,{window:root});
const city=root.AtlasCapitalCity, Q=-26,R=25,npc=Array.from({length:72},(_,i)=>({id:i}));Object.freeze(npc);const V={P:(q,r)=>({x:(q-Q)*40,y:(r-R)*40}),turn:(x,y)=>({x,y}), G:{cx:450,cy:350,k:1},world:{cells:{at:{}},markList:npc},height:()=>0,HSTEP:2}, c=ctx({width:900,height:700});
assert.equal(city.halls().length,5);
assert.equal(city.coral(418,3).length,15);
assert.equal(JSON.stringify(city.sunflower(70,.4)),JSON.stringify(city.sunflower(70,.4)));
assert.equal(city.installed,true);
const wrapped=root.AtlasMapFog.draw;vm.runInNewContext(src,{window:root});assert.equal(root.AtlasMapFog.draw,wrapped);
assert.equal(root.AtlasMapFog.draw(c,V),13);assert.ok(calls>100);assert.equal(base,1);assert.equal(city.cache.bakes,1);
time=4000;assert.equal(root.AtlasMapFog.draw(c,V),13);assert.equal(city.cache.bakes,1);assert.equal(frame,0);
root.document.documentElement.dataset.acho='light';assert.equal(city.draw(c,V),true);assert.equal(city.cache.bakes,2);
assert.equal(city.draw(c,{...V,G:{...V.G,cx:-10000}}),false);
for (const angle of [0,45,90,135,180,225,270,315]) {
  const rad=angle*Math.PI/180, cos=Math.cos(rad), sin=Math.sin(rad);
  const turned={...V,G:{...V.G,angle},turn:(x,y)=>({x:x*cos-y*sin,y:.5*(x*sin+y*cos)})};
  assert.equal(city.draw(c,turned),true,'rotate the hall domes at '+angle);
}

assert.equal(V.world.markList.length,72);assert.equal(V.world.markList,npc);
still=false;root.AtlasMapFog.draw(c,V);root.AtlasMapFog.draw(c,V);assert.equal(frame,1);
assert.ok(!/\b(fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB)\b/.test(src));
console.log('PASS isolated: pure math; finite canvas coordinates, idempotent install, cache reuse/light invalidation, no offscreen rendering, reduced motion/no duplicate RAF, 72 marks untouched, no network/storage. Not a real browser or migration test.');
