# Node desk (Soberano commission, 2026-12-08)

**Reshaped the same night by the Sovereign:** for now, only what belongs to our web, the game and the Lore. Four tabs:
Dashboard, Wallet, Metrics and Lore.
- API Keys come back, with their button, once we have verified that a user can connect a local AI to another user's
  through keys.
- Wallet shows the address that the node's owner publishes, as plain text (`wallet` in `preceptoros.node-profile/1`).
- Boxes, last receipt and routing are parked in OUTBOX.

The sections below describe the first version and are kept for the record.

Status: **IMPLEMENTED locally · E2E local**, on the local branch `lanternsea/node-desk`. Not pushed, no PR, not merged,
not deployed. No permission changed.

## Local route

```sh
node atlas/node_desk_preview.mjs
# → http://127.0.0.1:4321/openworld/?node-sample=1   (two example nodes, example data on)
# → http://127.0.0.1:4321/openworld/                 (same nodes, every example becomes NO_DATA)
```

The preview server serves `public/` as it is and answers `/api/world-state` with two invented nodes
(`atlas/node_desk_fixture.mjs`: Kelp Forge and Tide Bell). It runs in the cloud workspace of this session, not on
the owner's machine.

## What it does

- **Map door.** Every node tower that `node_beacon.js` draws gets a focusable spot over it (`#node-spots`). Tab
  reaches it and shows a lantern ring on the map; Enter opens that node's desk. A mouse tap on the tower opens the
  same desk.
- **Return to the map.** Escape, ✕ or «← Back to the map» close the desk and put focus back on that node's spot, also
  when it was opened with the mouse.
- **The desk** (`node_desk.js` + `node_desk.css`, inside the existing `node_page.js` panel), five ARIA tabs (arrows,
  Home, End; one tab stop):
  - **Dashboard**: status (MEASURED heartbeat), admission (REPORTED), capabilities (REPORTED when the owner declares
    them, else SAMPLE or NO_DATA), last receipt, routing (DESIGNED: Hexelion by capability), talk route.
  - **Wallet**: read only. Copper, light and recent entries as SAMPLE; otherwise NO_DATA (`wallet_not_connected`).
    It never connects a wallet.
  - **Metrics**: load, latency and availability as a line plus a sentence (now, lowest, highest); without data, three
    NO_DATA (`node_metrics_not_published`).
  - **Boxes**: resources and services. What the owner declares wins (REPORTED, state NO_DATA); otherwise SAMPLE
    shares, or NO_DATA. Nothing here is a console.
  - **API Keys**: a redacted MOCK (`pk_sample_••••••••••••f24b`); keys are issued only in the APP.
- **Example data** appears only on loopback with `?node-sample=1`, under a dashed «SAMPLE DATA» banner, and each value
  says SAMPLE. It is the same for the same node every time (seeded), and different between nodes.
- **Look.** Lanternsea's lamp colour (the one `lanternsea.js` hangs over the city) marks the chosen tab as a lit
  lantern with a small flame. The sea-dark panel, the state badges (dashed = example, dotted = no data, double =
  designed) and the icons are drawn with CSS masks. Phones get five columns, icon over label; desktops get a left rail.
  Reduced motion stills the flame; forced colours use system colours.

## Review

| Check | Result |
|---|---|
| Two nodes, different example data | PASS (Wallet differs; Kelp Forge's declared services are REPORTED, Tide Bell's are SAMPLE) |
| Tabs at 360×740 / 1280×720 / 1440×900 | PASS: 5 tabs ≥ 44 px, inside the panel, no horizontal scroll; rail on desktop |
| Keyboard | PASS: Tab to the node, Enter, arrows/Home/End, Escape, Back; focus returns to the node |
| Screen reader | PASS in Chrome's accessibility tree: dialog «KELP FORGE · LIVE», tab list «Kelp Forge desk», five named tabs, named panel. A real screen reader: **NOT RUN** |
| Reduced motion | PASS (the flame animation is `none`) |
| No secrets | PASS: no IP, endpoint or full key in the page; no storage or network in the piece; examples never on the public host |
| Sabotage | `noarrows` RED, `noback` RED |

Known limits:

- The dialog name is read in capitals, because the title uses text-transform.
- On the public site (capital view) `node_beacon.js` draws no node towers, so there are no spots there. The desk is
  still reached from Players → Nodes → «Open its page».
- Tide Bell has no published profile, so the desk and its spot use its id.
- A node that is off screen has no spot until the camera shows it.

## Tests run

- `atlas/node_desk_browser.mjs` at 360×740, 1280×720 and 1440×900, plus `SABOTAJE=noarrows` and `SABOTAJE=noback`
  (both red).
- `atlas/puros/node_desk_cases.mjs` (with a sabotage), `node_page_cases`, `node_beacon_cases`,
  `deep_preload_cases`.
- Neighbours: `deep_preload_browser`, `two_clicks_browser`, `landing_doors_browser`, `chatlive_close_browser`,
  `journey_single_mount_browser`, `building_sheet_browser`, `reef_path_browser` (capital view, `LOOP=0`).
- Lexicon VERDE, sweep 0, census 357/357, DEPLOY.md 263 routes.
