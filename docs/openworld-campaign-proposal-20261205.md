# OpenWorld · The Tide of Conquest (campaign proposal, 2026-12-05)

Status: **PROPOSED**. Written by Claude at the Sovereign's request (chat, 2026-12-05: "sigue con la lógica del juego
recuperando el lore… una aventura de conquista e interacciones para el cangrejo, con retos y modificación de waves +
habilidades"). OGame is an inspiration for the strategic layer, never a copy. Nothing here is built until the
Sovereign signs its numbers; every rule below cites the contract it reuses or is marked **NEW**.

## 1. What already exists (recovered, cited)

| Piece | Where it lives | State |
| --- | --- | --- |
| Summon → incubate → reveal a wave (harmonics, rarity by richness, signed seed) | `brood.js`, `visitor_eggs.js`, `summon_reveal.js`, `docs/canon-summons.md` | built |
| Waves have skills (rolled affixes) and a Workshop view | `army_plates.js` (`skills`, `upgrades`) | built |
| Workshop: disintegrate a wave into static residue, sand a stat up, never add edges; chained receipts `atlas.taller/1` | `workshop.js`, `docs/canon-workshop.md` | rules built; sanded stats count against NPCs only |
| Squadron, deterministic combat, judge, replay | `squadron.js`, `juez.js`, `battle_choreography.js`, `battle_replay.js`, `docs/canon-arena-and-duels.md` | built |
| Fog, 72 NPC buildings with guardians, Challenge, conquest for the session | `odd/tasks/fog-and-conquest.md` C1–C3, `map_fog_layer.js`, `guardian_pressure.js` | built |
| Holdings ledger in Rust/WASM: copper, light, biomass, oxygen; life per mille; garrison at 95 %; Heal | `holdings_wasm.js`, `holdings_live.js`, `garrison_card.js` | built; no Reinforce (`NO_DATA(ledger_has_no_reinforce)`) |
| Coliseum practice, Voice Star (verified model answers earn copper), beacon copper | `visitor_play.js`, `visitor_battle.js` | built |
| Quests panel, mission hotspots | `visitor_view.js` (`section.quests`), `ow_topbar.js`, `mission_hotspots.js` | built |
| Eye kinds with one legible trait each in fights | `fog-and-conquest.md` E1 | **proposal, needs FIRMO** |
| Spectators, pre-companion, shared conquest | `fog-and-conquest.md` C5, C7 | gated on two live ephemeral accounts |
| The Capital (Babel, the Lab) at the world's centre | `town_plan.js`, `capital-preview.js`, PR #1069 | built on the public world |

The loop the Sovereign recovered: **summon → incubate → discover → form a squad → practise → conquer territory →
unlock buildings → complete missions → seek new guardians.** Every arrow above already has a piece, except the last
three, which are thin today.

## 2. House laws that bind every proposal

- No wall clock, no FOMO, no hidden odds, no paid rolls (`AGENTS.md`, brood hard gates). Progress moves by **acts**
  (a fight, a walk, a summon), never by waiting hours.
- One economy: the ledger's four resources and its receipts. No new currency, no new engine, no second persistence.
- Acho: every state is said by sight, by sound and as data; colour is never the only cue; reduced motion is still.
- Deterministic combat: a challenge's result is reproducible from its seeds.

## 3. Proposals (all **NEW** unless cited)

### 3.1 Challenges at each guardian (Retos)

Each of the 72 NPC buildings already has a guardian and a duel. **NEW:** a guardian may offer one *challenge* on top of
the plain win, read from the same deterministic fight (no extra roll):

- *Lean squad*: win with at most N waves.
- *Untouched*: win with every wave above X ‰ life.
- *Harmony*: win with a wave whose skill matches the building's biome ring.

A met challenge leaves a **seal** on that building's garrison card (sight), a short sung motif (sound) and a field in
the holdings receipt (data). Seals are what unlock abilities (3.2). The numbers N and X are the Sovereign's.

### 3.2 The crab's abilities (Habilidades)

The crab, not the waves, learns from the conquest. **NEW**, one ability per milestone of seals, each a change you can
see on the map:

| Ability | What it does (presentation of an existing rule where possible) | Unlocked by |
| --- | --- | --- |
| Sonar | the fog clears one hex further around the crab (`map_fog_layer.js` radius) | first seal |
| Current | on pebble paths, one press walks two hexes (same `step`, twice) | seals in two biome rings |
| Shell call | from a held building, call its garrison into the next fight's squad | five seals |
| Tide sense | the guardian's pressure state is shown before you walk close | ten seals |

None of them changes a combat formula. Anything that would (for example, a damage bonus) waits for the eye-kind traits
(E1) to be signed, so the two do not fight each other.

### 3.3 Shaping the waves (modificación de waves)

Built today: sanding raises stats (Workshop). **NEW:** challenges pay **static residue**, the Workshop's own material,
instead of a new reward, so the loop closes: *conquer → residue → sand → harder guardians*. The Workshop gets one
extra view, "next guardian", that shows the guardian's measured stats beside the selected wave (`battle_preview.js`
already computes the preview without telling the verdict).

### 3.4 The strategic layer (inspired by OGame, our world)

- **Production**: a held building yields its ledger resource per *act* taken nearby (a walk, a fight), not per hour.
- **The Lab** (Capital): research is spending residue and light on a tree of abilities from 3.2; the tree is public
  and its costs are shown before you spend.
- **Expeditions**: send a held garrison to a fogged ring; the result is a deterministic fight replayed when you look.
- **Trade and caravans**: reuse the existing caravan piece; alliances stay gated with C5.
- **Visible consequences**: a ring you hold changes colour and sound on the map for everyone, once C5's gate opens.

## 4. First slice proposed to build

**Challenges 3.1 + Sonar 3.2**, because they reuse the duel, the garrison card and the fog radius without touching a
combat formula. Done when: a guardian shows its challenge before the fight; a met challenge leaves a seal (sight,
sound, receipt field); the first seal widens the crab's sight in the fog by one hex; Acho says each change; 360×740 and desktop
pass with keyboard and doubled text; the two browser suites for conquest stay green.

Open for the Sovereign: the values of N and X, which guardians offer which challenge, and whether seals persist past
the visit (today conquest is for the session).
