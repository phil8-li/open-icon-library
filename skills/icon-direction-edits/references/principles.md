# Edits direction — measured principles

All findings come from public sources studied in December 2026: the App Store
listing "Edits: Video Editor App" (apps.apple.com, id6738967378; 8 iPhone +
10 iPad marketing screenshots), the Google Play listing (package
`com.instagram.basel`, same screenshot set), and the public web shell at
edits.instagram.com. Screenshots live in the reviewers' reference corpus, not in
this repo. No reference path data is recorded here — only measurements.

Labels: **observed** = seen directly; **derived** = computed from pixels or
files; **inferred** = designer judgement.

"u" means units on a 20-unit live box, i.e. the measured glyph scaled so its
long side spans our 24-grid live area (2..22). Raster measurements use an
anti-aliasing-integrated run width (sum of coverage across a stroke), accurate
to about ±0.2u.

## Sources and limits

| Finding | Evidence | Label |
| --- | --- | --- |
| Edits is mobile-only; the marketing web site (edits.com → edits.instagram.com) returned HTTP 500 on every page tried, so no web icon vectors were reachable | site fetch log, Dec 2026 | observed |
| The reachable web error shell (1 JS bundle, 12 CSS) contains no icon geometry; static analysis with REA found 45 bundled modules and 0 SVG/icon components | REA `analyze-javascript-application` evidence on the shell bundle | observed (bounded negative) |
| The only SVG in the shell is the Edits brand logo; it is a logo and is never drawn | shell asset | observed |
| All glyph measurements therefore come from raster App Store / Play screenshots | — | derived |

## Weight

| Finding | Evidence | Label |
| --- | --- | --- |
| Editor tool row (audio, text, voice, captions, overlay, split, volume, speed, adjust, delete, filter): stroke **2.6–2.9u** | Captions + Keyframes iPhone screenshots | derived |
| Core Instagram web outline icons: stroke 2.0 on a 22u bbox → **≈1.8u** | public instagram.com bundle measurements (241 icons, shared corpus) | derived |
| Edits glyphs are therefore ≈40–50% heavier than core Instagram outline glyphs | the two rows above | derived |
| Arrow glyphs with solid heads (download, share, undo/redo, sort): shaft **3.2–3.8u** — the heaviest lines in the app | Exports, Captions, Ideas, Insights screenshots | derived |
| Segmented-chip glyphs in Ideas (stickies, reels, collections): 2.6–2.9u | Ideas screenshot | derived |
| Social engagement row in Insights (heart, comment, send, bookmark) is drawn smaller (≈15–18 pt) at a similar ratio | Insights screenshot | derived |
| **Our choice:** 2.5u at 24 (≈2.6u per 20u live) — the heavy end that still leaves 1.5u gaps at 16 px. Reference ≈2.6–2.9u (observation) ≠ implementation 2.5u ≠ library baseline 2.0u | — | inferred |

## Live area and optical size

| Finding | Evidence | Label |
| --- | --- | --- |
| Editor tool glyphs fill ≈19.5 pt square boxes when their nominal box is ≈24 pt → ~81% live area | tool row bounding boxes | derived |
| Bottom tab glyphs are larger (≈25 pt in the same mock), solid, and spaced in 5 equal cells | Ideas + Insights screenshots | derived |
| Tall glyphs (split, share, download) run the full height (≈23–24 pt) while staying narrow; round glyphs (speed, adjust) stop at ≈19.5 pt | bounding boxes | derived |
| **Our choice:** long axis ≈19.5u ink (2.25..21.75), narrow/tall glyphs may reach 2..22 | — | inferred |

## Corners and terminals

| Finding | Evidence | Label |
| --- | --- | --- |
| Squircle containers (sticky note, grid tiles, folder): outer corner radius ≈ **4.5u per 20u** (≈22% of size) | corner diagonal inset measurement on tab glyphs | derived |
| **Our choice:** outer radius 0.25–0.30 × the shorter outer ink dimension (pixel quantisation ±0.4u spans 22–28% observed) | — | inferred |
| Outline sticky chip glyph: ≈5.8u per 20u (≈28%) | same method | derived |
| Small overlay cards: ≈3.25u per 20u | same method | derived |
| Grid tiles: outer corners large, inner corners small — reads as one squircle cut by gutters | tab glyph zoom | observed |
| All terminals round; no flat cuts observed | all zooms | observed |
| Polygon vertices (play, plane) visibly rounded, play triangle almost "soft" at tab size | tab + transport glyphs | observed |

## Fill logic and accents

| Finding | Evidence | Label |
| --- | --- | --- |
| Tab bar glyphs are solid in both selected and unselected states; selection = near-black vs grey tint | Ideas vs Insights tab bar | observed |
| Editor toolbar mixes solid and outline per object: music note, mic capsule, front overlay card, sound-FX burst, play, keyframe diamond, layout tiles and cutout person are solid; speaker, speed dial, ±, trash, filter rings, caption letters are outline | Captions, Keyframes, iPad carousel toolbar | observed |
| Arrowheads are solid rounded triangles on download, share, undo, redo, sort/layers; back navigation is an open heavy chevron | Exports, Captions, Ideas, Insights | observed |
| Badges (+ on keyframe, + on media) are separated from the host by a knockout gap of ≈1–1.5u | Captions transport, iPad toolbar | observed |
| Split uses a dotted cut line; dot ≈ stroke diameter | Keyframes toolbar | observed |
| Inner dash used as a content marker (folder with dash) | Ideas chips | observed |

## Metaphors (observed in app → our original treatment)

| Concept | App metaphor (observed) | Our treatment (drawn from scratch) |
| --- | --- | --- |
| split | container halves with dotted cut | two solid clip blocks + dotted cut line through the gap |
| trim | yellow trim frame around a clip | solid handles with knocked-out grip slits joined by rails |
| layers | solid arrow + stacked pills | monotonic cascade of three solid track pills |
| audio | beamed music note (solid) | audio-track waveform of five 2.5u pills (a note glyph would sit too close to the app's own audio icon) |
| effects | irregular eight-point solid starburst | regular, tilted six-point spiky burst + four-point satellite |
| export / share | tray with solid up arrow | squircle frame (with solid play mark) open at top-right, diagonal shaft, solid head |
| speed | open dial with needle on solid hub | (reserved; same solid-hub rule) |
| settings | ± adjust in a circle | slider tracks with solid knobs |
| play | soft rounded triangle, solid in transport | outline in default set, solid in `-filled` |

## How Edits differs from the other three families

| Trait | Edits | Instagram (primary) | Threads | ChatGPT |
| --- | --- | --- | --- | --- |
| Weight | 2.5u, heavy tool palette | 2.0u, the library default | lighter, airy | 2.0u-ish, neutral rounded |
| Fill logic | solid accents inside outline glyphs; nav solid in both states | outline ↔ filled toggle for active | outline-led | mostly outline |
| Arrowheads | solid rounded triangles | open chevrons | open | open |
| Corners | big squircle (≈25%) | moderate rounding | rounded/minimal | rounded |
| Vocabulary | timeline: cut, clip, trim, track, waveform, export | social feed: post, reel, story, DM | conversation | assistant / chat |
| Surface | dark-first editor (inferred from all editor screenshots) | light + dark | light + dark | light + dark |

Threads/ChatGPT columns are summary contrasts for sorting, labelled
**inferred**; their own direction skills hold their measurements.
