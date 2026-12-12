// OpenWorld welcome · SQUEEZE · one panel (HITL 2026-11-20 Grok)
// Single CTA: Sign HITL, and take a piece. One Skip tutorial checkbox. No stacked sheets.
(function (root) {
  'use strict';
  var doc = root.document, card = doc.getElementById('sheet-welcome'), play = doc.getElementById('visitor-play');
  if (!card || !play) { return; }
  var go = doc.getElementById('welcome-play'), look = doc.getElementById('welcome-look'), said = doc.getElementById('welcome-result');
  var lore = doc.getElementById('welcome-lore');
  var skip = doc.getElementById('welcome-skip-tutorial');
  if (lore) {
    lore.textContent = 'You are an ephemeral crab: you live only in this visit, and nothing is stored. Sign on this device to walk the map, conquer and talk. Signing also shares a temporary key for your crab and your map position with nearby visitors (never chat); Players lets you disconnect. Look around: a ghost crab that only watches. Crabs do not host services; nodes (the machines that keep the world) do.';
  }
  if (go) { go.textContent = 'Sign HITL, and take a piece'; }
  if (look) { look.textContent = 'Look around'; }
  var liveStatus = doc.getElementById('welcome-live');
  if (!liveStatus) {
    liveStatus = doc.createElement('p'); liveStatus.id = 'welcome-live'; liveStatus.setAttribute('role', 'status');
    if (lore) { lore.after(liveStatus); }
  }
  liveStatus.textContent = 'Live nodes: NO_DATA · waiting. Visitors share presence only when an open authority is on.';
  doc.addEventListener('world:summary', function (event) {
    var data = event.detail || {};
    liveStatus.textContent = (data.ok ? 'Live nodes: ' + data.live + '.' : 'Live nodes: NO_DATA · ' + (data.cause || 'publisher unavailable') + '.') +
      ' Shared visitors: NO_DATA unless open authority is measured.';
  });
  var byOpen = null; // the Help category open() pressed; closing the card releases it so the map gets its full frame back
  function close() { card.hidden = true; if (byOpen && byOpen.getAttribute('aria-pressed') === 'true') { byOpen.click(); } byOpen = null; }
  // One signature (Sovereign 2026-11-24): without HITL the visitor only looks, as a ghost crab; the signed account ends it.
  root.AtlasVisitorGhost = true;
  play.addEventListener('visitor:render', function (e) { root.AtlasVisitorGhost = !(e.detail && e.detail.account); });
  play.addEventListener('visitor:end', function () { root.AtlasVisitorGhost = true; });
  play.addEventListener('visitor:render', function () { if (go && !go.disabled) { close(); } });
  if (look) {
    look.addEventListener('click', function () { close(); var t = doc.getElementById('play-now'); if (t && !t.hidden) { t.focus({ preventScroll: true }); } });
  }
  card.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); if (look) { look.click(); } } });
  async function enter(consent, skipTutorial) {
    if (consent !== true || go.disabled) { throw new Error('Visit unavailable'); }
    go.disabled = true;
    if (said) { said.textContent = 'Signing on this device…'; }
    try {
      var receipt = await root.AtlasVisitorPlay.enter(consent);
      if (skipTutorial) {
        var skipAction = doc.getElementById('fa-skip');
        if (skipAction) { skipAction.click(); }
      }
      var message = 'Visit signed on this device · ' + receipt.state.copper + ' copper.';
      if (said) { said.textContent = message; }
      var stateEl = doc.getElementById('state');
      if (stateEl) { stateEl.textContent = message; }
      close();
      if (root.AtlasTerminalTabs) { root.AtlasTerminalTabs.select('tab-summons'); }
      var reef = doc.getElementById('visitor-summon-tc1');
      if (reef) { reef.focus({ preventScroll: true }); }
      return receipt;
    } catch (error) {
      if (said) { said.textContent = 'NO_DATA: ' + error.message; }
      throw error;
    } finally { go.disabled = false; }
  }
  root.AtlasWelcome = { enter: enter, look: close, open: function () { var c = doc.querySelector('.cats [data-cat=Welcome]'), li = card.closest && card.closest('[data-cat]'); if (c && (!li || li.style.display === 'none')) { c.click(); byOpen = c; }
    card.hidden = false; if (go) { go.focus({ preventScroll: true }); } } };
  if (go) { go.addEventListener('click', function () { enter(true, skip && skip.checked).catch(function () {}); }); }
  // Short phones (2026-12-11): the actions stay at the panel's foot (panel_sheet.css); when the card appears in a panel that
  // scrolls and the actions would cover the lore, the panel brings the title to its top so the lore is read before Sign.
  var panel = card.closest && card.closest('#voices'), head = card.querySelector('h3'), acts = card.querySelector('.acts');
  function fit() {
    if (!panel || !head || !acts || !lore || card.hidden || panel.scrollHeight <= panel.clientHeight) { return; }
    var a = acts.getBoundingClientRect(), l = lore.getBoundingClientRect(), p = panel.getBoundingClientRect();
    var cap = panel.firstElementChild, top = p.top; // the panel's own heading may stay pinned at its top
    if (cap && cap !== card.parentNode && root.getComputedStyle(cap).position === 'sticky') { top = cap.getBoundingClientRect().bottom; }
    if (l.top + 44 > a.top) { panel.scrollTop += head.getBoundingClientRect().top - top - 8; }
  }
  if (panel && root.IntersectionObserver) {
    var seen = false;
    new root.IntersectionObserver(function (es) { var now = es[es.length - 1].isIntersecting; if (now && !seen) { root.requestAnimationFrame(fit); } seen = now; }, { root: panel }).observe(card);
  }
  if (doc.getElementById('visitor-beacon')) { close(); } else { card.hidden = false; if (go) { go.focus({ preventScroll: true }); } }
})(globalThis);
