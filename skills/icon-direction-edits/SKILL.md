---
name: icon-direction-edits
description: Draw, review, and refine glyphs in the "Edits" direction of @phil8-li/open-icon-library — the creator-tool / video-editor voice of the Instagram family (timeline, split, trim, layers, audio, effects, export). Use when a glyph must read as a heavy, tool-palette editing control on a 24-unit grid at 16–32 px, when drawing site/directions/edits specimens, or when checking that a glyph is Edits-like rather than core-Instagram, Threads, or ChatGPT-like. Secondary direction; never the library default.
license: MIT
---

# Icon direction — Edits (creator tool)

## Character in one paragraph

Edits is Instagram's video editor, and its glyphs behave like the buttons of a
tool palette rather than feed chrome. They are **heavy**, **squircle-soft**,
and **solid where the object is solid**: knobs, hubs, dots, clips, transport
play and arrowheads are filled even inside an outline set. Arrowheads are
**solid rounded triangles**, never open chevrons; separate parts are held apart
by a clean **1.5-unit knockout gap**. The vocabulary comes from the timeline:
dotted cut lines, clip blocks, trim handles, cascading tracks, waveforms. In
the app, navigation glyphs stay solid in both states and selection is shown by
**tint, not by swapping outline for fill**. Our direction keeps that
personality on our own 24-unit, `currentColor` grid.

### Three stroke numbers — don't mix them up

| Number | What it is | Use |
| --- | --- | --- |
| ≈2.6–2.9u per 20u live box | **Reference observation** (raster-measured Edits tool glyphs) | evidence only |
| **2.5u at 24** | **Implementation** — every Edits specimen | the only stroke you draw |
| 2.0u at 24 | **Library baseline** (core set / Instagram direction) | contrast; never in an Edits glyph |

## When to use

- Drawing or reviewing anything in `site/directions/edits/`.
- A product surface that is an editor/creator tool (timeline, media
  manipulation, export) and should feel like a palette of chunky controls.
- Checking family distinctness: a reviewer should sort an Edits sheet from the
  Instagram (2.0u outline, outline↔fill toggles, open chevrons), Threads and
  ChatGPT sheets without labels.

Do **not** use it for the library's default voice (`icon-direction-instagram`)
or for brand marks (Edits logo, Instagram camera logo, Meta) — those stay
excluded (`excluded.json`).

## Non-negotiables

1. `viewBox="0 0 24 24"`, root `fill="none" stroke="currentColor"
   stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"`; solid
   parts use `fill="currentColor"` (with `stroke="none"` when the geometry is
   already the exact ink shape). No other colours, gradients, masks, filters.
2. Stroke is **2.5u** on every stroked part. Never mix 2.0 and 2.5.
3. Ink stays inside 2..22: stroke centerlines sit in 3.25..20.75.
4. **Independent parts** (things a reader perceives as separate objects: a
   bell clapper, a sun, a dot, a clip, a satellite sparkle) keep ≥1.5u of
   empty space between them (≈1 px at 16 px). **Structural unions** (shaft +
   arrowhead, ridge + frame wall, rails + handles) fuse deliberately and count
   as one part. Every glyph has a declared part count (see the gate script);
   counters/holes are ≥2u across or the part becomes solid instead.
5. Solid-object rule: knobs, hubs, dots, clips, sun, arrowheads and
   **transport** play are filled. Frames, containers, bodies and lines are
   outline. `play` (outline) is the content/category form (e.g. a "Reels"
   chip); `play-filled` is the transport/navigation form.
6. Arrows: see the compound-arrow rule below. Back/forward navigation chevrons
   are the one open-stroke exception.
7. Container radius: **outer ink radius = 0.25–0.30 × the shorter outer ink
   dimension** of that container (image frame 20u → 5.5u; message bubble 16u
   → 4.75u; camera body 16.75u → 5.0u; home 19u → 4.75u). Small solid blocks
   use 0.3–0.5 × their short side (clip 7u → 2.25u; 4u track pill → 2u).
