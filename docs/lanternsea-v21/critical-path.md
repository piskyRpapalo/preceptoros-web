# Critical path V2.1 · first delivery (2026-12-07)

Branch `lanternsea/reef-path` from main `d433eaf`. Prod serves `preceptoros-2026-25-qe`. This branch is sealed as
`qf` only so the tests stay consistent: nothing is merged, nothing is deployed, no permission changed.

Status words used here: DESIGNED · PREVIEW · IMPLEMENTED · CI · MERGED · DEPLOYED · E2E · NOT RUN.

## 1 · Recovery of main and prod (10 lines)

1. Prod `qe` = main `d433eaf` (#1091 roles and loot, #1092 CI bump). MERGED · DEPLOYED.
2. Barnacle door, three states: `public/game/barnacle_door.js` (`289a755`). IMPLEMENTED · DEPLOYED.
3. Tide Lab wave table: `preview/lanternsea-r02/wave-table.html` (#1083). PREVIEW only, not in the game.
4. Hostel interior: `public/game/room_hostel.js`, `room_light.js` (#1085, burrow in #1089). DEPLOYED.
5. Blue crab emblem pipeline: `bin/icons_from_emblem.py`, `atlas/emblem/crab_strokes.mjs` (#1089). DEPLOYED.
6. Crab-world capital: `public/game/capital_art.js`, `building_skins.js`, `interior_scene.js` (#1089). DEPLOYED.
7. Molts and XP: `public/game/molt_law.js`, `crab_book.js` (Your crab + Bestiary) (#1090). DEPLOYED.
8. Rare life ×6: `public/game/rare_life.js` (#1090). DEPLOYED.
9. Reef roles, lane, molt percent, loot as copper: `public/game/reef_roles.js` + `visitor_battle.js` (#1091). DEPLOYED.
10. Aduana: `https://api.preceptoros.org/world` answers 404 `ruta_ausente`, so WORLD-01 is not in prod: everything
    in this delivery is **local to the visit**; nothing claims collective authority.

## 2 · Plan A1–A6 (one page)

Ledger: `public/game/reef_path.js` (pure `NODES`, `status`, `current`). States: Available → Active → Completed, or
Blocked(reason), or Recover(recovery) → Active. One main objective at a time; the optional (first molt) appears only
when the loop is closed. Every completed node writes one line to Events (`acho:event`, `source: 'local'`, `kind: 'path'`)
and `#surface[data-path]` holds `{main, optional, done, of, state, scope: 'local'}`.

| Node | Conditions | Actions | Story line | Recovery | Evidence | Status |
|---|---|---|---|---|---|---|
| A1 wake | `arrived` (visitor:render or Look around) | `#gp-play`, `#welcome-look` | You wake on the warm sand. The sea is quiet: it forgot its song. | Press Play to sign this visit on this device, or Look around as a ghost. | e2e `atStart` | IMPLEMENTED · E2E |
| A2 invoke | `summoned_wave` | `#visitor-beacon`, `#visitor-summon-tc1` | An egg cracks on the sand: your first wave is out. | No copper yet? The visitor beacon gives the first copper; then summon from the reef. | e2e hatch | IMPLEMENTED · E2E |
| A3 know | `role_known` (`crab:know`) | `#ec-open` | The Echo Conch answers: your wave has a shape, and the shape has a role. | Not that outline. Compare each one with your card, lobe by lobe, and choose again. | e2e `missedSay`, `known` | IMPLEMENTED · E2E |
| A4 meet | `met_guardian` (sheet on a guardian house) | `#fa-go`, `#bs-challenge` | A guardian looks up from its work. Every guardian keeps one lost note of the sea. | Walk to a guardian house: the first adventure's Go takes you there hex by hex. | e2e `ritual` | IMPLEMENTED · E2E |
| A4 fight | `guardian_won` (visitor:battle, `gana === 'asalto'`) | `#bs-challenge` | The guardian yields. A lost note of the sea comes home with you. | A loss costs nothing. The same squad meets the same fight: claim copper in Quest, summon one more wave, challenge again. | e2e `fight` → Recover → `tries` → won | IMPLEMENTED · E2E |
| A5 loot | `loot_taken` (lootLine `Loot:`) | — | Copper clinks in your shell: summon material for the next wave. | This guardian was already looted this visit: another guardian still holds copper. | e2e `Loot: 120 copper` | IMPLEMENTED · E2E |
| A5 continue | `continued` (`#fa-ok` or `#tb-quest` after loot) | `#fa-ok`, `#tb-quest` | The tide turns. Your crab wants the next reef. | Open Quest: the next note is marked on the map. | e2e `closedLoop` done 7/7 | IMPLEMENTED · E2E |
| A6 first molt | optional `molt_seen` (molt acho:event) | Quest → Your crab | (crab_book molt line) | — | not reached in the e2e | DESIGNED (crab_book already shows molts) |

## 3 · Playable A1–A3: the Echo Conch

`public/game/echo_conch.js`. After the first hatch (when no reveal card covers the map) the conch opens once:

- **Scene** (Acho, four syllables: the sea + one per outline, max 824 B measured over 400 troops × 6 role states):
  three outlines in the coral, line only (far). Yours is the real `armonicos` of your wave; the two others come from
  fixed seeds `echo-conch:j` and always have a different number of points. The position is `hash(seed) % 3`. Nothing is
  rolled.
- **Card**: your wave filled in, with its point count in words.
- **Choice**: A / B / C, 48 px, in the bottom third on a phone. Wrong: "Outline A has 11 points; your card has 4. Look
  again." and the path goes to Recover. Right: your outline comes near (filled, role badge by shape), the others are
  disabled, yours reads "A · yours" with a double border, and the words say "Role: Shell · Skill: Shell wall · …"
  (from `reef_roles.js`, no second rule set). Focus moves to Continue.
- **Later**: Escape or Later closes; until the role is known, the Army panel keeps "Echo Conch · learn your wave's
  role" (`#ec-open`), and Enter on it asks again.
- Not by colour or motion alone: point counts in words, badges by shape, chosen state by text and border.

## 4 · Pilot guardian ritual (spec + UI)

Pilot: the **Customs** house, Clerk Barnacle the Quiet (`PILOT = 'customs'`). `public/game/guardian_ritual.js` adds a
`section#bs-ritual` to the building sheet; it decides nothing (the fight is `visitor_battle.js` with `reef-roles/1`).

| Reading | When | What it says | Status |
|---|---|---|---|
| Far | on the map, before the sheet | the fogged house and the existing guardian pressure % (`guardian_pressure`, `map_fog_layer`) | IMPLEMENTED before this branch; no new art |
| Threshold | sheet open on a house you can challenge, not fought this visit | one folded 48 px line "Threshold · Clerk Barnacle the Quiet · Their waves: Shell ×2 · Current" (a `details`, so the house's room stays in view on a phone; open after any fight); inside: greeting «Papers? None? Then a fair fight, stamped twice.», "Their waves: Shell ×2 · Current. Yours: …", one counsel from a fixed table (their first role in order → the role that answers it, and whether you have it) | IMPLEMENTED · E2E |
| Recover | lost this visit | "Last time they held the house. A loss costs nothing, and the same squad meets the same fight: claim your copper in Quest, summon another wave, and challenge again." | IMPLEMENTED · E2E |
| After | won this visit | "After · Stamped. Stamped again. The note may pass. A seal. Loot: 120 copper to summon with. The door stands open." — kept even when the house is no longer fogged | IMPLEMENTED · E2E |

Recovery loop, measured (e2e, 390×844, 320×640, 1440×900): the first fight with one tc1 wave is lost, the path goes to
Recover; Quest copper buys three more tc1 waves; the second challenge wins and loots 120 copper; Quest closes the loop
(7/7). Win rates against the Customs squad at `-26,22` (patrol `ruinas`, tc2 ×3, Shell·Ink·Shell), 300 seeds each,
`reef_roles.battle`: tc1 ×1 4 %, ×2 12 %, ×3 26 %, ×4 47 %; tc2 ×3 63 %, ×4 100 %. A fight is deterministic: the same
squad in the same visit meets the same result, so the recovery text says to change the squad.

All readings are **local to the visit**; none is an Aduana record.

## 5 · UX bugs found by playing (320 / 360 / 390 / 1440)

| # | Bug | Fixed? |
|---|---|---|
| 1 | The conch never opened: troops come wrapped in the adoption record | Fixed (found by shape, no Spanish keys) |
| 2 | The conch covered the top third at 390 px | Fixed (scene 180 high, max-height) |
| 3 | The closing Army panel stole focus from the first choice | Fixed (re-focus, Continue focused after the choice) |
| 4 | The base name showed in Spanish ("pez") | Fixed (fish, sentinel, leviathan, herald) |
| 5 | The card still said "role not yet known" after the choice | Fixed |
| 6 | After the choice the three outlines still looked pickable | Fixed (disabled, "· yours", double border) |
| 7 | After Later there was no way back to the conch | Fixed (`#ec-open` in Army) |
| 8 | Re-challenging with the same squad repeats the loss, and the text did not say so | Fixed (recovery names the cause and the way out) |
| 9 | A won house lost its after-reading (no host once the fog lifts) | Fixed |
| 10 | Continue only counted the first adventure's OK, which is hidden after the loot | Fixed (Quest counts) |
| 10b | The ritual pushed the house's lit room below the fold, so the room paused (`room_light_browser` RED in CI) | Fixed (folded to one line; only on houses you can challenge or have fought) |
| 11 | The Army panel stays open behind the conch | **Not fixed: contract clash** (below) |
| 12 | The Army header face is the old robot, not the blue crab | Not fixed (OUTBOX) |
| 13 | Welcome covers the map, at 1440 too; at 320 the Sign button is cut | Not fixed (OUTBOX) |
| 14 | Jargon at the start: "ephemeral crab", "Sign HITL", "temporary crab key", "nodes" | Not fixed (OUTBOX) |
| 15 | "Tutorial · starts when you press Play" still shows after Play | Not fixed |
| 16 | Top bar labels truncated at 320 ("Settin", "Tide") | Not fixed: top bar rewrite is out of scope this round |
| 17 | The first adventure card hides under panels; its file is at 7161 / 7168 B gzip | Not fixed |
| 18 | At 320/360, after the choice the conch scrolls to Continue and the heading scrolls out | Not fixed (minor) |
| 19 | Events keeps 20 lines: during the loop, battle lines push the path lines out | Not fixed (CAP is a contract of `echo_feed.js`) |
| 20 | Army odds say "Normal 630, Magic 275, Rare …" | Review: the word sits next to the forbidden list |

**Contract clash (bug 11).** `public/game/panel_x.js`: "Summon and hatch keep Army open (Sovereign 2026-12-05: the
panel must not expel the player between summons)". V2.1 asks the map to be the stage for the conch. I did not override
it: the conch sits above Army and closes only shell panels (`.sh-x`). Proposal: on the **first** hatch only, Army folds
to its header while the conch is open and unfolds when it closes (focus returns to the summon button, as now).

## 6 · Receipt

| Check | 320×640 | 360×740 | 390×844 | 1440×900 |
|---|---|---|---|---|
| Conch opens after the real hatch, focus on A, picks ≥ 48 px, bottom third, no horizontal scroll | PASS | PASS | PASS | PASS |
| Wrong pick → both point counts, path Recover | PASS | PASS | PASS | PASS |
| Right pick → role + skill, card updated, others disabled, focus Continue, path → meet | PASS | PASS | PASS | PASS |
| Later → `#ec-open` in Army → Enter asks again | PASS | PASS | PASS | PASS |
| Escape closes, focus returns | PASS | PASS | PASS | PASS |
| Threshold ritual at Customs | PASS | PASS | PASS | PASS |
| Fight lost → Recover + recover reading | PASS | NOT RUN (LOOP=0) | PASS | PASS |
| Recovery loop → win → loot → after reading → Continue, 7/7 | PASS | NOT RUN (LOOP=0) | PASS | PASS |
| Keyboard (Escape, Enter, focus moves) | PASS | PASS | PASS | PASS |
| Reduced motion (emulated `prefers-reduced-motion: reduce` in every run) | PASS | PASS | PASS | PASS |
| Sabotage `SABOTAJE=nofocus` | RED as it must be (exit 1) | | | |

Pure suites: `reef_path_cases` (6), `echo_conch_cases` (5), `guardian_ritual_cases` (4), each with a sabotage shown red;
all 145 pure suites in the gate pass locally; suite census 355/355; lexicon VERDE; sweep 0 fail. gzip:
`reef_path.js` 3203 B, `echo_conch.js` 5672 B, `guardian_ritual.js` 3152 B (budget 7168).

NOT RUN: CI (runs on the PR); Aduana (blocked_by_authority: `/world` 404); the optional first molt in the e2e;
a real screen reader; real phones; `docs/rebuild/examples/validate.mjs` (fails on main too: a missing module).

Measured with: `node atlas/reef_path_browser.mjs` (W, H, LOOP, SABOTAJE), headless Chrome, 2026-12-07.

## 7 · Block 1 (2026-12-08): accepted optimizations

The owner accepted every optimization in the list above. Done in `lanternsea/reef-polish`:

| Item | Change | Evidence |
|---|---|---|
| Bug 11 (contract clash) | Army folds to its header while the conch is open, and unfolds when it closes; `panel_x.js` still keeps Army open on summon and hatch | 360×740 screenshot: map visible above the conch; e2e GREEN |
| Bug 12 | Not a bug: the header face is **Acho**, the house's lantern sprite (Sovereign «dibuja acho», 2026-11-15), not the old robot. Kept | `panel_sheet.js` |
| Bug 14 | Welcome keeps the canon terms (ephemeral crab, Sign HITL) and says what they mean: "you live only in this visit, and nothing is stored"; "a temporary key for your crab"; "nodes (the machines that keep the world)" | `welcome_card.js` |
| Bug 15 | Tutorial line before signing: "starts when you sign, or look around" | `ow_shell_cases` |
| Bug 19 | Events keeps up to 8 path lines while other lines make room | `echo_feed_cases` (with sabotage) |
| Latency | **Second wave** (`deep_preload.js`): the page's first script asks at once, at low priority, for the 76 scripts and styles that later scripts load. Request chain 8 hops → 4. No piece is fetched twice: `capital_walk.js` was fetched twice and `reef_roles.js` injected three times. All 76 are precached | `deep_preload_browser` (drift, no duplicates, depth ≤ 4, sabotage); `deep_preload_cases` |
| Race found by the second wave | `barnacle_door.js` cached the next note by object; a rebuilt world kept its length, so the door stayed "undiscovered". Now it compares by key, redraws when the tide script lands, and draws no state before the tide is known | `barnacle_door_browser` VERDE 3/3 |
| Public view | Places in the capital view lists the town houses, which are not guardians. The path test now follows the product's own route: first adventure → Go → the weakest **fair** guardian (`first_adventure.js weakest`). It runs in the capital view the public site serves, plus a loopback run that loses first at a grey Customs and reads the recovery | `reef_path_browser` (Q=?capital-only=1 full loop; RECOVER=1) |

Measured load (headless Chrome, HTTP/1.1 loopback, capital view, 3 runs each):

| Link | Before: DOMContentLoaded / load | After |
|---|---|---|
| 150 ms, 6.4 Mb/s | 2.5 s / 5.5–5.6 s | 2.5 s / 5.3 s |
| 300 ms, 6.4 Mb/s | 4.8 s / 9.7–9.8 s | 4.8 s / 9.5–9.6 s |
| 150 ms, 1.6 Mb/s | 4.2 s / 9.0 s | 4.1 s / 8.1–8.7 s |

The gain is modest here because HTTP/1.1 allows six connections, so 170 requests queue. The public site serves
HTTP/2, where the hops count for more: **NOT MEASURED**. The first wave (74 page scripts) is now the larger cost;
fewer requests would need a bundling step, which the repository contract does not allow.
