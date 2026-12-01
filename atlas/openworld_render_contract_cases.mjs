import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import state from '../public/game/openworld_state.js';
import feed from '../public/game/world_feed.js';
import walk from '../public/game/walk_route.js';
import stateFrames from '../public/game/state_frames.js';
import tokens from '../public/game/comic_tokens.js';
import accents from '../public/game/comic_accents.js';
import acho from './puros/acho.js';
import {
  describeLocalModel, discoverLinks, projectWorld, proposeDestination, readAchoFrame,
} from './puros/openworld_render_contract.mjs';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const fixture = () => JSON.parse(read('./fixtures/openworld_render_contract.json'));
const sources = { readWorld: state.leer, publicSummary: feed.summary };
const renderFixture = () => projectWorld(fixture(), 'fixture', sources);

test('fixture never reads as live and private fields cannot enter the renderer', () => {
  const raw = fixture();
  raw.colonia.nodes[0].privateNote = 'fixture private marker';
  raw.colonia.nodes[0].pending = 'fixture private marker';
  const view = projectWorld(raw, 'fixture', sources);
  assert.equal(view.state, 'SYNTHETIC');
  assert.deepEqual(view.nodes.map(({ id }) => id), ['home', 'pier', 'far']);
  assert.deepEqual(view.buildings, [{ id: 'pier-building', node: 'pier' }]);
  assert.deepEqual(view.principalBuildingsCoverage, { state: 'SYNTHETIC', count: 1 });
  assert.equal(view.principalBuildings[0].estado, 'OFFLINE');
  assert.doesNotMatch(JSON.stringify(view), /fixture private marker/);
});

test('publisher evidence, canonical schema and safe identifiers must agree', () => {
  assert.equal(projectWorld(fixture(), 'publisher', sources).state, 'MEASURED');
  assert.equal(projectWorld({ ...fixture(), cobertura: { estado: 'NO_DATA' } }, 'publisher', sources).state, 'NO_DATA');
  assert.equal(projectWorld({ ...fixture(), esquema: 'future' }, 'fixture', sources).cause, 'public_state_invalid');
  const raw = fixture();
  raw.colonia.nodes[0].id = 'constructor';
  assert.equal(projectWorld(raw, 'fixture', sources).cause, 'public_id_invalid');
});

test('one node intent produces a deterministic route proposal with no authority', () => {
  assert.deepEqual(proposeDestination(renderFixture(), 'home', { nodeId: 'pier' }, walk.route), {
    state: 'PROPOSED', evidence: 'SYNTHETIC', nodeId: 'pier', path: ['home', 'pier'],
    authorizesEffect: false,
  });
});

test('stale, disconnected and over-scoped destination requests are refused', () => {
  const world = renderFixture();
  assert.equal(proposeDestination(world, 'home', { nodeId: 'stale' }, walk.route).cause, 'node_not_in_current_map');
  assert.equal(proposeDestination(world, 'home', { nodeId: 'far' }, walk.route).cause, 'destination_unreachable');
  assert.equal(proposeDestination(world, 'home', { nodeId: 'pier', scope: 'owner' }, walk.route).cause,
    'invalid_destination_intent');
});

test('current static inventory declares four links with no authority', () => {
  const inventory = JSON.parse(read('../public/mcp-manifest.json'));
  const result = discoverLinks(inventory);
  assert.deepEqual(result.links.map(({ id }) => id), ['map.open', 'visit.start', 'guide.ask', 'app.get']);
  assert.equal(result.authorizesEffect, false);
  assert.equal(discoverLinks({ ...inventory, actions: [null] }).state, 'NO_DATA');
  assert.equal(discoverLinks({
    ...inventory, actions: [{ id: 'map.open', deep_link: '//other.invalid/#map' }],
  }).state, 'NO_DATA');
});

test('existing Acho readout shares the frame and declares absent sound', () => {
  const bandNames = acho.nombres(tokens, accents.ACCENTS);
  const frame = {
    ...stateFrames.stateFrame({ id: 'pier', sentence: 'Pier · arrival available' }),
    seal: 'SIMULATED',
  };
  const readout = readAchoFrame(frame, acho, bandNames);
  assert.equal(readout.alt, acho.lee(frame).alt);
  assert.match(readout.alt, /Pier · arrival available/);
  assert.deepEqual(readout.sound, acho.oye(frame));
  assert.equal(readout.sound.ok, false);
  assert.equal(readAchoFrame({ ...frame, atoms: [{ r: 'x'.repeat(1024) }] }, acho, bandNames).state, 'NO_DATA');
});

test('the existing browser brain validator describes a declaration without loading it', () => {
  const context = {};
  runInNewContext(read('../public/game/web_node_brain.js'), context);
  const { check, status } = context.AtlasWebNodeBrain;
  const manifest = JSON.parse(read('../public/models/web-node/manifest.json'));
  assert.deepEqual(describeLocalModel(manifest, check), {
    state: 'DECLARED', scope: 'device-local', authorizesEffect: false,
  });
  assert.equal(status(), 'idle');
  assert.equal(describeLocalModel({ ...manifest, chunks: [] }, check).state, 'NO_DATA');
  assert.equal(status(), 'idle');
});
