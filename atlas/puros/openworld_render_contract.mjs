// Offline composition of existing public sources. The host chooses the
// evidence source and runs any accepted action through its own controls.
const PUBLIC_ID = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const LINK = /^\/(?:openworld|get-the-app)\/#[-a-z0-9]+$/;
const NO_DATA = (cause) => ({ state: 'NO_DATA', cause });

function isPublicId(id) {
  return typeof id === 'string' && PUBLIC_ID.test(id) && !(id in Object.prototype);
}

export function projectWorld(raw, source, { readWorld, publicSummary }) {
  if (source !== 'publisher' && source !== 'fixture') return NO_DATA('unknown_world_source');
  if (source === 'publisher' && !publicSummary(raw).ok) {
    return NO_DATA('public_evidence_unavailable');
  }
  let world;
  try {
    world = readWorld(raw);
  } catch {
    return NO_DATA('public_state_invalid');
  }
  if (!world.colonia) return NO_DATA('public_colony_unavailable');
  const { nodes, buildings } = world.colonia;
  if (!nodes.every(({ id }) => isPublicId(id)) || !buildings.every(({ id }) => isPublicId(id))) {
    return NO_DATA('public_id_invalid');
  }
  const coverage = world.principalBuildingsCoverage;
  const state = source === 'fixture' ? 'SYNTHETIC' : 'MEASURED';
  return {
    state,
    nodes,
    buildings,
    principalBuildings: world.principalBuildings,
    principalBuildingsCoverage: coverage.estado === 'MEDIDO'
      ? { state, count: coverage.valor }
      : NO_DATA('persistent_building_evidence_unavailable'),
  };
}

export function proposeDestination(world, from, intent, findRoute) {
  if (world?.state !== 'MEASURED' && world?.state !== 'SYNTHETIC') {
    return NO_DATA('public_colony_unavailable');
  }
  if (!intent || Object.keys(intent).length !== 1 || !Object.hasOwn(intent, 'nodeId') ||
      !isPublicId(intent.nodeId) || !isPublicId(from)) return NO_DATA('invalid_destination_intent');
  const nodes = world.nodes;
  const to = intent.nodeId;
  if (!nodes.some(({ id }) => id === from) || !nodes.some(({ id }) => id === to)) {
    return NO_DATA('node_not_in_current_map');
  }
  const seals = Object.fromEntries(nodes.map(({ id }) => [id, 'LIVE']));
  const route = findRoute(nodes, seals, from, to);
  if (!route.ok) return NO_DATA('destination_unreachable');
  return {
    state: 'PROPOSED', evidence: world.state, nodeId: to, path: route.path,
    authorizesEffect: false,
  };
}

export function discoverLinks(inventory) {
  if (inventory?.version !== '2.0.0' || !Array.isArray(inventory.actions)) {
    return NO_DATA('public_link_inventory_unavailable');
  }
  const links = inventory.actions.map((action) => ({ id: action?.id, href: action?.deep_link }));
  if (!links.every(({ id, href }) => isPublicId(id) && typeof href === 'string' && LINK.test(href)) ||
      new Set(links.map(({ id }) => id)).size !== links.length) {
    return NO_DATA('public_link_inventory_invalid');
  }
  return { state: 'DECLARED', links, authorizesEffect: false };
}

export function readAchoFrame(frame, acho, bandNames) {
  const check = acho.valida(frame, bandNames);
  if (!check.ok) return NO_DATA('acho_frame_invalid');
  const { alt, oye } = acho.lee(frame);
  return { state: 'DECLARED', id: frame.id, alt, sound: oye };
}

export function describeLocalModel(manifest, checkManifest) {
  try {
    checkManifest(manifest);
  } catch {
    return NO_DATA('local_model_manifest_unavailable');
  }
  return { state: 'DECLARED', scope: 'device-local', authorizesEffect: false };
}

