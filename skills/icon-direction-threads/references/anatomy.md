# Threads direction — anatomy by glyph category

Coordinates are centerline values on the 24-unit grid with a 2u stroke (ink =
centerline ± 1). Recipes describe *our* original construction; helpers
(`roundPoly`, `roundLine`, `squircle`, `polar`) live in
`../scripts/build-specimens.mjs`.

## Keylines

```
ink bound        0.8 ........................................ 23.2   (heart only)
closed shapes    centerline 2 / 22   → ink 1 / 23
squircles        centerline 2.5 / 21.5 → ink 1.5 / 22.5
narrow (ribbon)  centerline x 4.2 / 19.8, y 2 / 21
plus             centerline 3 / 21   → ink 2 / 22
close (X)        centerline 5.5 / 18.5 → ink 4.5 / 19.5
dots             centres x 4.4 / 12 / 19.6, r 1.8 (solid)
```

## 1. Containers (settings, image, insights, inbox, camera body)

- Use `squircle(2.5, 2.5, 21.5, 21.5, k=6.2, c=0.24)` for square containers.
  Straight edges begin 6.2u from the centerline corner; the corner is a
  single cubic whose control points sit 0.24·k from the corner, which gives a
  squarer shoulder and softer entry than a circular `rx`.
- Landscape container (inbox): `squircle(2.4, 4, 21.6, 20, 4.8)`; the flap
  is a **floating** chevron (6.6, 8.8) → rounded bend at (12, 12.1) →
  (17.4, 8.8) that never touches the walls — our deviation from the measured
  wall-to-wall flap, and lighter at 16 px.
- Contents stay ≥ 2.5u inside the container centerline (≥ 1.5u clear ink).
- Interior marks: settings = two horizontal rails (y 9, 15; x 7.5→16.5) each
  crossed by a 3.5u tick at opposite ends (x 14.2 / 9.8); insights = three
  bottom-aligned bars rising left→right (x 7.5/12/16.5, top 14/11/8,
  base 16.5); image = solid sun r1.5 at the upper-right (16.2, 7.8) + one
  smooth S-curve horizon descending left→right, welded into both walls.
- Camera: rounded octagon body (y 6.6→20.4, corners r3.2/r3.6) with a centred
  hump (x 8.8→15.2 at y 4.0, r1.2) and a single lens ring r3.4 at (12,13.2)
  (≥ 1.5u clear to the body on all sides).
  No flash dot, no glint.

## 2. Architecture (home)

- Soft pentagon via `roundPoly`: base (2.5/21.5, 21.3) r4.6, eaves (2.5/21.5,
  11.1) r2.4, apex (12, 2.0) r3.4. Apex rounding pulls the ink top to ≈2.3.
- **No door** in either state. Filled = same polygon filled + stroked.
- Roof slope ≈ 0.96 (9.1u rise over 9.5u run); eaves sit at 45 % of the
  height so the walls stay short and the house reads squat and calm.

## 3. Communication (message, quote, send, inbox, bell)

- **Bubble**: circle centre (11.6, 11.6), r 9.6. Leave the circle at 38°
  and 76° (SVG angles) and close through a tail tip at (20.5, 21.7): the two
  tail edges form an L-corner — a near-horizontal bottom edge and a steep
  right edge — biased downward so the tip points at the baseline (our
  deviation from the measured diagonal tail). Large-arc, counter-clockwise
  from the 38° point.
- **Quote**: bubble + two quotation marks (solid dot r1.2 with a short tail
  curling down-left) at x 8.4 / 14.2, y 10.3 — ≥ 1.5u clear between marks.
- **Send/share**: `roundPoly` [(0.9,1) r2.1, (23.4,12) r2, (0.9,23) r2.1,
  (4.8,12) r1] — vertices sit outside the box because acute-corner rounding
  pulls the ink in by r/sin(θ/2)−r (≈3u at the tail corners); resulting ink
  1.5→21.9 × 2→22. Nose due east, concave tail notch at the left; crease
  from (5.6,12) to (12.8,12) (stops at ~55 % of the length, our variation).