8. Original geometry only. Record measurements, never reference paths; never
   trace screenshots.
9. Brand safety, stated positively: **camera** always has a raised top housing
   (hump) centred on the body and a lens centred low in the body; never a
   plain rounded square with a centred ring and a small dot in the top-right
   corner (that composition is the Instagram logo).

## Construction recipe

1. Name the object; decide which parts are **solid objects** and which are
   **frames/lines** (rule 5); declare the part count.
2. Start from the keyline envelope for its silhouette (ink extents):

   | Silhouette | Ink envelope | Examples |
   | --- | --- | --- |
   | rounded square | 20 × 20 (2..22), outer r 5.5 | image |
   | trim frame | 19.5 × 17.5, outer r 4.75 | trim |
   | export frame | 19 × 19, outer r 5.0 | export |
   | landscape container | 19.5 × 16–17.5 | camera, message bubble |
   | portrait | 15.5 × 18.5 | bookmark |
   | circle-led | lens ink Ø 16 + handle to 21.5 | search |
   | transport triangle | ≈15.5–16 wide × 17.5 tall, optical centre right of box centre | play, play-filled |
   | cross / plus | plus arms 16.5 (ink 2.5..21.5); close diagonals 13u (ink 4.25..19.75) | plus, close |
   | heart / organic | 19.5 × 18 | heart |
   | stack / cascade | 19 × 17 | layers |

3. Round containers per rule 7; round polygon vertices (play, plane, mountain)
   with 0.8–2.5u radii so nothing reads sharp at 32 px.
4. Separate independent parts with ≥1.5u gaps; for filled variants use
   evenodd knockouts (grow a hole by 1.25u when the host is stroked, because
   the stroke halo shrinks it back).
5. **Compound-arrow rule**: solid head, nominal 6u long × 7.5u wide (half-
   width 3.75), vertex radius 1u, fill only; shaft 2.5u with round tail cap,
   **penetrating 1–1.25u** into the head past its base so the union never
   shows a notch. Diagonals run at 45°.
6. Editor-specific glyphs carry **at least two** Edits traits beyond the
   2.5u stroke (solid accent, solid arrowhead, squircle container, knockout
   gap/slit, timeline vocabulary). Timeline vocabulary: dotted cut line =
   explicit zero-length round-cap dots every 4.375u; clips = solid 4–7u
   rounded blocks; tracks = solid 4u pills in a monotonic cascade (never
   left- or ragged-aligned — that reads as text alignment); audio timeline
   waveform = five vertical 2.5u round-ended bars centred at y=12 with
   approximate ink heights 6, 12, 19, 14, 7.5u (reserve linked musical notes
   for a future music-selection concept).
7. Weight-check against the glyph's comparison group (gate script) and at
   native 16 px, both polarities.

Per-category recipes: [references/anatomy.md](references/anatomy.md).
Measured evidence: [references/principles.md](references/principles.md).

## States

- Default glyph = outline set with solid accents (rule 5).
- `-filled` = the selected/nav mass: same outer silhouette filled, interior
  details knocked out with evenodd holes. Provided for home, heart, message,
  bell, user, bookmark, camera, image, play.
- Edits keeps nav glyphs solid and shows selection by tint: in a tab bar use
  `-filled` for every tab and change colour token only. Transport controls
  always use `play-filled`; category chips use `play`.
- **Paired-state tolerances** (outline vs `-filled`): outer ink bounds within
  0.25u on every edge; knockout centres within 0.25u of the outline detail's
  centre (lens, sun, dash concentric); every knockout/negative space ≥2u
  wide; ≥1.5u of solid around each knockout.
- Badges and dots sit outside the host silhouette with a 1.5u gap.

Details: [references/states.md](references/states.md).

## States & accessibility

