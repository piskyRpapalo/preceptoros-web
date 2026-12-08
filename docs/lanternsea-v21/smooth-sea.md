# Smooth sea · map fluidity and softer words (Sovereign, 2026-12-08)

> «hoy debemos tener un vocabulario más suave, acorde a los visuales … parece que están siendo muy pesados los
> gráficos, mira si hay "procesos montados" u optimizaciones para la fluidez del giro del mapa y movimiento continuo»

## What was stacked

`atlas/map_smooth_browser.mjs` measures the capital view the public site serves (headless Chrome, 390×844 at a pixel
ratio of 2) for 3 s idle, 4 s turning with the camera stick and 4 s walking with the crab stick. It counts full map
draws per frame (`visitor:draw`), frame gaps, long tasks and CPU by file.

Findings on main `946aecd`:

1. **Redraws stacked.** `AtlasOpenworldView().redraw()` drew the whole map synchronously, and every layer called it:
   map zoom, crab body, reef life, rare life, shared crabs, holdings, duel face. Several calls in one frame meant
   several full draws: **up to 24 in one frame** while walking (176 draws in 4 s, about 15 frames a second).
2. **A loop that fed itself.** `rare_life.js` asked for another redraw on every draw while a creature was in view.
   With several draws in a frame, it asked several times, and the stack grew.
3. **Pixels.** At a pixel ratio of 2, each turn frame filled four times the pixels: p95 67 ms against 17 ms at ratio 1.

## What changed

| Change | Where |
|---|---|
| One draw per frame, however many layers ask. `redraw`, the camera watcher, the controls' redraw, the hover mark and the ambient cycle all go through one `requestAnimationFrame` (`soon`); a frame the walk loop already drew is not drawn again | `openworld_page.js` (20,437 B of its 20,480 B budget: some comments shortened) |
| Rare life bobs at about 12 frames a second on one timer, never a loop per draw | `rare_life.js` |
| Moving sharpness: while the view really moves it is drawn at ratio 1, and 180 ms after the motion it is drawn once more at full sharpness. Moving means the camera (angle, pan, zoom, tilt), the crab's hex, or the crab gliding at the same canvas size changed within 160 ms. Ambient life never softens the map. Every layer already reads its ratio from the canvas size | `map_lod.js` (new), one cap in `openworld_page.js` |
| Node spots skip the layout read when nothing moved | `node_desk.js` |

## Measured (same probe, same machine, two runs each)

| | main: frames in 4 s · over 33 ms · long tasks | this branch |
|---|---|---|
| Walking | 100–103 · 53–54 · 4–9 | 201–209 · 12–16 · 4–6 |
| Turning | 134–150 · 62–69 · 37–42 | 123–254 · 12–23 · 2–3 |
| Most draws in one frame | 3–4 (24 in the worst run; 36 with the old code under the gate's sabotage) | 1 |

(The probe counts frames from its own animation loop, so its turning frame count varies from run to run. Frames over
33 ms and long tasks are the steadier measures.)

Not measured: a real phone with a GPU, where filling pixels costs less than in this software-rendered Chrome. A
single 300 ms frame can still appear when the map comes back sharp after a motion (the painter rebuilds its cache at
the new size). It came after the motion here; main had similar spikes during it.

## Softer words

The node desk keeps its four parts and its machine states. It reads more gently:

- **Tabs:** Overview, Purse, Pulse, Lore.
- **Rows:** Awake, Arrived, Neighbourhood, Its address, Shown as written, Guardians nearby.
- **State badges:** «seen now», «as told», «example», «planned». NO_DATA stays NO_DATA: «not known yet · NO_DATA ·
  cause».
- The words in `data-state` are unchanged for the machine view.

The future market of agents (a2a) plus the game is noted. Today's words follow today's visuals.

## Gate

- `map_smooth_browser` runs in the parallel `lanternsea_browser` job. Its law: never more than 2 map draws in one
  frame while turning or walking, and the map comes back sharp after the motion. `SABOTAJE=pila` (the old
  synchronous redraw and the rare-life loop) is red.
- Pure: `map_lod_cases` (with a sabotage) and `node_desk_cases` (soft words, NO_DATA kept).

A first version decided «moving» from the number of draws. Ambient redraws (rare life, lanterns) then kept the map
soft at rest, and the gate caught it («the map does not come back sharp after the motion»). The version merged here
decides from the camera and the crab only.
