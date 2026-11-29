# Security policy · the WEB (preceptoros-web)

Status: documented source posture; policy approval and current served-header verification are separate. Source checked 2026-11-29. What is not measured appears as NO_DATA with its cause, never as an assurance.

## What the WEB is

A browser-facing public site with static assets and a Worker. The local-first design limits external connections; current end-to-end network behavior and third-party injection are NO_DATA (not remeasured in this revision). Visitor data must not leave the device without the applicable explicit consent and policy.

## Declared visitor submission

POST https://api.preceptoros.org/api/v1/cedulas — only after an explicit
visitor gesture. The payload is the signed reception contract
(public/game/node_reception_contract.js), fewer than 1,024 bytes, strict UTF-8.
The WEB verifies signatures (public/game/node_signature_verify.js) and the
verdict is always authority:false — presence declared, never verified
authority. With no Ed25519 available the result is PENDING with its cause; a
rejection is never simulated.

## Keys

Only public keys cross this boundary. The trust manifest is anchored by a human
ceremony: the manifest never verifies itself as a root, and the anchor becomes
real only when the architect signs the exact sha256 fingerprint with an
explicit FIRMO. Private keys never leave the visitor device.

## Hard limits (measured laws)

- Strictly **fewer than 1,024 bytes** (at most **1,023 UTF-8 bytes**) per signed reception-contract payload. This matches the rejection at `>= 1024` in `public/game/node_reception_contract.js`.
- 25 MiB per synthetic block (higher only by signed exception in
  EXCEPCIONES.md). This budget does **not** authorize uploading private 25 MiB
  knowledge packages through the public WEB. Proposed owner-consented blob
  transport belongs to private Aduana with independent verification:
  **NO_DATA(private_companion_R2_transfer_E2E_not_implemented)**.
  The general 16,384-byte source-file ceiling was revoked on 2026-11-01, as recorded in [Study legislation](https://github.com/piskyRpapalo/study/blob/main/02-legislation.md). The deployed-chunk and receipt limits remain independently scoped; mobile performance requires its own measurement. The old game door (gzip_juego_b)
  remains NO_DATA with its cause since the theGame retirement (2026-10-28).
- Service worker served with a measured fingerprint.
- Review of the service-worker update path: NO_DATA with cause (review
  pending; not claimed done).
- Content Security Policy: source declaration exists in `worker/security_headers.js`, with HTML response headers and a route-scoped inline-script hash for the APP entry. The historical [R-17 receipt](https://github.com/piskyRpapalo/preceptoros-public-mesa/blob/main/missions/R-17/deliverable.md) records 4/4 source tests on 2026-11-10. Declared external origins are not zero connections; no current served-header or network audit is claimed here.

## Reporting

Private GitHub security advisory of this repository. Reports are read by the
architect. Honest 404s apply: if a thing is not there, the answer says so.

The silicon never signs: the carbon signs.
