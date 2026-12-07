(function (root) {
  'use strict';
  var box = root.document.getElementById('visitor-play'), last = null, renderer = null, running = false;
  if (!box) { return; }
  var doc = root.document, cur = null, surface = doc.getElementById('surface');
  var rr = doc.createElement('script'); rr.src = '/game/reef_roles.js'; doc.head.appendChild(rr); // the reef rules every fight runs
  var face = doc.createElement('script'); face.src = '/game/duel_face.js'; doc.head.appendChild(face); // the duel's creature-wave face
  var cq = doc.createElement('script'); cq.src = '/game/conquest_sheet.js'; doc.head.appendChild(cq);
  var ca = doc.createElement('script'); ca.src = '/game/combat_acho.js'; doc.head.appendChild(ca);
  var gch = doc.createElement('script'); gch.src = '/game/guardian_challenges.js'; doc.head.appendChild(gch); // challenges, seals, Sonar (campaign slice 1) // the fighters' cards, voice and data-* (BEAUTY-02 p2) // C3: the Conquest card in Town
  // House keeps the squad and one honest line; the fights are the NPC buildings on the map (odd/tasks/fog-and-conquest.md C2:
  // the Sovereign moved the combat places out of House; the account fights and conquers the NPC buildings).
  box.addEventListener('visitor:render', function (event) {
    var detail = event.detail, state = detail.state; cur = detail;
    detail.squad = state.troops.map(function (x) { return x.adopcion && x.adopcion.tropa; }); // the House board draws these (visitor_view.js)
    var legend = doc.createElement('p'); legend.id = 'house-fights';
    // The fights are the grey NPC buildings (fog restored 2026-11-15, fog-and-conquest.md C2); the Coliseum also hosts a
    // practice wave against the house patrol, with the real rules and replay — no reward, no territory, nothing stored.
    legend.textContent = 'Fights: each grey building in the fog is held by an NPC guardian. Walk to one (the ⚔ arrow at the map edge points the way) and challenge it; a win holds it for this visit. A practice wave at the Coliseum gives nothing. Squad limit 10.';
    var go = doc.createElement('button'); go.type = 'button'; go.id = 'house-coliseum'; go.textContent = 'Go to the Coliseum'; go.style.minHeight = '44px';
    go.addEventListener('click', function () { var BS = root.AtlasBuildingSheet; if (BS && BS.open) { BS.open('coliseum'); } });
    var walk = doc.createElement('button'); walk.type = 'button'; walk.id = 'house-guardian'; walk.textContent = 'Walk to the nearest guardian'; walk.style.minHeight = '44px';
    walk.addEventListener('click', function () { var F = root.AtlasMapFog, x = doc.getElementById('voices-x'); if (x) { x.click(); } if (F && F.go) { F.go(); } }); // the panel closes: the map leads
    // Compact Army v2 (owner 2026-12-03): the explanation folds under «How fights work», one press away; the buttons stay in sight.
    var how = doc.createElement('details'), sum = doc.createElement('summary'); how.className = 'am-fights'; sum.textContent = 'How fights work'; how.append(sum, legend);
    var seals = doc.createElement('p'); seals.id = 'am-seals'; seals.setAttribute('role', 'status'); detail.controls.append(how, walk, go, seals); sealLine(); offer();
  });
  async function fight(placeId, button, mk, practice) {
    if (running || !cur) { return; } running = true; button.disabled = true;
    try {
      var troops = cur.game.state().troops.slice(0, 10).map(function (x) { return x.adopcion.tropa; });
      var result = await root.AtlasVisitorBattle.run(placeId, troops, cur.account.info().seed);
      if (!await root.AtlasVisitorBattle.verify(result, cur.account.info().seed)) { throw new Error('Replay did not verify'); }
      last = result; result.practice = !!practice; var won = result.combat.gana === 'asalto';
      if (!practice) { if (cur.game.fought) { cur.game.fought(won); } if (won && mk) { conquer(mk); } // practice counts nothing
        var got = won && result.loot && cur.game.spoils && cur.game.spoils(placeId, result.loot.copper); result.lootLine = got ? ' · Loot: ' + result.loot.copper + ' copper to summon with' : won ? ' · No loot: this guardian was already looted this visit' : ''; }
      var GC = root.AtlasGuardianChallenges; if (!practice && mk && GC) { var ck = 'b:' + mk.id + ':' + mk.q + ',' + mk.r, ch = GC.challengeOf(ck), ok = GC.met(ch, result.combat), fresh = ok && GC.seal(ck);
        result.challenge = { kind: ch.kind, bound: ch.bound, met: ok, line: ok ? ' · Challenge met (' + ch.text + ')' + (fresh ? ': a seal' : '') : ' · Challenge not met (' + ch.text + ')' };
        if (fresh) { sealLine(true); } }
      show(result);
      box.dispatchEvent(new CustomEvent('visitor:battle', { detail: result }));
    } catch (error) { button.textContent = 'NO_DATA: ' + error.message; }
    finally { running = false; button.disabled = false; }
  }
  // conquer(mk): a win takes the building for this visit only (never stored or sent): colour, a flag, a wide clearing.
  // The floor is baked, so the painter's bake cache is dropped once to repaint the building in colour.
  function conquer(mk) {
    mk.fog = false; mk.won = true; if (root.AtlasMapFog && root.AtlasMapFog.won) { root.AtlasMapFog.won(mk); }
    var MP = root.AtlasMapPainter, ow = root.AtlasOpenworldView && root.AtlasOpenworldView();
    if (MP && MP.resetCache) { MP.resetCache(); }
    if (ow && ow.redraw) { ow.redraw(); }
  }
  // offer(): while a grey NPC building's card is open, the card offers the challenge (or says why it cannot).
  function offer() {
    var sheet = doc.getElementById('building-sheet'), old = doc.getElementById('bs-challenge'); if (old) { old.remove(); } var o2 = doc.getElementById('bs-preview'); if (o2) { o2.remove(); } var o3 = doc.getElementById('bs-goal'); if (o3) { o3.remove(); }
    var V = root.AtlasMapPainter && root.AtlasMapPainter.view && root.AtlasMapPainter.view(), key = surface && surface.dataset.sel;
    var mk = V && key && V.world.marks && V.world.marks[key];
    var drill = mk && !mk.fog && mk.id === 'coliseum', pat = drill && root.AtlasValores && root.AtlasValores.patrullas[0];
    if (!sheet || sheet.hidden || !mk || !(mk.fog || pat)) { return; }
    var st = cur && cur.game && cur.game.state && cur.game.state(), b = doc.createElement('button'), ready = !!(st && st.troops && st.troops.length); b.type = 'button'; b.id = 'bs-challenge'; b.className = 'bs-card';
    b.style.minHeight = '44px'; b.disabled = running; var GP = root.AtlasGamepad; if (GP && GP.paint) { GP.paint(b, 'Army'); } // Acho spectrum, like every sheet card
    b.textContent = !ready ? (cur ? 'No troop yet · go to House and hatch one' : 'No visit yet · press Play') : drill ? 'Practice wave · your squad against the house patrol · no reward' : 'Guardian challenge · the NPC holding this ' + String(mk.id).replace(/-/g, ' ') + ' · a win holds it for this visit';
    b.addEventListener('click', function () { var x = sheet.querySelector('.bs-bar button:last-child'); if (x) { x.click(); }
      if (!ready) { var go = cur ? doc.querySelector('.cats [data-cat=Army]') : ['gp-play', 'welcome-play', 'play-now'].map(function (i) { return doc.getElementById(i); }).find(function (e) { return e && !e.hidden && e.offsetParent; }); if (go) { go.click(); } /* House lives in Profile */ root.setTimeout(function () { box.scrollIntoView({ block: 'start' }); }, 300); return; } /* a way forward, not a dead end (2026-11-15) */ /* the card closes: the wave gets the whole map */ if (drill) { fight(pat.id, b, null, true); } else { fight('b:' + mk.id + ':' + mk.q + ',' + mk.r, b, mk); } });
    var top = sheet.querySelector('.bs-bar'), after = top ? top.nextSibling : sheet.lastChild; // the fight comes first, under the sheet's bar (Sovereign 2026-12-05)
    sheet.insertBefore(b, after);
    var GCo = root.AtlasGuardianChallenges; if (!drill && GCo) { var gl = doc.createElement('p'); gl.id = 'bs-goal'; var chg = GCo.challengeOf('b:' + mk.id + ':' + mk.q + ',' + mk.r); gl.dataset.kind = chg.kind; gl.dataset.bound = String(chg.bound); gl.textContent = 'Challenge · ' + chg.text + ' → a seal for your crab'; sheet.insertBefore(gl, b.nextSibling); }
    var VB = root.AtlasVisitorBattle, pv = ready && VB && VB.preview && VB.preview(drill ? pat.id : 'b:' + mk.id + ':' + mk.q + ',' + mk.r, st.troops.slice(0, 10).map(function (x) { return x.adopcion.tropa; }));
    if (pv) { var p = doc.createElement('p'), f = function (s) { return s.n + ' · life ' + s.life + ' · armour ' + s.armour + ' · attack ' + s.attack + ' · top speed ' + s.speed; };
      p.id = 'bs-preview'; p.textContent = 'Preview · you ' + f(pv.you) + ' (' + pv.you.roles + ') | they ' + f(pv.them) + ' (' + pv.them.roles + ') · ' + { you: 'you move first', them: 'they move first', seeded: 'equal speed: the seed decides who moves first' }[pv.first] + (drill ? '' : ' · loot if you win: ' + pv.loot.copper + ' copper');
      var GPr = root.AtlasGuardianPressure, HP = root.HexProjection, ow = root.AtlasOpenworldView && root.AtlasOpenworldView(), w = ow && ow.controls && ow.controls.walker && ow.controls.walker();
      if (!drill && w && GPr && GPr.pressure && HP && HP.dist) { var gd = HP.dist(w, mk); // the same distance and functions the map's guardian uses (map_fog_layer.js), not the last frame
        p.textContent += ' · guardian ' + GPr.state(gd) + ', ' + gd + ' hex' + (gd === 1 ? '' : 'es') + ' from you, pressure ' + Math.round(100 * GPr.pressure(gd)) + ' %'; }
      var gl2 = doc.getElementById('bs-goal'); sheet.insertBefore(p, (gl2 || b).nextSibling); }
  }
  if (surface && root.MutationObserver) { new root.MutationObserver(offer).observe(surface, { attributes: true, attributeFilter: ['data-sel'] }); }
  // sealLine(spoken): the Army line with the seals and the crab's abilities (sight, the ear and data-* say the same).
  function sealLine(spoken) {
    var GC = root.AtlasGuardianChallenges, p = doc.getElementById('am-seals'); if (!GC) { if (p) { p.textContent = 'Seals · NO_DATA · piece_not_loaded'; } return; }
    var n = GC.count(), t = GC.line(n); if (p) { p.textContent = t; p.dataset.seals = String(n); p.dataset.abilities = GC.abilities(n).map(function (a) { return a.id; }).join(' '); }
    var T = root.AtlasPreceptorTalk && root.AtlasPreceptorTalk.view; if (spoken && T && T.news) { T.news(n === 1 ? 'A seal! Your crab learned Sonar: it sees one hex further in the fog.' : 'A new seal · ' + t, 'Seal'); }
  }
  if (gch.addEventListener) { gch.addEventListener('load', function () { sealLine(); }); }
  box.addEventListener('visitor:end', function () { var GC = root.AtlasGuardianChallenges; if (GC) { GC.reset(); } sealLine(); });
  root.AtlasVisitorConquer = conquer; // the guard checks the conquest path without depending on a duel's outcome
  // skills(combat) → ' · skills: 2 Pincer snap, 1 Tide song': what the roles did in this fight (reef_roles.js acts).
  function skills(c) {
    var N = { snap: 'Pincer snap', song: 'Tide song', ink: 'Ink cloud', echo: 'Abyss echo' }, n = {};
    (c.acts || []).forEach(function (a) { if (N[a[5]]) { n[a[5]] = (n[a[5]] || 0) + 1; } });
    var t = Object.keys(N).filter(function (k) { return n[k]; }).map(function (k) { return n[k] + ' ' + N[k]; }); return t.length ? ' · skills: ' + t.join(', ') : '';
  }
  function show(result) {
    var old = root.document.querySelector('#stage > dialog.on-map') || box.querySelector('dialog'); if (old) { old.close(); old.remove(); }
    if (renderer) { renderer.para(); }
    var dialog = root.document.createElement('dialog'); dialog.setAttribute('aria-label', 'Wave battle over OpenWorld'); dialog.style.width = 'min(90vw, 800px)';
    var sentence = root.document.createElement('p'); sentence.id = 'visitor-battle-result';
    // BEAUTY04: the mode is named before the replay; the conquest is told only with the result (no spoiler).
    var mode = root.document.createElement('p'); mode.id = 'visitor-battle-mode'; mode.textContent = result.practice ? 'Practice · the house patrol · no reward, nothing stored' : 'Guardian challenge · a win holds this building for this visit';
    var won = result.combat.gana === 'asalto', outcome = (result.practice ? '' : won ? ' · Conquered for this visit' : ' · The guardian keeps the building') + (result.challenge ? result.challenge.line : '') + (result.lootLine || '');
    var winner = (result.combat.gana === 'asalto' ? (result.practice ? 'Your squad wins' : 'Visitor wins') : result.combat.gana === 'defensa' ? (result.practice ? 'The patrol wins' : 'NPC wins') : 'Draw') + ' · ' + result.combat.rondas + ' rounds' + (result.practice ? ' · practice: no reward, no territory' : '') + skills(result.combat) + ' · balance NO_DATA: provisional reef rules.';
    sentence.textContent = 'Round by round…'; // the winner is set only when the replay ends (finish)
    var canvas = root.document.createElement('canvas'); canvas.style.width = '100%'; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', sentence.textContent);
    var close = root.document.createElement('button'); close.textContent = 'Return to the map'; close.style.minHeight = '44px'; close.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('close', function () { if (renderer && renderer === dialog.r) { renderer.para(); renderer = null; } }); // close fires later: stop only this dialog's replay
    var replay = root.AtlasBattleReplayControls, state = replay.start(), bar = root.document.createElement('div');
    var status = root.document.createElement('p'); status.id = 'visitor-battle-status'; status.setAttribute('role', 'status'); status.textContent = replay.label(state);
    function control(text, action, pressed) {
      var b = root.document.createElement('button'); b.type = 'button'; b.textContent = text; b.style.minHeight = '44px'; b.style.minWidth = '44px';
      if (pressed !== undefined) { b.setAttribute('aria-pressed', String(pressed)); }
      b.addEventListener('click', function () { state = action(state); if (renderer) { renderer.velocidad(replay.rate(state)); } status.textContent = replay.label(state); render(); });
      return b;
    }
    function render() {
      bar.replaceChildren();
      if (state.ended) { var again = control('Replay again', function (st) { return st; }); again.id = 'visitor-battle-again'; again.addEventListener('click', function () { show(result); }); bar.append(again); return; }
      bar.append(state.paused ? control('Play', replay.play) : control('Pause', replay.pause));
      replay.SPEEDS.forEach(function (v) { bar.append(control('×' + v, function (st) { return replay.setSpeed(st, v); }, state.speed === v)); });
    }
    render();
    var CA = root.AtlasCombatAcho, still = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var strip = CA ? CA.strip(root.document, result, { practice: result.practice, reduce: still, names: [result.practice ? 'The patrol' : 'The NPC', 'Your squad'] }) : null;
    dialog.append(mode, sentence, canvas); if (strip) { dialog.append(strip.el); } dialog.append(bar, status, close);
    var CS = root.AtlasCrabStage; if (!(CS && CS.hold(dialog))) { box.append(dialog); dialog.showModal(); } // on the map, over the crab (crab_stage.js)
    function finish() { sentence.textContent = winner + outcome; canvas.setAttribute('aria-label', winner + outcome); if (strip) { strip.end(); } state = replay.end(state); status.textContent = replay.label(state); render(); }
    var F = root.AtlasDuelFace, L = { log: function () { return result.hits || []; }, alGolpe: function (k) { if (strip) { strip.at(k); } } };
    // the creature-wave face when the wave renderer is there (duel_face.js); else the older face, never a blank
    renderer = F && F.ready() ? F.scene(canvas, result.defenders, result.attackers, result.combat, Object.assign(L, { campo: true, lugar: result.place, semilla: result.seed, quieto: root.matchMedia('(prefers-reduced-motion: reduce)').matches, emulado: 0, alFin: finish, origen: dialog.classList.contains('duel') ? [0.5, 0.5] : null })) : root.AtlasWaveDuel.escena(canvas, result.defenders, result.attackers, result.combat, { semilla: result.seed, quieto: root.matchMedia('(prefers-reduced-motion: reduce)').matches, emulado: 0, alFin: finish, origen: dialog.classList.contains('duel') ? [0.5, 0.5] : null }); // staged: the camera centres the crab
    dialog.r = renderer;
    if (root.matchMedia('(prefers-reduced-motion: reduce)').matches) { renderer.salta(); finish(); }
  }
  root.addEventListener('pagehide', function () { last = null; if (renderer) { renderer.para(); } });
})(globalThis);