// Wave02: extend the existing R3 projection. No transport, persistence, rendering or live walker.
// Host supplies its current R3 world, declared manifest and visible visit marks; never model-supplied state.
const COORD = p => p && Number.isSafeInteger(p.q) && Number.isSafeInteger(p.r);
const sameCell = (a,b) => COORD(a) && COORD(b) && a.q === b.q && a.r === b.r;
const cellKey = p => p.q + ',' + p.r;
const MAX_ROWS = 512;
const MAX_VISITED = 2048;
const MAX_STEPS = 128;
const rowOrder = (a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

export function destinationRows(world, inventory, visit = null) {
  if (!['MEASURED','SYNTHETIC'].includes(world?.state)) return NO_DATA('public_colony_unavailable');
  const links = discoverLinks(inventory);
  if (links.state !== 'DECLARED') return links;
  const nodes = world.nodes, buildings = world.buildings, principal = world.principalBuildings;
  if (![nodes,buildings,principal,links.links].every(Array.isArray) ||
      nodes.length + buildings.length + principal.length + links.links.length > MAX_ROWS) return NO_DATA('destination_budget_or_shape');
  const rows = new Map(), owners = new Map(), byNode = new Map();
  const add = row => { if (rows.has(row.id)) throw Error('duplicate_destination'); rows.set(row.id, Object.freeze({...row,sentence:row.state+' · '+row.sentence})); };
  try {
    for (const n of nodes) {
      if (!isPublicId(n?.id) || !COORD(n)) throw Error('invalid_node_destination');
      byNode.set(n.id,n);
      add({id:'node/'+n.id, kind:'node', nodeId:n.id, q:n.q, r:n.r, state:world.state,
        status:'LIVE', source:'R3:colonia.nodes', sentence:'Node '+n.id+' · LIVE · parcel '+cellKey(n)+'. Presence grants no service.', navigation:true});
    }
    const covered = world.principalBuildingsCoverage?.state === world.state &&
      world.principalBuildingsCoverage.count === principal.length;
    if (covered) for (const b of principal) {
      if (!isPublicId(b?.id) || !isPublicId(b.node) || !COORD(b) || !['LIVE','STALE','OFFLINE'].includes(b.estado) || owners.has(b.node)) throw Error('invalid_principal_building');
      const n = byNode.get(b.node);
      if ((b.estado === 'LIVE') !== Boolean(n) || (n && !sameCell(n,b))) throw Error('principal_presence_conflict');
      owners.set(b.node,b.id);
      add({id:'building/'+b.id,kind:'building',nodeId:b.node,q:b.q,r:b.r,state:world.state,status:b.estado,
        source:'R3:principalBuildings',sentence:'Principal building '+b.id+' · '+b.estado+' · parcel '+cellKey(b)+'. No service grant.',navigation:true});
    }
    const legacy = new Set(), legacyOwners = new Set();
    for (const b of buildings) {
      if (!isPublicId(b?.id) || !isPublicId(b.node) || legacy.has(b.id) || legacyOwners.has(b.node) || !byNode.has(b.node)) throw Error('invalid_legacy_building');
      legacy.add(b.id); legacyOwners.add(b.node);
      const id = 'building/'+b.id, n = byNode.get(b.node), old = rows.get(id);
      if (covered && owners.get(b.node) !== b.id) throw Error('building_projection_conflict');
      if (old) { if (old.nodeId !== b.node) throw Error('building_projection_conflict'); continue; }
      if (owners.has(b.node)) throw Error('duplicate_building_owner');
      owners.set(b.node,b.id);
      add({id,kind:'building',nodeId:b.node,q:n.q,r:n.r,state:world.state,status:'LIVE',source:'R3:colonia.buildings',
        sentence:'Building '+b.id+' · LIVE host · parcel '+cellKey(n)+'. Persistent coverage not verified.',navigation:true});
    }
    // These are visit-local landmarks, not admitted nodes or durable territory. Only caller-visible marks are passed.
    if (visit !== null) {
      if (!['SYNTHETIC','LOCAL_VISIT'].includes(visit.state) || (world.state==='SYNTHETIC'&&visit.state!=='SYNTHETIC') ||
          !Array.isArray(visit.marks) || rows.size + visit.marks.length + links.links.length > MAX_ROWS) throw Error('visit_projection_invalid');
      const parcels = new Set();
      for (const m of visit.marks) {
        if (!isPublicId(m?.id) || !COORD(m) || typeof m.hidden !== 'boolean' || typeof m.won !== 'boolean' || parcels.has(cellKey(m))) throw Error('visit_place_invalid');
        parcels.add(cellKey(m));
        const id='b:'+m.id+':'+cellKey(m), status=m.hidden?'FOG':m.won?'CAPTURED_THIS_VISIT':'VISIBLE';
        add({id,kind:'place',q:m.q,r:m.r,state:visit.state,status,source:'visit:markList',
          sentence:'Place '+m.id+' · '+status+' · hex '+cellKey(m)+'. Visit only.',navigation:true});
      }
    }
    for (const l of links.links) add({id:l.id,kind:'link',href:l.href,state:'DECLARED',status:'DECLARED',source:'mcp-manifest.json',
      sentence:'Declared destination '+l.id+'. Opens a view only; no action permission.',navigation:false});
    if (rows.size>MAX_ROWS) throw Error('destination_budget_or_shape');
    return {state:world.state,rows:[...rows.values()].sort(rowOrder),authorizesEffect:false,
      principalBuildingsCoverage:covered?{state:world.state,count:principal.length}:NO_DATA('persistent_building_evidence_unavailable')};
  } catch(e) { return NO_DATA(e.message); }
}

// All input channels submit the same exact ID. Host decides whether and how to inspect or navigate.
// This is selection, not execution; no URL/action/coordinates/authority accepted from the input.
export function selectWorldDestination(index, intent) {
  if (!['MEASURED','SYNTHETIC'].includes(index?.state) || !Array.isArray(index.rows)) return NO_DATA('destination_index_unavailable');
  if (!intent || Object.keys(intent).length !== 1 || !Object.hasOwn(intent,'destinationId') || typeof intent.destinationId!=='string' || intent.destinationId.length>128) return NO_DATA('destination_intent_invalid');
  const found=index.rows.filter(r=>r.id===intent.destinationId);
  if (found.length!==1) return NO_DATA('destination_missing_or_ambiguous');
  const r=found[0];
  return {state:'PROPOSED',destinationId:r.id,evidence:r.state,status:r.status,authorizesEffect:false};
}

export function destinationFrame(row, frames) {
  if (!row || typeof row.id!=='string' || typeof row.sentence!=='string' || !frames?.stateFrame || !frames?.valida) return NO_DATA('acho_source_unavailable');
  const f=frames.stateFrame({id:row.id,sentence:row.sentence,waves:[]});
  f.seal=row.state==='SYNTHETIC'||row.state==='LOCAL_VISIT'?'SIMULATED':row.state==='MEASURED'&&['LIVE','STALE'].includes(row.status)?row.status:'STATIC';
  f.status=row.status; f.source=row.source; f.evidence=row.state;
  if (frames.valida(f).length || f.change[0]!==row.sentence || f.atoms[0].r!==row.sentence) return NO_DATA('acho_frame_invalid');
  return {state:'DECLARED',id:row.id,text:row.sentence,frame:f,authorizesEffect:false};
}

// Reconcile semantic identities only; invalid snapshots do not masquerade as an empty world.
export function destinationDelta(previous,current) {
  if (![previous,current].every(x=>['MEASURED','SYNTHETIC'].includes(x?.state)&&Array.isArray(x.rows)) || previous.state!==current.state) return NO_DATA('delta_source_changed_or_unavailable');
  const a=new Map(previous.rows.map(r=>[r.id,r])), b=new Map(current.rows.map(r=>[r.id,r]));
  if (a.size!==previous.rows.length||b.size!==current.rows.length) return NO_DATA('duplicate_destination');
  return {state:'DECLARED',added:[...b.keys()].filter(k=>!a.has(k)).sort(),removed:[...a.keys()].filter(k=>!b.has(k)).sort(),
    changed:[...b.keys()].filter(k=>a.has(k)&&JSON.stringify(a.get(k))!==JSON.stringify(b.get(k))).sort(),authorizesEffect:false};
}

// Bounded advisory search, reusing the existing free-walker step law for every candidate edge.
// The host supplies a resolved destination cell from the current terrain, not coordinates from a model.
// No timer, animation, live walker mutation, path execution or permission change.
function usable(cells,p) {
  const c=COORD(p)&&cells?.at&&Object.hasOwn(cells.at,cellKey(p))&&cells.at[cellKey(p)];
  return Array.isArray(c)&&c[0]===p.q&&c[1]===p.r&&c[3]!=='water'&&c[3]!=='keepout';
}
export function planFloorRoute(cells, start, target, visitorWalk, limit=MAX_VISITED) {
  if (!target || typeof target.id!=='string'|| target.navigation!==true || !usable(cells,start)||!usable(cells,target)||!visitorWalk?.create||!visitorWalk?.DIRS || !Number.isInteger(limit)||limit<1||limit>MAX_VISITED) return NO_DATA('floor_route_input_unavailable');
  const directions=Object.keys(visitorWalk.DIRS);
  if(directions.length!==6)return NO_DATA('walker_direction_contract_invalid');
  const begin=cellKey(start), end=cellKey(target), queue=[{q:start.q,r:start.r,key:begin,depth:0}], prev=new Map([[begin,null]]);
  let expanded=0;
  for(let i=0;i<queue.length;i++) {
    const p=queue[i];
    if(p.key===end){
      const steps=[];let k=end;
      while(k!==begin){const e=prev.get(k);steps.push({direction:e.direction,q:e.q,r:e.r});k=e.from;}
      steps.reverse();return {state:'PROPOSED',destinationId:target.id,targetStatus:target.status,targetEvidence:target.state,from:{q:start.q,r:start.r},to:{q:target.q,r:target.r},steps,visited:prev.size,expanded,authorizesEffect:false};
    }
    if(p.depth>=MAX_STEPS)continue;
    expanded++;
    for(const direction of directions){
      const w=visitorWalk.create(cells,[p.q,p.r]), next=w.step(direction);
      if(!next.ok||!usable(cells,next))continue;
      const k=cellKey(next);if(prev.has(k))continue;
      if(prev.size>=limit)return NO_DATA('floor_route_search_budget');
      prev.set(k,{from:p.key,direction,q:next.q,r:next.r});queue.push({q:next.q,r:next.r,key:k,depth:p.depth+1});
    }
  }
  return NO_DATA('floor_destination_unreachable_within_bounds');
}

// Host calls before each step and again at arrival; a changed target/terrain or manual movement cancels the proposal.
export function nextFloorStep(plan,index,here,currentTarget,cells,visitorWalk) {
  if (plan?.state!=='PROPOSED'||!Array.isArray(plan.steps)||plan.steps.length>MAX_STEPS||!Number.isInteger(index)||index<0||index>plan.steps.length||
      currentTarget?.navigation!==true||currentTarget.id!==plan.destinationId||currentTarget.status!==plan.targetStatus||
      currentTarget.state!==plan.targetEvidence||!sameCell(currentTarget,plan.to))return NO_DATA('floor_destination_changed');
  if(!sameCell(here,index===0?plan.from:plan.steps[index-1]))return NO_DATA('floor_position_changed');
  if(!usable(cells,here)||!usable(cells,currentTarget))return NO_DATA('floor_terrain_changed');
  if(index===plan.steps.length)return sameCell(here,currentTarget)?{state:'PROPOSED',arrival:true,authorizesEffect:false}:NO_DATA('floor_arrival_mismatch');
  const s=plan.steps[index];
  if(!s||!visitorWalk?.create||!visitorWalk.DIRS||!Object.hasOwn(visitorWalk.DIRS,s.direction))return NO_DATA('floor_direction_invalid');
  const result=visitorWalk.create(cells,[here.q,here.r]).step(s.direction);
  if(!result.ok||!usable(cells,result)||!sameCell(result,s))return NO_DATA('floor_terrain_changed');
  return {state:'PROPOSED',direction:s.direction,expected:{q:s.q,r:s.r},authorizesEffect:false};
}
