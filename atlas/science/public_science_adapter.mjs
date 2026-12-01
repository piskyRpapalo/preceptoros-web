// Read-only presentation adapter. Topic keys group ORC05 catalog; they are not new action IDs.
// Host loader must verify exact public byte membership independently, not trust model data.
const TOPICS = Object.freeze({
  "lab": {
    "topic": "lab",
    "label": "LAB",
    "repository": "piskyRpapalo/lab",
    "path": "benchmarks/README.md",
    "commit": "41a89d59121f4b1e7341a4bcc08a5b3dfcb1191c",
    "blob": "184338faafc7f81f90b2163078f9eb8d30a143fd",
    "cause": "fresh_experiment_endpoint_not_verified"
  },
  "native": {
    "topic": "native",
    "label": "Native intelligence",
    "repository": "piskyRpapalo/preceptoros-web",
    "path": "public/models/web-node/manifest.json",
    "commit": "bd5b78ac943feb00e40e8bd98e6734fa44fe3ae1",
    "blob": "94c33954263e2abaca9e43dfcce9726c25c1d442",
    "cause": "native_H_identity_runtime_and_release_rights_unverified"
  },
  "mcp": {
    "topic": "mcp",
    "label": "MCP",
    "repository": "piskyRpapalo/study",
    "path": "08-ai-fluency.md",
    "commit": "e9a504b542ff59222f26d1f4e0237b10aa8cb3dc",
    "blob": "c8deccd9e04248dfe284ab9770b08a8b4e829433",
    "cause": "public_authenticated_mcp_route_unverified"
  },
  "metaharness": {
    "topic": "metaharness",
    "label": "MetaHarness",
    "repository": "piskyRpapalo/lab",
    "path": "benchmarks/receipts/20261112-meta-harness-summary.md",
    "commit": "41a89d59121f4b1e7341a4bcc08a5b3dfcb1191c",
    "blob": "128bc44bec9bdd0f1e5862f09faf878848c4c414",
    "cause": "public_delegation_route_unverified"
  },
  "energy": {
    "topic": "energy",
    "label": "Rack Energy",
    "repository": "piskyRpapalo/lab",
    "path": "ENERGY_BUDGET.md",
    "commit": "41a89d59121f4b1e7341a4bcc08a5b3dfcb1191c",
    "blob": "ddaf227be1f3050b470fc0f8270cc91f74e506b4",
    "cause": "calibrated_public_energy_measurement_unavailable"
  },
  "knowledge": {
    "topic": "knowledge",
    "label": "Knowledge",
    "repository": "piskyRpapalo/study",
    "path": "README.md",
    "commit": "e9a504b542ff59222f26d1f4e0237b10aa8cb3dc",
    "blob": "4e7fc5f05493cd92f329fa36dbb404e8dcbda2d3",
    "cause": "interactive_knowledge_adapter_unverified"
  },
  "collaboration": {
    "topic": "collaboration",
    "label": "Collaboration",
    "repository": "piskyRpapalo/preceptoros-public-mesa",
    "path": "CATALOG.md",
    "commit": "4ea755f22d3c87cf45cb7bfaa4ac9f126576a9bb",
    "blob": "55d67629257d997ff73a03ab91a37f3a90e953fe",
    "cause": "authenticated_collaboration_transaction_unverified"
  }
});
const BENCH = Object.freeze({
  "repository": "piskyRpapalo/lab",
  "path": "benchmarks/bench_20261011/bench_20261011_resultados.json",
  "commit": "41a89d59121f4b1e7341a4bcc08a5b3dfcb1191c",
  "blob": "52550ef86f0e0c49be3aec716ab7bd201beefa83"
});
const denied = cause => ({state:'NO_DATA',cause,authorizesEffect:false});
const exact = (x,k) => x && typeof x==='object' && !Array.isArray(x) && Object.keys(x).length===k.length && k.every(a=>Object.hasOwn(x,a));
function trustedRead(source,readPinnedPublic) {
  if(typeof readPinnedPublic!=='function')return null;
  try {
    const r=readPinnedPublic({...source});
    return r && r.visibility==='public' && r.commit===source.commit && r.blob===source.blob && typeof r.content==='string' && r.content.length<=262144 ? r : null;
  } catch { return null; }
}
export function cityTopic(intent,readPinnedPublic) {
  if(!exact(intent,['topic']) || typeof intent.topic!=='string' || !Object.hasOwn(TOPICS,intent.topic))return denied('unknown_city_topic');
  const t=TOPICS[intent.topic],r=trustedRead(t,readPinnedPublic);
  if(!r)return denied('public_source_unverified_or_changed');
  return {state:'DECLARED',topic:t.topic,label:t.label,source:{repository:t.repository,path:t.path,commit:t.commit,blob:t.blob},
    href:'https://github.com/'+t.repository+'/blob/'+t.commit+'/'+t.path,
    connection:denied(t.cause),authorizesEffect:false};
}
// Historical reported aggregates, not new inference, extrapolation or fabricated samples.
export function labComparison(readPinnedPublic) {
  const r=trustedRead(BENCH,readPinnedPublic);if(!r)return denied('benchmark_source_unverified');
  let d;try {d=JSON.parse(r.content)}catch{return denied('benchmark_json_invalid')}
  if(d?.fecha!=='2026-10-11'||!Array.isArray(d.modelos))return denied('benchmark_scope_invalid');
  const a=d.modelos.filter(x=>x?.modelo==='embeddinggemma-2 Q8_0');
  if(a.length!==1)return denied('benchmark_model_ambiguous');
  const m=a[0],v=m.pp512_tok_s;
  if(m.estado!=='MEDIDO'||!exact(v,['ngl99','ngl0'])||![v.ngl99,v.ngl0].every(x=>typeof x==='number'&&Number.isFinite(x)&&x>0)||
    typeof m.como!=='string'||!m.como.includes('-p 512 -n 0 -r 2 --embeddings 1'))return denied('benchmark_measurement_unavailable');
  const points=[{id:'ngl99',value:v.ngl99},{id:'ngl0',value:v.ngl0}];
  const sentence='Historical LAB 2026-10-11: embeddinggemma-2 Q8_0, prompt 512, embeddings; ngl99 '+v.ngl99+' tokens/s; ngl0 '+v.ngl0+' tokens/s. Two repetitions declared; not live.';
  return {state:'HISTORICAL',observedDate:d.fecha,metric:'embedding_throughput',unit:'tokens/s',scope:{model:m.modelo,promptTokens:512,repetitionsDeclared:2,statistic:'reported_aggregate'},points,sentence,source:{...BENCH},authorizesEffect:false};
}
export function scienceViews(readPinnedPublic,frames,acho) {
  const card=labComparison(readPinnedPublic);
  if(card?.state!=='HISTORICAL'||!Array.isArray(card.points)||typeof card.sentence!=='string'||!frames?.stateFrame||!acho?.valida||!acho?.lee)return denied('science_projection_unavailable');
  const f=frames.stateFrame({id:'lab.bench.20261011.embedding',sentence:card.sentence,waves:[]});f.seal='STATIC';f.evidence='HISTORICAL';f.source=card.source.blob;
  const verdict=acho.valida(f,{ink:true,paper:true,cyan:true,ocean:true});
  if(!verdict.ok||verdict.bytes>=1024||f.change[0]!==card.sentence||f.atoms[0].r!==card.sentence||!acho.lee(f).alt.includes(card.sentence))return denied('acho_parity_or_budget');
  return {state:'DECLARED',text:card.sentence,speech:{text:card.sentence,audioGenerated:false},plot:{points:card.points,unit:card.unit,baseline:0},machine:card,frame:f,bytes:verdict.bytes,playbackAuthorized:false,authorizesEffect:false};
}
