
const IDIOMAS = ['es', 'en', 'fr', 'pt', 'it', 'de', 'ru', 'el', 'ar'];
const PAGINAS = [''];

// P2/P3 (2026-11-01): the map chunks are precached by exact name; atlas/bake_chunks.mjs --check keeps them equal to the baked files.
// Offline OpenWorld (2026-11-21): every script /openworld/ loads is precached (30 were missing on production ka).
const JUEGO = [
  '/creation.html', '/assets/atlas-coord.js', '/assets/radio_message_log.js', '/assets/worm_transition.js',
  '/game/values.js', '/game/gacha.js', '/game/db.js', '/game/core.js', '/game/canon.js',
  '/game/semantic_table.js', '/game/comic_tokens.js', '/game/comic_atoms.js', '/game/wave_render.js',
  '/game/scene.js', '/game/gdpr-art25-ephemeral-crab.js', '/game/summon-wave-card.js',
  '/game/summon_reveal.js', '/game/workshop.js', '/game/army-wave-panel.js', '/game/ui-workshop.js',
  '/game/combat_ticks.js', '/game/reef_roles.js', '/game/fog_of_war.js', '/game/isometric_floor_projection.js',
  '/game/world_camera.js', '/game/map_zoom.js', '/game/map_drag.js', '/game/map_view_joystick.js', '/game/gamepad.js', '/game/ed25519_lite.js', '/game/building_sheet.js', '/game/capital_walk.js', '/game/interior_scene.js', '/game/room_light.js', '/game/room_hostel.js', '/game/acho_grammar.js', '/game/acho_night.js', '/game/acho_grammar.css', '/game/ow_topbar.js', '/game/ow_topbar.css', '/game/beauty_hud.js', '/game/beauty_hud.css', '/game/ow_shell.js', '/game/ow_shell.css', '/game/ow_bar.css', '/game/army_master.js', '/game/army_master.css', '/game/map_sea.js', '/game/map_sea.css', '/game/lanternsea.js', '/game/capital-preview.js', '/game/capital_art.js', '/game/silent_tide.js', '/game/sea_log.js', '/game/sea_agent.js', '/game/sea_log.css', '/game/barnacle_door.js', '/game/tide_short.js', '/game/node_page.js', '/game/garrison_card.js', '/game/tide_boss.js', '/game/echo_feed.js', '/game/army_plates.js', '/game/army_plates.css', '/game/town_echoes.js', '/game/preceptor_talk.js', '/game/talk.css', '/game/panel_sheet.js', '/game/panel_sheet.css', '/game/settings_sheet.js', '/game/crab_stage.js', '/game/crab_body.js', '/game/panel_x.js', '/game/map_aura.js', '/game/guardian_pressure.js', '/game/map_fog_layer.js', '/game/node_beacon.js', '/game/gestation_toast.js', '/game/holdings_map.js', '/game/worm_panels.js', '/game/building_skins.js', '/game/building_skins.css', '/game/way_by_ear.js', '/game/ow_calm.js', '/game/ow_calm.css', '/game/talk_head.js', '/game/talk_head.css', '/game/first_adventure.js', '/game/first_adventure.css', '/game/combat_acho.js', '/game/guardian_challenges.js', '/game/combat_acho.css', '/game/guide_next.js', '/game/haptics.js', '/game/mission_hotspots.js', '/game/reef_life.js', '/game/rare_life.js', '/game/molt_law.js', '/game/crab_book.js', '/game/reef_path.js', '/game/echo_conch.js', '/game/guardian_ritual.js', '/game/deep_preload.js', '/game/node_desk.js', '/game/node_desk.css', '/game/map_lod.js', '/game/map_links.js', '/game/duel_face.js', '/game/wave_field.js', '/game/battle_choreography.js', '/game/conquest_sheet.js', '/game/click_trail.js', '/game/open_talk.js', '/game/holdings_wasm.js', '/game/holdings_view.js', '/game/acho_ledger.wasm', '/game/holdings_live.js', '/game/building_interiors.json', '/game/type_scale.js', '/game/pulse.js', '/game/notebook_export.js', '/game/gap_board.js', '/game/audio_only.js', '/game/typo_report.js', '/game/town_actions.js', '/game/tower.js', '/game/tower_floors.json', '/game/agent_state.js', '/game/agent_states.json', '/game/inhabitants.js', '/game/visitor_view.js', '/game/map_wide.js', '/game/sea.js',
  '/game/crab_render_hd.js',
  '/game/local_app_bridge.js', '/game/sea-floor.js', '/game/node_reception_contract.js',
  '/game/node_trust_anchor.js', '/game/node_trust_manifest.js', '/game/node_signature_messages.js',
  '/game/node_signature_verify.js', '/game/node_bindings_messages.js', '/game/node_bindings.js',
  '/game/node_projection.js', '/game/nodes.js', '/game/account.js', '/game/squadron.js',
  '/game/wave_duel_scene.js', '/game/node_preview.js', '/game/node_file_receiver.js', '/game/acho_editor.js',
  '/game/acho_paint.js', '/game/creation_package.js', '/game/creation_feedback.js', '/game/creation_flow.js',
  '/game/comic_accents.js', '/game/acho_language.js', '/game/acho_light.js', '/game/acho_bestiary.js',
  '/game/acho_world.js', '/game/acho_letters.js', '/game/acho_icons.js',
  '/game/state_frames.js', '/game/brain_frame.js', '/game/brain_panel.js', '/game/hex_projection.js', '/game/colony_state.js', '/game/colony_buildings.js',
  '/assets/openworld.css', '/assets/openworld_experience.css', '/game/openworld_online.css',
  '/game/openworld_online_config.js', '/game/crab_presence_remote.js', '/game/shared_crabs.js',
  '/game/palette_cycle.js', '/game/openworld_state.js', '/game/colony_page.js', '/game/colony_controls.js', '/game/hitl_walkers.js',
  '/game/classroom_chat.js', '/game/acho_sonify.js', '/game/chunk_router.js', '/game/building_chat.js', '/game/crab_trail.js', '/game/node_live.js',
  '/game/global_map.js', '/game/map_scene.js', '/game/land_art.js', '/game/tutorial_walk.js', '/game/walk_route.js', '/game/visitor_account.js',
  '/game/visitor_eggs.js', '/game/wave_rules.js', '/game/visitor_battle.js', '/game/battle_replay_controls.js', '/game/visitor_battle_ui.js',
  '/game/visitor_conquest.js', '/game/hatch_reveal.js', '/game/visitor_play.js', '/game/world_feed.js', '/game/online_nodes.js',
  '/game/thread_window.js', '/game/map_chat.js', '/game/bb_radio.js', '/game/radio_frame.js', '/game/live_invocation.js', '/game/openworld_page.js',
  '/game/sound_first.js', '/game/openworld_experience.js',
  '/game/tutorial-phases.css', '/face/', '/get-the-app/', '/aduana/', '/face/basic.html',
  '/face/face_openworld_terminal.js', '/game/army.html', '/game/face_canon.css', '/game/face_terminal.js',
  '/game/map_chart.js', '/game/town_plan.js', '/game/map_chunks.js', '/game/place_name.js', '/game/map_painter.js', '/game/terminal_panel.js', '/game/map_focus.js', '/game/visitor_walk.js', '/game/welcome_card.js', '/game/web_node_brain.js', '/map/chart.json', '/art/sea-palette.json',
  '/map/chunks/-17_8.5c9884ab.json', '/map/chunks/-26_25.a1160d46.json', '/map/chunks/-8_-9.68b84691.json', '/map/chunks/-9_17.ee0b84c4.json', '/map/chunks/0_0.e2be7fbc.json', '/map/chunks/17_-8.3bd2987a.json', '/map/chunks/8_9.82c2189d.json', '/map/chunks/9_-17.292f5030.json'
];

const PORTADA = [
  '/assets/auth.js', '/assets/send.js', '/assets/pwa.js', '/assets/landing.css', '/assets/landing_doors.js', '/assets/three_actions.js', '/assets/create_companion.js',
  '/assets/intro.js', '/assets/landing_world.js', '/openworld/', '/assets/aduana_page.js', '/assets/get_app_gate.js', '/assets/day_d_building.js',
  '/game/launch_gate.js', '/game/node_catalogue.js', '/assets/icon-192.png',
  '/assets/icon-512.png', '/assets/icon-512-maskable.png'
]
  .concat(IDIOMAS.map(function (l) { return '/assets/send-' + l + '.js'; }));
const HUB = [...PORTADA, ...JUEGO];

const ATLAS = [];
const CONTENIDO_JSON = [];
// Modo avion (2026-11-01): la carta, la paleta y los chunks horneados (inmutables, con hash) salen del cache sin red.
const MAPA_JSON = JUEGO.filter(function (r) { return r.endsWith('.json'); });

// Modo avion (2026-11-01): el estado del tutorial va a red primero y, sin red, sale de la ultima copia.
const RED_PRIMERO = ['/manifest.webmanifest', '/openworld/state.json'];

