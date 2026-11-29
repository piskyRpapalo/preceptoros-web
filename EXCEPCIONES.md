# Exceptions — historical budget records

The Sovereign's 2026-10-12 instruction required recording the fingerprint and reason whenever the historical game crossed its then-operative source readability limit. Each exception expired on refactoring or renewed approval.

**Current reading (2026-11-29):** the general 16,384-byte source-file limit was revoked on 2026-11-01. See [Study legislation](https://github.com/piskyRpapalo/study/blob/main/02-legislation.md). The deployed-chunk maximum of 25 MiB and the strict receipt/frame limit below 1,024 bytes remain separate. These historical exceptions do not establish a current general file limit.

## 2026-10-12 · public/assets/thegame.js · 16,436 B (52 B over the historical limit)

- **Fingerprint (SHA-256):** `0190c5d7f1d46f5ec38c71c6ccb9ef91c8648f349c40d03346da0088de36143f`
- **Reason:** the floor law, step 2 (isometric, urgent and signed), required two new modules in the game load lists: `isometric_floor_projection.js` before the camera and `map_pointer_input.js` before the map. The lists were in thegame.js, which had 21 B remaining.
- **Not done:** cutting comments needed by maintainers.
- **Exit (expiry 2026-10-19):** split the game file into data and terminal modules.

### CLOSED 2026-10-13: split completed

The terminal menu, drawer, sheets and radio chat moved to `terminal_menu_shell.js` (+ CSS) and `radio_message_log.js`, with the signed chatbot interface. The historical file fell from 16,436 B to about 11.8 KB; the fingerprint above no longer matched the resulting files. The 16 KiB check was then in effect.

## 2026-10-16 · WITHDRAWN

The atlas-en.json exception was withdrawn after the wire text was shortened to 7,167 compressed bytes (7,168-byte scoped limit). No exception remained.
