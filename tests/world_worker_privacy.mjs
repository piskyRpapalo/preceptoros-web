import {test} from 'node:test';
import assert from 'node:assert/strict';
import {worldState} from '../worker/world_state.js';

const schema = 'preceptoros.openworld-estado/2';
const url = 'https://preceptoros.org/api/world-state';
const canary = 'private-fixture-canary';
const node = {id:'fixture', q:1, r:-2, alive:true, seal:'LIVE', since:'2026-12-01', cedula:'nodo.1.fixture'};
const building = {id:'casa-fixture', node:'fixture'};
const landmark = {...building, q:1, r:-2, estado:'OFFLINE'};
const fixture = () => ({esquema:schema, colonia:{nodes:[node], buildings:[building], units:[]}});
async function fetchState(data, request = new Request(url)) {
  return worldState(request, {ADUANA:{fetch:async upstream=>{
    assert.equal(upstream.url, 'https://api.preceptoros.org/api/v1/latidos');
    assert.equal(upstream.redirect, 'manual');
    assert.equal(upstream.method, 'GET');
    assert.equal(upstream.headers.has('authorization'), false);
    return Response.json(data);
  }}});
}

test('retains the declared public v2 shape', async () => {
  const response = await fetchState(fixture());
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), fixture());
});

test('excludes unexpected root and colony fields', async () => {
  const data = fixture();
  data.archives = {artifact:canary, tool:'exec'};
  data.colonia.privateTurns = [canary];
  assert.deepEqual(await (await fetchState(data)).json(), fixture());
});

test('closes row and coverage projection recursively', async () => {
  const data = fixture();
  data.colonia.nodes = [{...node, profile:{name:canary}, private:{owner:canary}, authenticated:true}];
  data.colonia.buildings = [{...building, request:{token:canary}}];
  data.colonia.units = [{id:'unit-1', node:'fixture', message:canary}];
  data.edificios_principales = [{...landmark, provenance:{token:canary}}];
  data.cobertura = {estado:'MEDIDO', valor:1, fuente:'node_heartbeats', secret:canary};
  data.cobertura_edificios = {estado:'NO_DATA', causa:{detail:canary}, fuente:canary};
  const body = await (await fetchState(data)).json();
  assert.equal(JSON.stringify(body).includes(canary),false);
  assert.deepEqual(body.colonia, {...fixture().colonia, units:[{id:'unit-1',node:'fixture'}]});
  assert.deepEqual(body.edificios_principales,[landmark]);
  assert.deepEqual(body.cobertura,{estado:'MEDIDO',valor:1,fuente:'node_heartbeats'});
  assert.deepEqual(body.cobertura_edificios,{estado:'NO_DATA',causa:'world_coverage_unverified',fuente:'node_buildings'});
});

test('fails closed on objects offered in place of typed public values', async () => {
  const data = fixture();
  data.colonia.nodes = [{...node, id:{secret:canary}}];
  const response = await fetchState(data);
  assert.equal(response.status,503);
  assert.equal((await response.text()).includes(canary),false);
});

test('does not forward client identity headers or select a public input as upstream', async () => {
  const request = new Request(url+'?upstream=https://invalid.example/', {headers:{authorization:'Bearer fixture'}});
  const response = await fetchState(fixture(),request);
  assert.equal(response.status,200);
});

test('cannot turn public content into a write', async () => {
  let calls = 0;
  const response = await worldState(new Request(url,{method:'POST',body:'{"command":"exec"}'}), {
    ADUANA:{fetch(){calls++; throw Error('unexpected effect');}}
  });
  assert.equal(response.status,405);
  assert.equal(calls,0);
});
