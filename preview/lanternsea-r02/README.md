# LANTERNSEA-ARTE-R02 · the Tide Lab's wave table, one playable section (isolated mockup)

Commissioned by the Sovereign and coordinated by Dots, 2026-12-06. This round builds one playable section in an isolated mockup. It grows from `proposal-1-tide-lab-wave-table.png` (R01, PROPOSED).

- **No merge, no deploy:** nothing in `main` or `public/` changes. This page is not served by the game, and its check is not in the gate.
- **Separate from R01:** it is not coupled to #1082, which stays a draft for independent review.

**Open it:** `preview/lanternsea-r02/wave-table.html`. It is a single self-contained local file with no network and no game script.

## One object, one route

**The object** is the wave table under the Lab's glass dome. It is a basin with twelve round lamps on its rim, a copper tide arm, a life vial, and a sign on a copper post.

**The route** has four steps:

1. Read the table.
2. Choose a wave.
3. Study it.
4. See its effect, or why it is blocked and how to recover.

**The OGame cycle is always in view** above the table, adapted to Lanternsea:

1. **Production**: Summon hatches waves (2 hatched, 1 egg).
2. **Research**: study one wave on the table.
3. **Expedition**: once a study meets the challenge, the Sounding Line (R01, PROPOSED) can read the gate.

- **Current step:** the one now in progress has a lamp-coloured border, a filled diamond and the visible word "· now", and is marked `aria-current="step"`.
- **Done steps:** these keep a filled diamond.
- **Steps not reached:** these have a hollow diamond.

So a step's state never depends on colour alone.

![The four states of the table](art-four-states.png)

| # | State | The drawing (shape, not colour alone) | Text equivalent (the figure's caption, which is also the canvas' name) | Result line (`role="status"`) |
|---|---|---|---|---|
| 1 | **Read** | blank sign; lamps unlit; tide arm at rest; empty vial | "The wave table is still … No wave studied yet in this visit (NO_DATA)." | "The table is still. Choose a wave, then study it." |
| 2 | **Chosen** | sign shows a **wave line**; the wave's crest hovers over the basin (an **egg** if it has not hatched) | "Reef wave hovers over the basin, ready to be measured against the challenge ring at round 10." | "Reef wave chosen. Press Study this wave." |
| 3 | **Studied** (happy) | sign shows a **tick**; lamps lit up to the measured round; arm points at it; vial filled to the life kept | "The table measured Reef wave: 9 round lamps lit, the copper ring at round 10 reached, the vial filled to 640 per thousand." | "Would meet the challenge: 9 rounds, 10 or fewer. Study only: nothing was spent or fought." |
| 4 | **Blocked** (recoverable) | sign shows a **slashed egg**; three pearl slats shutter the basin; the egg waits above | "Blocked: a shutter closes over the basin. Abyss wave is still an egg, 0:42 left in Gestation." | "Blocked: Abyss wave is still an egg (0:42 left in Gestation). Nothing was spent. Recover: choose a hatched wave." |

**Recovery:**

- A **Choose a hatched wave** button appears only in state 4, and focus moves to it.
- Pressing it selects the Reef wave, returns focus to that radio, and brings the table back to state 2.
- A study that does not meet the challenge (Kelp wave, 13 rounds) is a normal result and not a failure. Its sign shows a dash and it says "Would not meet the challenge yet".

**The waves and the challenge are labelled fixtures:**

- **Waves:** three, named Reef, Kelp and Abyss.
- **Challenge:** the one the Quest names today for hex `0,-8`, "win in 10 rounds or fewer".
- **Verdict rule:** the game's own rule (`guardian_challenges.js met()`, swift = rounds ≤ bound) copied into the page. No new rule or engine is invented. The state machine `step(state, action)` and `met()` are pure and exposed as `window.WaveTable`.

## Keyboard, focus, motion and sizes

**Tab order:** the choice of wave (one radio group; arrow keys move within it, Space chooses), then **Study this wave**, then **Choose a hatched wave** (only when blocked).

**Focus** is always visible as a 3 px lamp-coloured ring. On a wave choice the ring is drawn on the whole row.

**No flicker:**

- The canvas is redrawn once per state change.
- Nothing loops or blinks. The check reads `document.getAnimations().length === 0` at every step.

**Text size:** body text is 16 px, with small notes at 0.8 rem.

**Touch targets:** rows are 48 px high and buttons at least 48 px, so all are 44 px or more.

**Layout:**

- **320 and 360 px:** everything is stacked in one column, with no sideways scroll at 320 px (measured).
- **Desktop (from 900 px):** the table sits on the left and the choices on the right.

## How it would connect to Quest and Events (design only; nothing is wired)

This leaves the top bar exactly as #1081 set it, and the 72 NPC houses untouched.

**Quest:**

- The "The next note" section would gain one more button, **Study it at the Tide Lab**.
- It would open The Lab's sheet, in the Capital, on this table, with the next note's challenge already set.

**Events:**

- Each finished study would add one echo through the existing echo bus, for example "Study · Reef wave would meet win in 10 rounds or fewer at the gate (study only)".
- A blocked study would add nothing, because no event happened.

**Data:**

- The table would read existing state: hatched and gestating eggs from Army › Summon, the challenge from `guardian_challenges.challengeOf`, and practice measures (`combat.rondas`, `vida_por_mil`).
- It would write nothing.
- Keeping more than the last study would be new storage, so it stays `NO_DATA` until the Sovereign decides.

## Evidence

`preview/lanternsea-r02/check.mjs` runs Chrome headless with the keyboard only, at 320×640, 360×740 and 1440×900.

- **Run:** `CHROME_BINARY=/path/to/chrome node preview/lanternsea-r02/check.mjs`
- **Receipt:** **VERDE**, with the same path at all three sizes: read → chosen → studied/met → blocked → recovered (chosen) → studied/met.
- **Focus after the block:** on **Choose a hatched wave** at every size.
- **Happy case** (Reef wave):
  - Tab reaches the first wave, Space chooses it, Tab reaches Study, and Enter gives "Would meet the challenge: 9 rounds".
  - The cycle moves to Expedition.
- **Recoverable failure** (Abyss egg):
  - Shift+Tab, then two arrow-down presses, reach the Abyss wave; Tab and Enter give "Blocked … still an egg (0:42 left in Gestation)".
  - Recover appears with focus on it; Enter brings focus back to the Reef wave; Tab and Enter make the study met again.
  - The cycle stays on Research while blocked.
- **At every step:** the focus ring is visible, there is no horizontal overflow, and nothing animates.
- **Screenshots:**
  - `state-1-read-360.png`, `state-2-chosen-360.png`, `state-3-studied-360.png`, `state-4-blocked-360.png`
  - `studied-320.png`, `studied-1440.png`
  - the art alone, `art-1…4-*.png` and `art-four-states.png`

## NOT RUN

- A real phone, a real screen reader (NVDA, VoiceOver or TalkBack), forced colours, and 200 % zoom.
- Any game data. The page uses fixtures and is not loaded in the game.
- The Quest and Events connection, which is described above and not built.
- Light theme. The mockup only has the dark Lanternsea palette.
