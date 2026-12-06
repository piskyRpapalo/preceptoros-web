// Seam A · shared crab presence, the authority's pure core (Mesa #34, 2026-11-14). NOT served, wired to no network.
// Two visitors see the same crab only if ONE authority accepts each step and both read ITS view. This is that
// authority as a pure reducer, so the law can be proved before any transport exists:
//   - a visit opens with explicit consent and its own ephemeral Ed25519 key (visitor_account.js makes it);
//   - a step is a record «atlas.paso/1» { esquema, dir, seq, prev, clave_publica }, signed by that key, under
//     1,024 B: the same chain shape as atlas.invocacion/2 (seq + hash of the previous record), so a replay, a gap or
//     an altered record is refused;
//   - the visitor never declares where it is: the authority walks the step on the same floor with the same walker
//     (visitor_walk.js) and the accepted coordinates are its own;
//   - the view is what any other visitor may draw: a session id, a cell and a seal (LIVE or STALE), nothing else;
//   - a visit that stops stepping goes STALE and then is forgotten whole, key included: no permanent identity.
// Time is the authority's tick, handed in; how many ticks make STALE or forgotten is the Sovereign's law, also
// handed in: this piece carries no default and refuses to run without it. No clock, no randomness, no network.
(function (root) {
  'use strict';
  var SCHEMA = 'atlas.paso/1', FIELDS = 'clave_publica|dir|esquema|prev|seq', LIMIT = 1024;
  // «I am still here»: a visitor who stands still signs atlas.presente/1 on the SAME chain as its steps, so a beat can
  // be neither replayed nor reordered. law.beat_gap (optional, ticks) is the least time between two accepted beats.
  var BEAT = 'atlas.presente/1', BEAT_FIELDS = 'clave_publica|esquema|prev|seq';
  // COOP-01 · two crabs do one thing together (Mesa #34, round 4). An EXPERIMENT: it makes no copper, claims no land
  // and grants nothing; it only proves that one authority can turn two signed decisions into ONE event.
  //   a meeting   two LIVE crabs within law.meet_radius hexes: the authority says so once, until they part
  //   atlas.coop/1     { accion: 'faro', con: <the other crab's id> }  A asks B to light the beacon together
  //   atlas.coop_si/1  { peticion: <the ask's id> }                    B, and only B, says yes
  // Both are signed on the same chain as steps and beats. The beacon (deps.beacon, a cell of the map) is lit ONCE,
  // when both stand within law.coop_radius of it, both are LIVE, and the yes arrives within law.coop_wait ticks.
  var ASK = 'atlas.coop/1', ASK_FIELDS = 'accion|clave_publica|con|esquema|prev|seq';
  var YES = 'atlas.coop_si/1', YES_FIELDS = 'clave_publica|esquema|peticion|prev|seq';
  // WORLD-01 · the crabs change the map together (owner 2026-12-06: «que los cangrejos interactúen y modifiquen el mapa»).
  //   atlas.obra/1 { accion, con }   a deed, always at the cell where the AUTHORITY holds the crab (never a cell it names):
  //     farol    light a lantern there; it burns law.farol_ticks for every visitor, then goes out
  //     piedra   lay a stone there, or add to the one already there (anyone may repair it), up to law.piedra_max;
  //              a stone loses one point every law.piedra_wear ticks since its last repair, and is gone at zero
  //     reclamo  claim that hex while the crab is here: one claim per crab, gone with the crab. No land, no copper
  //     ayuda    help a LIVE crab within law.meet_radius (con = its id): that crab's next deed counts double while
  //              law.help_window ticks last
  //   and every hex an accepted step reaches is remembered (law.seen_max, oldest first out): the fog lifts there for all.
  // A deed is signed on the same chain as steps; law.deed_gap ticks between two deeds of one crab; at most
  // law.marks_max marks in the world. A law that does not name these keys has no shared world: deeds are refused.
  var DEED = 'atlas.obra/1', DEED_FIELDS = 'accion|clave_publica|con|esquema|prev|seq', DEEDS = { farol: 1, piedra: 1, reclamo: 1, ayuda: 1 };
  var WORLD_LAW = ['farol_ticks', 'piedra_max', 'piedra_wear', 'deed_gap', 'help_window', 'seen_max', 'marks_max'];
  var SHAPES = {}; SHAPES[SCHEMA] = FIELDS; SHAPES[BEAT] = BEAT_FIELDS; SHAPES[ASK] = ASK_FIELDS; SHAPES[YES] = YES_FIELDS; SHAPES[DEED] = DEED_FIELDS;
  var CRAB = /^crab-[0-9a-f]{8}$/, ASKID = /^ask-[0-9a-f]{8}$/, KEPT = 3; // events kept for the views
  var KEY = /^[0-9a-f]{64}$/, SIG = /^ed25519:[0-9a-f]{128}$/;

  function bytes(text) { return typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(text).length : text.length; }
  function no(cause, state) { return { ok: false, cause: cause, state: state }; }
  function tickOk(t) { return Number.isSafeInteger(t) && t >= 0; }
  // law = { stale_after, gone_after, max_visits } in ticks and visits. Missing or malformed → the piece does not run.
  function lawOk(l) {
    return !!l && [l.stale_after, l.gone_after, l.max_visits].every(function (n) { return Number.isSafeInteger(n) && n > 0; }) && l.gone_after > l.stale_after &&
      (l.beat_gap === undefined || (Number.isSafeInteger(l.beat_gap) && l.beat_gap >= 0)) &&
      ['meet_radius', 'coop_radius', 'coop_wait'].concat(WORLD_LAW).every(function (k) { return l[k] === undefined || (Number.isSafeInteger(l[k]) && l[k] >= 0); });
  }
  function need(law) { if (!lawOk(law)) { throw new Error('crab_presence: law_not_signed'); } }
  function worldLaw(law) { return WORLD_LAW.every(function (k) { return law[k] !== undefined; }) && law.piedra_wear > 0 && law.piedra_max > 0; }

  function blank() { return { lamps: {}, stones: {}, claims: {}, seen: [], helped: {}, last: {} }; }
  function empty() { return { visits: {}, events: [], near: {}, asks: {}, lit: null, n: 0, world: blank() }; }
  function copyWorld(w) {
    var out = blank(); if (!w) { return out; }
    ['lamps', 'stones', 'claims'].forEach(function (k) { Object.keys(w[k] || {}).forEach(function (c) { out[k][c] = Object.assign({}, w[k][c]); }); });
    out.seen = (w.seen || []).slice(); out.helped = Object.assign({}, w.helped); out.last = Object.assign({}, w.last);
    return out;
  }
  function copy(state) {
    var out = { visits: {}, events: (state.events || []).slice(), near: Object.assign({}, state['near']), asks: Object.assign({}, state.asks), lit: state.lit || null, n: state.n || 0, world: copyWorld(state.world) };
    Object.keys(state.visits).forEach(function (k) { var v = state.visits[k]; out.visits[k] = { q: v.q, r: v.r, seq: v.seq, last: v.last, seen: v.seen, id: v.id, beat: v.beat }; });
    return out;
  }
  // forget(state, tick, law) → the state without the visits that have been silent for gone_after ticks. Nothing of
  // them remains: a later step with that key is a visit the authority does not know.
  function forget(state, tick, law) {
    need(law);
    var out = copy(state);
    Object.keys(out.visits).forEach(function (k) { if (tick - out.visits[k].seen >= law.gone_after) { delete out.visits[k]; } });
    // An ask dies with its time, or with either of its two crabs: a cooperation is never finished by a ghost.
    var alive = {}; Object.keys(out.visits).forEach(function (k) { alive[out.visits[k].id] = 1; });
    Object.keys(out.asks).forEach(function (id) { var a = out.asks[id]; if (!alive[a.from] || !alive[a.to] || (law.coop_wait !== undefined && tick - a.tick > law.coop_wait)) { delete out.asks[id]; } });
    Object.keys(out['near']).forEach(function (pair) { var w = pair.split('+'); if (!alive[w[0]] || !alive[w[1]]) { delete out['near'][pair]; } });
    // The world keeps what it was given while its law holds: lanterns burn out, stones wear, a claim leaves with its crab.
    var W = out.world;
    if (worldLaw(law)) {
      Object.keys(W.lamps).forEach(function (c) { if (tick >= W.lamps[c].until) { delete W.lamps[c]; } });
      Object.keys(W.stones).forEach(function (c) { if (hp(W.stones[c], tick, law) <= 0) { delete W.stones[c]; } });
      Object.keys(W.helped).forEach(function (id) { if (!alive[id] || tick - W.helped[id] > law.help_window) { delete W.helped[id]; } });
    }
    Object.keys(W.claims).forEach(function (c) { if (!alive[W.claims[c].by]) { delete W.claims[c]; } });
    Object.keys(W.last).forEach(function (id) { if (!alive[id]) { delete W.last[id]; } });
    return out;
  }

  // open(state, { key, consent, tick, start }, law, deps) → { ok, state } | { ok: false, cause }. deps.digest is
  // async sha-256 as hex; the session id is derived from the ephemeral key and dies with the visit.
  async function open(state, o, law, deps) {
    need(law);
    if (!o || o.consent !== true) { return no('consent_required', state); }
    if (!KEY.test(o.key || '') || !tickOk(o.tick)) { return no('visit_malformed', state); }
    var s = forget(state, o.tick, law);
    if (s.visits[o.key]) { return no('visit_already_open', state); }
    if (Object.keys(s.visits).length >= law.max_visits) { return no('world_full', state); }
    // The cell where a crab joins is the only one it may name, and only if the floor has it: presence is not land.
    var start = o.start || [0, 0];
    if (!Array.isArray(start) || !Number.isSafeInteger(start[0]) || !Number.isSafeInteger(start[1])) { return no('visit_malformed', state); }
    if (o.start && deps.walk.create(deps.cells, start).here().kind === 'NO_DATA') { return no('start_not_on_the_floor', state); }
    s.visits[o.key] = { q: start[0], r: start[1], seq: 0, last: 'genesis', seen: o.tick, beat: null, id: 'crab-' + (await deps.digest('preceptoros.visit/1|' + o.key)).slice(0, 8) };
    return { ok: true, state: s };
  }

  // step(state, { record, signature, tick }, law, deps) → { ok, state, at } | { ok: false, cause }.
  // deps = { verify(keyHex, text, signature) → Promise<boolean>, digest(text) → Promise<hex>, walk, cells }.
  // Order matters: shape, then the chain, then the signature, then the floor. Nothing is written on a refusal.
  async function step(state, m, law, deps) {
    need(law);
    var r = m && m.record;
    var beat = !!r && r.esquema === BEAT, ask = !!r && r.esquema === ASK, yes = !!r && r.esquema === YES, deed = !!r && r.esquema === DEED;
    if (!r || typeof r !== 'object' || Array.isArray(r) || !Object.prototype.hasOwnProperty.call(SHAPES, r.esquema) || Object.keys(r).sort().join('|') !== SHAPES[r.esquema]) { return no('record_scope_rejected', state); }
    if (ask && (r.accion !== 'faro' || !CRAB.test(r.con || ''))) { return no('record_scope_rejected', state); }
    if (yes && !ASKID.test(r.peticion || '')) { return no('record_scope_rejected', state); }
    if (deed && (!Object.prototype.hasOwnProperty.call(DEEDS, r.accion) || (r.accion === 'ayuda' ? !CRAB.test(r.con || '') : r.con !== ''))) { return no('record_scope_rejected', state); }
    var text = JSON.stringify(r);
    if (bytes(text) >= LIMIT) { return no('record_over_budget', state); }
    if (!KEY.test(r.clave_publica) || !SIG.test(m.signature || '') || !tickOk(m.tick)) { return no('record_malformed', state); }
    var s = forget(state, m.tick, law), v = s.visits[r.clave_publica];
    if (!v) { return no('visit_unknown', state); }
    if (!Number.isSafeInteger(r.seq) || r.seq !== v.seq + 1) { return no(r.seq <= v.seq ? 'replayed_step' : 'step_out_of_order', state); }
    if (r.prev !== v.last) { return no('chain_broken', state); }
    if (!beat && !ask && !yes && !deed && !Object.prototype.hasOwnProperty.call(deps.walk.DIRS, r.dir)) { return no('direction_unknown', state); }
    if (deed) { var pre = deedCheck(s, v, r, m.tick, law); if (pre) { return no(pre, state); } }
    if (beat && law.beat_gap && v.beat !== null && m.tick - v.beat < law.beat_gap) { return no('beat_too_soon', state); }
    if (await deps.verify(r.clave_publica, text, m.signature) !== true) { return no('signature_rejected', state); }
    if (beat) { v.seq = r.seq; v.last = await deps.digest(text); v.seen = m.tick; v.beat = m.tick; return { ok: true, state: s, at: { q: v.q, r: v.r } }; }
    if (deed) {
      var did = await doDeed(s, v, r, m.tick, law, deps);
      v.seq = r.seq; v.last = await deps.digest(text); v.seen = m.tick;
      return { ok: true, state: s, at: { q: v.q, r: v.r }, deed: did };
    }
    if (ask || yes) {
      var c = await coop(s, v, r, text, m.tick, law, deps, ask);
      if (!c.ok) { return no(c.cause, state); }
      v.seq = r.seq; v.last = await deps.digest(text); v.seen = m.tick;
      return ask ? { ok: true, state: s, at: { q: v.q, r: v.r }, ask: c.ask } : { ok: true, state: s, at: { q: v.q, r: v.r }, event: c.event };
    }
    var walked = deps.walk.create(deps.cells, [v.q, v.r]).step(r.dir);
    if (!walked.ok) { return no('floor_refused', state); } // water, keepout or the end of the map: the same walker says so
    v.q = walked.q; v.r = walked.r; v.seq = r.seq; v.last = await deps.digest(text); v.seen = m.tick;
    if (worldLaw(law)) { remember(s.world, v.q + ',' + v.r, law); }
    var met = await meetings(s, v, m.tick, law, deps);
    return met.length ? { ok: true, state: s, at: { q: v.q, r: v.r }, met: met } : { ok: true, state: s, at: { q: v.q, r: v.r } };
  }

  function live(v, tick, law) { return tick - v.seen < law.stale_after; }
  function byId(s, id) { var out = null; Object.keys(s.visits).forEach(function (k) { if (s.visits[k].id === id) { out = s.visits[k]; } }); return out; }
  async function record(s, e, deps) {
    e.n = ++s.n; e.id = 'ev-' + (await deps.digest(JSON.stringify(e))).slice(0, 8);
    s.events.push(e); if (s.events.length > KEPT) { s.events.shift(); }
    return e;
  }
  // meetings(s, mover, tick, law, deps) → the events made by this step. Two LIVE crabs within meet_radius meet ONCE;
  // the pair is armed again only after they part. Without meet_radius in the law nothing is ever said to have met.
  async function meetings(s, v, tick, law, deps) {
    var out = [];
    if (law.meet_radius === undefined) { return out; }
    var keys = Object.keys(s.visits).sort(), i;
    for (i = 0; i < keys.length; i++) {
      var o = s.visits[keys[i]];
      if (o === v) { continue; }
      var pair = [v.id, o.id].sort().join('+'), d = dist(v, o);
      if (d > law.meet_radius) { delete s['near'][pair]; continue; }
      if (s['near'][pair] || !live(o, tick, law)) { continue; }
      s['near'][pair] = 1;
      out.push(await record(s, { k: 'meet', who: [v.id, o.id].sort(), d: d, tick: tick }, deps));
    }
    return out;
  }
  // coop(...) → { ok, ask } for a request, { ok, event } for the yes that lights the beacon, or { ok: false, cause }.
  // Every check is the authority's: who asks, who answers, where both stand, whether both are still heard, and when.
  async function coop(s, v, r, text, tick, law, deps, ask) {
    var b = deps.beacon;
    if (law.coop_radius === undefined || law.coop_wait === undefined || !b || !Number.isSafeInteger(b.q) || !Number.isSafeInteger(b.r)) { return { ok: false, cause: 'coop_not_in_this_law' }; }
    if (s.lit) { return { ok: false, cause: 'already_lit' }; }
    if (ask) {
      var o = byId(s, r.con);
      if (!o) { return { ok: false, cause: 'partner_unknown' }; }
      if (o === v) { return { ok: false, cause: 'not_the_partner' }; }
      if (!live(o, tick, law)) { return { ok: false, cause: 'partner_silent' }; }
      if (dist(v, b) > law.coop_radius) { return { ok: false, cause: 'too_far_from_the_beacon' }; }
      if (dist(o, b) > law.coop_radius) { return { ok: false, cause: 'partner_too_far' }; }
      Object.keys(s.asks).forEach(function (id) { if (s.asks[id].from === v.id) { delete s.asks[id]; } }); // one open ask per crab
      var id = 'ask-' + (await deps.digest(text)).slice(0, 8);
      s.asks[id] = { from: v.id, to: o.id, tick: tick };
      return { ok: true, ask: id };
    }
    var a = s.asks[r.peticion];
    if (!a) { return { ok: false, cause: 'request_unknown' }; }
    if (a.to !== v.id) { return { ok: false, cause: 'not_the_partner' }; }
    // (an ask older than law.coop_wait is already gone: forget() removed it, so a late yes finds no request)
    var from = byId(s, a.from);
    if (!from || !live(from, tick, law)) { return { ok: false, cause: 'partner_silent' }; }
    if (dist(v, b) > law.coop_radius) { return { ok: false, cause: 'too_far_from_the_beacon' }; }
    if (dist(from, b) > law.coop_radius) { return { ok: false, cause: 'partner_too_far' }; }
    var e = await record(s, { k: 'faro', who: [a.from, a.to], cell: [b.q, b.r], ask: r.peticion, tick: tick }, deps);
    s.lit = e; s.asks = {};
    return { ok: true, event: e };
  }

  function dist(a, b) { var dq = b.q - a.q, dr = b.r - a.r; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; }
  // A stone's points now: what it was given at its last repair, less one per law.piedra_wear ticks since.
  function hp(st, tick, law) { return st.hp - Math.floor(Math.max(0, tick - st.at) / law.piedra_wear); }
  function remember(W, cell, law) {
    if (W.seen.indexOf(cell) >= 0) { return; }
    W.seen.push(cell); while (W.seen.length > law.seen_max) { W.seen.shift(); }
  }
  function marks(W) { return Object.keys(W.lamps).length + Object.keys(W.stones).length + Object.keys(W.claims).length; }
  // deedCheck(...) → a cause, or '' when the deed may be done. Every check is the authority's own: where the crab
  // stands, who else is there, how soon after its last deed, how full the world is. Checked before the signature is
  // even verified, and nothing is written on a refusal.
  function deedCheck(s, v, r, tick, law) {
    if (!worldLaw(law)) { return 'world_not_in_this_law'; }
    var W = s.world, cell = v.q + ',' + v.r;
    if (W.last[v.id] !== undefined && tick - W.last[v.id] < law.deed_gap) { return 'deed_too_soon'; }
    if (r.accion === 'ayuda') {
      var o = byId(s, r.con);
      if (!o) { return 'partner_unknown'; }
      if (o === v) { return 'not_the_partner'; }
      if (!live(o, tick, law)) { return 'partner_silent'; }
      if (dist(v, o) > (law.meet_radius === undefined ? 1 : law.meet_radius)) { return 'partner_too_far'; }
      return '';
    }
    if (r.accion === 'reclamo' && W.claims[cell] && W.claims[cell].by !== v.id) { return 'claimed_by_another'; }
    var fresh = r.accion === 'farol' ? !W.lamps[cell] : r.accion === 'piedra' ? !W.stones[cell] : !W.claims[cell];
    if (r.accion === 'piedra' && !fresh && hp(W.stones[cell], tick, law) >= law.piedra_max) { return 'stone_already_whole'; }
    var moving = r.accion === 'reclamo' && Object.keys(W.claims).some(function (c) { return W.claims[c].by === v.id; });
    if (fresh && !moving && marks(W) >= law.marks_max) { return 'world_full_of_marks'; }
    return '';
  }
  // doDeed(...) → what was done: { k, cell, by, ... } (help: the event for both crabs). A helped crab's deed counts
  // double once: a lantern burns twice as long, a stone gains two points.
  async function doDeed(s, v, r, tick, law, deps) {
    var W = s.world, cell = v.q + ',' + v.r, twice = W.helped[v.id] !== undefined ? 2 : 1;
    W.last[v.id] = tick;
    if (r.accion === 'ayuda') { var o = byId(s, r.con); W.helped[o.id] = tick; return await record(s, { k: 'help', who: [v.id, o.id], tick: tick }, deps); }
    delete W.helped[v.id];
    if (r.accion === 'farol') { W.lamps[cell] = { by: v.id, until: tick + law.farol_ticks * twice }; return { k: 'farol', cell: cell, by: v.id, left: law.farol_ticks * twice, twice: twice > 1 }; }
    if (r.accion === 'piedra') {
      var was = W.stones[cell] ? Math.max(0, hp(W.stones[cell], tick, law)) : 0, now = Math.min(law.piedra_max, was + twice);
      W.stones[cell] = { hp: now, at: tick, by: v.id }; return { k: 'piedra', cell: cell, by: v.id, hp: now, was: was, twice: twice > 1 };
    }
    Object.keys(W.claims).forEach(function (c) { if (W.claims[c].by === v.id) { delete W.claims[c]; } });
    W.claims[cell] = { by: v.id }; return { k: 'reclamo', cell: cell, by: v.id };
  }
  // world(state, tick, law, around) → { esquema: 'atlas.mundo/1', tick, lamps: [[q, r, ticks left]], stones: [[q, r, points]],
  // claims: [[q, r, crab id]], seen: [q1, r1, q2, r2, …], more? } within around.radius of around, nearest first, as
  // much as fits one frame; `more` counts what did not fit. Who laid a stone or lit a lantern is not said: only claims
  // name their crab, and a claim lives only as long as that crab's visit.
  function world(state, tick, law, around) {
    need(law);
    if (!around || !Number.isSafeInteger(around.q) || !Number.isSafeInteger(around.r) || !Number.isSafeInteger(around.radius) || around.radius < 0) { throw new Error('crab_presence: region_malformed'); }
    var s = forget(state, tick, law), W = s.world, items = [];
    var at = function (c) { var p = c.split(','); return { q: +p[0], r: +p[1] }; };
    Object.keys(W.lamps).forEach(function (c) { items.push({ c: at(c), put: 'lamps', v: W.lamps[c].until - tick }); });
    Object.keys(W.stones).forEach(function (c) { items.push({ c: at(c), put: 'stones', v: hp(W.stones[c], tick, law) }); });
    Object.keys(W.claims).forEach(function (c) { items.push({ c: at(c), put: 'claims', v: W.claims[c].by }); });
    W.seen.forEach(function (c) { items.push({ c: at(c), put: 'seen' }); });
    items = items.filter(function (it) { return dist(around, it.c) <= around.radius; })
      .sort(function (a, b) { return (a.put === 'seen') - (b.put === 'seen') || dist(around, a.c) - dist(around, b.c) || a.c.q - b.c.q || a.c.r - b.c.r; });
    var out = { esquema: 'atlas.mundo/1', tick: tick, lamps: [], stones: [], claims: [], seen: [] }, i;
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.put === 'seen') { out.seen.push(it.c.q, it.c.r); } else { out[it.put].push([it.c.q, it.c.r, it.v]); }
      if (bytes(JSON.stringify(out)) >= LIMIT - 16) {
        if (it.put === 'seen') { out.seen.length -= 2; } else { out[it.put].pop(); }
        out.more = items.length - i; break;
      }
    }
    return out;
  }
  // view(state, tick, law, around) → { esquema, tick, crabs: [{ id, q, r, seal }], more? }, forgotten visits gone.
  // No key, no sequence, no hash leaves the authority.
  //   without `around`: every crab, sorted by id; it must fit one frame or the piece throws (small worlds, the cases).
  //   with around = { q, r, radius }: the crabs within `radius` hexes of that cell, nearest first, and as many as fit
  //   one frame; `more` counts the ones in the region that did not fit. The frame is never made bigger: a crowded
  //   place is read region by region.
  function view(state, tick, law, around) {
    need(law);
    var s = forget(state, tick, law);
    var crabs = Object.keys(s.visits).map(function (k) {
      var v = s.visits[k];
      return { id: v.id, q: v.q, r: v.r, seal: tick - v.seen >= law.stale_after ? 'STALE' : 'LIVE' };
    });
    var order = function (a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; };
    var extra = {};
    if (s.events.length) { extra.events = s.events.map(function (e) { return e.k === 'meet' ? { k: e.k, id: e.id, who: e.who, d: e.d, tick: e.tick } : { k: e.k, id: e.id, who: e.who, cell: e.cell, tick: e.tick }; }); }
    if (Object.keys(s.asks).length) { extra.asks = Object.keys(s.asks).sort().map(function (id) { return { id: id, from: s.asks[id].from, to: s.asks[id].to }; }); }
    if (s.lit) { extra.lit = s.lit.id; }
    if (!around) {
      var all = Object.assign({ esquema: 'atlas.presencia/1', tick: tick, crabs: crabs.sort(order) }, extra);
      if (bytes(JSON.stringify(all)) >= LIMIT) { throw new Error('crab_presence: view_over_budget'); }
      return all;
    }
    if (!Number.isSafeInteger(around.q) || !Number.isSafeInteger(around.r) || !Number.isSafeInteger(around.radius) || around.radius < 0) { throw new Error('crab_presence: region_malformed'); }
    var near = crabs.filter(function (c) { return dist(around, c) <= around.radius; })
      .sort(function (a, b) { return dist(around, a) - dist(around, b) || order(a, b); });
    var out = Object.assign({ esquema: 'atlas.presencia/1', tick: tick, crabs: [], more: near.length }, extra), i;
    for (i = 0; i < near.length; i++) {
      out.crabs.push(near[i]); out.more = near.length - out.crabs.length;
      if (bytes(JSON.stringify(out)) >= LIMIT) { out.crabs.pop(); out.more = near.length - out.crabs.length; break; }
    }
    if (!out.more) { delete out.more; }
    return out;
  }

  var api = { SCHEMA: SCHEMA, BEAT: BEAT, ASK: ASK, YES: YES, DEED: DEED, LIMIT: LIMIT, empty: empty, open: open, step: step, view: view, world: world, forget: forget, lawOk: lawOk, worldLaw: worldLaw };
  if (typeof module === 'object' && module.exports) { module.exports = api; } else { root.AtlasCrabPresence = api; }
})(this);