- **Hit target**: glyph stays on the 24 grid; the host box is ≥48 × 48 dp
  (Android), ≥44 × 44 pt (iOS), ≥24 × 24 CSS px (web). Pad; never scale.
- **RTL**: never mirror transport and timeline glyphs (play, split, trim,
  layers, audio, effects). Mirror only reading-order arrows (back/forward
  chevrons, undo/redo). `send` and `export` keep their up-right "out" direction.
- **Disabled**: same glyph at 38–40% opacity; never thin, dash or redraw.
- **Tokens**: `currentColor` only; hosts map it to icon-primary,
  icon-secondary, icon-selected, icon-on-media, icon-disabled.
- **Labels**: every icon-only control has an accessible name.

## Do / Don't

| Do | Don't |
| --- | --- |
| 2.5u strokes, round caps/joins | 2.0u Instagram-weight lines or 1.5u hairlines |
| Solid knobs, hubs, dots, arrowheads, clips, transport play | Open-chevron arrowheads (except back/forward nav) |
| ≥1.5u gaps between independent parts; fuse structural unions | Accidental near-contacts at 16 px |
| Containers at 0.25–0.30 × short side | Sharp, 1u-radius, or pill-round containers |
| Timeline metaphors (dotted cut, clips, trim handles, cascading tracks, waveform) | Scissors / film-reel clip art; left-aligned bar stacks (read as text alignment); pyramids of bars (read as storage) |
| Effects as a tilted six-point burst with spiky inner ratio (≈0.47) + satellite | Generic four-point "AI sparkle"; regular upright hexagrams |
| Inner dash as content marker (home, message) | Multiple text lines or detail < 2u |
| Nested marks clear: inner play ≈4.25 × 4.75u ink, ≥2u from walls | Nested marks shrunk to dots, or filling their container |
| Dots of "more" at r ≥2.1 | Hairline-small dots that vanish in a toolbar |

## Review protocol (render → measure → visual review → fix)

1. Render with identical flags every iteration:
   `node scripts/render-sheet.mjs --out <ref-corpus>/reviews/dir-edits/specimen-vN.png --grid --dpr 2 --cols 2 --title "Edits … vN" site/directions/edits`
   plus a native check: `--sizes 16 --dpr 1` (both polarities are on every
   sheet).
2. Run the measured gates — this is also the **local fallback reviewer** when
   no external reviewer is available:
   `node skills/icon-direction-edits/scripts/gates.mjs` (needs only node +
   google-chrome). It renders each glyph at 10 px/u and fails on: part count ≠
   declared count (so gap checks can't pass merged geometry), gap <1.5u
   between independent parts, ink outside 2..22, **bloom stress** (ink dilated
   0.25u per edge must keep every part separate and every counter open),
   paired-state bounds >0.25u apart, and coverage >±30% from the comparison-
   group median (linear, silhouette, framed, line-tool, solid-tool, dots,
   filled-mass, filled-figure).
3. Send the sheet (and, if useful, the public reference board) to an
   independent vision-capable visual reviewer; ask for a ranked per-glyph critique
   (issue → fix in grid units) plus a family-distinctness verdict. Without an
   external visual reviewer: run the
   gates, then walk [references/checklist.md](references/checklist.md) on the
   16 px rows yourself, squinting at each comparison group side by side.
4. Verify every claim against the SVG before editing. Reviewers misquote sizes
   ("4.0u knob" for 5.8u, "1.0u gaps" where the SVG has 1.5u) and can propose
   fixes that undo an earlier accepted fix (e.g. re-staggering layers into a
   text-alignment glyph). Recompute numbers from path data, settle weight/gap
   disputes with the gates, keep a ledger of accepted/rejected claims.
5. Apply fixes, re-render as vN+1, re-run gates, ask the reviewer to confirm; then
   checklist and `npm test`.
6. Keep before/after sheets in `ref-corpus/reviews/dir-edits/` (never in the
   repo).
