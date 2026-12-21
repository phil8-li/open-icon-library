# Anatomy — construction recipes by category

All values in 24-grid units, **centre-line** coordinates for a 1.6u stroke
(ink = centre-line ± 0.8) unless marked "ink". Live area for ink: 2.2–21.8.
These recipes are our own constructions derived from the measured proportions
in [principles.md](principles.md); they are not traced from any reference.

## Keylines

| Keyline | Centre-line | Ink | Use |
|---|---|---|---|
| Circle | r 9.0 at (12, 12) | Ø 19.6 | send, voice disc, circular badges |
| Landscape rect | x 3–21, y 4–20, r 3.4 | 19.6 × 17.6 | image, camera body (y 6.6–19.8) |
| Square | 16.2–17 side, r 3.4–3.6 | ≈ 18.6 | new chat frame, copy (two 12u squares) |
| Portrait | x 4.8–19.2, y 3.2–20, top r 3.2 | 16 × 18.5 | bookmark |
| Open | free | ≤ 19.6 long axis | arrows, plus, voice bars |

Hero glyphs (home, heart, message, bell, user, settings, image, camera) reach
18.4–19.6u ink on the long axis. Utility marks are smaller on purpose: close
14.6, magnifier 16.2, pencil 16.7, regenerate 15.4 × 16.8, sidebar 17.6 wide.

## Corner tiers

| Tier | Centre-line r | Ink outer r | Where |
|---|---|---|---|
| Container L | 3.4–3.6 | 4.2–4.4 | frames ≥ 16u (image, camera body, new-chat frame) |
| Container M | 2.8–3.2 | 3.6–4.0 | 12–15u boxes (copy squares, bookmark top, share tray) |
| Vertex fillet | 1.6–2.8 | — | house eaves 2.2 / base 2.8 / apex 1.7; play corners 1.6–1.7 (never 2.0+) |
| Joint | 0.6–1.2 | — | camera hump shoulders, pencil cone, gear teeth |
| Point | 0.5–0.7 | — | pencil nib, speech foot tip |

## Containers and frames

- Draw the frame as one closed path with all four corners on one tier.
- **Open frames** (new chat): leave the corner where the inner object exits
  open. Stop the two frame segments ≥ 2u (visible) short of the object: top
  edge ends at x ≈ 10, side edge starts at y ≈ 14 for a pencil exiting
  top-right (ours: ≈ 3.5u visible). The object never touches or crosses the
  frame; no union.
- **Stacked frames** (copy): front square bottom-left, back square top-right,
  offset 5u on both axes, **same size and same radius** (12u, r 2.8). Draw
  only the back square's visible edges. Its two loose ends must land exactly
  on straight parts of the front square's outline (no overshoot, no gap, no
  separation ring). The touch is the family construction. Reference build:
  front square x 3.5–15.5, y 8.5–20.5; back square x 8.5–20.5, y 3.5–15.5;
  ink 18.6 × 18.6. Its coverage (≈ 0.20) sits in the outline group's normal
  range, so the overlap does not read as a dense spot.

## Arrows and directional marks

- Shaft + open 90° head, round caps. Up-arrow head arms run 3.6–4.9u per
  side; head arms ≈ 45°.
- Arrow out of tray (share): tray = U with r 3 bottom corners, sides rising
  to y ≈ 13.2; arrow shaft stops ≥ 6u above the tray floor (y 14.4) so the
  arrow reads as leaving, not stuck.
- Circular arrows (regenerate): two arcs on r 7.6, each ≈ 130°, leaving
  ≈ 50° gaps at upper-left and lower-right; heads are **open axis-aligned L
  brackets** (one vertical, one horizontal leg, 3.8u) whose corner sits on
  the arc end. 180° rotational symmetry.
- Play: triangle vertices (6.2, 3.4) (20.9, 12) (6.2, 20.6) with 1.6–1.7
  fillets → bbox centre x ≈ 12.75 so the mass, not the box, is centred.
- Chevrons (model picker): open 90° V, arms ≈ 4.5u, shifted ~1u toward the
  point.

## Plus, close, more, lines

- Plus: arms 4 → 20 (ink 17.6).
- Close: diagonals 5.5 → 18.5 (ink 14.6, ≈ 17 % smaller than plus).
- More: three solid dots r 1.6 (no stroke) at x 5 / 12 / 19, y 12.
- Sidebar (mobile): two left-aligned lines from x 4 — y 9 to x 20, y 15 to
  x 14 (lower ≈ 60 %). Never three lines (that is a generic hamburger).

## People

