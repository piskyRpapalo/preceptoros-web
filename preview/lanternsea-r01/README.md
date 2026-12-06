# LANTERNSEA-ARTE-R01 · Clerk Barnacle's door

The Sovereign commissioned this round and Dots coordinated it (2026-12-06). It covers one object: the door of the gate houses the Barnacle family guards. That is the door a visitor reaches through **Quest → Show me on the map** (Clerk Barnacle the Quiet, at hex `0,-8`). This round includes no merge and no deploy.

## The original art it comes from

- [Lanternsea Art Direction v2](../../docs/art/lanternsea-direccion.md), the owner's selection of 4 December 2026. The world sheet [`mundo-noche.webp`](../../public/art/lanternsea-direccion/mundo-noche.webp) shows the coral dwellings with dark arched doors on round coral bases.
- In the game, the Lanternsea houses come from `public/game/lanternsea.js` (`dwelling()`). A customs house grows as a **sponge**, two tubes with no door of its own.
- `public/game/land_art.js` `door()` gives every house a small lit arched door, placed in the middle of the cell's front edge. That is the door "already visible" today.
- The lore already names it: `building_skins.js` labels customs **«Three keys, one door.»**

## The asset

`public/game/barnacle_door.js` draws the door on canvas in the Lanternsea manner, with Lanternsea colours (pearl, stone, copper, lamp, glass, ink):

- a pearl arch crusted with barnacles;
- a dark leaf with **three copper keyholes** (three keys, one door);
- a round sign on a copper post.

![The door in its three states, large and at map size](door-states.png)

