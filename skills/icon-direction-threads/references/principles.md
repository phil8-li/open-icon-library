# Threads direction — measured principles

All numbers are in 24-unit grid units (u) at a 24 px render. Labels:
**observed** = read from a shipped public artifact or screenshot;
**derived** = computed from observed geometry; **inferred** = reasoned from
names or partial evidence. Evidence lives outside the repo in
`ref-corpus/threads/` (ledger IDs F1–F33 in `ledger.md`); no reference path data
is reproduced here.

## Sources

- threads.com public logged-out pages (`/`, `/@zuck`, `/@mosseri`, `/search`):
  server HTML, 311 public JS bundles from `static.cdninstagram.com/rsrc.php`,
  rendered DOM via headless Chrome (inline SVGs with `<title>`/aria labels
  Home, Create, Search, Messages, Notifications, Profile, Insights, More, Like,
  Comment, Repost, Share).
- Haste modules `Threads<Concept><Variant>24Icon.react` (93 modules) rendered
  through `THIcon.react`; navigation wrappers `BarcelonaNavigationHouseIcon`,
  `BarcelonaSideNavigationSearchItem`.
- App Store listing (id6446901002) iPhone screenshots: tab bar, feed action
  row, liked state, header.
- REA `analyze-javascript-application` evidence `ev_b4152aaa…6310`
  (122 icon/nav modules; literal nodes confirm state swaps and colour tokens).
  REA's module graph did not recognise Meta's Haste `__d()` registry, so
  module boundaries come from our own splitter.

## 1. Grid, box and occupancy

| Finding | Value | Label | Evidence |
|---|---|---|---|
| viewBox | `0 0 24 24`, rendered at `1em`, `fill=currentColor` | observed | all 92 24-px Threads modules (F2) |
| Construction | strokes pre-expanded to filled outlines; we re-express them as 2u strokes | observed | F2 |
| Live area | ink 1→23 (22u, 92 %) for closed shapes: home, search, comment, repost, settings, image, insights, profile height | derived | bbox table (F6) |
| Wide shapes | heart 0.5→23.5 × 2→23; film projector 0.5→23.5 | derived | F6 |
| Narrow shapes | bookmark, document, location pin 18u wide × 22u tall; lock 17 × 22 | derived | F7 |
| Library contrast | our library inks 2→22; Threads sits 1u further out on every side | derived | `svg/home.svg` vs F6 |

**Rule:** centerline on 2/22 (closed circles and pentagons), 2.5/21.5
(squircle containers, to compensate their heavier corners), ink never past
0.8/23.2.

## 2. Stroke and weight

| Finding | Value | Label | Evidence |
|---|---|---|---|
| Regular stroke | 2.0u | derived | house contour offset, search ring, comment ring, profile head, plus bar (F3) |
| Heavy stroke | 2.5u for nav glyphs (house, plus, menu, heart) | derived | `*Heavy*24Icon` modules (F4) |
| Heavy switch | wrapper selects Outline / Filled / HeavyOutline / HeavyFilled from `{isHeavy, fill}` | observed | `BarcelonaNavigationHouseIcon` (F5) |
| Search active | 3u ring + 3u handle, outer radius held | derived | `ThreadsMagnifyingGlassFilled24Icon` (F12) |
| Dots | "more" dots diameter 4u = 2× stroke | derived | ellipsis (F22) |

## 3. Terminals, joins, corners

| Finding | Value | Label | Evidence |
|---|---|---|---|
| Terminals | semicircular round caps on every open end (r = ½ stroke) | derived | Create, Back, Repost, X, Insights bars (F8) |
| Joins | always rounded; arrowheads are two round-capped strokes meeting at a rounded corner | derived | Back, Repost, Chevron (F9) |
| House | base corners centerline r4 (outer 5 / inner 3); apex centerline ≈r3.5 | derived | F10 |
| Bookmark | top corners centerline r3; shallow bottom notch ≈3.75u deep; rounded feet | derived | F10, F25 |
| Rect containers | continuous (squircle) corners; straight edge starts ≈6.4u from the centerline corner on a 20u box (≈32 % of side) | derived | Image, Envelope, Insights, Settings, Lock (F10) |
| Play | solid rounded triangle, vertex radii ≈4.5u (outer) | derived | F26 |
| Comment tail | L-corner: ≈4.2u near-horizontal bottom edge + ≈4.2u near-vertical right edge meeting at a rounded tip at the bbox corner | derived | F15 |

