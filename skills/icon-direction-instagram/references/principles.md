# Instagram direction — measured principles

Evidence lives outside the repo in `ref-corpus/instagram/` (never committed): `ledger.md` (claim ·
evidence · label), `svgs/` (study-only extractions of public `IGDS…Icon.react` modules from
`static.cdninstagram.com` bundles referenced by `https://www.instagram.com/`), `measure.json`
(derived ink metrics), `screens/` (public App Store id389801252 / Play `com.instagram.android`
screenshots), `reference-board.png`. Labels: **observed** (read from an artifact), **derived**
(computed from artifacts), **inferred** (judgement). No reference path data is reproduced here.

## 1. System facts

| Finding | Value | Evidence | Label |
|---|---|---|---|
| Icon system | React components `IGDS<Name><Pano\|Prism><Outline\|Filled>[24]Icon`, all rendered through one base (`IGDSSVGIconBase`) | bundle module registry (`__d("IGDS…Icon.react")`), 279 modules | observed |
| Base defaults | `size` 24 px, `fill="currentColor"`, `aria-label` from `alt` + `<title>`, colour token `ig-primary-text`; optional drop-shadow token for on-media icons | `IGDSSVGIconBase.react` | observed |
| Grid | `viewBox 0 0 24 24` for 217/241 extracted glyphs | `svgs/index.json` | derived |
| Generations | **Pano** (134 modules, most of the app) and **Prism** (30, 2024–25 refresh of nav: Home, Reels, Direct, User, UserCircle, Calendar…). Prism keeps Pano metrics and softens vertices | module names | observed / inferred |
| Sizes | same 24u drawings shown at 24 px (nav, actions) and scaled for 16–20 px contexts | base `size` prop; screenshots | observed |
| Method | REA `analyze-javascript-application` on the 69 icon-bearing bundles (0 parse failures, partial coverage); REA does not model the Haste `__d()` registry, so glyph geometry was read by inert-text parsing of each icon module's factory (never executed) | `rea-evidence.json`, ledger R1–R3 | observed |

## 2. Stroke, caps, joins

| Finding | Value | Evidence | Label |
|---|---|---|---|
| Stroke at 24 | **2u** — 105 stroked elements use `stroke-width 2`; outline-as-fill glyphs median band 1.98u (p10 1.85, p90 2.12, n 106) | `svgs/`, `measure.json` (2·area ÷ contour length) | observed / derived |
| Active weight for line glyphs | **3u** — all 10 uses of `stroke-width 3` are `…Filled` variants of line-only glyphs (Add, Check, Chevron L/R, Search, X, ShoppingBag) | grep `stroke-width="3"` | observed |
| Hairlines | 1.5u appears only in a few secondary/legacy glyphs (Copy, Globe, ScanQr) | grep | observed |
| Caps | round (105×); no butt/square on visible terminals | grep | observed |
| Joins | round (116×); 0 miter/bevel joins. "Sharp" corners = sharp centerline + round join → 1u outer radius | grep | observed |

## 3. Occupancy and optical size

| Finding | Value | Evidence | Label |
|---|---|---|---|
| Live area | full-size glyph ink spans **1..23** (centerline 2..22): Home, Reels, Comment, NewPost, Photo, Settings all 1..23 | `measure.json` | derived |
| Typical max extent | median 22u (p10 20u, p90 24u) | `measure.json` | derived |
| Heart | widest glyph: ink 0.5..23.5 × 2..22 — horizontal overshoot ~1u each side | `measure.json` | derived |
| Circles | compass/user-circle r ≈ 10.5 (ink 0.5..23.5) — circles overshoot squares by ~0.5u | `measure.json` | derived |
| Open/line glyphs | plus 3..21 centerline (ink 2..22), X 3..21, menu bars 3..21; they stay a hair smaller than containers so weight matches | Add/X/Menu modules | observed |
| Tall pictograms | narrower, full-height: Location ink 3.35..20.75 × 1..23; Lock 3.65..20.35 × 1..23; Save 3..21 × 2..22 | `measure.json` | derived |
| Coverage (outline) | 0.20–0.37 of the 24² box; filled actives 0.45–0.72 | `measure.json` | derived |

**Our optical table (derived for this library):** containers/circles centerline 2..22 (circle r 9.5
→ ink 1.5..22.5); heart ink 1..23 wide; tall pictograms ink width 17–18u, height 20–21u; open
operators ink 3..21; three-dot "more" pitch 6.5u.

## 4. Corner radii by container type

| Container | Measurement | Evidence | Label |
|---|---|---|---|
| Creation/media (NewPost, Reels Prism) | **continuous "squircle" corner**: straight run begins ~6.5u from the corner on a 20u box; curvature eases in (no visible arc start) | NewPost / ReelsPrism outlines | observed |
| Objects (Photo, VideoChat, Lock body) | circular arcs: Photo r ≈ 3.56, VideoChat rx 3, Lock r ≈ 2.04 (on a smaller body) | modules | observed |
| Home | house corners r 3 at the base, softened eaves and apex; door = arch of r 3 centerline | HomePrism | observed |
| Structural (Save ribbon, PhotoGrid frame, X, menu) | sharp centerline, round join | modules | observed |
| Bubbles | Comment = near-circle; SMS = rounded rect r ≈ 4.5 | Comment / Sms modules | observed |

