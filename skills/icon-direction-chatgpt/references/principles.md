# Principles — measured findings

Every number below was measured by us from public artifacts and is stated in
**units of a 24-unit grid** unless noted. Labels: **observed** (read directly
from the artifact), **derived** (computed by our measurement code from
observed data), **inferred** (our interpretation). No reference path data is
reproduced here.

Evidence sources (kept outside the repo in `ref-corpus/chatgpt/`, never
committed; fetched 2026-12-20, logged out):

- **E-sprite** — the icon sprite named by `data-icon-sprite-url` on the
  logged-out https://chatgpt.com/ page
  (`/cdn/assets/startup-v2/optimized/assets/icons-08d8116e6167406e.svg`,
  1,203 symbols). File: `ref-corpus/chatgpt/web/icons-sprite.svg`.
- **E-bundles** — the 39 public startup JS/CSS bundles of the same page; REA
  `analyze-javascript-application` evidence (`rea-evidence.json`, 1,933 graph
  nodes) plus our string scan of the icon registry modules
  (`602065.*.js`, `418851.*.js`, `405789.*.js`).
- **E-store** — App Store iPhone screenshots of the ChatGPT app
  (apps.apple.com/us/app/chatgpt/id6448311069), crops in
  `ref-corpus/chatgpt/renders/store-crops.png`.
- **E-measure** — our raster harness (Chrome canvas at 10 and 40 px/unit,
  scanline run lengths): `measurements.json`, `scan.json`.
- Full claim ledger: `ref-corpus/chatgpt/ledger.md` (F1–F24).

## 1. System shape

| Finding | Value | Label |
|---|---|---|
| Icons are a single library of SF-Symbols-like compound names (`square-and-pencil`, `square-on-square`, `arrow-up-open-base`, `ellipsis-horizontal`) | ~692 base names, 1,203 symbols | observed (E-sprite) |
| Size masters | 12, 16, 20, 24, 28, 32 — each size is a separate drawing, not a scale | observed |
| Weights | `light` (default; 408 light-16, 365 light-20), `regular` (≈ 100), `bold` (rare: checkmarks, chevrons, pins) | observed |
| Construction | filled outline geometry (expanded strokes, even-odd rings); no `stroke` attributes in the sprite | observed |
| Registry metadata | per icon: canvas, optical-centre offsets (`authored` / `primary` / `composite`), `optical.shape` = circular / non-circular, `optical.bounds`, `paint.kind` = monochrome / multicolor | observed (E-bundles) |
| CSS size tokens | 10, 12, 14, **16** (most used), 18, 20, 24, 28 px | observed (E-bundles CSS) |

## 2. Stroke

| Master | Light | Regular | Label |
|---|---|---|---|
| 16 | 1.05 (6.6 % of canvas → 1.58 at 24) | 1.5 (9.4 % → 2.25) | derived (E-measure scanlines) |
| 20 | 1.33–1.35 (6.7 % → 1.6) | 1.75 (8.75 % → 2.1) | derived |
| 24 | 1.5 (6.25 %) | 2.0 (8.3 %) | derived |

- Inline icon components in the bundles author on a 24 viewBox with
  `stroke-width="1.596"` for a 20 px canvas (and 1.05 / 1.33 on 16 / 20
  viewBoxes). **This direction's 1.6u stroke is therefore ChatGPT-native on a
  24 grid** and lands on ChatGPT's shipped pixel weights: 1.07 px at 16 px,
  1.33 px at 20 px, 1.6 px at 24 px. *(observed, E-bundles)*
- **Optical size compensation**: the stroke-to-canvas ratio rises as the
  master shrinks (light 6.25 % → 6.6 %; regular 8.3 % → 9.4 %). If a
  16-px-only export ever needs it, thicken toward 1.7u rather than shrinking
  geometry. *(derived)*
- **Mobile chrome uses regular.** In the App Store screenshots the assistant
  action row's stroke ÷ ink extent is 0.104 (light would be 0.081), i.e. the
  regular weight. *(derived, E-store)* This skill is nonetheless locked to
  1.6u for distinctness and fidelity to the dominant light set. A 2.0u
  "mobile-regular" set would be a separate profile with its own re-validated
  keylines and gaps (see states.md §7).

## 3. Live area, footprint, optical sizing

| Finding | Value | Label |
|---|---|---|
| Median max ink extent, light glyphs, every master | 19.5–19.7u (ink ≈ 2.2…21.8) | derived (E-measure, n ≈ 900) |
| Registry optical bounds | e.g. inset 1.4746 / width 13.05 on a 16 canvas = **2.21u inset, 19.6u live** at 24 | observed (E-bundles) |
| Plus (lg) ink | 17.5u | derived |
| Close / X (lg) ink | 14.2–14.5u (≈ 18 % smaller than plus) | derived |
| Magnifier (md) ink | ≈ 16u, lens ≈ 13.6u outer diameter | derived |
| Heart ink | ≈ 20.6 × 18.6u — the widest hero glyph | derived |
| Chat bubble ink | ≈ 19.6 × 18.6u (wider than tall) | derived |
| Optical centring | 254 of 607 sprite entries carry an optical offset > 0.05u; e.g. chevron-left ≈ +1.3u x; badge glyphs ≈ −0.6 / −0.8u toward the main body | observed (E-bundles) |
| Ink coverage | median 0.19 of the canvas for light glyphs (0.25–0.29 regular) | derived |