| State | What the game already knows (no new state) | Sight (shape, not colour alone) | English text (caption and the canvas' accessible name) |
|---|---|---|---|
| **Undiscovered** | `AtlasMapFog.hidden(m)`: the house is still under the haze | leaf shut, faded; the sign asks **?** | "…'s door · Undiscovered · The gate house is still under the haze. Walk closer and the door comes out of it." |
| **Locatable** | `AtlasSilentTide.nextNote(…)` names this house as the Quest's next note | a lantern hangs lit over the arch; the sign shows an **arrow** toward the door | "…'s door · Locatable · This is the next note. Quest → Show me on the map points here, and a lantern hangs lit over the door." |
| **Challenge met** | `AtlasGuardianChallenges.keys()` includes `b:customs:q,r`: the challenge was met in this visit | the leaf **stands open** on warm light; the sign wears **two stamps** with ticks (Clerk Barnacle stamps everything twice) | "…'s door · Challenge met · The guardian's challenge was met here in this visit. The door stands open, stamped twice." |
| *(none)* | in plain sight and not the next note | nothing new: the `land_art` door stays | in the sheet: "…'s door · in plain sight, not the next note" |

Where states overlap, the order is met, then locatable, then undiscovered. A sealed house is never asked about again. The Quest already knows where the next note is, even under the haze.

How each state reaches the visitor:

- **Machine view.** `#surface[data-doors]` lists every gate house with its state, for example `0,-8:locatable 8,-24:undiscovered`. The sheet carries `#bs-door[data-door-state]`.
- **Keyboard.** Quest → Show me (Enter) opens the house's sheet, and focus lands inside it. The door's figure sits under the guardian's line.
- **Reader.** The canvas has `role="img"`, and its accessible name is the same sentence as the visible caption.
- **Reduced motion.** The lantern does not breathe and nothing moves. The sheet's drawing is always still.
- **What it doesn't touch.** No rule, reward, clock, storage or network changes. Seals, fights and the haze stay with the modules that own them.

## Exact integration point

1. **Loaded by** `public/game/lanternsea.js`, next to `capital_art.js` and `silent_tide.js` (script id `barnacle-door`).
2. **On the map**, the `visitor:draw` listener on `#surface` draws the door every frame over the existing `land_art.js` door. It uses the same spot, computed with `land_art`'s formula: the middle of the cell's front edge, half way in, 2k above the top. The size is `K = 16.5k`, so it covers the 6.4k × 8k door underneath. The map chunks are baked; the door's state is not, so it is drawn live. A house with no state keeps the baked door. Nothing is drawn when the map is zoomed out to `k·48 ≤ 12`, the same threshold `land_art` uses.
3. **In the sheet**, a `MutationObserver` on `#surface[data-sel]` adds `<figure id="bs-door">` after `#bs-guardian` (written by `silent_tide.js`) for a customs house, and removes it for any other house.

![Map, before and after: the land_art door, then Clerk Barnacle's door at the same spot, locatable](map-before-after-locatable.png)

![Sheet locatable (keyboard path), sheet after the challenge is met, and the map with the met door](sheet-locatable-met-and-map-met.png)

## Browser evidence

Tested in headless Chrome against `/openworld/?capital-only=1&capital-preview=1` with reduced motion, no network and no service worker.

- **`atlas/barnacle_door_browser.mjs`: VERDE at 360×740 and at 1440×900.** It checks:
  - `0,-8` is locatable and the other eight gate houses are undiscovered (`data-doors`);
  - Quest → Show me by keyboard Enter: the figure is locatable, its caption equals the canvas' accessible name, the canvas sits inside the sheet, and focus is inside the sheet;
  - after the visit's seal (`AtlasGuardianChallenges.seal('b:customs:0,-8')`, the call the battle UI makes), the map shows `0,-8:met` and the sheet says "Challenge met";
  - the seven Tide controls keep their order, are each at least 44 px and none is cut.
- **`SABOTAGE=1`** serves no `barnacle_door.js`, and the guard turns **ROJO**.
- **`atlas/puros/barnacle_door_cases.mjs`: 4/4.** It checks the state order, the English sentences, that the drawing differs by shape and holds still on request, and that the file has no raw colour, clock or forbidden word (red when sabotaged).
- **Other suites, all green locally:** gamepad, openworld_overlap, infant (R4: no cut text), building_sheet, visitor_conquest, openworld, capital_only, map_wide, dark_terminals, type_scale, visitor_battle, walk_keys, f0_functions, sweep and test_atlas.
- **test_web has two local failures that predate this round:** `assets/openworld.css` travel budget and PWA icons.

## Reproducible faults found (documented only, not fixed in this round)

- **A · Centring: "Show me on the map" shows the sheet, not the map.**
  - At 360×740 the sheet covers the stage from y = 68 to 628 of 728 px, and the camera moves the house to y ≈ −265 px, outside the stage. The same happens at 1440×900, with the sheet from 74 to 800 of 876 and the house at y ≈ −265. See `fault-a-map-under-open-sheet-360.png`, with the sheet hidden by hand: a conch house is centred, not the gate house.
  - After the sheet's × the house is at (172, 407) of 344×728, 43 px below centre, and at (704, 481) of 1408×900.
  - Reproduced 3 of 3 times at 360 and once at 1440.
- **B · Focus: closing the sheet with × sends focus to Places (`#gp-town`),** not back to the Quest or to "Show me on the map", which opened it. Reproduced 3 of 3 times at 360 and once at 1440.
- **C · Clipping (measured, not visible): with the CI's DejaVu fonts, the Settings word is wider than its button.**
  - At 360×740 the word measures 47.2 px and the button 42 px inside its border. It overhangs about 2.6 px on each side.
  - The bar does not clip it: the bar's scroll width equals its client width (330 = 330), the gear's right edge is at 341 px and the bar's at 346 px. On screen the word reads whole (`bar_dejavu.png`).
  - With the default fonts it fits.
  - The infant guard (R4) already treats Settings as uncut while its icon mask is painted. `barnacle_door_browser.mjs` uses the same rule, so it is green with both font sets.
- **Not a fault, by design:** the first Escape in the sheet goes back from the room view to the list, and a second Escape closes it (`building_sheet.js`).

## Not tested

- Real phones, real GPUs, and screen readers (NVDA, VoiceOver, TalkBack). Only the accessibility tree and attributes were read.
- Forced-colours mode and the light Acho theme (`data-acho=light`).
- The "none" state on a live map: it needs a gate house in plain sight that is not the next note. It is covered only by the pure case.
- A real fight to the seal: the seal was injected with the same call the battle UI makes.
- The lantern's breathing with motion allowed: it was seen in screenshots, not measured.
- Zoom levels other than 1.0 and 2.2, a turned map, and landscape phones.
- [After R01: a research station and an expedition object (PROPOSED)](PROPOSALS.md), with the first drawing.
