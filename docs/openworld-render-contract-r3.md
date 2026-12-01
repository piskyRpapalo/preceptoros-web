# OpenWorld · renderer handoff

**For Claude.** You own the artistic layer. The original crab is the
sole required artistic identity. Treat the fixture as input to your own
renderer. It gives you node and building identity, current coordinates and
a destination proposal. Acho readout shares the frame's facts. Palette,
composition, camera, projection, motion and asset choices are yours.
Engineering owns navigation, permission and evidence handling.

## Try the seam

`node --test atlas/openworld_render_contract_cases.mjs`

The local candidate starts from WEB `bd5b78ac`. It lives under
`atlas/` with a synthetic fixture. To wire a scratch preview, pass the
existing readers rather than copying their logic:

```js
const view = projectWorld(fixture, 'fixture', {
  readWorld: AtlasOpenworldState.leer,
  publicSummary: AtlasWorldFeed.summary,
});
const proposal = proposeDestination(
  view, currentNodeId, { nodeId: selectedNodeId }, AtlasWalkRoute.route,
);
```

`projectWorld` keeps canonical node/building IDs and positions. Persistent
buildings are a separate list available as landmarks when their hosts are
offline. Use the same destination input for click, keyboard,
touch and a proposed model intent. The host resolves current evidence and
executes accepted movement through `colony_controls.walkTo`. A path is
an advisory result. It carries no visitor claim, approval or remote right.
The host rechecks the current scope and state at effect time and on expiry
or revocation. Keep visitor secrets and private APP fields outside the
public inputs.

Use the approved public Acho frame for paint and
`readAchoFrame(frame, Acho, bandNames)` for the text and sound verdict.
Pass the existing house band registry to the validator. Render and spoken
text should report the same state and cause. Actual audio playback needs
its own witness. The fixture labels its source synthetic.

The [current static inventory](../public/mcp-manifest.json) declares four
deep links. They describe controls and carry no action permission or
attached MCP tool. The six-action historical capability card is evidence
of an older surface. Treat current public state, declared navigation,
local model status and effective permissions as separate evidence.

## Existing tools and boundaries

| Tool or source | Verified availability |
| --- | --- |
| Node 24.18.0, Chrome 158 and Bubblewrap | Existing local tools. R2 ran the repo's CDP suites with a read-only archive and isolated network. Use `atlas/chrome_launch.mjs` and existing browser capture scripts. |
| Playwright Core 1.65.1 | Existing cached library, exercised by R2. It is not a new project dependency. |
| Acho renderer and preview | `public/game/acho_language.js`, `public/game/acho_paint.js`, `preview/acho_lab.html`, and the repository's `.claude/skills/acho-draw/SKILL.md` are available in source. The original crab is in `crab_body.js` and `crab_render_hd.js`. |
| Local asset inspection | FFmpeg/ffprobe 8.0.1 and Python Pillow 12.1.1 were observed. Preview, export and capture should use a scratch workspace. Claude's effective per-tool permissions remain `NO_DATA(claude_tool_scope_unverified)`. |
| Browser guide | Existing `web_node_brain.js` and public manifest `94c33954`. Verified exact byte length and SHA-256 for both wllama files and all five declared model chunks. Metadata declares the current Q4_K_M guide and Apache-2.0, with no separate tokenizer pin. Guide runtime and artifact bytes were not executed. |

ORC04 owns review of weights, tokenizer, architecture and release rights
for any future artefact. The existing browser kit provides the consent
and integrity path, so a model adapter should propose bounded typed
navigation without learning or granting new powers. Keep result states
explicit if consent, the pin or the run is unavailable.

Bot Crossing provides an MIT reference for separate agent adapters,
semantic mapping and renderer checks. Lanternwick documents destination
selection through map, building or nav. Its listing labels the licence
Limited. Both are interaction references here. No assets, code or
dependencies were imported. [Bot Crossing](https://github.com/Station-Sciences/bot-crossing)
· [Lanternwick listing](https://www.framer.com/marketplace/templates/lanternwick/)

## Handoff

ORC03/07 own the later host wiring. K/D/J verify navigation through
mouse, touch, keyboard and structured intent, revoked/stale state,
reduced motion and the original crab. Retain the R2 red browser gate
and its cache diagnosis. APP/Talk stays with Junie. The candidate contains
no mount under `public/` and no production asset change.
