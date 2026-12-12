# Web deployment contract · measured 2026-10-26

Status: proposal for review. Deployment remains a human action. This document records the current repository contract and the Mesa's measured credential/deploy sequence; it does not claim a deployment was run by this card.

## Source and authority

`wrangler.jsonc` names the Worker `preceptoros-web` and serves `./public` as static assets. `.github/workflows/deploy.yml` is `manual-worker-deploy`: `workflow_dispatch`, guarded to `refs/heads/main`, with the `production` environment. The Mesa measured that environment as requiring a reviewer; the approval policy is hosted in GitHub and is not represented in this checkout. The Sovereign triggers the workflow and supplies the human approval. Agents do not deploy.

A standing direction to land measured-green WEB changes on `main` authorizes
**preparing and reviewing** those changes; it is neither an automatic merge nor
an automatic publish order. Each merge still needs the Sovereign's exact-head
FIRMO and the required checks. A DRAFT PR is review state, not delivered
source. `main` integration is the default delivery of source; public SW/Worker
publication starts only after a separately authorized manual dispatch and
production approval. A merge alone never certifies live parity.

Current route-count receipt (measured with `python3 bin/count_routes.py`, 2026-12-12 with `sea_log.js`, `sea_agent.js` and `sea_log.css` added; routes are the SW shell entries, not proof of a public deployment):

Rutas precargadas por el shell: 267
Rutas distintas del shell: 267

The workflow runs exactly:

```sh
npx --yes wrangler deploy --config wrangler.jsonc
```

It maps GitHub secret `CF_DEPLOY_CREDENTIAL` to Wrangler's `CLOUDFLARE_API_TOKEN`, and repository variable `CF_ACCOUNT_ID` to `CLOUDFLARE_ACCOUNT_ID`. These are names only; values must never be copied to a document, log, command transcript, or PR.

After Wrangler finishes, the workflow runs `node atlas/post_deploy_smoke.mjs` against `https://preceptoros.org`: read-only GETs, no credentials. The run goes red when the served `sw.js` VERSION differs from the one sealed in `public/sw.js` (retried up to 12 times, 10 s apart, while the edge settles), when a key file does not answer 200 with a body, or when `/api/world-state` does not answer with the worker's JSON. A 503 `NO_DATA` from the world publisher is reported as a warning, not a failed deploy. A red smoke check does not undo the deploy; it says that the live site and `main` disagree.

## Credential setup measurement

Mesa's 2026-10-26 receipt for the first green deployment records this sequence: empty secret/variable values → invalid credential value → valid credential → successful manual deployment, workflow run `40100263650`. This is a historical setup trace, not an instruction to expose or repeat any credential value. If deployment authentication fails, stop at the workflow result and have the Sovereign correct the protected setting; do not probe or print secrets.

## Post-deploy measurement

1. The Sovereign dispatches `manual-worker-deploy` from `main` and approves the `production` environment.
2. If measured HTML drift remains after the deploy, the Sovereign purges the affected zone cache using the authorized Cloudflare control. The exact purge command/endpoint is **NO_DATA**, cause: no purge procedure is versioned in this repository; do not infer a zone identifier or API call.
3. After any required purge, the Sovereign dispatches the `actions` workflow (`workflow_dispatch`). It runs `python atlas/actions.py`, comparing served files byte-for-byte with `public/` from main. A green reading is exit 0 with all files equal and zero distinct, absent, or network-error entries. A push-to-main also triggers this workflow; that trigger is not a replacement for the post-deploy reading.

The Mesa's earlier measured deployment baseline was 244 public files, but the expected count must be read from the exact main being deployed. Do not copy an old count into a new receipt.

## ACTIONS diagnostic ladder (measured 2026-10-25)

A red actions reading does not by itself mean the deployment failed or the cache is stale. Measured incident: five consecutive red readings on the same 11 HTML routes while every non-HTML asset was byte-identical to main, and the deployment had been byte-identical to main the whole time. The ladder, in order:

1. **Read the instrument first.** `atlas/actions.py` pins the exact origin it judges (`SITIO`). Every manual probe must use the same hostname, or it measures a different vantage.
2. **Run the actions locally** from a residential connection (`python3 atlas/actions.py` in a fresh clone of `main`). Green local + red remote means the served difference depends on the client, not on the deployment.
3. **Read the sonda fields** in the actions log (`servido:`/`local:` bytes and sha256, `url_final`, `titulo_servido`, `offset_divergencia`, `divergencia_servido`). Redirects to clean URLs (`/index.html` → `/`) are expected worker behavior. A constant byte delta present on every HTML route is an injected block, not stale cache.
4. **Inspect the zone panel** (Analytics → Web Analytics, Security → Bots) for functions that modify HTML per client. Zone functions can inject a fixed snippet into HTML for clients outside their configured exclusions — a Web Analytics rule excluding EU visitors made every EU probe read clean while the non-EU CI runner received the injected bytes. A zone purge does not remove this class of difference; disabling the zone function does, and a whole-zone purge clears copies already cached at the edge.
5. **Purge the whole zone** when purging: the edge caches HTML for both the apex and the `www` hostnames, even when the origin sends `max-age=0`.

