# LANTERNSEA-ARTE-R03 · the Hostel room: one walk-in interior and its light (isolated mockup)

The Sovereign asked, on 2026-12-06, to review earlier work for interiors and effects. This round takes **one object**: the Hostel's room. Every visit starts there. The room gets a full effects layer.

- **Scope:** no merge and no deploy. `main` and `public/` are untouched; this page is not served and its check is not in the gate.
- **Independent:** it is not coupled to #1082 (the door) or #1083 (the wave table).

**Open it:** `preview/lanternsea-r03/hostel-room.html`. It is a single local file: no network, no game script.

![Day, dusk with 2 lit, dusk with 3 lit, night](art-states.png)

## What is in the room

The room is drawn on one canvas in 4:3 with a perspective: back wall, two side walls, ceiling and floor. It holds four pieces, one for each Hostel option. The options are exactly as `public/game/building_interiors.json` lists them on `main` (a42a321); none were invented.

| # | Option (button) | Piece in the room | In the game the button opens |
|---|---|---|---|
| 1 | Play without an account | the bunks, with a reading lamp each | `public/game/welcome_card.js` (D1) |
| 2 | What you need, measured | a brass balance, level, on a round table (a pearl in one pan, a measure in the other) | `public/game/visitor_account.js` (I2) |
| 3 | The welcome again | the welcome lantern by the open door to the sea | `public/game/welcome_card.js` (I3) |
| 4 | The fog is never empty | a fogged porthole: a small fish lamp always shows through | `public/game/fog_of_war.js` (I4) |

The tie between a button and its piece never rests on colour. It comes from:

- **A number:** each piece carries a numbered tag that matches the button's number.
- **On focus or hover:** the piece's tag grows and fills, and a dashed ring goes round the piece.
- **On press:** the button shows **◆ lit** and `aria-pressed="true"`, and a ring of light spreads across the floor from the piece.

The caption is the canvas' accessible name. It names every piece, says whether the bunk lamps are lit or shuttered, and names the lit piece. The status line (`role="status"`) says what a press did and which piece of the game the button opens.

## The effects, each one on its own switch

Bot Crossing keeps each effect on its own switch under **Look**; this page does the same, so you can compare each effect with and without.

- **Light from the sea:** a shaft of light falls from the skylight. Its glass shows the sea's surface moving.
  - **Caustics:** a net of light drifts across the floor and the rug. It is a single 128 px tile computed once, made seamless with integer frequencies, then drawn twice at two speeds, flattened to the floor's perspective.
- **Lamp glow:** only lamps glow. These are the welcome lantern, the bunk lamps after dark and the lit tag; the rest of the room stays crisp.
  - The glow is one halo sprite drawn additively.
  - It breathes on a period of about 5 seconds and never flickers.
- **Motes and bubbles:** one pool in flat typed arrays, removed on death by swapping in the last one, so nothing is allocated while it plays.
  - **Dust** shows brightly only inside the shaft.
  - **Bubbles** rise in the open door, clipped to the sea.
  - **Embers** float around the lamps after dark.
- **Floor rings:** a short list of at most eight. Pressing an option throws one from its piece.
- **Colour grade:** warm by day; cool, darker and lifted by night; a wide soft vignette. It is baked into the room picture once per state, not drawn as a full-screen pass every frame.
- **Time of day:** Live, Day, Dusk or Night.
  - **Live** follows this device's own clock.
  - **The bunk lamps** switch with it: open with a flame from dusk, a closed shutter by day. That difference is a change of shape, not only of colour.
  - **Day and night** are presentation only. They change no game state and impose no time pressure.
- **Still mode:** it starts on when `prefers-reduced-motion: reduce` is set, or you can switch it on.
  - It draws one exact frame per change and requests no animation frames.
  - Motes are laid out once by a fixed seed.
  - A pressed piece keeps one quiet ring instead of a spreading one.

## Performance

- **Frame rate:** the room is drawn at 30 frames a second, not 120. It pauses when the tab is hidden.
- **Two layers:**
  - **Static:** the room is drawn once per time-of-day step, lit piece or size, into an offscreen canvas.
  - **Live:** each frame draws only the light layers on top.
- **The governor:** it watches the frames actually delivered as well as the script's own time. At most once a second, it lowers or raises the render scale by one step, down to a floor of 50%. Stepping no faster than that keeps the picture from visibly "breathing" as the scale changes.
- **The meter:** the meter under **Look** shows what was measured.

## Credits and what was taken from where

