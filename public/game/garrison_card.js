// Captured buildings in the one central panel (Army Master, Mesa #62 #7292254414, 2026-11-30): when the Building panel
// (building_sheet.js) opens on a building this visit holds, a card at its top says who it is, whose it is, what can be
// done and who defends it. Every number is the ledger's (holdings_wasm.js, acho_ledger.wasm) through the existing
// contract (holdings_live.js): a won fight leaves its squad as the garrison at 95 %; Heal is the ledger's own heal.
// The contract has no call to send more waves to a garrison: Reinforce says NO_DATA(ledger_has_no_reinforce), never
// simulated. A building that is not held (the NPC's, the fog, a node's own) shows no card: legitimately captured only.
// No network, no storage, no timer. Loaded by army_master.js.
(function (root) {
  'use strict';
  var doc = root.document, FULL = 1000, HEAL_BIOMASS = 5, HEAL_PERCENT = 10;
  // Pure: held(marks, sel, holdings, key) → { mark, holding } for the selected map building when the ledger holds it.
  function held(marks, sel, holdings, key) {
    var m = String(sel || '').split(','), q = +m[0], r = +m[1];
    var mark = (marks || []).filter(function (x) { return x && x.q === q && x.r === r; })[0]; if (!mark || !key) { return null; }
    var id = key('b:' + mark.id + ':' + mark.q + ',' + mark.r), h = (holdings || []).filter(function (x) { return x.id === id; })[0];
    return h ? { mark: mark, holding: h } : null;
  }
  // Pure: why(life, cost, bal) → the cause Heal cannot run now, or '' (the same causes as holdings_view.js).
  function why(life, cost, bal) { return life >= FULL ? 'Full life' : !bal || bal.copper < cost ? 'Not enough copper' : bal.biomass < HEAL_BIOMASS ? 'Not enough biomass' : ''; }
  // Pure: lines(kind, mark, h) → the card's words: identity, owner, garrison.
  function lines(kind, mark, h) {
    return ['Identity · ' + kind + ' at ' + mark.q + ', ' + mark.r, 'Owner · you, for this visit (won in a fight; the ledger holds it)',
      'Garrison · ' + h.waves + ' wave' + (h.waves === 1 ? '' : 's') + ' · life ' + Math.round(h.life / 10) + ' %'];
  }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) { e.className = cls; } if (text != null) { e.textContent = text; } return e; }
  function paint(sheet) {
    var old = doc.getElementById('gc-card'); if (old) { old.remove(); }
    if (sheet.hidden) { return; }
    var H = root.AtlasHoldings, led = H && H.api, L = root.AtlasHoldingsLive, MP = root.AtlasMapPainter, V = MP && MP.view && MP.view();
    var s = doc.getElementById('surface'), f = held(V && V.world && V.world.markList, s && s.dataset.sel, led && led.holdings && led.holdings(), L && L.key);
    if (!f) { return; }
    var kind = f.mark.id.charAt(0).toUpperCase() + f.mark.id.slice(1).replace(/-/g, ' ');
    var card = el('section', 'gc-card'); card.id = 'gc-card'; card.setAttribute('aria-labelledby', 'gc-h');
    var h = el('h3', null, 'Captured · ' + kind); h.id = 'gc-h'; card.appendChild(h);
    lines(kind, f.mark, f.holding).forEach(function (t) { card.appendChild(el('p', null, t)); });
    var m = el('meter'); m.min = 0; m.max = FULL; m.value = f.holding.life; m.setAttribute('aria-label', 'Garrison life ' + Math.round(f.holding.life / 10) + ' %'); card.appendChild(m);
    var step = L.step ? L.step() : null, cost = led.healCost(f.holding.life), cause = step === null ? 'NO_DATA (visit step unknown)' : why(f.holding.life, cost, led.balances());
    var heal = el('button', 'gc-act', cause || 'Heal ' + HEAL_PERCENT + ' % · ' + cost + ' copper + ' + HEAL_BIOMASS + ' biomass'); heal.type = 'button'; heal.disabled = !!cause;
    heal.addEventListener('click', function () { if (!heal.disabled && led.heal(step, f.holding.id) !== null) { paint(sheet); var b = doc.querySelector('#gc-card .gc-act'); if (b) { b.focus(); } } });
    var more = el('button', 'gc-act', 'Reinforce · NO_DATA(ledger_has_no_reinforce)'); more.type = 'button'; more.disabled = true;
    card.append(heal, more);
    var list = sheet.querySelector('.bs-list'); sheet.insertBefore(card, list || null);
  }
  function mount() {
    var sheet = doc.getElementById('building-sheet'); if (!sheet || sheet.dataset.gc) { return !!sheet; }
    sheet.dataset.gc = '1';
    new root.MutationObserver(function () { paint(sheet); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
    paint(sheet); return true;
  }
  var api = { held: held, why: why, lines: lines };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasGarrisonCard = api;
  if (doc && root.MutationObserver && !mount()) { var mo = new root.MutationObserver(function () { if (mount()) { mo.disconnect(); } }); mo.observe(doc.body, { childList: true, subtree: true }); }
})(typeof window !== 'undefined' ? window : globalThis);
