// The second wave, fetched at once (2026-12-07, latency). /openworld/ loads its own scripts from the page; those scripts
// then load others, which load others: measured on a 150 ms link, eight hops deep, so the last piece arrived 8 to 9 s
// after the page asked. This list names every script and style that a plain visit loads after the page's own (measured
// with atlas/deep_preload_browser.mjs, in the order of the hops) and asks for all of them at once with <link
// rel=preload>. Nothing runs earlier and nothing is fetched twice (a piece already asked for is skipped): each piece still executes when its own loader adds it, and
// finds its bytes already here. Skipped when the visitor asks to save data, and outside /openworld/.
(function (root) {
  'use strict';
  var DEEP = [
    'reef_roles.js', 'duel_face.js', 'conquest_sheet.js', 'combat_acho.js', 'guardian_challenges.js',
    'talk_head.css', 'first_adventure.css', 'map_view_joystick.js', 'wave_field.js', 'wave_render.js', 'gamepad.js',
    'battle_choreography.js', 'acho_night.js', 'building_sheet.js', 'preceptor_talk.js', 'crab_body.js',
    'panel_x.js', 'map_aura.js', 'guardian_pressure.js', 'map_fog_layer.js', 'node_beacon.js', 'gestation_toast.js',
    'holdings_map.js', 'worm_panels.js', 'building_skins.js', 'guide_next.js', 'haptics.js', 'way_by_ear.js',
    'ow_calm.js', 'acho_grammar.js', 'ow_topbar.js', 'echo_feed.js', 'army_plates.js', 'town_echoes.js',
    'crab_stage.js', 'type_scale.js', 'panel_sheet.js', 'capital_walk.js', 'mission_hotspots.js', 'reef_life.js',
    'rare_life.js', 'molt_law.js', 'crab_book.js', 'reef_path.js', 'echo_conch.js', 'guardian_ritual.js',
    'crab_trail.js', 'node_live.js', 'talk.css', 'click_trail.js', 'open_talk.js', 'holdings_live.js',
    'building_skins.css', 'ow_calm.css', 'acho_grammar.css', 'ow_topbar.css', 'beauty_hud.js', 'army_plates.css',
    'interior_scene.js', 'panel_sheet.css', 'holdings_wasm.js', 'beauty_hud.css', 'ow_shell.js', 'army_master.js',
    'map_sea.js', 'node_page.js', 'node_desk.js', 'node_desk.css', 'map_lod.js', 'holdings_view.js', 'map_sea.css', 'lanternsea.js', 'garrison_card.js',
    'army_master.css', 'ow_shell.css', 'ow_bar.css', 'capital_art.js', 'barnacle_door.js', 'silent_tide.js', 'sea_log.js', 'sea_agent.js', 'sea_log.css'
  ];
  // plan(env) → the paths to preload: none when the visitor saves data or on the landing card (same set on the
  // capital view that the public site serves and on loopback: measured).
  function plan(env) {
    env = env || {};
    if (env.saveData || !/^\/openworld\/?$/.test(env.path || '') || /[?&]landing=1/.test(env.search || '')) { return []; }
    return DEEP.map(function (u) { return '/game/' + u; });
  }
  function kind(u) { return /\.css$/.test(u) ? 'style' : 'script'; }
  var api = { DEEP: DEEP, plan: plan, kind: kind };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.AtlasDeepPreload = api;
  var doc = root.document, loc = root.location || {}, con = (root.navigator || {}).connection || {};
  if (!doc || !doc.head) { return; }
  plan({ saveData: !!con.saveData, path: loc.pathname, search: loc.search }).forEach(function (u) {
    if (doc.querySelector('link[href="' + u + '"], script[src="' + u + '"]')) { return; } // already asked for: never twice
    var l = doc.createElement('link'); l.rel = 'preload'; l.as = kind(u); l.fetchPriority = 'low'; l.href = u; doc.head.appendChild(l);
  });
})(typeof window !== 'undefined' ? window : globalThis);
