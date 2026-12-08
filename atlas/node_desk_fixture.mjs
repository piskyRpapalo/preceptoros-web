// node_desk_fixture.mjs · two example nodes for the node desk prototype (local only). Invented names, no address, no
// endpoint, no rack detail. Used by atlas/node_desk_preview.mjs and atlas/node_desk_browser.mjs.
export const WORLD = { esquema: 'preceptoros.openworld-estado/2', cobertura: { estado: 'MEDIDO', fuente: 'local example' },
  colonia: { nodes: [
    { id: 'kelp-forge', alive: true, seal: 'LIVE', since: '2026-11-23', cedula: 'example.1.kelp-forge', q: 2, r: -1,
      profile: { v: 'preceptoros.node-profile/1', name: 'Kelp Forge', role: 'example node', services: ['Map chunks', 'Echo relay'], wallet: 'kelp-forge-example-address' } },
    { id: 'tide-bell', alive: true, seal: 'LIVE', since: '2026-12-01', cedula: 'example.2.tide-bell', q: -1, r: 2 }
  ], buildings: [], units: [] } };
