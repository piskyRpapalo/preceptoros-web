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
