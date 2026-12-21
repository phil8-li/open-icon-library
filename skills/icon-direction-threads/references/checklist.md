# Threads direction — review checklist

Mark each item PASS / FAIL for every glyph (or the set). Any FAIL blocks the
commit.

## File hygiene

- [ ] `viewBox="0 0 24 24"`, `width/height="24"`, only `currentColor` (no hex,
      no gradients, no `<style>`, no `id`s except masks for badges).
- [ ] Root: `fill="none" stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round"`.
- [ ] Filename = concept id; filled variants end in `-filled`.
- [ ] Generated from `scripts/build-specimens.mjs` (no hand-edited drift).

## Originality

- [ ] No reference path data, no traced outline; coordinates come from our
      recipe in `anatomy.md`.
- [ ] At least one construction parameter (radius, extent, ratio, mark
      placement) deliberately differs from the measured reference.
- [ ] No brand mark (Threads "@", Instagram, Meta).

## Grid and weight

- [ ] Closed shapes ink 1–1.5 → 22.5–23 (full-bleed); nothing past 0.8/23.2.
- [ ] Open/diagonal glyphs compensated (plus ink 2→22, close ≈4.5→19.5).
- [ ] Stroke 2u everywhere, except: search active ring 3u; nav heavy set 2.5u
      (only as a complete set).
- [ ] Every terminal is a round cap; every corner is rounded (no mitres).

## Family character

- [ ] Rect containers use continuous (squircle) corners, not `rx`.
- [ ] ≤ 3 interior strokes; no door, face, seal, peaks, glint, flash dot.
- [ ] Metaphors match `anatomy.md`: L-tail bubble, L-bracket repost,
      horizontal plane with crease, sliders-in-squircle settings, two-line
      menu, three solid dots r1.8–2, solid play, doorless home, open shoulders.
- [ ] A reviewer would not mistake it for Instagram (door, tilted plane, gear,
      square repost loop, 3-line menu) or Lucide (2→22 inset, `rx` rects,
      chevron arrowheads).

## 16 px legibility (render sheet, light and dark)

- [ ] Every counter/gap ≥ 1.5u (≥ 1 px at 16 px); nothing merges.
- [ ] Parts are welded or clearly separated (bell clapper welded, horizon
      welded into walls, slider ticks cross their rails).
- [ ] Optical size consistent across the row: no glyph looks visibly larger
      or heavier than its neighbours at 16 and 24 px.
- [ ] Crisp at DPR 1 and 2; no hairline slivers between near-touching strokes.

## States

- [ ] Each `-filled` shares the outline's outer contour exactly.
- [ ] Search active is a heavier ring, not a solid disc.
- [ ] Play is solid; no outline play exists.
- [ ] Badge (if drawn): r4 at (21,5) with a 1u knockout ring.

## Process

- [ ] Sheet rendered with the standard flags to
      `ref-corpus/reviews/dir-threads/specimen-vN.png`.
- [ ] Visual critique received, claims verified against SVG, fixes applied,
      re-rendered, reviewer confirmation received.
- [ ] `npm test` green.