## 4. Corners, terminals, joins

| Finding | Value | Label |
|---|---|---|
| Terminals | full semicircle caps on every open end | observed (E-sprite) |
| Joins | rounded outer corners; no mitres | observed |
| Large containers (≥ 16u) outer radius | 4.0–4.4u (sidebar 4.4, square-and-pencil 4.0, bookmark top 4.2) | derived |
| Medium containers (12–15u) outer radius | 3.6–3.7u (photo, copy squares, camera body) | derived |
| Ratio | outer r ≈ 20–27 % of the container side; inner r = outer − stroke | derived |
| Polygon vertices (house, play, bell flare) | always filleted; never a sharp vertex | observed |

## 5. Counters and gaps

| Finding | Value | Label |
|---|---|---|
| Person head ↔ shoulders | ≈ 1.5u clear | derived |
| Lens ring inner diameter (camera) | ≈ 5.5u clear | derived |
| Sun disc (photo) | outer Ø ≈ 6.2u, ring with a small counter | derived |
| Dots (ellipsis) | Ø 3.6u (2.25 × light stroke), pitch 7.0u | derived |
| Secondary parts | either touch on purpose (magnifier handle, clapper on base line) or sit ≥ 1u apart (fill partners) | observed |

## 6. Fill vs outline

- Fill partners exist only for **state-bearing** concepts: home, heart, bell,
  bookmark, person, chat bubble, play, pencil, star, thumbs, pin, tag,
  cursor, stop, sparkle. None for gear, magnifier, camera, photo, plus, close,
  ellipsis. *(observed, E-sprite names)*
- The fill partner is the same skeleton as a solid silhouette with interior
  details knocked out (home door notch, separated bell clapper, solid head +
  solid torso). *(observed, E-sprite renders)*
- Primary composer actions are solid discs: send (up-arrow knocked out),
  voice mode (five vertical bars knocked out, accent colour), stop/close in
  voice mode (black disc, white ×). *(observed, E-store)*
- Badges are solid dots at top-right with the host outline cut back around
  them. *(observed, E-sprite `bell-badge`)*

## 7. Metaphors (observed in E-store / E-sprite; drawn our own way)

| Concept | Family metaphor |
|---|---|
| new chat | square-and-pencil: rounded square open at the top-right corner, pencil entering diagonally |
| sidebar (mobile) | two left-aligned lines, lower ≈ 60 % length |
| sidebar (web) | rounded rect with a narrow left panel divider |
| more | three solid horizontal dots |
| attach / tools | plus (mobile composer); paperclip on web |
| dictation | capsule microphone with U-yoke and stem, no foot |
| voice mode | five vertical rounded bars (waveform) — solid disc when it is the primary action |
| copy | square-on-square, back square's hidden edges removed |
| regenerate | two clockwise arcs with open 90° heads |
| share | up-arrow rising out of an open tray |
| read aloud | speaker with two sound arcs |
| send | up-arrow on a solid disc |
| model picker | label + small chevron-down (inferred from sprite names; logged-in UI not accessed) |
| home | soft house with an arched doorway notched into the base |
| search | lens + short attached handle, no gap |
| message | near-circular bubble with a small lower-left foot |
| user | head circle + open shoulder arc (no base line) |
| bell | flared dome, D-shaped clapper under the base |
| settings | soft six-lobed cog with a round hub |
| image | rounded rect, sun disc top-right, one hill |

## 8. How it differs from the other families *(inferred)*

| Axis | ChatGPT | vs Instagram / Threads / Edits |
|---|---|---|
| Weight | 1.6u light (mobile chrome: 2.0u regular) | Instagram ≈ 2u and fuller; Threads ≈ 2u with larger open forms; Edits heavier, compact |
| Footprint | 19.6u live, calm 2.2u margin | Instagram/Threads ink to ≈ 22u |
| Corners | soft, 20–27 % of side | Instagram squircles; Edits tighter tool corners |
| Emphasis | solid silhouettes for state, **accent disc** for the primary action | Instagram: outline ↔ fill for every nav tab; no disc primaries |
| Metaphor voice | literal compound SF-Symbols style (square-and-pencil, square-on-square, arrow-out-of-tray) | Instagram: paper plane, camera-centred social metaphors |
| Signatures we keep | encircled/disc send, lower-left speech foot, upper-right hollow sun in image, small thin action glyphs, two-line asymmetric sidebar | — |
