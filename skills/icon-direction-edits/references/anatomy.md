# Edits direction — anatomy by glyph category

All numbers are on the 24-unit viewBox with a 2.5u stroke. "Centerline" =
the path coordinate; "ink" = what renders (centerline ± 1.25u).

## Global constants

| Token | Value | Why |
| --- | --- | --- |
| stroke | 2.5u | measured 2.6–2.9u per 20u live box |
| centerline bounds | 3.25..20.75 | keeps ink inside 2..22 |
| long-axis ink extent | ≈19.5u (2.25..21.75) | measured ~81% live occupancy |
| knockout gap | ≥1.5u empty between independent parts (raster-measured, so draw ≥1.6u nominal where AA could round down) | measured 1–1.5u around badges and tiles; ≈1 px at 16 px |
| part count | declared per glyph in `scripts/gates.mjs` | a gap gate is meaningless if two parts silently merged |
| bloom margin | every gap and counter survives 0.25u ink growth per edge | dark-mode bloom at 16 px |
| min counter | 2.0u across | smaller holes close up at 16 px — make the part solid instead |
| solid dot radius | 1.65u sun, 2.1u more-dots (keeps dot rows in the weight band); knob 2.9u | dot ≥ stroke so it reads as an object, not a cap |
| dotted line | zero-length round-cap subpaths (`M12 3.25h0 …`) every 4.375u | dots = stroke diameter, 1.875u gaps, 5 dots over 17.5u; explicit dots, because a dasharray can drop the last dot |

## Containers (image, camera, export frame, message bubble)

- Outer ink radius = **0.25–0.30 × shorter outer ink dimension**. Image /
  export frame (ink 20 / 19u): centerline r 4.25 → outer 5.5. Message bubble
  (ink 19.5 × 16): centerline r 3.5 → outer 4.75. Camera body (ink 19.5 ×
  16.75): centerline r 3.75 → outer 5.0. Home base corners (ink 19u wide):
  centerline r 3.5 → outer 4.75. Clips 7u → r 2.25; 4u track pills → r 2.
- Corners are circular arcs at these radii (no tight joins); a squircle feel
  comes from the large radius, not from superellipse math.
- Bubble tails are a straight diagonal leaving the bottom-left corner and
  landing on the bottom edge (no extra curl).
- Inner content marker: one horizontal dash, 4.5–7u long, centred, ≥1.5u from
  the walls (home, message).

## Arrows and direction (export, send)

- Shaft 2.5u, round cap at the tail.
- Head: **solid** rounded triangle, nominal 6u long × 7.5u wide, vertex
  radius 1u, fill only (no stroke). The shaft end point sits **1–1.25u past
  the head's base** (export: base centre (16.51, 7.49), shaft end (17.29,
  6.71) = 1.1u) so the union never notches; its round cap stays inside the
  head.
- Diagonal arrows run at 45°; the head tip may reach 21.5/2.5.
- Navigation chevrons (back/forward) are the exception: open 2.5u strokes,
  90° inner angle, 6–7u arms.
- Paper plane (send) is the one outline "arrow": dart with rounded joins and a
  short fold line from the notch (10.5, 13.5) to (12.5, 11.5) — its free end
  keeps ≈2u clear of both long edges so the fork-shaped counter stays open
  under bloom; a solid version keeps the slit.

## People (user)

- Head circle r 3.5 at (12, 7.75); closed bust from y 15.25 to a flat base at
  20.5 with round joins. The head-to-shoulder gap is exactly 1.5u of empty
  space (ink 12.5 → 14.0).
- Filled = both parts solid; the 1.5u gap stays.

## Media and transport (play, image, camera)

- Play: rounded triangle, vertices (5.75, 2.6) (21.25, 12) (5.75, 21.4),
  vertex radius 2.5u; the rounding pulls the ink in, so the vertices sit
  outside the live box on purpose (ink ≈4.5..20.2 × 3.3..20.7, i.e. ≈15.7 ×
  17.4). `play` (outline) = content/category; `play-filled` = transport/nav.
- Image: 17.5u squircle frame, **solid sun** (r 1.65 at 8.35, 7.85) in the
  top-left quadrant, one continuous ridge: left peak apex ≈12.5 (lower than
  the right, ≈12.95 → both read), descending run 2.75u into a valley at
  (12.85, 16.1), right peak, ends merging into the frame walls (no spur;
  ≥1.5u from the sun). Image is the densest framed glyph — keep it within
  +30% of the framed median.
