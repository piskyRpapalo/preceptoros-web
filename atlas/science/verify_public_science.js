function verifyPublicScience(api,read,F,A){
  const assert=(b,s)=>{if(!b)throw Error(s)},results=[];
  const check=(name,b)=>{assert(b,name);results.push(name)};
  const card=api.labComparison(read),v=api.scienceViews(read,F,A);
  check("verified historical card",card.state==="HISTORICAL");
  check("original validator and reader",v.state==="DECLARED"&&v.bytes<1024&&v.text===v.speech.text&&v.text===v.machine.sentence);
  check("same numeric points",JSON.stringify(v.plot.points)===JSON.stringify(card.points));
  check("untrusted caller card rejected",api.scienceViews({...card,points:[{id:"fake",value:9000}]},F,A).state==="NO_DATA");
  check("absent loader rejected",api.scienceViews(null,F,A).state==="NO_DATA");
  check("private source rejected",api.scienceViews(s=>({...read(s),visibility:"private"}),F,A).state==="NO_DATA");
  check("changed blob rejected",api.scienceViews(s=>({...read(s),blob:"different"}),F,A).state==="NO_DATA");
  check("invalid Acho rejected",api.scienceViews(read,F,{...A,valida:()=>({ok:false,bytes:100})}).state==="NO_DATA");
  return results;
}