Measured facts from this incident: the actions from a residential EU connection was green 244/244 while the non-EU CI runner measured +367 bytes on every HTML route, with identical titles, generation, and clean redirect targets. Deployment and cache were healthy; the red reading was an artifact of the judge's vantage.

Measured culprit (sonda v2 reading, 2026-10-25): the Cloudflare **Web Analytics beacon** (`static.cloudflareinsights.com/beacon.min.js`), auto-injected near the end of every HTML document — a constant +367-byte block at end-of-document offsets, identical on all 11 routes. The zone setting was "Enable, excluding visitor data in the EU", so EU visitors received exact main bytes while the non-EU CI runner received the beacon — the vantage asymmetry behind every red remote reading. The fix lives in the zone panel (Web Analytics → Manage site → Automatic Setup → Disable), not in this repository; the site contract declares zero external requests on load, and the injection violated it for affected clients. Case closure (2026-10-25): after Disable plus a whole-zone purge, the actions read green 244/244, DRIFT 0, ERRORES 0 (run `40142159933`).

## Rollback boundary

The checked-in deploy workflow has no rollback input, artifact selector, or rollback job; `wrangler.jsonc` declares the Worker entry point, compatibility date, static asset directory and binding, build guard, and a service binding (source checked 2026-11-29). Therefore this repository does **not** establish a rollback procedure. Prior-version selection and platform rollback behavior are **NO_DATA**, cause: not configured or evidenced by these files. Do not invent a rollback command or redeploy an unmeasured tree. The Sovereign must obtain a separately measured and authorized rollback procedure before treating rollback as available.

## Receipt

Record the source commit, workflow run ID, human approver, result, public-file counts and ACTIONS output. Record only the names of protected settings, never their values. If a step cannot be measured, record `NO_DATA` with its cause. `encolado` is not evidence that a deployment is live.

JN-3 source receipt: visitor modules and the extracted map controller introduce no page route. Shell precache remains 117 entries / 116 distinct / one duplicate (bin/count_routes.py). Modules are requested from the same origin; deployment remains a separately signed action.

JN-4 source receipt: same-origin historical battle modules, W1 namespace adapter and visitor scene adapter add no page route. Shell precache remains 117 entries / 116 distinct / one duplicate. No deployment is performed by this slice.
H2 source receipt (2026-11-01): the face skins retire to retirados/face/ with their receipt; shell precache drops 117 -> 101 entries / 100 distinct / one duplicate (bin/count_routes.py). Tombstones keep the three retired URLs alive offline (atlantis, zombie) and online (walker).
P2/P3 source receipt (2026-11-01): the map by chunks joins the shell cache: map_chart.js, map_chunks.js, /map/chart.json, /art/sea-palette.json and the 7 baked chunks (30,476 B for the 9 data files). 112 entries / 111 distinct.
P5a source receipt (2026-11-01): /game/hitl_walkers.js joins the shell after P4. 114 entries / 113 distinct.
P4 source receipt (2026-11-01): /game/map_painter.js joins the shell (the 2.5D floor). 113 entries / 112 distinct.
Terminal source receipt (2026-11-01): /game/terminal_tabs.js joins the shell. 114 entries / 113 distinct.
Terminal source receipt (2026-11-01): /game/terminal_tabs.js joins the shell. 115 entries / 114 distinct.
Decree p0 source receipt (2026-11-01, buzon#30): /face/atlantis.html and /face/zombie.html tombstones leave the shell for retirados/face/. 113 entries / 112 distinct.
Airplane-mode source receipt (2026-11-01): /game/web_node_brain.js joins the shell so the guide loads with the network off. 114 entries / 113 distinct.
Rebase receipt (2026-11-01): /game/welcome_card.js join the shell after main. 115 entries / 114 distinct.
Rebase receipt (2026-11-01): /game/visitor_walk.js join the shell after main. 116 entries / 115 distinct.
Compact terminal source receipt (2026-11-02, buzon#30): /game/terminal_tabs.js retires to retirados/terminal/ and /game/terminal_panel.js takes its slot; /game/map_stick.js (not precached) retires to retirados/joystick/. 116 entries / 115 distinct.
Rebase receipt (2026-11-01):  join the shell after main. 116 entries / 115 distinct.
A11y fill source receipt (2026-11-02, buzon#30): /game/map_focus.js joins the shell (Tab to every map bubble). 117 entries / 116 distinct.
LA MANO source receipt (2026-11-03, buzon#30): /game/map_drag.js joins the shell (one finger drags the map). 118 entries / 117 distinct.
G1 source receipt (2026-11-03, web#608, rebased after LA MANO): /game/map_wide.js joins the shell (the map fills the screen on demand). 119 entries / 118 distinct.
OpenWorld model-frame source receipt (2026-11-04, web#644): /game/brain_frame.js and /game/brain_panel.js join the shell; 121 entries / 120 distinct.
OpenWorld first-load budget receipt (2026-11-04, web#644): the page-only stylesheet moves to /assets/openworld.css, precached same-origin; HTML falls below the first-load ceiling; 122 entries / 121 distinct.
