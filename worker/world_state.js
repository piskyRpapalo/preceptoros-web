// Fixed read-only service binding. No client-selected upstream or credentials.
const SCHEMA = 'preceptoros.openworld-estado/2';
function reply(data, status = 200) {
  return new Response(JSON.stringify(data), {status, headers: {
    'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'
  }});
}
function missing(cause) {
  return reply({esquema: SCHEMA, colonia: {nodes: [], buildings: [], units: []},
    cobertura: {estado: 'NO_DATA', causa: cause}}, 503);
}
const ID = /^[a-z0-9][a-z0-9._-]{0,79}$/;
const CARD = /^nodo\.[0-9]{1,6}\.[a-z0-9][a-z0-9-]{0,30}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const STATES = new Set(['LIVE', 'STALE', 'OFFLINE']);
const COVERAGE_CAUSES = new Set([
  'identidades_canonicas_invalidas', 'identidades_canonicas_no_configuradas',
  'estado_fuera_del_presupuesto'
]);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const id = value => typeof value === 'string' && ID.test(value);

function publicNode(row) {
  if (!object(row) || !id(row.id) || !Number.isSafeInteger(row.q) || !Number.isSafeInteger(row.r) ||
      typeof row.alive !== 'boolean' || !STATES.has(row.seal) ||
      (row.since !== null && (typeof row.since !== 'string' || !DATE.test(row.since))) ||
      (row.seal === 'LIVE' && (!row.alive || row.since === null))) return null;
  const {id: nodeId, q, r, alive, seal, since} = row;
  const result = {id: nodeId, q, r, alive, seal, since};
  if (typeof row.cedula === 'string' && CARD.test(row.cedula)) result.cedula = row.cedula;
  return result;
}

function publicPlacement(row) {
  return object(row) && id(row.id) && id(row.node) ? {id: row.id, node: row.node} : null;
}

function publicLandmark(row) {
  const placement = publicPlacement(row);
  return placement && Number.isSafeInteger(row.q) && Number.isSafeInteger(row.r) && STATES.has(row.estado)
    ? {...placement, q: row.q, r: row.r, estado: row.estado} : null;
}

function publicCoverage(row, count, source) {
  if (!object(row)) return undefined;
  if (row.estado === 'MEDIDO' && row.valor === count && row.fuente === source)
    return {estado: 'MEDIDO', valor: count, fuente: source};
  return {estado: 'NO_DATA', causa: COVERAGE_CAUSES.has(row.causa) ? row.causa : 'world_coverage_unverified', fuente: source};
}

function project(data) {
  if (!object(data) || data.esquema !== SCHEMA || !object(data.colonia)) return null;
  const {nodes, buildings, units} = data.colonia;
  if (![nodes, buildings, units].every(Array.isArray)) return null;
  const colonia = {nodes: nodes.map(publicNode), buildings: buildings.map(publicPlacement), units: units.map(publicPlacement)};
  if (Object.values(colonia).some(rows => rows.includes(null))) return null;
  const publicState = {esquema: SCHEMA, colonia};
  const coverage = publicCoverage(data.cobertura, colonia.nodes.length, 'node_heartbeats');
  if (coverage) publicState.cobertura = coverage;
  if (data.edificios_principales !== undefined) {
    if (!Array.isArray(data.edificios_principales)) return null;
    const buildings = data.edificios_principales.map(publicLandmark);
    if (buildings.includes(null) || new Set(buildings.map(b => b.id)).size !== buildings.length ||
        new Set(buildings.map(b => b.node)).size !== buildings.length) return null;
    publicState.edificios_principales = buildings;
    const coverage = publicCoverage(data.cobertura_edificios, buildings.length, 'node_buildings');
    if (coverage) publicState.cobertura_edificios = coverage;
  }
  return publicState;
}

export async function worldState(request, env) {
  if (request.method !== 'GET') return new Response(null, {status: 405, headers: {Allow: 'GET'}});
  if (!env.ADUANA) return missing('world_publisher_unavailable');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await env.ADUANA.fetch(new Request('https://api.preceptoros.org/api/v1/latidos', {
      method: 'GET', redirect: 'manual', signal: controller.signal
    }));
    if (!response.ok || !response.body) return missing('world_publisher_failed');
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8', {fatal: true});
    let size = 0, raw = '';
    try {
      for (;;) {
        const {done, value} = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 16384) { await reader.cancel(); return missing('world_state_too_large'); }
        raw += decoder.decode(value, {stream: true});
      }
      raw += decoder.decode();
    } finally { reader.releaseLock(); }
    const data = project(JSON.parse(raw));
    return data ? reply(data) : missing('world_state_invalid');
  } catch { return missing('world_publisher_unavailable'); }
  finally { clearTimeout(timer); }
}
