(function (root) {
  'use strict';
  var ECHO_CAP = 4, ECHO_COPPER = 25, encode = new TextEncoder();
  // Gestation (Sovereign 2026-11-15: «elimina los pasos para invocar; una gestación como mini mensaje arriba»): an egg
  // hatches after time, not steps. One incubation cycle (values.js incuba) is one second: tc1 20 s … tc4 1 min 30 s.
  // The clock is the page's; a harness may skip it forward (clock.skip), which only moves this visit's own eggs.
  var CYCLE_MS = 1000, clock = { offset: 0, now: function () { return Date.now() + clock.offset; }, skip: function (ms) { clock.offset += Math.max(0, +ms || 0); } };
  async function sha256(text) { return Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256', encode.encode(text))), function (v) { return v.toString(16).padStart(2, '0'); }).join(''); }
  async function create(account) {
    var A = root.AtlasArmy, G = root.AtlasGacha, info = account.info();
    var copper = 0, light = 0, claimed = false, echoes = 0, step = 0, chain = [], pending = [], busy = false, ended = false;
    // Quests (2026-11-08, the player's soul): what the visit has really done, counted here; each reward is claimed once per
    // visit. Provisional values, like values.js: sized so a few minutes of play train enough waves to advance.
    var done = { summons: 0, hatches: 0, fights: 0, wins: 0, acts: 0 }, taken = {}, rooms = {}, looted = {};
    var QUESTS = [
      ['beacon', 'Light the beacon', function (s) { return [s.claimed ? 1 : 0, 1]; }, 0, 50],
      ['summon', 'Summon your first egg', function () { return [done.summons, 1]; }, 100, 0],
      ['walk', 'Walk 20 steps', function (s) { return [s.step, 20]; }, 100, 50],
      ['hatch', 'Hatch a troop', function () { return [done.hatches, 1]; }, 150, 50],
      ['fight', 'Fight once', function () { return [done.fights, 1]; }, 100, 0],
      ['win', 'Win a fight', function () { return [done.wins, 1]; }, 200, 100],
      ['squad', 'Raise a squad of three', function (s) { return [s.troops.length, 3]; }, 300, 150],
      ['far', 'Walk 100 steps', function (s) { return [s.step, 100]; }, 0, 200],
      ['explore', 'Enter three buildings', function () { return [Object.keys(rooms).length, 3]; }, 150, 50],
      ['act', 'Use a building', function () { return [done.acts, 1]; }, 100, 100]
    ];
    function quests() {
      var s = state();
      return QUESTS.map(function (q) { var p = q[2](s), n = Math.min(p[0], p[1]); return { id: q[0], title: q[1], have: n, need: p[1], copper: q[3], light: q[4], ready: n >= p[1] && !taken[q[0]], taken: !!taken[q[0]] }; });
    }
    var army = A.crea(A.verificaWeb);
    function alive() { account.info(); if (ended) { throw new Error('Visit has ended'); } }
    function state() { alive(); return { copper: copper, light: light, step: step, claimed: claimed, echoes: echoes, echoCap: ECHO_CAP, eggs: pending.map(function (e) { return { seq: e.seq, tc: e.tc, ready: clock.now() - e.t0 >= e.ms, remaining: Math.max(0, Math.ceil((e.ms - (clock.now() - e.t0)) / 1000)), total: e.ms / 1000 }; }), troops: army.lista(), chronicle: A.cronica(chain, G.tirada), busy: busy }; }
    return Object.freeze({
      state: state,
      quests: quests,
      claim: function (id) {
        var q = quests().filter(function (x) { return x.id === id; })[0];
        if (!q || !q.ready) { throw new Error('Quest not ready'); }
        taken[id] = true; copper += q.copper; light += q.light; return state();
      },
      // the battle UI reports each verified fight; a win counts only when the replay verified (visitor_battle_ui.js)
      // the building sheet reports each building entered and each action used (building_sheet.js events)
      entered: function (id) { alive(); rooms[id] = true; return state(); },
      acted: function () { alive(); done.acts++; return state(); },
      fought: function (won) { alive(); done.fights++; if (won) { done.wins++; } return state(); },
      // spoils(place, n): a won guardian's loot (reef_roles.js loot: copper, the summon material), once per place per visit.
      spoils: function (place, n) { alive(); if (looted[place] || !Number.isSafeInteger(n) || n <= 0 || n > 2000) { return null; } looted[place] = true; copper += n; return state(); },
      beacon: function () { alive(); if (claimed) { throw new Error('Beacon already claimed in this visit'); } claimed = true; copper += 100; return state(); },
      // Voice Star: a verified model answer earns copper; the visit chain holds signed invocations only, so no receipt is added.
      echo: async function (answer) {
        alive(); if (echoes >= ECHO_CAP) { throw new Error('This visit already earned its ' + ECHO_CAP + ' echoes'); }
        if (!answer || answer.verified !== true || typeof answer.model !== 'string' || !answer.model || typeof answer.text !== 'string' || typeof answer.sha !== 'string' || !/^[a-f0-9]{64}$/.test(answer.sha)) { throw new Error('Answer is not verified'); }
        var sha = await sha256(answer.text); alive();
        if (sha !== answer.sha) { throw new Error('Answer hash does not match its text'); }
        if (echoes >= ECHO_CAP) { throw new Error('This visit already earned its ' + ECHO_CAP + ' echoes'); }
        echoes++; copper += ECHO_COPPER; return state();
      },
      advance: function () { alive(); step++; return state(); },
      summon: async function (tc, consent) {
        alive(); if (busy || consent !== true) { throw new Error('One explicit invocation at a time'); }
        if (!Object.prototype.hasOwnProperty.call(G.TCS, tc)) { throw new Error('Unknown egg class'); }
        var cost = G.TCS[tc].coste;
        if (copper < cost.cobre || light < cost.luz) { throw new Error('Insufficient copper or light'); }
        busy = true;
        try {
          var record = A.eslabon(chain, tc, info.publicKey), signature = await account.sign(record, true);
          var seed = await A.semillaWeb(signature); alive();
          chain = A.anexa(chain, record, signature, seed, step, step + G.TCS[tc].incuba);
          pending.push({ seq: record.seq, tc: tc, seed: seed, t0: clock.now(), ms: G.TCS[tc].incuba * CYCLE_MS });
          copper -= cost.cobre; light -= cost.luz; done.summons++; return state();
        } finally { busy = false; }
      },
      hatch: async function (seq, consent) {
        alive(); if (busy || consent !== true) { throw new Error('Explicit adoption consent is required'); }
        var egg = pending.find(function (e) { return e.seq === seq; });
        if (!egg || clock.now() - egg.t0 < egg.ms) { throw new Error('Egg is not ready'); }
        busy = true;
        try {
          var troop = G.tirada(egg.seed, egg.tc), adoption = A.adopcion(troop, info.name, info.publicKey);
          var signature = await account.sign(adoption, true); alive();
          var candidate = A.crea(A.verificaWeb);
          await candidate.adopta(adoption, signature);
          // Existing records remain evidence; a fresh visit never restores their signing authority.
          await A.appendAdoption({ adopcion: adoption, firma: signature });
          alive(); await army.adopta(adoption, signature);
          pending = pending.filter(function (e) { return e !== egg; }); chain = A.abre(chain, seq); done.hatches++;
          var out = state(); out.hatched = troop; return out;   // H1b: the new troop, for the egg-opening reveal
        } finally { busy = false; }
      },
      end: function () { ended = true; pending = []; chain = []; account.end(); }
    });
  }
  root.AtlasVisitorEggs = Object.freeze({ create: create, clock: clock, CYCLE_MS: CYCLE_MS });
})(globalThis);
