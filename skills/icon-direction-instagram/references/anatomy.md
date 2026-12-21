# Instagram direction — anatomy (construction recipes by category)

All coordinates are 24-unit grid **centerline** values for a 2u stroke unless marked *ink*.
They describe this library's own drawings (see `site/directions/instagram/`), built from the
measurements in principles.md — not reference geometry.

## Shared primitives

- **Squircle container** (`reels`, `create`, `tag`): box 2..22 (tag 2.5..21.5), corner blend
  k = 7.5u (6.5 for the inset tag frame): each corner is one cubic from (x0, y0+k) to (x0+k, y0)
  with both handles 0.2·k from the virtual corner. The tighter-than-circle handle keeps long
  straight runs and an eased, "continuous" corner. Ink 1..23.
- **Object rounded rect** (`image`, `camera`, `lock`): circular arcs, r 4 on 20u boxes, r 3 on
  ≤16u-wide boxes.
- **Softened vertex** (`play`, `send`, `reels` play): replace each convex vertex with a quadratic
  blend that starts 1.5–2.5u back along both edges (control = the vertex). Concave notches stay
  sharp; the round join softens them.
- **Knockout hole** (actives): draw the hole as an `evenodd` sub-path of the same filled+stroked
  path. The 2u stroke eats 1u into the hole, so grow convex holes 1u outward (scale about the
  incenter) and give rounded holes a radius 1u larger than the desired visible radius.
- **Solid dot**: `fill="currentColor" stroke="none"`, r 1.35–2.0 (≈1.4–2× stroke diameter ratio
  of the family's 1.5×).

## Containers & media

| Glyph | Recipe |
|---|---|
| reels | squircle 2..22 + softened play (9.6,7.9)(16.6,12)(9.6,16.1), blend 1.6. Play centroid ≈ x 11.9 (optically centred). |
| create | squircle 2..22 + plus 7..17 both axes (≥4.5u clear of the frame centerline). |
| image | rounded rect 2..22 r 4; sun dot r 1.8 at (8,8); one ridge line entering at the left edge (2,17), peaks (7.5,11.5) and (15.5,13.5), valley (12.5,16.5), exiting exactly on the bottom-right corner arc. |
| camera | rounded rect 2..22 × 6.5..20.5 r 3 with a trapezoid hump x 7.2..16.8 rising to y 3.5 (rounded shoulders); lens circle r 3.75 at (12,13.5). The hump and absence of a corner dot keep it far from any app logo. |
| play | softened triangle (6.5,3.6)(20.3,12)(6.5,20.4), blend 2.4 → ink x 5.5..20.6, i.e. bbox centre ≈ 13, centroid ≈ 11.9. |
| grid | sharp square 3..21 + lines at 9 and 15 both ways (6u cells, 4u clear). |

## People

| Glyph | Recipe |
|---|---|
| user | head circle r 4 at (12,7); shoulder mound from (4,20) rising to a crown at y 15 and back to (20,20), flat base y 21 with 1u-radius corners. Head–body clear gap 2u. Ink 3..21 × 2..22. |
| tag (people tag) | squircle frame 2.5..21.5 (k 6.5) holding a head r 3.25 at (12,9) and a shoulder arc whose ends land on the frame's bottom edge at x 6.5 and 17.5. |

## Communication

| Glyph | Recipe |
|---|---|
| comment | circle r 9 centred (11.5,11.5), opened between 25° and 65°, closed by a tail whose tip is (20.9,20.9) — the tail points into the bottom-right corner. |
| message | rounded bubble x 2..22 × 3..18 (corner blends 5.5u, rounded), lower-left corner replaced by a tail: the left side drops straight to a tip at (2.9,21.2) and returns to the base at x 9.5. Three solid dots r 1.35 at x 7.4 / 12 / 16.6, y 10.5. Distinct from `comment` (round, right tail). |
| send | dart symmetric about the x+y = 24 diagonal: nose (21.5,2.5), wing tips (2.5,10) and (14,21.5), notch (10.5,13.5); convex vertices softened 1.6u; fold line from the notch to 1.5u short of the nose. |
| share (repost) | two right-angle arrows forming a loop: top run (4,13)↑ to y 9.5, r 3 corner, → to x 19.5 with chevron head (16.5,3.5)(19.5,6.5)(16.5,9.5); bottom run mirrored (20,11)↓ to y 14.5, ← to x 4.5 with head (7.5,14.5)(4.5,17.5)(7.5,20.5). |
| bell | dome from shoulders at x 5.5/18.5 (top y 3), straight sides to y 12.2, flared skirt to a rounded base at y 17.2 spanning ink 2.4..21.6; separate clapper arc chord 9.5..14.5 at y 20.6 (r 3.2), ≥1.4u clear below the rim. |
| heart | two lobes meeting in a V at (12,7.3); lobes reach x 2 and 22 (ink 1..23); bottom tip rounded across (10.6..13.4, 20.1..20.7). Wider than tall (ink 22 × 18.6). |

## Navigation & system

| Glyph | Recipe |
|---|---|
| home | base y 21 from x 3 to 21, r 3 bottom corners; walls rise to y 11.5, softened eaves (blend 2u) into roof lines meeting a softened apex at (12,3); arched door 9.5..14.5 (r 2.5, top y 14) open to the base. |
| search | circle r 8 at (10.5,10.5) + handle (16.2,16.2)→(21.2,21.2). |
| explore | circle r 9.5 + needle rhombus, axis rotated 40° clockwise from north, half-length 5.4, half-width 2.3, tips softened 0.6. |
| settings | 8-tooth gear: body radius 7.7, tooth tips radius 10 (tip half-angle 7.5°, base half-angle 12.5°), hub circle r 3. |
| more | three solid dots r 1.6 at x 5.5 / 12 / 18.5. |
| close | diagonals 4..20 (ink 3..21). |
| plus | arms 4..20 (ink 3..21). |
| location | pin: circle r 7.5 at (12,9.5) flowing into a tip at (12,21.5); solid dot r 2 at the circle centre. |
| lock | body rounded rect 4..20 × 10..21 r 3; shackle 7.5..16.5, arc r 4.5 top at y 2.5 (meets the body); keyhole dot r 1.5 at (12,15.5). |
| trash | lid line 3..21 at y 5.5; handle 9..15 rising to y 2.5 (r 1.5); tapered can (5,5.5)→(6.3,19.2) … (17.7,19.2)→(19,5.5) with r 2 bottom corners. No interior lines. |
| download | stem 3..15 at x 12; chevron legs 4.5u at 45°; baseline 4..20 at y 20.5. |
| refresh | arc r 8.5 at (12,12.25) from −5° clockwise to 315°; arrow tip on the 315° terminal with two 3.8u legs that land axis-aligned (one horizontal, one vertical). |
| link | two U hooks on the 45° axis (half-width 3.75, centres (16.5,7.5) and (7.5,16.5), straight legs 3u) + bridge (9.5,14.5)→(14.5,9.5). |
| pencil | 45° body, half-width 2.6, nib tip (3,21) with a 5u cone, round end cap at (18.2,5.8), ferrule line 3.4u from the end. |

## Arrows (general)

- Chevron heads: legs 3.5–4.5u at 90°, tip on the stroke terminal.
- Circular arrows: choose the terminal angle so the head's legs fall on the pixel axes.
- Stems end in round caps; no arrow occupies less than 16u of the long axis.
