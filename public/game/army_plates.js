// Army · three plates (Sovereign 2026-11-23, Codex coordination 2026-11-24: «Army is harmonic warfare; Quests live in
// Echoes»). Plate 1, the summoning window, is the visit's own call (visitor_play.js «House · summons», already here).
// This file recovers the two other pieces that lived on the retired /play/ page, unchanged:
//   plate 2 · Workshop — the Workshop sands one stat of one wave by a signed receipt chain (workshop.js, ui-workshop.js).
//             The visit's key signs invocations only, so the plate says it: NO_DATA(workshop_chain_not_on_visit). Each
//             wave's levels and costs are shown, honestly empty, inside its card.
//   plate 3 · Waves — the visit's army as a list: each wave drawn by its own harmonics (wave_render.js), its rarity and
//             life; a press opens the wave's existing card (army-wave-panel.js: maths, origin, stats, honest odds).
// Army Master (Mesa #62 #7292254414, 2026-11-30): Waves becomes My Waves, a gallery of each wave's own drawing (still
// frames: nothing animates, on or off screen) with the declared capacity and the measured fight limit; pressing a wave
// selects it for the Workshop, which shows its math (TC, edges, harmonics), its skills (the affixes it rolled, with the
// ranges values.js declares) and its upgrades (the signed sanding rule: eligible stats, levels, costs). The visit's level
// and residue stay NO_DATA(workshop_chain_not_on_visit): no new rule, no simulated chain. Drawn only while Army is open.
// Adapter only: army-wave-panel.js reads AtlasIncubadora.army(); when no older army exists, the visit's troops are
// offered under that name (state_vector.js then counts this visit's army). Eye: the drawing; ear: each row's words;
// machine: data-seed / data-tc on every row. Reduced motion: the drawings are still frames already.
(function (root) {
  'use strict';
  var doc = root.document, troops = [], ownIncubator = false, sel = null, drawn = null;
  var NAMES = { vida: 'Life', armadura: 'Armour', velocidad: 'Speed', sigilo: 'Stealth', inercia: 'Inertia', profundidad: 'Depth', aura: 'Aura' };
  function stat(k) { return NAMES[k] || k; }
  // Pure: skills(t, V) → the wave's special powers: each affix it rolled, what values.js lets it grant, what it holds now.
  function skills(t, V) {
    var out = []; if (!t || !V) { return out; }
    [['Prefix', t.prefijo, V.prefijos], ['Suffix', t.sufijo, V.sufijos]].forEach(function (a) {
      var g = a[1] && a[2] && a[2][a[1]]; if (!g) { return; }
      out.push({ kind: a[0], name: a[1], line: a[0] + ' ' + a[1] + ' · ' + Object.keys(g).map(function (k) { var v = t.stats && t.stats[k]; return stat(k) + ' +' + g[k][0] + '–' + g[k][1] + ' (this wave ' + (Number.isFinite(v) ? v : 'NO_DATA') + ')'; }).join(' · ') });
    });
    return out;
  }
  // Pure: upgrades(t, V) → the signed Workshop sanding rule for this wave, stat by stat: now, step, top level, each level's cost.
  function upgrades(t, V) {
    var L = V && V.taller && V.taller.lija; if (!L || !t) { return []; }
    var costs = []; for (var n = 1; n <= L.max; n++) { costs.push(L.base * n); }
    return L.stats.map(function (k) { var v = t.stats && t.stats[k]; return { stat: k, line: stat(k) + ' ' + (Number.isFinite(v) ? v : 'NO_DATA') + ' · +' + L.paso + ' per level, up to level ' + L.max + ' · levels 1–' + L.max + ' cost ' + costs.join(', ') + ' g of residue' }; });
  }
  // Pure: capacity(n, V) → the gallery's count: the declared army capacity and the fight limit the battle enforces.
  function capacity(n, V) { var top = V && V.army_tope, fight = V && V.combate && V.combate.tropas_max; return n + ' of ' + (top || 'NO_DATA') + ' waves · a fight takes up to ' + (fight || 'NO_DATA'); }
  // Pure: math(t) → the wave's own equation in words: TC, edges, harmonics count and the first [k, a, b, φ] terms.
  function math(t) { var h = t && Array.isArray(t.armonicos) ? t.armonicos : []; return (t && t.tc || 'NO_DATA') + ' · ' + (Number.isSafeInteger(t && t.aristas) ? t.aristas + ' edges' : 'edges NO_DATA') + ' · ' + h.length + ' harmonics' + (h.length ? ' · ' + h.slice(0, 3).map(function (x) { return '[' + x.join(', ') + ']'; }).join(' ') + (h.length > 3 ? ' …' : '') : ''); }
  // rows(troops) → [{ seed, tc, rarity, life, label }] — pure; tested in army_plates_cases.
  function rows(list) {
    return (Array.isArray(list) ? list : []).map(function (x) { return x && x.adopcion && x.adopcion.tropa; }).filter(function (t) { return t && typeof t.semilla === 'string'; })
      .map(function (t) { var life = t.stats && Number.isFinite(t.stats.vida) ? t.stats.vida : null;
        // the wave's role and skill in a fight (reef_roles.js), read from its own stats; absent when the rules are not loaded
        var RR = root.AtlasReefRoles, d = RR && /^tc[1-4]$/.test(t.tc) && /^[0-9a-f]{64}$/.test(t.semilla) ? RR.describe(t) : null;
        return { seed: t.semilla, tc: t.tc, rarity: t.rareza || 'NO_DATA', life: life, role: d ? d.role : null, label: 'Wave ' + (t.base || '?') + ' · ' + (t.rareza || 'NO_DATA') + ' · ' + t.tc + ' · life ' + (life === null ? 'NO_DATA' : life) + (d ? ' · ' + d.name + ' · ' + d.skill + (d.echo ? ' + Abyss echo' : '') : '') }; });
  }
  function tropa(seed) { for (var i = 0; i < troops.length; i++) { var t = troops[i] && troops[i].adopcion && troops[i].adopcion.tropa; if (t && t.semilla === seed) { return t; } } return null; }
  function draw(t, size) {
    var O = root.AtlasOnda, cv = doc.createElement('canvas'), d = Math.min(2, root.devicePixelRatio || 1); cv.width = cv.height = Math.round(size * d);
    cv.style.width = cv.style.height = size + 'px'; cv.setAttribute('aria-hidden', 'true');
    if (O && O.dibuja && O.tono && Array.isArray(t.armonicos)) {
      O.dibuja(cv.getContext('2d'), t.armonicos, cv.width / 2, cv.height / 2, cv.width * 0.34, { t: 0, crece: 1, giro: 0, color: O.tono(t), grosor: 2 * d, brillo: 0.9, estela: 0, respira: false, calidad: 2,
        face: true, eye: O.eyeKind ? O.eyeKind(t) : 0, eyes: O.eyeCount ? O.eyeCount(t) : 2, eyeSeed: O.eyeSeed ? O.eyeSeed(t) : 0, desafina: 0 });
    }
    return cv;
  }
  function ficha(t, size) { return draw(t, size || 168); }
  ficha.nombre = function (t) { return 'Wave ' + (t.base || '?'); };
  function need(src, test, done) {
    if (test()) { done(); return; }
    var s = doc.createElement('script'); s.src = src; s.onload = done; s.onerror = done; doc.head.appendChild(s);
  }
  function open(seed, say) {
    if (!doc.getElementById('face-canon-css')) { var l = doc.createElement('link'); l.id = 'face-canon-css'; l.rel = 'stylesheet'; l.href = '/game/face_canon.css'; doc.head.appendChild(l); }
    need('/game/army-wave-panel.js', function () { return !!root.AtlasArmyWavePanel; }, function () {
      var P = root.AtlasArmyWavePanel, t = tropa(seed);
      if (!P || !t || !P.abre(t, ficha)) { say.textContent = 'NO_DATA · the wave card did not open (' + (P ? 'wave not in this visit' : 'piece_not_loaded') + ')'; }
    });
  }
  function plate(id, title) {
    var s = doc.getElementById(id) || doc.createElement('section'); s.id = id; s.className = 'ap-plate'; s.setAttribute('aria-labelledby', id + '-h'); s.replaceChildren();
    var h = doc.createElement('h3'); h.id = id + '-h'; h.textContent = title; s.appendChild(h); return s;
  }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) { e.className = cls; } if (text != null) { e.textContent = text; } return e; }
  function shopFor(t, say) {
    var V = root.AtlasValores, shop = plate('ap-workshop', 'Workshop');
    if (!t) { shop.appendChild(el('p', null, 'Pick a wave in My Waves below: its math, skills and upgrades show here.')); return shop; }
    var fig = el('figure', 'ap-sel'); fig.append(draw(t, 112), el('figcaption', null, rows([{ adopcion: { tropa: t } }])[0].label)); shop.appendChild(fig);
    shop.appendChild(el('p', 'ap-math', math(t)));
    shop.appendChild(el('h4', null, 'Skills'));
    var sk = skills(t, V), ul = el('ul', 'ap-lines'); sk.forEach(function (x) { ul.appendChild(el('li', null, x.line)); });
    if (!sk.length) { ul.appendChild(el('li', null, 'NO_DATA (this wave rolled no affix)')); } shop.appendChild(ul);
    shop.appendChild(el('h4', null, 'Upgrades · sanding'));
    var up = el('ul', 'ap-lines'); upgrades(t, V).forEach(function (x) { up.appendChild(el('li', null, x.line)); }); shop.appendChild(up);
    var p = el('p', null, 'This wave\'s level and residue: Workshop NO_DATA(workshop_chain_not_on_visit). The Workshop signs a receipt chain for every sanding; this visit\'s key signs invocations only.'); p.dataset.state = 'NO_DATA'; shop.appendChild(p);
    var card = el('button', 'ap-card', 'Open its full card'); card.type = 'button'; card.addEventListener('click', function () { open(t.semilla, say); }); shop.appendChild(card);
    return shop;
  }
  function render() {
    var li = doc.querySelector('#voices [data-speaker="Army"]'); if (!li) { return; }
    var R = rows(troops), V = root.AtlasValores, key = R.map(function (r) { return r.seed; }).join() + '|' + sel;
    if (key === drawn && doc.getElementById('ap-waves')) { return; } // nothing changed: no redraw
    drawn = key;
    if (!R.some(function (r) { return r.seed === sel; })) { sel = R.length ? R[R.length - 1].seed : null; drawn = R.map(function (r) { return r.seed; }).join() + '|' + sel; } // the newest wave by default
    var waves = plate('ap-waves', 'My Waves'), say = el('p', 'ap-say'); say.setAttribute('role', 'status');
    var shop = shopFor(sel && tropa(sel), say);
    waves.appendChild(el('p', 'ap-cap', capacity(R.length, V)));
    if (!R.length) { waves.appendChild(el('p', null, 'No wave yet · summon one in the call above, it hatches into this gallery.')); }
    else {
      var ol = el('ol', 'ap-list');
      R.forEach(function (r) {
        var item = el('li'), b = el('button', 'ap-wave'), t = tropa(r.seed);
        b.type = 'button'; b.dataset.seed = r.seed.slice(0, 16); b.dataset.tc = r.tc; b.setAttribute('aria-pressed', String(r.seed === sel)); b.setAttribute('aria-label', r.label + '. Select it for the Workshop.');
        b.append(draw(t, 64), el('span', null, r.rarity + ' · ' + r.tc));
        b.addEventListener('click', function () { sel = r.seed; render(); var f = doc.querySelector('#ap-waves [aria-pressed=true]'); if (f) { f.focus(); } say.textContent = r.label + ' · selected for the Workshop'; });
        item.appendChild(b); ol.appendChild(item);
      });
      waves.appendChild(ol);
    }
    waves.appendChild(say);
    if (shop.parentNode !== li) { li.appendChild(shop); } if (waves.parentNode !== li) { li.appendChild(waves); }
  }
  // Drawn only while Army is on screen (army_master.js marks it, and says army:open); without Army Master, always.
  function shown() { var h = doc.documentElement; return !h.classList.contains('am') || h.classList.contains('am-open'); }
  function later() { if (shown()) { render(); } }
  if (doc) {
    if (!root.AtlasIncubadora) { ownIncubator = true; root.AtlasIncubadora = { army: function () { return troops.slice(); }, visit: true }; }
    var box = doc.getElementById('visitor-play');
    if (box) { box.addEventListener('visitor:render', function (e) { troops = (e.detail && e.detail.state && e.detail.state.troops) || []; later(); }); box.addEventListener('visitor:end', function () { troops = []; later(); }); box.addEventListener('army:open', render); }
    if (!doc.getElementById('ap-css')) { var c = doc.createElement('link'); c.id = 'ap-css'; c.rel = 'stylesheet'; c.href = '/game/army_plates.css'; doc.head.appendChild(c); }
    render();
  }
  var api = { rows: rows, skills: skills, upgrades: upgrades, capacity: capacity, math: math, own: function () { return ownIncubator; } };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasArmyPlates = api;
})(typeof window !== 'undefined' ? window : globalThis);