- **Bot Crossing**, by Jarren Rocks, MIT. Source: `github.com/Station-Sciences/bot-crossing` at `9f7dc65`. I read its README and its `particles.js`, `water.js`, `engine.js` and `buildings.js`. **Techniques were adapted, not code copied**; every line here is new 2D canvas code:
  - each effect on its own switch;
  - a particle pool in flat typed arrays with swap-remove;
  - only lamps cross the glow threshold, so lit surfaces stay crisp;
  - rings on water from a short list;
  - a grade with lifted, blue-tinted shadows and a wide vignette;
  - **Live** light from the machine's own clock;
  - window strips and lamps that come on after dark;
  - seams that catch a shadow on one edge and a highlight on the other, so flat planks read as wood rather than wallpaper;
  - a quality governor that steps once a second.

  **What is not taken:**
  - the crew character, whose design after 2026-09-16 is reserved by its TRADEMARKS.md;
  - the name "Bot Crossing";
  - the bundled CC0 art.
- **Lanternwick** (`lanternwick.framer.website`), the studio of Noor Ashby. It is a third party, and no licence is stated.
  - **What was taken:** only the mood was read: a village where "every house is a project", lit one house at a time.
  - **What was not:** no image, asset, text or layout. Lighting houses one at a time would be a new game state, so it is **not** built here.

## Where it would go in the game (integration point, PROPOSED)

`public/game/interior_scene.js` already draws each building's room. It is a 320×120 SVG strip, 96 px high, under the sheet's emblem, built from `ROOMS[skin]` and mounted by `capital_walk.js` through `AtlasInteriorScene.mount`. The proposed integration:

1. **Room on a canvas:** `ROOMS.hostel` would grow a canvas room drawn from the same skin palette (`building_skins.css`, Hostel: sand, stripe, quilt).
2. **Static and live layers:**
   - **The static room** would be drawn once per state.
   - **The live layers** would run only while the sheet is open and the canvas is visible.
3. **Buttons stay the sheet's own.** Focus or hover on an option lights its piece (`data-option` → piece index), and the room remains a picture, without its own buttons.
4. **Height:** the scene grows from 96 px to an aspect-ratio box, to be agreed. The current `prefers-reduced-motion` and `forced-colors` rules stay; under forced colours the room would fall back to the existing SVG strip.

The other seven rooms would follow one per batch.

## Evidence

`node preview/lanternsea-r03/check.mjs` runs in a real Chrome (`/usr/bin/google-chrome`, DejaVu fonts, the CI font set), keyboard only, at 320×640, 360×740 and 1440×900. Receipt: **VERDE** (see `check-report.json`).

- **Opening:**
  - the room opens unlit, with its caption;
  - no sideways overflow;
  - every button and switch is at least 44 px;
  - the live room moves: the canvas differs 300 ms later;
  - motes appear.
- **Tab 1 → 4:** each option takes a visible focus ring, lights its own piece, and the caption names it.
- **Enter on 4:** `aria-pressed` is set; the status names `public/game/fog_of_war.js (mission I4)`; one ring starts.
- **Time of day:** Tab → Live, then the arrows go to Day ("lamps shuttered") and on to Night ("lamps lit"). The pinned piece stays lit after focus leaves the options.
- **Still mode:** six Tabs reach the still box (after the five Look switches), and Space turns it on. The canvas is then byte-identical 600 ms later, and **0** `requestAnimationFrame` calls happen in 400 ms.
- **Frame rate at 1440, Dusk, every effect on:**
  - without slowdown: 30 a second delivered at 100% scale (1376×1032 px);
  - with the CPU **4× slower**: the governor steps down to 88%, and **27.7 a second** are delivered;
  - with the slowdown removed: back to 100%.
- **Found and fixed during the check:**
  - At first the grade was a full-screen pass every frame, and the meter only timed the script. Under 4× slowdown just **11.3 frames a second** were delivered while the meter read 0.8 ms. The grade is now baked into the static room, and the governor also watches delivered frames.
  - Colours mixed twice came out black: the tabletop and the floor seams. The colour parser now accepts a leading `#`.
  - The bunk lamps sat on the ladder; they moved to the pillow end.

Pictures: `art-states.png`; `room-day-1.png`, `room-dusk-1…4.png` and `room-night-1.png` (the room with each piece lit, in still mode); `live-ring-1440.png` (live, a ring spreading); `page-320.png`, `page-360.png` and `page-1440.png`.

## NOT RUN

- **Inside the game:** not wired into `interior_scene.js` or the building sheet; the integration above is PROPOSED.
- **Sound:** not built. No voice was traced to `core.js` (`vozDe`), so the room has no sound of its own yet. ACHO's "same state by sound" is **NO_DATA (not built)** for this room.
- **Screen readers:** no real one was run, neither NVDA, VoiceOver nor TalkBack. Only the accessible-name text and the status line were checked.
- **Forced colours:** not run. There is a CSS outline rule for pressed buttons and switches, but the canvas has no forced-colours version yet.
- **Other browsers:** Firefox and Safari were not run.
- **Hardware:**
  - no phone or real low-end device was run; the 4× CPU slowdown stands in for one;
  - GPU and raster cost were not measured separately from delivered frames.
- **Live mode at dusk:** Live follows the clock, but it was only checked by forcing Day, Dusk and Night.
