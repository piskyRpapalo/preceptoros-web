# Node profile · `preceptoros.node-profile/1` · PROPOSED

Status: **PROPOSED** by Claude WEB, 2026-12-01 (GO4H addendum §3, Mesa #62 #7295307930). It is not signed and grants nothing. The APP side (Codex CLI) owns publishing and may change any field before acceptance.

## Purpose

Each real node has one page in Open World (`public/game/node_page.js`). That page shows two kinds of information:
- what the WEB can measure: name, LIVE seal, admitted since, admission card, parcel and main building;
- what the node's owner chooses to publish from the APP, described by this contract.

The visitor's temporary profile (`visitor_house_profile.js`) is a different thing and is never mixed with a node's profile.

## Shape (all fields optional except `v`)

```json
{
  "v": "preceptoros.node-profile/1",
  "name": "≤ 48 characters",
  "role": "≤ 80 characters, an optional professional line",
  "about": "≤ 480 characters",
  "wallet": "≤ 120 characters, the owner's address as plain text",
  "links": [{ "label": "≤ 40", "url": "https://github.com/…" }],
  "projects": ["≤ 120 characters each, ≤ 6"],
  "services": ["…"],
  "missions": ["…"],
  "workflows": ["…"],
  "collaborations": ["…"]
}
```

## Rules the WEB enforces when rendering (`node_page.js` `clean`, law `atlas/puros/node_page_cases.mjs`)

- **Plain text only.** Control characters and `<` `>` become spaces. The page sets `textContent`, never `innerHTML`, and runs no script from a profile.
- **Links:**
  - https only, with no user or password in the URL;
  - the host must be on this allow-list: `github.com`, `gitlab.com`, `codeberg.org`, `linkedin.com`, `www.linkedin.com`, `preceptoros.org`;
  - at most 8 links, each opened with `rel="noopener noreferrer nofollow"`;
  - other networks join the allow-list only by a reviewed change.
- **Wallet:** the owner's address is plain text, at most 120 characters, cleaned like every other field. The page
  shows it as text only: it never links it, looks it up, checks a balance or connects a wallet (added 2026-12-08 by
  the Sovereign's call: «un usuario puede poner su dirección; la web solo muestra el texto de su nodo»).
- **Version:** an unknown `v` is refused (`NO_DATA(node_profile_unknown_version)`), never guessed.
- **When no profile is published,** each part reads `NO_DATA(node_profile_not_published)`.

## Where it would come from (open, to agree with Codex CLI / ORC06 / ORC07)

The WEB proposes a `profile` member on the node's row in the existing `/api/world-state` (`colonia.nodes[i].profile`). It would be:
- written only by the node's owner through the APP's authenticated publish path;
- revocable by the owner;
- never accepted from a visitor;
- not part of the LIVE heartbeat.

The WEB sends nothing. Until that path exists and is verified end to end, this stays `NO_DATA`.

## Not covered here

- **Per-node public AI chat.** It needs its own authenticated route, consent, model, interruption and revocation (addendum §4). The page offers only the route a node already declares (`node_beacon.js` `TALKS`). Every other node shows `NO_DATA(no_public_ai_route_declared)`.
- **Avatars and images.** Not accepted in v1: there is no reviewed image host or size limit yet.
