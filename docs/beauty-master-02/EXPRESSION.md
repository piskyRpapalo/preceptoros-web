# Beauty Master 02 — common crab expression projection

Non-served candidate. No canonical renderer, ACHO semantic table, APP, map, world event source or authority changes.

## Sources and contract
WEB main ada2e461945bcd245b72b3d7bcc0772f485483f7: public/game/crab_body.js, semantic_table.js, acho_grammar.js, map_aura.js, sound_first.js, audio_only.js and existing crab_body/sound_first cases. APP main source interface/face/bubble/openworld_crab_body.js and interface/talk_crab_canvas.js. The original bodies differ; WEB includes pre-signature ghost behavior. Do not replace either body or hide the ghost/consent rule. The candidate only uses pose, GREET, SETTLE, gazeOf and the existing drawing contract.

The normalized signal fields are adapter proposals, NOT claims that a producer currently emits these names. An authorized host adapter must validate the source, timestamp, expiry, evidence reference and event semantics before calling project; the verifier is required and must return true. Never accept a flag from arbitrary network JSON as verification. There is no default success verifier, no network, clock, game state, signature, identity, map movement or action effect in this module. Source-specific maximum age is a proposed upper bound (640/850 ms transient; 5 s current state, refresh only from actual observation), to be ratified by ACHO and D.

| Expression | Candidate source | Canonical visual behavior |
|---|---|---|
| curiosity | local attention | bounded claw rise |
| greeting | explicit local greeting | original wave |
| peer greeting | authenticated observed peer event | original wave, distinct meaning |
| listening | observed ACHO listening | raised claws |
| conversation | observed ACHO speaking | bounded pincer pose, no implied reply |
| processing | observed engine activity | attentive stance; no invented movement |
| rest | local observed rest/settle | canonical settle |
| interaction available | observed eligible contextual affordance | raised claws |
| orientation | actual selected element direction | canonical gazeOf |
| waiting authorization | actual pending human decision | closed pincers, authorization unchanged |
| danger | fresh verified world danger | guarded stance, no color-only signal |

One output frame supplies identical text to visual, auditory and machine views; audio adapter reads the same text only under existing user preferences. A null or expired/unverified signal returns a neutral NO_DATA frame. No effect, signature or new seal is issued. Reduced motion and secondary-off keep a stable pose. Existing actual walking remains untouched. ACHO owns live voice mapping, event sources, precedence between concurrent expressions, deduplication and accessibility. A peer greeting or danger cannot be represented as observed without its genuine event. No new game loop.

## Directed tests
Run `node --test docs/beauty-master-02/crab_expression_cases.mjs` from the WEB repo. To test with another exact body supply BEAUTY_CRAB_SOURCE=/absolute/path/to/body.js. Candidate evaluated against exact WEB blob c2d512297f4d6d7c5347727c4b003ce94c528a58 (SHA256 cad5154d2a1b7fbfb0a857c69d38a3b89ba014f5fcbc39286178621e50291d59) and APP blob 0fd54df0b6d0da41ab9226bc676b4c2e42b3fd3d (SHA256 e332c81bdee87a90a3aa76e7e34dea32c5f493879b64c1f97104510a6e3404b0). 17/17 cases for each, isolated Node tests using explicit fixtures, including missing verifier, forged flag, bad sources, simulated state, stale/future time, missing evidence, peer/local distinction, invalid direction, reduced motion, parity and no signature. SHA256 candidate 89f4c2591f9e36b92f789cd62ce68c3dc7e609d6f735c8b96b0d8340af3a297f. Tests c5a145255583848c9b74010d513d128c1590c47bb7b3e3544d715c2578ed8223. Real player/voice/world evidence and physical AT parity: NO_DATA(not_run). D repeats independently. Fold new assertions into existing canonical suites at integration; no gate weakening.