- **Bell**: flared dome from apex (12,3.9) to a flat rim at y 18.3 with r≈1.2
  rim corners; a 1.5u knob stub on top; clapper is a **solid** half-disc r2.6
  hanging from the rim (welded; a hollow clapper's counter would be 0.7u and
  fill in at 16 px).

## 4. People (user)

- Head: circle (12, 6.5) r 3.9 (smaller than the measured head).
- Shoulders: **open** arc from (3.6, 21.3) rising to a flat plateau
  (x 9.2→14.8 at y 15) and down to (20.4, 21.3); round caps are the "feet".
  ≥ 2.6u clear between head and shoulder ink. The narrower span and plateau
  are our deviation from a pure wide arc.
- Filled: head disc + closed mound (same plateau, flat rounded base at y 21.4).

## 5. Action loops and arrows (repost, reposted, close, plus)

- **Repost**: circle centre (12,12) r 9.2. Upper arc from 335° back to
  200°, lower arc from 155° back to 20°, both counter-clockwise. Each arc
  *starts* at an asymmetric L-bracket corner: upper-right bracket arms go 5u up
  and 3.5u left from the 335° point; lower-left bracket arms 5u down and 3.5u
  right from the 155° point. No triangular heads. (Mirrored relative to the
  measured reference — our deviation; the L-bracket principle is kept.)
- **Reposted**: repost + check (8.9,12.4)→(11,14.5)→(15.1,10.4) inside.
- **Plus**: two 18u strokes (ink 20u). **Close**: diagonals 5.5→18.5 (ink 15u),
  intentionally smaller than plus.
- Generic arrows (when needed): round-capped stem + two round-capped head
  strokes meeting at a rounded corner, head arms ≈ 6u at 45°.

## 6. Media (play, image, camera)

- **Play** is solid: `roundPoly` [(4.2,1.8) r2.6, (23.6,12) r2.4, (4.2,22.2)
  r2.6], filled + stroked → ink 3.2→21.9 × 2.5→21.5, bbox centre x 12.5
  (shifted right for optical balance).
- Pause (if needed): two solid rounded bars, 5u wide, 2→22 tall.

## 7. Toggles and saves (heart, bookmark)

- **Heart**: two cubic lobes, top at y 3.6, notch at (12, 7.2), straight-ish
  lower flanks into a soft tip (≈1.4u-wide rounded bottom at y ≈ 21.4), width
  2.2→21.8 centerline (ink 1.2→22.8) — wider than tall.
- **Bookmark**: `roundPoly` [(4.6,2.3) r4.2, (19.4,2.3) r4.2, (19.4,22.6) r1.5,
  (12,16.4) r1, (4.6,22.6) r1.5] — narrower (ink 3.6→20.4), rounder top and a
  deep 6u notch (our deviation from the measured shallow notch). The feet
  vertices sit low because the acute foot rounding lifts the ink ≈1.5u.

## 8. Overflow and navigation (more, menu, search, settings)

- **More**: three solid dots r 1.8 (no stroke) at x 4.4 / 12 / 19.6 (our
  deviation from the measured r2, lighter at 16 px).
- **Menu**: two 17u lines at y 7.2 and 16.8 (9.6u apart so it never reads
  as "=").
- **Search**: ring (10.8,10.8) r 8.4 + handle (16.9,16.9)→(21.2,21.2).
  Active: ring r 7.9 at 3u (outer edge held at 9.4) + 3u handle to (20.8,20.8).
- **Pencil**: 45° body from tip (3.5, 20.5), length 22, half-width 2.7, cap
  corners r2, tip wedge 5u long and **solid** (an open nib counter fills in
  at 16 px), one band line 4.6u from the cap.

## Distinguishing marks to keep (vs Instagram)

L-corner tail · L-bracket repost heads · horizontal plane · doorless house ·
open shoulders · sliders not gear · two-line menu · squircle containers ·
solid play · heavier-ring active search.
