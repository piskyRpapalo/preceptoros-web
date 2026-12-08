# The Song of the Shell · lore, Acho and models living on the web (2026-12-07)

Status: **DESIGNED**. Nothing here is built, merged or deployed. Each phase has a measurable acceptance and a stop.
Owner's words for this round: continue the lore, add what I like from Acho, think about models already living on the
web (in chunks like the map, or ones that manage the network), mini model, fine-tuning, MCP, deterministic and
semi-deterministic harness. Free to be creative.

## 1 · The lore, tied to the math we already have

The sea forgot its song. That line already opens the reef path. Here is what the song **is**, so the lore is the
game's own math, not decoration:

- **A note is a harmonic.** Every wave is drawn from its `armonicos` (`gacha.js`, `acho_language.js wavePoints`): the
  outline *is* a sum of harmonics. Every guardian of the Silent Tide keeps one lost note, and that note is one harmonic
  (k, amplitude, phase) taken from the guardian's own house key (`K.sha('note:' + house)`). Nothing is rolled.
- **Winning returns the note to your shell.** The blue crab's shell outline gains that harmonic: you can see it
  (the shell's rim ripples one more time) and hear it (the same harmonic becomes one partial of the crab's FM voice in
  `core.js vozDe`). Shape = sound = data: one state, three views, the Acho law.
- **Nine houses, nine notes, one song.** Lamplighter Wick, Doctor Pinchwell, Clerk Barnacle, Smith Coppertoe (whose
  wrong note *is* the one he lost), Speaker Dulse, Captain Ringtail, Madame Conch, Innkeeper Mossback and Granny Kelp.
  When the nine are home, the sea sings again: the map's ambient tone gains a chord. Its words stay local until Aduana
  can hold a shared song.
- **Acho, the lantern sprite, is the one who hears.** Its lamp is lit only while it really speaks (light is
  information); it dozes as NO_DATA when there is no voice. In the lore, Acho is the sea's ear: it cannot sing, but it
  knows which notes are missing, and that is why it guides.
- **The Echo Conch** is where a crab first hears that a shape has a role. Later it can replay any wave you own as
  sound: the conch plays the outline's harmonics.

### What I like in Acho, and want to use more

1. **The 1,024 B syllable.** It is a haiku: a frame that must say one thing whole. I want every story beat of the reef
   path to have its own syllable (a crab pose + one line), so the story can be read, heard and checked.
2. **The lamp that only lights when it means it.** I would extend it: guardians' lanterns light only when their note
   is still missing, so a lit lantern on the map is a true sign ("a note waits here"), never ornament.
3. **Same state, three views.** The "Song of the Shell" is the perfect test: the outline, the chord and the machine
   line (`notes: 3/9 · customs, choir, tower`) must agree, and a case can check that they do.
4. **Dozing as honesty.** When something is not measured, Acho closes its eyes. I would use the same for models (below):
   a model that cannot verify its own output dozes instead of guessing.

## 2 · Models living on the web: four tiers

| Tier | What | Determinism | Where it runs | Receipt |
|---|---|---|---|---|
| D · table | story lines, counsel, greetings (today) | exact | page | the table itself |
| S · seeded mini model | NPC barks, conch commentary, guardian banter from a tiny model trained on the lore | exact: seed from `sha(place · visit · line#)`, integer-only inference | page (WASM, like `acho_ledger.wasm`) | `{model, weights_sha, seed, input_id, output_sha}` ≤ 1,024 B |
| L · local small model | free chat with the guide, opt-in, downloaded in chunks | semi: seeded sampling, may differ across GPUs | page (WebGPU) | output hash, marked "local model, not verified" |
| N · node model | heavy answers from the owner's node via the native MCP | as the node declares | node (APP) | MCP receipt, verified by tier S re-running when it can |

**Why integer-only for tier S.** Float math in different browsers and GPUs can differ in the last bit, and a
"deterministic" model then stops being deterministic. An int8 model with int32 accumulators gives the same bytes in
Node, Chrome and Safari. That is what makes a receipt checkable: anyone can re-run the seed and get the same line.

### Chunks, like the map

- Weights are served as files of at most 25 MiB under `public/models/<name>/<sha>.bin`, with a manifest
  `{ name, version, chunks: [{ path, bytes, sha256 }], vocab_sha, license }`.
- The loader fetches chunks in parallel (the same idea as the second wave), checks each SHA-256 before use, and keeps
  them in the service worker's cache by exact name, like the map chunks (`bake_chunks.mjs --check` has the pattern).
- A chunk that fails its hash is never used: Acho dozes, and the line falls back to tier D.

### Models that manage the network

The first useful model may not talk at all:

- **Walk-ahead planner.** From the walker's heading and the last few steps, predict which map chunks and which house
  scripts are needed next, and preload them at low priority. Start with a table (a Markov chain over chunk keys
  learned from e2e walks), which is deterministic and tiny. Acceptance: chunks ready before the crab arrives in ≥ 90 %
  of the steps of the recorded walks, with no more than 10 % extra bytes.
- **Link sense.** From measured round-trips (Resource Timing), choose how much to preload: everything on a good link,
  only the next hop on a poor one, nothing with Save-Data. A rule table first; a model only if the table fails.

### Fine-tuning

- Corpus: the lore lines in the repository (story lines, greetings, guardians' quirks, counsel, Acho's lines), plus
  hand-written lines that I and the owner approve. English only, through the lexicon gate.
- Model: a character-level or small-vocabulary model of 0.2–2 M parameters, trained on the owner's rack, quantized
  to int8. Size target ≤ 1 MiB gzip.
- Gates before a model can ship (each with a sabotage):
  1. the lexicon gate and the forbidden words are clean over 10,000 seeded samples;
  2. no sample claims authority: no "LIVE", "signed", "verified", "deployed", "node is" without tier N evidence;
  3. every sample ≤ 140 characters;
  4. the same seed gives the same bytes in Node and in Chrome (the determinism test);
  5. the sample still respects the house's voice (a small classifier or a keyword table per guardian).

### MCP

- The native PreceptorOS MCP (owner-provided, checked first per AGENTS.md) would expose `voice.say(place, seed)` and
  `voice.verify(receipt)`. The web never trusts the text alone: it re-runs tier S on the receipt's seed when the
  weights are the same, and marks the line "verified" only when the bytes match.
- Missions with MCP: a mission node (the same shape as `reef_path.js`) whose condition is a verified receipt, never a
  tool listed in a catalog.
- NO_DATA today: this session has no connection to the native PreceptorOS MCP, so nothing here is checked against it.

## 3 · Phases, smallest first

| Phase | Builds | Acceptance | Needs |
|---|---|---|---|
| P1 | Song of the Shell: nine notes from house keys, shell rim + one FM partial + the machine line | a case shows the three views agree; ≤ 1,024 B per frame; reduced motion shows a still rim | nothing new |
| P2 | Lanterns light only where a note waits | e2e: after a win, that house's lantern is dark | P1 |
| P3 | Walk-ahead planner (table) | ≥ 90 % chunks ready on recorded walks, ≤ 10 % extra bytes | nothing new |
| P4 | Tier S mini model, offline training + int8 WASM runner + receipt | the five gates above, red sabotage for each | the owner's rack for training |
| P5 | MCP `voice.say` / `voice.verify` | a receipt from the node verifies in the page | the native MCP and its grant |
| P6 | Tier L local chat, opt-in, chunked | download ≤ 25 MiB per chunk, hash-checked, labelled local | owner's choice of model and licence |

Stop after each phase; every phase is local to the visit until Aduana holds a shared state.
