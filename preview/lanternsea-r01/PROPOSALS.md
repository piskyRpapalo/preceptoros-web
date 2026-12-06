# After R01: a research station and an expedition object (PROPOSED)

Both proposals follow the commission LANTERNSEA-ARTE-R01. They take OGame as inspiration and adapt it to waves, guardians and the ACHO rules. Both are built only on functions the game already has.

- The Capital stays neutral and scientific: no conquest and no reward inside it.
- The 72 NPC houses stay untouched.
- Neither object adds a rule, a reward, a random roll, a clock, storage or network access.

There is one object per batch. The first one is drawn below. The second is described only, and its drawing will come in its own batch.

## Batch 1 · The Tide Lab's wave table (research station)

**OGame idea:** the Research Lab, where research makes your fleet better.

**Adaptation:** here research changes nothing about your waves. It **measures** them. The table sits under the Lab's glass dome, at The Lab in the Capital. It compares your last **practice wave** with the guardian challenges that already exist. The result is a study ("this practice would meet *swift 10* and *untouched 600*"), never a bonus.

![The Tide Lab's wave table: NO_DATA, and a labelled example](proposal-1-tide-lab-wave-table.png)

### What the table shows and where the data comes from

| Part of the table | Shows | Existing source |
|---|---|---|
| **Swift dial**: 12 round lamps on the basin's rim, with a copper tide arm | the rounds your last practice wave took, and the bound of a *swift* challenge, ringed in copper | `combat.rondas` from the practice fight (`visitor_battle_ui.js`, practice at the Coral Ring); `guardian_challenges.challengeOf(key)` |
| **Untouched vial**: a glass column | the life your wave kept, per thousand, against the *untouched* bound, marked in copper | `combat.vida_por_mil[1]`; `challengeOf` |
| **Five note slots** | the seals won in this visit | `guardian_challenges.keys()`, the Tide pips (#1081) |
| **Study line** | for example: "would meet swift 10 and untouched 600 (study only)" | `guardian_challenges.met(ch, combat)`, which is pure |

### ACHO rules

- **Sight:** lamps lit up to the round, a vial filled to the level, and copper rings for the bounds. Each reading has a shape and a position, not colour alone.
- **Text:** the study line, which is also the canvas' accessible name.
- **Data:** `data-study` on the table.
- **Keyboard:** the table is reached through The Lab's sheet.
- **Before any practice:** it says `NO_DATA · no practice wave measured yet in this visit` (left drawing). It never shows zero.
- **Reduced motion:** the tide arm stands still.

### Gates

- **Nothing granted:** practice already "gives nothing", and the table grants nothing either.
- **No new numbers:** the right-hand drawing uses example numbers and is labelled "Example".
- **Open question for the Sovereign:** whether the table should read only the visit's last practice wave (proposed) or keep a list of them. Keeping a list would be new storage, so it stays `NO_DATA` until that decision.

## Batch 2 · The Sounding Line (expedition object; to be drawn in its own batch)

**OGame idea:** the espionage probe and the expedition, where you send something out and a report comes back.

**Adaptation:** a lead plumb on a copper reel, standing on the Capital's south pier. You "drop" it toward the Quest's next note. It brings back a reading:

- the guardian's name and quirk;
- the house's door state (R01);
- its challenge;
- the distance;
- whether your last practice, as measured on the wave table, would meet that challenge.

**Existing functions only:**

- `silent_tide.nextNote`, `guardian`
- `barnacle_door.stateOf`
- `guardian_challenges.challengeOf`, `met`
- `AtlasMapFog.hidden`

**What it never does:**

- No fight is sent and no house is touched.
- The haze is not lifted: the line reports "under the haze" and does not reveal the house.
- There is no outcome table and no luck. OGame expeditions roll dice; the ACHO rules here forbid that, so every reading is a measurement or `NO_DATA`.

**Trade (alternative):** the customs sheet already offers "Caravans: the contract, not the promise" as text, but no exchange function exists in the game. A trade object would be a new mechanic, so it stays `NO_DATA` until the Sovereign signs a rule for it.
