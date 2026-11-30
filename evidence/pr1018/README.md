# PR #1018 · durable evidence for exact head `7877bc8ad2aaf19d746ef724d8316fa9f14b6915`

Base `f9c23d72` (main). This branch holds evidence only; it is not the candidate and is never merged.

## GitHub CI on the exact head
- `test_web`: pass (20 min 9 s), run 46529778869.
- `phase`: pass, run 46529778916.

## Local batteries (every CI command, one pass, Chromium headless)

| File | Head | Result |
|---|---|---|
| `battery2_1cbe7b91.tsv` | `1cbe7b91` | 242 pass / 1 fail (fixed in `e342db7d`) |
| `battery4_eeef3f40.tsv` | `eeef3f40` | 245 / 0 |
| `battery5_7877bc8a.tsv` | `7877bc8a` | 245 / 0 |

## Performance
`perf_before_1cbe7b91.txt` and `perf_after_army.txt` cover a summon plus 30 Army open/close cycles at 390×844.

| Measure | Before | After |
|---|---|---|
| Animation frames in 3 s, Army open | 129 | 94 |
| Animation frames in 3 s, map after the cycles | 187 | 26 |
| Listener growth over the cycles | +8 | +5 |

## Release checks requested in review #7294157866
`release_checks_7877bc8a.json`, produced by `release_checks.mjs`; to rerun it, copy it into `atlas/`.
- **Beacon granted exactly once:** 100 copper at start, still 100 after two forced presses; button disabled. The engine also throws on a second claim (`visitor_eggs.js` `beacon`).
- **Real capture to card:** an actual fight from the Building panel's challenge at `b:choir:16,-3` was won by assault with 2 attackers. `holdings_live` put the squad in the ledger (choir, 2 waves, life 950), and the card shows identity, owner and garrison.
- **Real Heal:**
  - life 850 → 950;
  - ledger copper 10 → 3 (cost 7) and biomass 5 → 0;
  - the next press reads "Not enough copper": one press, one effect.
- **Gallery with 30 waves** (a render fixture of 30 real gacha rolls):
  - "30 of 30 waves · a fight takes up to 10";
  - first render 6.6 ms, unchanged re-render 0.5 ms;
  - with Army closed, 10 renders take 2.6 ms and leave the gallery untouched, with 0 animations in the panel.
- **Fixture caveat:** the two exceptions recorded in that run come from the fixture's partial `visitor:render` event, which lacks `account` and `controls`. The real event carries both; the earlier run without the fixture recorded none.

## Journey and screenshots
- `journey_7877bc8a.json` and `journey/`: JOURNEY-01 at 360×716, 10/10 stages. On `origin/main` it breaks at `enter`.
- `compare/`: main `f9c23d72` and HEAD `7877bc8a`, the same 8 steps at 390×844. `compare_main_head.png` puts them side by side.

## NO_DATA
- A physical phone and a real screen reader.
- The APP iframe.
- Workshop mutation during a visit (`workshop_chain_not_on_visit`).
- Reinforce (`ledger_has_no_reinforce`).
- Multi-user defence.