## 5. Terminals, counters, gaps

| Finding | Value | Evidence | Label |
|---|---|---|---|
| Corner-running diagonals | Search handle ends at (22,22); Comment tail tip (22,22); Edit pencil from (2,22) | modules | observed |
| Lens offset | Search circle r 8.5 centred (10.5,10.5) so the handle reaches the corner | SearchPano | observed |
| Small details | solid dots ≈1.5× stroke: More r 1.5 at 6u pitch; Photo sun r ≈ 1.56; Location r ≈ 1.6; SMS dots r 1.335 | modules | observed |
| Head/body gap | User: ~2u ink gap between head and shoulders | UserPrism | observed |
| Interior inset | plus inside NewPost spans 6.5..17.5 on a 2..22 container (~4.5u clear) | NewPost | observed |
| Arrowheads | chevron legs 4–5u at 90°; circular arrows put an axis-aligned L bracket on the arc terminal | Download, ArrowCcw, Reshare | observed |
| Knockout gaps (actives) | ≈2u (door, play, plus, needle, fold) | Filled modules / glyph-sheet | observed |

## 6. State logic (detail in states.md)

| Finding | Evidence | Label |
|---|---|---|
| Enclosed glyph active = same silhouette solid, interior detail knocked out (Home door, Reels play, Compass needle, Info i, CircleCheck check, NewPost plus, Direct fold → gap, Location dot) | glyph-sheet.png pairs | observed |
| Line-only glyph active = 3u stroke, same geometry (Search, Add, X, Check, Chevrons) | §2 | observed |
| Secondary parts may stay stroked in actives (Lock shackle) or separate (VideoChat lens) | LockFilled, VideoChatFilled | observed |
| Notification badge = separate HTML dot, 8 px for a 24 px icon (≈8u), pill 18 px min with count; colour token `--ig-badge` (red) — not part of the SVG | `IGDSBadge.react` + CSS `.xdk7pt{height:8px}`, `.x1xc55vz{width:8px}`, `.xmix8c7{height:18px}` | observed |

## 7. Metaphors per concept (observed in app/web)

| Concept | Instagram metaphor | Evidence |
|---|---|---|
| home | house with arched open door | tab bar (play_7), HomePrism |
| search | lens up-left + handle to corner; active = 3u | tab bar, SearchPano |
| reels | squircle + rounded play (Prism); older Pano = clapper squircle | tab bar, ReelsPrism |
| DM / messages / send | **paper plane** (Messages module renders the Direct plane) | MessagesOutline → DirectPrism |
| comment | near-circular bubble, tail into bottom-right corner | feed row |
| share / repost | two right-angle arrows forming a loop | feed row, Reshare |
| save | sharp ribbon with V notch, far right of the feed row | feed row, SavePano |
| activity | heart (nav); bell = Alert for settings/notification controls | iPad rail, AlertPano |
| profile | user-in-circle in tab bar; bare user elsewhere | tab bar, UserCircle/UserPrism |
| create | squircle + plus (NewPost) or bare plus in rails | iPad rail, NewPost, Add |
| explore | compass (circle + rotated needle) | CompassPano |
| settings / more | gear = circle with small teeth; "More" menu = 3 bars | SettingsPano, MenuPano |
| grid | 3×3 square grid, sharp frame | PhotoGridPano |
| location / lock / trash / download / link | pin + solid dot; padlock r 2 body; tapered can with lid line; arrow + chevron + baseline; two broken capsule halves + bridge | modules |

## 8. How Instagram differs from the other three families

Cross-checked against the landed sibling skills (`icon-direction-threads`,
`icon-direction-edits`, `icon-direction-chatgpt`) and `direction-router.md`:

- **vs. Threads (`icon-direction-threads`):** Both use 2.0u round strokes and
  wide 1..23 ink occupancy, so silhouette metaphors separate them: Instagram
  uses an arched-door house, diagonal split-nose paper plane, bottom-right
  comment tail, and broad solid-knockout actives; Threads uses a doorless house,
  sideways paper plane, open-shoulder profile, and curved repost loops.
- **vs. Edits (`icon-direction-edits`):** Edits pushes weight up to **2.5u**
  exclusively, switches arrowheads and small accents to **solid rounded fills**,
  adds 1.5u knockout gaps and timeline metaphors (trim, split, cascading
  tracks), and shows nav selection via tint on permanently solid icons rather
  than Instagram's outline ↔ solid fill toggle.
- **vs. ChatGPT (`icon-direction-chatgpt`):** ChatGPT drops stroke weight to
  **1.6u** inside a more compact 18–19.6u footprint, keeps small accents hollow
  (hollow image sun), uses a lower-left speech tail and five-bar voice waveform,
  and puts primary actions (send, voice) inside solid Ø19.6u accent discs.

What this direction must keep so a reviewer can sort it among four unlabeled
sheets is the **combination**: 2u round strokes + 1..23 occupancy + squircle
media containers + solid-knockout actives (3u for line glyphs) + plane-for-DM +
corner-running diagonals + one detail per glyph. Any one of these alone is
generic; together they are the Instagram voice.
