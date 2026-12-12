// The Silent Tide · Chapter 1 (signed by the Sovereign 2026-12-05; everything in English, the title too).
// A living story over the rules that already exist: the guardians' seals of this visit (guardian_challenges.js) are the
// sea's lost notes. One note teaches Sonar (the rule is guardian_challenges.js'); three light the Lab's dome on the map;
// five make Babel sing. The Undertow is the voice of the visit's end: the visit's seals reset (the rule), and the story
// says it takes the notes back to the deep. No clock, no new reward, nothing stored but the furthest act read (Lore).
// Same state three ways: the map's light, the talk bubble's words, and data-tide on the map plus #tide-state as text.
(function (root) {
  'use strict';
  var TITLE = 'The Silent Tide', CHAPTER = 'Chapter 1 · The Quiet Sea';
  var ACTS = [
    { at: 0, name: 'Prologue · The sea forgot its song', lines: [
      'Once, the sea sang. Every tide carried a note, and the lantern on top of Babel turned the notes into light for every crab on the map.',
      'One night the song stopped. Babel went dark and the notes scattered to the guardians who hold the houses around the Capital.',
      'Meet a guardian\'s challenge and its note comes home as a seal. Three notes wake the Lab. Five make Babel sing.'],
      undertow: 'Quiet suits me. Whatever you leave behind, I keep.' },
    { at: 1, name: 'Act I · The first note', lines: [
      'One note rings inside your shell. Your crab hears further now: Sonar opens one more hex of the fog around each step.',
      'Under the Coral Ring something hums back, very softly.'],
      undertow: 'One note is only an echo. Echoes fade.' },
    { at: 3, name: 'Act II · The Lab wakes', lines: [
      'Three notes hum together and the glass dome of the Lab glows again. Look for its light on the map.',
      'The Lab keeps the light only while you hold the notes. Two more, and the old tower may remember its tune.'],
      undertow: 'A lamp in a jar. I have drowned brighter things.' },
    { at: 5, name: 'Act III · Babel sings', lines: [
      'Five notes, one chord. The lantern on Babel lights up and the tower sings over the Capital.',
      'The Undertow slides back into deep water. Not gone: waiting, for Chapter 2.'],
      undertow: 'Sing while you can, little crab. Tides turn.' }
  ];
  // The guardians by house, one family each; a house's own guardian takes a family member by its key (the same for
  // every visitor). Names and quirks are story only: the challenge and the fight stay guardian_challenges.js' rules.
  var KIN = {
    tower: ['Lamplighter Wick', 'polishes the dark lantern every hour, just in case', 'The lantern is still dark, but you carry a spark. Take the note.'],
    doctor: ['Doctor Pinchwell', 'takes your pulse before the duel, and again after', 'Pulse steady, claws steady. The note is yours, doctor\'s orders.'],
    customs: ['Clerk Barnacle', 'stamps everything twice, even you', 'Stamped. Stamped again. The note may pass.'],
    workshop: ['Smith Coppertoe', 'hums off-key while hammering; the wrong note is the one he lost', 'There it is, the note I lost! Ring it louder than I ever could.'],
    agora: ['Speaker Dulse', 'answers every question with a better question', 'If I give you the note, will you ask me a better question? Take it.'],
    coliseum: ['Captain Ringtail', 'salutes before every round, and after losing one', 'Salute! A clean fight. The note marches with you.'],
    choir: ['Madame Conch', 'hears a wrong note from three hexes away', 'Fine. Take the note. It was a little flat anyway.'],
    hostel: ['Innkeeper Mossback', 'never wakes a sleeping guest, so fights in slippers', 'Shh, the guests are asleep. Here is the note, quietly.'],
    'visitor-house': ['Granny Kelp', 'knits nets out of fog; the fog around her cottage is hers', 'My fog is thinner now, dear. Keep the note warm.']
  };
  var HOUSE = { tower: 'tower', doctor: 'lab', customs: 'gate', workshop: 'forge', agora: 'terrace', coliseum: 'ring', choir: 'choir house', hostel: 'lodge', 'visitor-house': 'cottage' };
  var OF = ['', ' the Younger', ' of the North Reef', ' of the Kelp Rows', ' the Second', ' of the Low Tide', ' the Quiet', ' of the Far Shoals'];
  function hash(key) { var h = 2166136261; key = String(key || ''); for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
  // Pure: actOf(seals) → the index of the act those seals have reached.
  function actOf(n) { var a = 0; for (var i = 0; i < ACTS.length; i++) { if (n >= ACTS[i].at) { a = i; } } return a; }
  // Pure: toNext(seals) → the seals still missing to hear the next act, or 0 after the last one.
  function toNext(n) { var a = actOf(n), nx = ACTS[a + 1]; return nx ? nx.at - n : 0; }
  // Pure: guardian(id, key) → { name, quirk } for the guardian of that house, or null for a house with no family.
  function guardian(id, key) { var k = KIN[id]; return k ? { name: k[0] + OF[hash(key) % OF.length], quirk: k[1], yields: k[2] } : null; }
  // Pure: lights(seals) → which Capital houses the story lights on the map.
  function lights(n) { return { lab: n >= 3, babel: n >= 5 }; }
  // Pure: state(seals) → the one line every channel says (talk, #tide-state, data-tide).
  function state(n) { var a = actOf(n), t = toNext(n); return TITLE + ' · ' + ACTS[a].name + (t ? ' · ' + t + ' more seal' + (t === 1 ? '' : 's') + ' to the next act' : ' · chapter complete'); }

  // Pure: nextNote(marks, at, sealed) → the nearest guardian house not sealed in this visit ({ mark, hexes }), or null.
  function nextNote(marks, at, sealed) {
    var best = null; (marks || []).forEach(function (m) {
      if (!m.fog || !KIN[m.id] || (sealed || []).indexOf('b:' + m.id + ':' + m.q + ',' + m.r) >= 0) { return; }
      var dq = m.q - at.q, dr = m.r - at.r, d = (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
      if (!best || d < best.hexes || (d === best.hexes && (m.q < best.mark.q || (m.q === best.mark.q && m.r < best.mark.r)))) { best = { mark: m, hexes: d }; }
    });
    return best;
  }
  var api = { TITLE: TITLE, CHAPTER: CHAPTER, ACTS: ACTS, KIN: KIN, actOf: actOf, toNext: toNext, guardian: guardian, lights: lights, state: state, nextNote: nextNote };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasSilentTide = api;
  var doc = root.document; if (!doc) { return; }

  function seals() { var GC = root.AtlasGuardianChallenges; return GC ? GC.count() : 0; }
  var best = 0; try { best = Number(root.localStorage.getItem('tide.best')) || 0; } catch (e) { best = 0; }
  function remember(a) { if (a > best) { best = a; try { root.localStorage.setItem('tide.best', String(a)); } catch (e) { /* storage off: the act is still told now */ } } }
  function talk(t, who) { var T = root.AtlasPreceptorTalk && root.AtlasPreceptorTalk.view; if (T && T.news) { T.news(t, who); } }
  function el(tag, attrs, text) { var e = doc.createElement(tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text) { e.textContent = text; } return e; }

  // Lore: the chapter, act by act. An act not reached yet stays silent and says how many seals it waits for.
  var box = null, said = null;
  function fill() {
    var lore = doc.querySelector('#sh-lore .sh-body'); if (!lore) { return false; }
    if (!box) { box = el('section', { id: 'tide-lore', 'aria-label': TITLE }); lore.insertBefore(box, lore.firstChild); }
    box.textContent = ''; var n = seals(), a = actOf(n);
    box.appendChild(el('h3', {}, TITLE)); box.appendChild(el('p', { class: 'tide-ch' }, CHAPTER));
    said = el('p', { id: 'tide-state', role: 'status' }, state(n)); box.appendChild(said);
    ACTS.forEach(function (act, i) {
      var open = i <= Math.max(a, best), s = el('div', { class: 'tide-act', 'data-open': String(open) });
      s.appendChild(el('h4', {}, act.name));
      if (open) { act.lines.forEach(function (t) { s.appendChild(el('p', {}, t)); }); s.appendChild(el('p', { class: 'tide-under' }, 'The Undertow: «' + act.undertow + '»')); }
      else { s.appendChild(el('p', {}, 'Still silent · it waits for ' + act.at + ' seal' + (act.at === 1 ? '' : 's') + ' in one visit.')); }
      box.appendChild(s);
    });
    var watch = el('button', { type: 'button', class: 'sh-row', id: 'tide-watch' }, 'Watch · The Crab and the Silent Door · 20 s');
    watch.addEventListener('click', function () { var S = root.AtlasTideShort; if (S) { S.play(watch); } else { load(function () { root.AtlasTideShort.play(watch); }); } });
    box.appendChild(watch); return true;
  }
  function load(then) {
    if (doc.getElementById('tide-short')) { return; }
    var s = el('script', { id: 'tide-short', src: '/game/tide_short.js' }); s.addEventListener('load', then); doc.head.appendChild(s);
  }

  // The seals change: a new act is told once, the visit's end gives the Undertow its line.
  var last = 0;
  function changed() {
    var n = seals(), a = actOf(n), was = actOf(last), sf = doc.getElementById('surface');
    if (sf) { sf.dataset.tide = 'act' + a; } pips(n);
    if (said) { said.textContent = state(n); }
    // A seal won: the guardian of the house in hand gives up its note in its own words, and a new act follows in the same line.
    var GC = root.AtlasGuardianChallenges, won = n > last && GC && GC.keys ? GC.keys()[n - 1] : '', id = /^b:(.+):-?\d+,-?\d+$/.exec(won || ''), who = id && guardian(id[1], won);
    if (a > was) { remember(a); }
    if (who) { talk('«' + who.yields + '»' + (a > was ? ' · ' + ACTS[a].name + ' · ' + ACTS[a].lines[0] : ''), who.name); }
    else if (a > was) { talk(ACTS[a].name + ' · ' + ACTS[a].lines[0], TITLE); }
    else if (n === 0 && last > 0) { talk('The Undertow takes the notes back to the deep: every visit is a new tide.', 'The Undertow'); }
    last = n; if (box && !box.closest('[hidden]')) { fill(); }
  }

  // The map: the Lab's dome and Babel's lantern glow over their houses; Babel's notes rise with the map's own frames
  // (no frame of its own: the story never makes the map draw more), and stand still with reduced motion.
  var still = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function glow(g, V, m, rgb, rise, notes) {
    var k = V.G.k, cell = V.world.cells.at[m.q + ',' + m.r], h0 = V.P(m.q, m.r), p = V.turn(h0.x, h0.y), H = V.H;
    var x = V.G.cx + p.x * k, y = V.G.cy + p.y * k - ((cell ? V.height(cell) * V.HSTEP : 0) + rise) * k, R = 34 * Math.max(k, 0.5);
    g.save(); g.globalCompositeOperation = 'lighter';
    var gr = g.createRadialGradient(x, y, 2, x, y, R); gr.addColorStop(0, H.css(rgb) + 'aa'); gr.addColorStop(1, H.css(rgb) + '00');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.restore();
    if (!notes) { return; }
    var sf = g.canvas, cw = root.AtlasSurfaceCss && root.AtlasSurfaceCss.w, dpr = cw ? sf.width / cw : 1; // the canvas counts device pixels
    var t = still && still.matches ? 0 : Date.now() / 900, ink = H.css(H.rgbOf(H.T.NEUTRAL.ink)), fs = Math.round(24 * dpr * Math.max(k, 0.7)), top = y - (36 + 30) * k; // the notes start above Babel's own name pill
    g.save(); g.font = '900 ' + fs + 'px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.lineWidth = Math.max(2, fs / 7); g.lineJoin = 'round'; g.strokeStyle = ink; g.fillStyle = H.css(rgb);
    for (var i = 0; i < 3; i++) { var f = (t + i / 3) % 1, nx = x + (i - 1) * fs * 0.9 + Math.sin((t + i) * 2.1) * fs * 0.3, ny = top - f * fs * 2.2; g.globalAlpha = 1 - f * 0.7; g.strokeText('♪', nx, ny); g.fillText('♪', nx, ny); }
    g.restore();
  }
  function onDraw() {
    var n = seals(); if (n !== last) { changed(); } // read on the map's frame: the seals change between frames, never during one
    var L = lights(n); if (!L.lab) { return; }
    var MP = root.AtlasMapPainter, V = MP && MP.view && MP.view(), sf = doc.getElementById('surface'); if (!V || !sf || !V.world.markList) { return; }
    var g = sf.getContext('2d'), F = V.H.T.FRONT_DOOR;
    V.world.markList.forEach(function (m) {
      if (!m.capital) { return; }
      if (m.id === 'doctor') { glow(g, V, m, V.H.rgbOf(F.cyan), 30, false); }
      if (m.id === 'tower' && L.babel) { glow(g, V, m, V.H.rgbOf(F['PROPUESTA.base']), 62, true); }
    });
  }

  // The guardian's name and quirk on the house's sheet, under the challenge (visitor_battle_ui.js builds the challenge).
  function named() {
    var old = doc.getElementById('bs-guardian'); if (old) { old.remove(); }
    var goal = doc.getElementById('bs-goal'), sf = doc.getElementById('surface'), key = sf && sf.dataset.sel, MP = root.AtlasMapPainter, V = MP && MP.view && MP.view();
    var mk = goal && V && key && V.world.marks && V.world.marks[key], who = mk && mk.fog && guardian(mk.id, 'b:' + mk.id + ':' + mk.q + ',' + mk.r);
    if (!who) { return; }
    var p = el('p', { id: 'bs-guardian' }, 'Guardian · ' + who.name + ' · ' + who.quirk + '.'); goal.parentNode.insertBefore(p, goal.nextSibling);
  }

  // The Tide button wears the visit's five notes (filled as they are won); its name says the same in words.
  function pips(n) {
    var b = doc.getElementById('tb-lore'); if (!b) { return; }
    var row = b.querySelector('.sh-pips'); if (!row) { row = el('span', { class: 'sh-pips', 'aria-hidden': 'true' }); for (var i = 0; i < 5; i++) { row.appendChild(el('i')); } b.appendChild(row); }
    if (b.dataset.notes === String(n)) { return; } b.dataset.notes = String(n);
    [].forEach.call(row.children, function (p, i) { p.className = i < n ? 'on' : ''; });
    b.setAttribute('aria-label', 'Tide · ' + TITLE + ' · ' + Math.min(n, 5) + ' of 5 notes in this visit · the story and what Open World is');
  }
  // Quest: the next note, the guardian to meet, and a way to see it on the map (silent_tide is the story's voice in Quest).
  function quest(body) {
    var old = body.querySelector('.tide-quest'); if (old) { old.remove(); }
    var V = root.AtlasMapPainter && root.AtlasMapPainter.view && root.AtlasMapPainter.view(), ow = root.AtlasOpenworldView && root.AtlasOpenworldView();
    var w = ow && ow.controls && ow.controls.walker && ow.controls.walker(), GC = root.AtlasGuardianChallenges, n = seals(), sec = el('section', { class: 'tide-quest', 'aria-label': 'The next note' });
    sec.appendChild(el('h3', {}, 'The next note · ' + Math.min(n, 5) + ' of 5'));
    if (n >= 5) { sec.appendChild(el('p', {}, 'Chapter complete: Babel sings. Chapter 2 is still under the sea.')); body.insertBefore(sec, body.firstChild); return; }
    var nx = V && w && V.world.markList ? nextNote(V.world.markList, w, GC && GC.keys ? GC.keys() : []) : null;
    if (!nx) { sec.appendChild(el('p', {}, 'The next note · NO_DATA · the map has not placed its guardians yet')); body.insertBefore(sec, body.firstChild); return; }
    var m = nx.mark, key = 'b:' + m.id + ':' + m.q + ',' + m.r, who = guardian(m.id, key), ch = GC && GC.challengeOf(key), house = HOUSE[m.id] || 'house';
    sec.appendChild(el('p', {}, who.name + ' holds it in the ' + house + ' ' + nx.hexes + ' hex' + (nx.hexes === 1 ? '' : 'es') + ' from your crab' + (ch ? ': ' + ch.text + '.' : '.')));
    sec.appendChild(el('p', { class: 'tide-under' }, who.name.split(' ')[0] + ' ' + who.quirk + '.'));
    var go = el('button', { type: 'button', class: 'sh-row' }, 'Show me on the map');
    go.addEventListener('click', function () { var BS = root.AtlasBuildingSheet, A = root.AtlasMapAura, sf = doc.getElementById('surface'); if (BS && BS.open && BS.open(m.id) && A && sf) { A.select(doc, sf, m.q + ',' + m.r); } });
    sec.appendChild(go); body.insertBefore(sec, body.firstChild);
  }
  api.quest = quest;
  function mount() {
    var sf = doc.getElementById('surface'), lore = doc.getElementById('sh-lore');
    if (!sf || !lore) { return false; }
    sf.addEventListener('visitor:draw', onDraw);
    if (root.MutationObserver) {
      new root.MutationObserver(function () { root.setTimeout(named, 0); }).observe(sf, { attributes: true, attributeFilter: ['data-sel'] });
      new root.MutationObserver(function () { if (!lore.hidden) { fill(); } }).observe(lore, { attributes: true, attributeFilter: ['hidden'] });
    }
    fill(); sf.dataset.tide = 'act' + actOf(seals()); pips(seals());
    if (!doc.getElementById('sea-log')) { var log = el('script', { id: 'sea-log', src: '/game/sea_log.js' }); doc.head.appendChild(log); } // the Sea's Log: the story in the other panels
    return true;
  }
  if (!mount() && root.MutationObserver) { var mo = new root.MutationObserver(function () { if (mount()) { mo.disconnect(); } }); mo.observe(doc.documentElement, { childList: true, subtree: true }); }
})(typeof window !== 'undefined' ? window : globalThis);
