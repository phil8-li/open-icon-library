---
name: icon-direction-threads
description: Design or review icons in the Threads-inspired direction of @phil8-li/open-icon-library — a calm, text-first conversation voice with full-bleed 2u outlines, soft doorless shapes, continuous-corner containers, L-corner tails and brackets, and fill+weight active states. Use when drawing or refining glyphs for conversation/feed UI (reply, repost, quote, share, activity, compose), when a surface needs the secondary "Threads" voice next to the Instagram default, or when checking that a glyph has not drifted into Instagram or generic Lucide.
license: MIT
---

# Icon direction — Threads (secondary)

## Character in one paragraph

Threads is a **text-first conversation product**, so its icons are quiet,
large, and few-featured: every glyph fills the box almost edge to edge (ink
1→23 on 24), draws with a single 2u line that always ends in a round cap, and
names its concept with the fewest strokes possible — a house with **no door**,
a profile with an **open** shoulder arc, an image with **one** soft horizon.
Shapes are soft-geometric: circles and generously rounded polygons, and
rectangles are **continuous-corner squircles**, never plain rounded rects.
Its signature is the **L-corner**: the reply bubble's tail is a right-angled
corner reaching the bounding-box corner (a "Q"), and the repost loop's
arrowheads are L-brackets, not chevrons. Sharing is a **horizontal** paper
plane pointing east with a crease on its axis. Active state is a
**three-way change** — the glyph turns solid (or heavier), its colour goes
from grey to ink, and in navigation it may step to a 2.5u heavy weight.
Compared with Instagram it is calmer (fewer interior details), rounder, and
its metaphors are about conversation flow (reply, repost, quote) rather than
media capture.

## When to use

- Conversation, feed and social-action surfaces: reply, repost, quote, share,
  like, activity, compose, inbox, insights.
- A product area that should read as "calm, editorial, text-first" next to the
  Instagram default voice.
- Reviewing a glyph to keep it distinct from Instagram (`icon-direction-instagram`)
  and from the generic library voice (`open-icon-design`).

Do not use for brand marks: the Threads "@" logo, Instagram, Meta and any
service identity stay excluded (`excluded.json`).

## Non-negotiables

1. `viewBox="0 0 24 24"`, `currentColor` only, `fill="none" stroke-width="2"
   stroke-linecap="round" stroke-linejoin="round"` on the root; solids use
   `fill="currentColor"` on the element.
2. **Full-bleed occupancy**: closed primary shapes put their *centerline* on
   the 2/22 (±0.5) keylines so ink reaches 1–1.5 / 22.5–23. Heart may reach
   0.8→23.2 horizontally. Open/diagonal glyphs are compensated smaller (plus
   ink 2→22, close 4.5→19.5).
3. **2.0u regular stroke**. 2.5u "heavy" is allowed only for a navigation set
   rendered as a whole in heavy; 3u only for the active-search ring.
4. **Round terminals and joins everywhere**; no mitres, no flat cuts, no
   triangular arrowheads.
5. **Continuous corners on rectangles** (`squircle()` in the generator,
   extent k≈6.2 on a 19u box, control fraction 0.24). Plain `rx` rects read as
   generic.
6. **≤ 3 strokes of interior detail.** No doors, faces, seals, mountains, lens
   glints or flash dots.
7. Metaphors are fixed (see `references/anatomy.md`): reply bubble with
   lower-right L-tail; repost = circular arcs + L-brackets; share/send =
   horizontal plane with axis crease; settings = sliders in a squircle (never
   a gear); menu = two lines; more = three solid dots (r 1.8–2); play = solid.
8. Originality: draw from scratch on our grid from the measurements in
   `references/principles.md`; never paste or trace Threads path data, and vary
   construction (radii, extents, ratios) so no glyph is a near-identical redraw.

## Construction recipe

1. **Pick the archetype** (circle, soft pentagon, squircle container, ribbon,
   open stroke) from `references/anatomy.md`.
2. **Place the centerline** on the 2/22 keylines (2.5/21.5 for squircle
   containers; 4.2/19.8 for tall narrow shapes like bookmark).
3. **Round every vertex** with explicit tangent arcs (`roundPoly`): structural
   corners r 3–4, secondary corners r 2–2.5, acute tips r 0.6–1.2.
4. **Add the one or two strokes that name the concept**, keeping ≥ 1.5u clear
   counters between ink edges (≥ 1 px at 16 px). Where a counter would be
   smaller (nib, clapper), make the part solid instead.
   Acute corners lose ≈ r/sin(θ/2)−r of ink to rounding: push those vertices
   outward (even outside the box) and measure the real ink bbox.
5. **Weld rather than float**: parts that would float at 16 px (bell clapper,
   image horizon, sliders' ticks) touch a parent stroke or sit ≥ 1.5u away.
6. **Draw the active pair** (`-filled`) from the *same outer contour*:
   fill the shape and keep the stroke so the silhouette does not shrink.
7. Generate with `node skills/icon-direction-threads/scripts/build-specimens.mjs`
   (writes `site/directions/threads/*.svg`).

## States

Summary (details in `references/states.md`):

| Concept | Inactive | Active |
|---|---|---|
| home, heart, bookmark, user | 2u outline | same contour, solid fill (`-filled`) |
| search | 2u ring | 3u ring, outer edge held (`search-filled`) — never a solid disc |
| play | solid (transport glyphs are solid by default) | — |
| repost | arcs + brackets | `reposted`: same loop + check inside (inferred) |
| nav colour | grey token | ink token, changes together with fill/weight |
| badge | — | solid dot r4 at (21,5), glyph knocked out r5 (1u ring) |

## Do / Don't

- **Do** let shapes touch the 1/23 bounds; **don't** inset to the library's
  2/22 ink area — that reads as Lucide.
- **Do** use the L-corner for tails and arrowheads; **don't** use chevron or
  triangle arrowheads on repost/back.
- **Do** keep the house doorless and the profile shoulders open; **don't** add
  a door, a face, or close the body in the outline state.
- **Do** point the plane due east with a crease on y=12; **don't** tilt it
  up-right (that is Instagram's Direct).
- **Do** use two menu lines; **don't** use three.
- **Do** make active = fill + colour (+ weight in nav); **don't** signal active
  with colour alone or with an added outline ring.
- **Don't** blend in Instagram details (door, gear, square repost loop,
  square-cornered bookmark) or ChatGPT's light 1.5u stroke.

## Review protocol (render → visual review → fix)

1. Render with the same flags every iteration:
   `node scripts/render-sheet.mjs --out <ref-corpus>/reviews/dir-threads/specimen-vN.png --grid --dpr 2 --cols 2 --title "Threads direction vN" site/directions/threads`
2. Send the sheet, the reference board
   (`ref-corpus/threads/threads-reference-board.png`) and the SVG paths to an
   independent visual reviewer; ask for a ranked per-glyph critique with fixes in
   grid units, 16 px legibility, family distinctness vs Instagram, and
   originality flags.
3. Verify every claim against the SVG (visual reviewers can misread images), apply fixes
   in `scripts/build-specimens.mjs`, regenerate, re-render (v+1), and ask the reviewer
   to confirm. Keep before/after sheets in `ref-corpus/reviews/dir-threads/`.
4. Run `references/checklist.md`; every item must pass before committing.
