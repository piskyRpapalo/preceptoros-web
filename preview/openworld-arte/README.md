# OpenWorld · art mockups R1 (preview, not served)

Private art mockups for the OpenWorld HUD panels. **Fictional data, no game rules, buttons not wired.** Not under `public/`, so the Worker does not serve them.

| File | Content |
|---|---|
| `openworld-fights-maqueta.html` | Fights panel over the underwater map, 360×740 and desktop, combat and result views |
| `openworld-cuatro-laminas.html` | Army, Interact, Crab and Places, one selector, same two frames |
| `openworld-fights-revision.html` | Route Army → Fights → back to Army (composition reference) |
| `openworld-fights-revision-03.html` | Same route with fixed "Army / Fights" header outside the scrolling controls |

Language: Spanish working copy for owner review; the public loader stays English-only, so any adoption into `public/` needs translation and its own review.

## Receipts (headless Chrome via Playwright, sandbox, 2026-12-05)

- revision-03 at 360×740 with every font size doubled from its own computed value (simulated 200 % text): last control "Huir · ejemplo" reached by Tab from "← Army", fully inside the scrolling body (88 px tall); frame scrollTop 0, body scrollTop 215; header "Army / Fights" one line, 26 px; crab at y 211–256, above the panel.
- revision (01) still mode: two frame captures 1.5 s apart, pixel difference none; crab 58.8 × 45.4 px with 445 crab-blue pixels.
- Known defect in `openworld-fights-maqueta.html`: CSS animation on the crab overrides its SVG `transform`, so the crab renders at the frame's top-left. Fixed in both revisions; original kept unchanged on purpose.

NO_DATA: real screen reader (not run), physical phone (not run), real browser zoom (not run; text scaling was simulated).