- Camera: squircle body y 6.5..20.75 (centerline radius 3.75) with a
  **centred raised housing** (hump, 5u wide at top) and lens circle r 3 at
  (12, 13.6) → ≥1.6u clear inside the body. Never a plain rounded square with
  a top-right dot (logo composition). Filled = solid body with **ring–gap–dot** lens (visible hole r 3.5,
  dot r 1.5, concentric with the outline lens).

## Communication (message, send, bell, heart)

- Heart: wide round lobes from 3.5 to 20.5, soft point at y 19.9 with a
  round join; filled = same path filled.
- Bell: vertical sides from a 5.75u-radius dome centred at y 10 (crown ink at
  y 3.0), a flared lip line at y 16.25 wider than the body (3.75..20.25), and
  the clapper as a short 3.5u pill at y 20.5 (1.75u gap).
- Message: bubble 3.5..20.5 × 4..17.5 (centerline r 3.5) with a straight tail
  from the bottom-left to (3.5, 20.25) + one content dash.

## Controls and toggles (settings, more, plus, close, search)

- Settings = two full-width slider tracks with **solid knobs** (r 2.9) at
  opposite positions; knobs sit over the track (no gap needed — they read as
  objects on rails).
- More = three solid dots r 2.1 at x 4.75/12/19.25 (coverage ≈0.07, the floor for dot glyphs).
- Plus = 16.5u arms (3.75..20.25). Close = 13u diagonals (5.5..18.5) whose
  diagonal length (18.4u) already matches plus optically — a plus shorter than
  ≈16u looks underscaled next to close.
- Search = lens r 6.75 at (10.75, 10.75), handle at 45° to (20.25, 20.25).

## Editing tools (Edits extras)

- **split**: two solid clip blocks (7 × 11.5u, radius 2.25) at x 2.25 and
  14.75 with a vertical dotted cut line at x 12 from 3.25 to 20.75. Clip ink
  to dot ink gap ≈1.25–1.5u.
- **trim**: one compound solid (evenodd): outer rounded rect 2.25..21.75 ×
  3.25..20.75 with **outer r 4.5** (0.26 × 17.5), a rounded aperture 7.75..16.25
  × 5.75..18.25 (**r 1.25**) leaving 5.5u handles and 2.5u rails, and grip
  slits **2.25 × 6u** (r 1.125) centred at x 5 and 19. One part, three holes.
- **layers**: three solid 12 × 4u track pills (r 2) in a **monotonic
  cascade** — x 2.5, 6, 9.5; rows centred at y 5.5, 12, 18.5 (2.5u gaps) —
  like clips stacked on a timeline. History: left/ragged-aligned bars read as
  text alignment (turn 1); a big front slab + shorter bars read as a pyramid /
  storage stack (round 2). The even diagonal cascade avoids both.
- **audio** (an audio-track waveform): five vertical 2.5u pills at x
  3.8/7.9/12/16.1/20.2 (4.1u pitch → 1.6u nominal gaps, ≥1.5u after AA),
  heights 3.5/9.5/16.5/11.5/5 centred on y 12.
- **effects**: solid **six-point burst**, outer R 8.25 / inner R 3.9 (ratio
  0.47 — spikier than a hexagram's 0.58), centred (10.25, 13.6), tilted ≈10°,
  tip radius 0.7, inner radius 0.7; plus a four-point satellite R 2.9 / 1.0 at
  (18.6, 5.4). Gap ≥3.5u. Avoid four-point "AI sparkle" primaries.
- **export**: squircle frame open at the top-right corner holding a
  **solid play mark** (vertices (7, 11.4) (12, 14.25) (7, 17.1), r 0.8 → ink
  ≈4.25 × 4.75u centred ≈(9.1, 14.25), ≥2u from the walls; smaller reads as a
  dot), and a 45° shaft leaving through the opening
  with a solid head (see Arrows). The play mark keeps it from reading as a
  generic external-link glyph.

## Pencil

- Diagonal body (width ≈5u, rounded top cap r 2.47) with a pointed tip at
  (3.75, 20.25); no eraser band — it closes up at 16 px.

## Reserved recipes (not yet drawn)

- speed: open dial (gap at 11 o'clock) with a needle from a **solid hub**.
- keyframe: rounded diamond, solid, with a + badge separated by 1.5u.
- captions: two heavy condensed "C" counters inside a squircle — keep counters
  ≥2u.
