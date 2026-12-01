// Beauty Master 01/02 (owner-approved composition, 2026-11-29; APP docs/JOYERO-APP.md, WEB docs/beauty-master-02): the
// existing OpenWorld HUD in the Joyero layout. Human Experience (Sovereign, Mesa #62, 2026-11-30): Tutorial goes down to
// the controller (Camera · Army · Places · Tutorial · Move) and ow_shell.js completes the top bar (Lore · Chat · Audio ·
// Quest · Events · Settings · Players/Nodes). Same nodes, same handlers: Help (the Welcome category) joins the pad and
// Settings moves up beside Chat, Sound and Echoes; nothing is cloned. Every control shows its word under its icon, and its
// accessible name begins with that word (WCAG 2.5.3). Interact has no existing control: NO_DATA, never invented.
// Presentation only: no network, no storage, no game state. Loaded by ow_topbar.js.
(function (root) {
  'use strict';
  var doc = root.document;
  // Pure: the visible word of each control, keyed by id or data-cat. The pad words come from ow_calm.js (data-name).
  var WORDS = { 'tb-talk': 'Chat', 'tb-sound': 'Audio', 'tb-echoes': 'Events', Welcome: 'Tutorial', 'gp-letters': 'Settings' };
  // Pure: label(word, aria) → the accessible name, beginning with the visible word.
  function label(word, aria) { aria = String(aria || ''); return aria.toLowerCase().indexOf(word.toLowerCase()) === 0 ? aria : word + ' · ' + aria; }
  function word(b, w) { if (b.dataset.bh === w) { return; } b.dataset.bh = w; b.setAttribute('aria-label', label(w, b.getAttribute('aria-label') || b.title || w)); }
  function mount() {
    if (!doc || doc.documentElement.classList.contains('bh')) { return true; }
    var com = doc.getElementById('map-communication'), pad = doc.getElementById('gamepad'), set = doc.getElementById('gp-letters');
    var help = pad && pad.querySelector('.cats [data-cat=Welcome]'), talk = com && com.querySelector('.tb-talk'), echo = doc.getElementById('tb-echoes');
    if (!com || !com.dataset.tb || !pad || !set || !help || !talk || !echo) { return false; }
    var cats = help.parentNode, army = cats.querySelector('[data-cat=Army]'), crab = cats.querySelector('[data-cat=Profile]');
    var tut = doc.createElement('span'); tut.className = 'cats bh-tut'; // keeps «.cats [data-cat=Welcome]» true for every reader
    tut.appendChild(help); cats.parentNode.appendChild(tut); // the controller's centre, after Places (ow_shell.css orders it)
    set.classList.add('bh-set'); com.insertBefore(set, echo.nextSibling);
    if (army && crab) { cats.appendChild(army); cats.appendChild(crab); } // reading order = visual order: Army, then Crab
    word(talk, 'Chat'); word(doc.getElementById('tb-sound'), 'Audio'); word(echo, 'Events'); word(help, 'Tutorial'); word(set, 'Settings');
    doc.documentElement.classList.add('bh');
    if (!doc.getElementById('sh-js')) { var sh = doc.createElement('script'); sh.id = 'sh-js'; sh.src = '/game/ow_shell.js'; doc.head.appendChild(sh); } // Human Experience shell
    if (!doc.getElementById('am-js')) { var am = doc.createElement('script'); am.id = 'am-js'; am.src = '/game/army_master.js'; doc.head.appendChild(am); } // Army Master
    if (!doc.getElementById('ms-js')) { var ms = doc.createElement('script'); ms.id = 'ms-js'; ms.src = '/game/map_sea.js'; doc.head.appendChild(ms); } // the sea of the one map (map_sea.js)
    if (!doc.getElementById('np-js')) { var np = doc.createElement('script'); np.id = 'np-js'; np.src = '/game/node_page.js'; doc.head.appendChild(np); } // each node is a living page (node_page.js)
    return true;
  }
  function start() {
    if (mount() || !root.MutationObserver) { return; }
    var mo = new root.MutationObserver(function () { if (mount()) { mo.disconnect(); } });
    mo.observe(doc.body, { childList: true, subtree: true });
  }
  var api = { WORDS: WORDS, label: label, mount: mount };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  root.AtlasBeautyHud = api;
  if (doc && doc.getElementById && !(typeof module === 'object' && module.exports)) {
    var css = doc.createElement('link'); css.rel = 'stylesheet'; css.href = '/game/beauty_hud.css'; doc.head.appendChild(css);
    start();
  }
})(typeof window !== 'undefined' ? window : globalThis);
