// The molt law (owner 2026-12-07: «niveles del personaje», «en la autoridad»). A crab grows by moulting: each level is a
// molt, and a molt is earned only by things the game already measures and signs, never by time spent or by paying:
//   a guardian's seal won · a deed in the shared world (WORLD-01) · a first find of a rare creature · an MCP receipt.
// One pure function from a list of such events to a level, written once and used twice: the page shows it, and the
// presence authority runs the same law over the signed records it already holds, so the kept level is the
// authority's count, never the page's say-so. The table is public and fixed: no hidden curve, no chance, no clock.
(function (root) {
  'use strict';
  // Experience per event. A first find counts once per species; an MCP receipt once per tool; repeats are worth nothing.
  var XP = { seal: 30, farol: 10, piedra: 5, reclamo: 15, ayuda: 20, find: 40, mcp: 50 };
  // Molt n needs 25·n·(n−1) experience: 0, 50, 150, 300, 500, 750 … up to molt 20 (9,500).
  var MAX = 20;
  var TITLES = [[1, 'Hatchling'], [3, 'Molter'], [6, 'Shellwright'], [10, 'Reefwarden'], [15, 'Tide Lord']];
  function need(n) { return 25 * n * (n - 1); }
  // xpOf(events) → { xp, counted, firsts }: events are { kind: 'seal' | 'deed' | 'find' | 'mcp', act?, species?, tool? }.
  // Unknown shapes are skipped and counted as skipped (the page says how many, never guesses them in).
  function xpOf(events) {
    var xp = 0, counted = 0, skipped = 0, seen = {};
    (events || []).forEach(function (e) {
      var v = 0, k = e && e.kind;
      if (k === 'seal') { v = XP.seal; }
      else if (k === 'deed' && Object.prototype.hasOwnProperty.call(XP, e.act) && /^(farol|piedra|reclamo|ayuda)$/.test(e.act)) { v = XP[e.act]; }
      else if (k === 'find' && /^[a-z-]{3,24}$/.test(e.species || '')) { if (!seen['f:' + e.species]) { seen['f:' + e.species] = 1; v = XP.find; } else { v = 0; } }
      else if (k === 'mcp' && /^[a-z]+\.[a-z_]{3,32}$/.test(e.tool || '')) { if (!seen['m:' + e.tool]) { seen['m:' + e.tool] = 1; v = XP.mcp; } else { v = 0; } }
      else { skipped++; return; }
      xp += v; counted++;
    });
    return { xp: xp, counted: counted, skipped: skipped };
  }
  // molt(xp) → { level, title, xp, from, to, share }: share is how far into this molt (0..1); at the top, to = null.
  function molt(xp) {
    var x = Math.max(0, Math.floor(+xp || 0)), n = 1;
    while (n < MAX && x >= need(n + 1)) { n++; }
    var t = TITLES[0][1]; TITLES.forEach(function (p) { if (n >= p[0]) { t = p[1]; } });
    var from = need(n), to = n < MAX ? need(n + 1) : null;
    return { level: n, title: t, xp: x, from: from, to: to, share: to === null ? 1 : (x - from) / (to - from) };
  }
  // marks(level) → how many molt rings the shell wears (one per title reached after the first): 0..4. Shape, not colour.
  function marks(level) { var m = 0; TITLES.forEach(function (p, i) { if (i && level >= p[0]) { m++; } }); return m; }
  var api = { XP: XP, MAX: MAX, TITLES: TITLES, need: need, xpOf: xpOf, molt: molt, marks: marks };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasMoltLaw = api;
})(typeof window !== 'undefined' ? window : globalThis);