- Head circle r 3.75 centred (12, 7.3) (ink 2.75–11.85).
- Shoulders: an **open** arc, ends at (4.4, 20.8) and (19.6, 20.8), arc r ≈
  7.8, top at ink ≈ 14 → head–shoulder gap ≥ 2u. No base line in outline.
- Filled: solid head + torso closed with a straight base (round joins).

## Communication

- Message bubble: ellipse centre (12.2, 11.5), rx 8.6, ry 8.2 (wider than
  tall). Cut it between ≈ 110° and ≈ 152° (screen angles) and replace that
  arc with a small **foot** pointing down-left: run from the 152° point down
  to ≈ (3.2, 19.8), turn on a 0.5–0.7 point, and return along the base to the
  110° point. The foot is a signature — keep it at lower-left, small, sharp.
- Send: up-arrow inside a circle (outline) / knocked out of a solid disc
  (active). Inside the disc the arrow is a closed outline of a 2u stroke:
  apex y 7, arms reach ± 3.9u, shaft to y 17.
- Bell: dome from y 3 with a gentle flare to the base at y 16.9 (base corners
  at x ≈ 3.9 / 20.1, flare fillets ≤ 1.7); clapper = D under the base,
  r 3.4 (outline, attached) or a detached unstroked solid half-disc r 2.0
  with ≥ 1.8u gap (filled).

## Media

- Image: landscape frame; sun ring top-right, centre (15.2, 9.5) r 2.0 with ≥
  1.8u clearance to the frame; one smooth hill from the left edge (y ≈ 16.8)
  peaking near x 8.3 and running down to the bottom edge near x 17.
- Camera: body x 3–21, y 6.6–19.8, r 3.4; hump = trapezoid 7.7–16.3 at the
  body top narrowing to 9–15 at y 4, shoulders filleted 0.8–1.0; lens r 3.4
  centred on the **body** (12, 13.2), ≥ 1.6u clear of the frame.
- Play: see arrows.
- Voice: five vertical rounded bars at x 4.8 / 8.4 / 12 / 15.6 / 19.2 (3.6 pitch; a 4u pitch on whole units sat on the reference wavelength bars, contour agreement 0.58 → 0.20 after respacing),
  **asymmetric** heights (≈ 4.5, 11, 15.5, 8.5, 5.5) centred on y 12 — speech,
  not an equaliser. Voice disc: slots 1.6 wide at a 3.2 pitch, every slot contour ≥ 2u from
  the disc edge. The disc pitch (3.2) is deliberately tighter than the
  outline pitch (3.6) because the slots must fit inside the 19.6 disc with
  ≥ 2u edge clearance (1.6u ink
  between), heights ≈ 2.4–10.4.

## Objects and tools

- Home: base y 20.6 from x 3.1 to 20.9; eaves at y 10.6; apex (12, 2.9);
  fillets 2.8 base / 2.2 eaves / 1.7 apex. The doorway is an arch **notched
  into the base line**: jambs at x 9 and 15 rising to y 17.2, semicircular
  head r 3. The outline flows into the door — no separate door shape.
  (Wider and lower than the reference house on purpose. At the earlier
  narrower proportions, 71 % of our contour lay within 0.2u of the
  reference; it is now 22 %.)
- Search: lens centre (10.6, 10.6) r 6; handle continues from the lens at
  45° to (19.2, 19.2) — attached, no gap.
- Settings: soft six-lobed cog. Tooth tips sit **on the r 8.8 keyline
  circle** (± 12°; add a mid vertex on the circle so the tip is an arc, not a
  chord). Valleys at r 6.8 (± 20° from the tooth axis). Fillets 1.2 at tips,
  1.6 at valleys. One tooth points straight up and one straight down. Hub
  ring r 3.4 (hole Ø 5.2, 1.8u clear of the valleys). Ink 2.4–21.6. Never
  more than six teeth.
- Bookmark: portrait frame x 4.8–19.2, top r 3.2; base V-notch rising to y
  ≈ 16 at the centre with rounded feet at y ≈ 20.
- Pencil: 45° body, nib bottom-left. Half-width 2.15, cone 4.6u long with a
  0.6 nib fillet; rounded (semicircular) top end; ferrule line ≈ 3.4u below
  the top end. Mini pencil for new-chat: half-width 1.7, no ferrule.
- Copy, share, regenerate: see containers / arrows.

## Gaps (all categories)

- Intentional separations ≥ 1.4u clear at 24 (≈ 1 px at 16 px); 1.8u for
  separations that carry meaning (eraser cut, clapper, head/shoulders,
  disc slots ≥ 1.6u).
- Touching is fine when deliberate (magnifier handle, copy's back-square ends,
  clapper on the base line). Never leave 0.1–0.6u slivers.
