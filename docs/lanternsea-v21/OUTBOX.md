# OUTBOX · parked ideas (Super Prompt V2.1, 2026-12-07)

Everything here is **DESIGNED** at most. None of it is built, merged or deployed; none of it is authorized by this
file. Each item says what it would reuse and what authority it would need.

## Needs Aduana (collective authority) · blocked_by_authority while `/world` answers 404

1. **Conquest, lanterns and fog shared between visitors.** Today a won house is held "for this visit" (local). A shared
   hold needs an Aduana record with the battle seed, both squads and the replay commits (`visitor_battle.js` already
   produces them). Until then the UI keeps saying "local".
2. **Cooperative guardian fights.** Two crabs, one squad each, one battle: needs Aduana to order the squads and sign
   the seed. State shown today: `blocked_by_authority`.
3. **Persistent molts and seals across visits.** The owner chose Aduana as the place for persistence; `molt_law.js`
   already computes XP from seals, beacons, finds and MCP receipts.

## Needs MCP receipts

4. **MCP champions.** A verified MCP receipt (already worth 50 XP in `molt_law.js`) could field a named champion wave
   for one fight. Receipt schema to agree: `{ v, tool, subject, digest, at, verifier }`, ≤ 1,024 B, no private payload.
5. **Missions from MCP tools.** A mission node of the same shape as `reef_path.js` (conditions, actions, story,
   recovery, evidence) whose condition is a verified receipt, never a catalog entry.

## Game design (no new economy, no second combat engine)

6. **Undertow beasts.** Deep-sea squads with fixed seeds (`K.sha('undertow:' + id + ':' + j)`), fought with
   `reef_roles.battle`; their loot is copper, as for guardians.
7. **Professions.** Read from the roles a player keeps summoning (Shell → Builder, Singer → Healer…); a title only,
   no stats of its own.
8. **NPC life.** Guardians speak their greeting when the crab passes one hex away (`guardian_pressure` already gives
   the distance); a line in Events, never a modal.
9. **Story mode for the blue crab.** The Welcome becomes three short lines from the crab (A1), with Skip and Mute;
   comments after A3, A4 and A5 reuse the path's story lines.
10. **Balance of the pilot guardian.** With one tc1 wave the Customs squad wins 96 %; the loop needs four tc1 waves
    (≈ 47 %). Option: the pilot points at the nearest house whose patrol is `arrecife` (tc1 ×2). Needs the owner's call.

## Art and ACHO

11. **`crab blue` band.** The Acho bestiary word `crab` is painted cyan; the canonical mascot is the blue crab of
    `crab_body.js`. Proposal: a new accent `crab blue.{base,brillo,sombra,contorno}` in `comic_accents.js`, signed like
    the other accents, and a bestiary word `bluecrab` that uses it. Changing the existing `crab` word alone would break
    the Acho contract, so it is not done.
12. **Army header face.** Replace the old robot face in the Army header with the blue crab emblem
    (`assets/caras/preceptor-habla0..2-180.webp` already come from the crab strokes).
13. **App logo.** The APP repository (`preceptoros-app`) still carries the old face; outside this repository.
14. **Welcome cinema ≤ 8 s.** The scene is the source (Acho frames), the MP4 an export; Skip, Mute and a static
    version; reduced motion shows the static one.
15. **Reels.** The reel pages cut frames at a fixed size; export at 320, 360 and 1440 from the same scene.

## UX left open (from the bug list)

16. Army folds to its header while the conch is open on the first hatch (contract clash with `panel_x.js`, see the
    critical path doc).
17. Shorter top bar labels at ≤ 340 px (icons with labels under them) — top bar rewrite is out of scope this round.
18. Welcome without jargon ("ephemeral crab", "Sign HITL", "temporary crab key", "nodes").
19. The first adventure card is at its gzip budget (7161 / 7168 B): split before adding anything.
20. Events keeps 20 lines; path lines could have their own row so battles do not push them out.

## Node desk, parked by the Sovereign (2026-12-08)

21. **API Keys tab + button**: returns when a user can verifiably connect a local AI to another user's through keys.
    Keys are issued in the APP; the web shows them redacted.
22. **Boxes** (resources and services), **last receipt** and **capability routing (Hexelion)**: back when the node
    publishes them through a contract; the first prototype's code is in Git history (`b8939bb`).
