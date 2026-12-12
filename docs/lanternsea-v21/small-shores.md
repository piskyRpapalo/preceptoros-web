# Small shores · the first visit fits a short phone (2026-12-11)

## Measured before (local, `?capital-only=1`, headless Chrome)
- 320×568, after Play: the welcome panel is 386 px tall and scrolls (658 px of content). «Sign HITL, and take a piece» sat at 499–566, below the panel's fold (panel ends at 456, the controller starts at 462). «Look around» sat at 576–620, outside the screen.
- 320 px top bar: seven 44-px buttons plus gaps need 320 px; the bar had 282 px inside its frame, centred, so «Tide» and «Settings» were cut at both edges.

## Change
- `panel_sheet.css`: the welcome's actions (`.acts`) are `position: sticky` at the panel's foot, on the panel's own colour (`--hf-o` in the dark sea), so Sign and Look around stay in reach while the lore scrolls above them. The DOM order is unchanged: the lore still comes first for screen readers and keyboard, and the card is still described by it.
- `welcome_card.js`: when the card appears in a panel that scrolls and the actions would cover the lore, the panel brings the card's title to its top, just under the pinned panel heading. The first lines of the disclosure are read before Sign, not hidden behind it.
- `ow_bar.css`, at ≤340 px: no gap, no side frame, and the bar reaches 6 px from the screen edges (as the panels do). Each of the seven buttons keeps 44 × 44 px.
- `ow_bar.css`, at ≤390 px: «Settings», the longest word, drops to 9 px. CI's system font (DejaVu Sans) draws it 46.5 px wide at 10 px, wider than its 42-px button even at 360 px (a spill already on `main`, found by the new gate); Inter draws it 39.6 px.

## Measured after
| size | Sign | Look around | bar buttons |
|---|---|---|---|
| 320×568 | 313–381 | 391–435 | 7 × 44 px, every label inside its button («Settings» 39.6 px in 42) |
| 340×640 | 408–453 | 463–507 | 7 × 47 px |
| 360×640 | 408–453 | 463–507 | 7 × 44 px |
| 1440×900 | 439–490 | 500–544 | 7 × 137 px |

## Gate
`atlas/small_shores_browser.mjs` (CI job `lanternsea_browser`, two passes) checks at 320×568, 340×640, 360×640, 390×844 and 1440×900, and was run locally with both Inter and DejaVu Sans: both buttons inside the screen and the panel and on top at their centre; title and two lines of lore in view above them when the welcome opens; no lore peeking under them; lore readable to its end; no sideways scroll; the bar never scrolls; every button 44 × 44 px or more; every label fits. `SABOTAJE=suelta` serves the old CSS and the old opening: RED.