Our recipe (original values, same principles, deliberate deviations marked
★): house base r4.6 ★ / eaves r2.4 / apex r3.4; bookmark narrower with top r4.2 ★,
feet r1.5, deep 6u notch ★; squircle extent k 6.2 on a 19u centerline box with
control fraction 0.24; bubble tail tip at (20.5, 21.7) from circle points at
38° and 76° ★ (downward-biased L instead of the measured diagonal); repost
mirrored (brackets upper-right / lower-left, r9.2, shorter arcs) with
asymmetric 5u × 3.5u brackets ★; inbox flap as a floating chevron ★; more dots r1.8 ★; solid bell clapper ★;
solid pencil nib ★; smaller profile head (r3.9) and narrower shoulders with a
flat plateau ★; image sun at
upper-right with a single descending horizon ★; settings rails horizontal ★.

## 4. Counters, gaps, optical size

| Finding | Value | Label | Evidence |
|---|---|---|---|
| Head–shoulder gap | ≈1.5u clear between head ring and shoulder arc | derived | Profile (F19) |
| Bell clapper | welded to rim as a closed half-disc (no gap) | observed | F24 |
| Plus vs X | plus 20u span, X 16u span (diagonals compensated) | derived | F7 |
| Check | 20 × 14u | derived | F7 |
| Chevrons | 10 × 18u | derived | F7 |
| Interior detail | ≤ 3 strokes; no door, face, seal, peaks | derived | board (F33) |

## 5. Fill vs outline (state logic)

| Finding | Label | Evidence |
|---|---|---|
| Outline ↔ Filled pairs exist for house, heart, bookmark, user, check-circle, x-circle, thumbs, musical notes | observed | module list (F1) |
| Filled = outer contour only (no counters; house has no door in either state) | observed | House Outline vs Filled (F11) |
| Search's "filled" = heavier ring, not a solid disc | observed | F12 |
| Transport (play, pause) only exists as solid | observed | F26 |
| Active nav = Filled/Heavier glyph **and** colour token `navigation-icon` → `primary-icon` | observed | REA literals in `BarcelonaSideNavigationSearchItem` (F12, F13) |
| Liked heart is solid, tinted red by the host (colour outside the glyph) | observed | App Store liked crop (F14) |
| Reposted = loop + check | inferred | F31 |

## 6. Metaphors per concept

| Concept | Threads metaphor | Label |
|---|---|---|
| home | doorless soft pentagon | observed (F11) |
| search | ring + short 45° handle, ring centre at (11,11) | observed |
| like / activity | wide plump heart (activity tab reuses it) | observed (F14) |
| reply / message | round bubble, lower-right L-tail ("Q") | observed (F15) |
| repost | circular arcs + L-bracket arrowheads (upper-left, lower-right) | observed (F16) |
| share / send / DM tab | horizontal plane pointing east, crease on y=12 | observed (F17) |
| inbox (web Messages) | envelope in a squircle | observed (F18) |
| profile | head ring + open shoulder arc | observed (F19) |
| create | bare plus (pill container is host UI) | observed (F20) |
| menu | two lines | observed (F21) |
| more | three solid dots r=2 | observed (F22) |
| settings | sliders in a squircle | observed (F23) |
| bell | flared dome, top knob, welded clapper | observed (F24) |
| quote | bubble + quotation marks (`ThreadsCommentQuoteOutline24Icon`) | inferred shape (F30) |
| camera | not in Threads' set — we derive: squircle body + hump + single lens | derived (F32) |

## 7. Badges

Solid dot r=4 centred at (21,5) on the glyph's top-right; the glyph is
knocked out by a concentric r=5 mask so a 1u clear ring separates badge and
ink. Badge colour comes from the host (`--barcelona-notification-badge-background`,
red). — observed (F29)

## 8. How Threads differs from the other three families

| Trait | Threads | Instagram (primary) | Edits | ChatGPT |
|---|---|---|---|---|
| Voice | calm, text-first conversation | media capture & social | bold editing tools | light, neutral assistant |
| Stroke @24 | 2.0 (2.5 heavy nav) | ≈2.0 | ≈2.6–2.8 | ≈1.1–1.5 |
| Occupancy | full-bleed 1→23 | ≈1→23 | ≈18–20u | ≈19–20u |
| Home | doorless; solid when active | door cut-out in both states | — | — |
| Send | horizontal plane, axis crease | plane tilted up-right | — | arrow-up |
| Comment | round, L-tail to bbox corner | round, small hooked notch | — | — |
| Repost | circular arcs + L-brackets | square loop, V heads | — | — |
| Settings | sliders in squircle | gear | — | — |
| Bookmark | rounded top r3 | square corners | — | — |
| Menu | 2 lines | 3 lines | — | — |
| Active | fill + colour (+ weight) | fill | — | — |

Instagram column checked against the sibling study sheet
(`ref-corpus/instagram/glyph-sheet.png`); Edits/ChatGPT stroke and occupancy
from their `measurements.json` (derived, coarse).
