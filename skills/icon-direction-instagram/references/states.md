# Instagram direction — states

Instagram never draws a new picture for "active". It changes **mass**, not **form**.
(Evidence: principles.md §2, §6; ledger F13–F15.)

## 1. Which rule applies

| Glyph kind | Test | Active rule | File suffix |
|---|---|---|---|
| **Enclosed** | the outline closes around an area (house, heart, bubble, ribbon, squircle, circle, pin, plane, bell body, user) | fill the same path (`fill="currentColor"`, stroke kept so the silhouette is pixel-identical); knock out the interior detail | `-filled` |
| **Line-only** | strokes enclose nothing, or the enclosure is incidental (search lens, plus, close, chevrons, check, menu bars) | same geometry at **3u** stroke, endpoints pulled in 0.25–0.4u so ink extent stays within ±0.25u of the outline version | `-filled` |
| **Mixed** | a solid body plus a hanging/secondary part (lock shackle, bell clapper) | body follows the enclosed rule; secondary part stays a 2u stroke | `-filled` |
| **Never filled** | utility glyphs whose meaning would change (trash, download, link, refresh, share, grid, pencil, more, image) | no `-filled` file; highlight with colour/label in the host UI | — |

Why: filling a line-only glyph produces a blob (a filled search lens reads as a dot at 16 px);
bumping the weight keeps the shape and still reads as "selected" next to the 2u siblings.

## 2. Knockout rules (enclosed actives)

1. The knocked-out detail is the **same detail** the outline shows (door, play, plus, needle, dots,
   lens, keyhole, pin dot). Never add or remove details between states.
2. Visible gap ≥ 1.5u, target 2u (= 1.33 px at 16 px). For bars (plus), the hole is a 4u-wide
   rounded plus whose 2u inner erosion leaves a 2u bar with round ends.
3. Implement holes as `fill-rule="evenodd"` sub-paths of the filled path. The path's 2u stroke
   erodes holes by 1u: grow convex holes 1u (scale about the incenter), and draw round holes
   1u larger than the visible radius.
4. Details that would be < 1.5u after knocking out are instead **separated**: the plane's fold
   becomes a tapering gap between two filled wings (`send-filled`); the clapper stays apart.
5. Open details (home door open to the base) become **notches** in the silhouette, not holes.
6. Inner solid elements survive inside a hole when there is room (camera lens disc r 1.25+1 in a
   4u-radius hole: ≥1.75u ring).

## 3. Pair checklist

- Outline and filled share the exact outer path data (diff the `d` attribute for the body).
- Ink bounds equal within 0.05u (enclosed) or 0.25u (line-only).
- Filled coverage ≈ 1.7–2.3× the outline's (specimens: 0.28 play … 0.72 reels). A filled glyph
  above 0.75 needs a bigger knockout; if filling barely adds mass (< 1.4×), the glyph is
  line-only and should use the 3u rule.
- At 16 px on dark, the knockout must still be visible (check the sheet's dark strip).

## 4. Pairs shipped in the specimen set

| Outline | Active | Rule |
|---|---|---|
| home | home-filled | enclosed; door is a notch |
| search | search-filled | line-only, 3u |
| heart | heart-filled | enclosed, no detail |
| comment | comment-filled | enclosed, no detail |
| message | message-filled | enclosed; dots knocked out (r 2.35 holes → 1.35 visible) |
| send | send-filled | enclosed; fold becomes a tapering gap between two wings |
| plus | plus-filled | line-only, 3u (bare operator — never a container) |
| create | create-filled | enclosed; plus knocked out |
| bell | bell-filled | mixed; clapper stays stroked |
| user | user-filled | enclosed; head and body solid, 2u gap kept |
| bookmark | bookmark-filled | enclosed, no detail |
| camera | camera-filled | enclosed; lens ring knocked out, lens disc kept |
| play | play-filled | enclosed, no detail |
| reels | reels-filled | enclosed; play knocked out |
| explore | explore-filled | enclosed; needle knocked out |
| location | location-filled | enclosed; dot knocked out |
| lock | lock-filled | mixed; keyhole knocked out, shackle stroked |
| close | close-filled | line-only, 3u |

## 5. Selected / pressed / disabled

- **Selected (tab bar)**: use the active glyph; do not add underlines or backgrounds inside the
  SVG. The host may add a label weight change.
- **Pressed**: host-level opacity/scale feedback (see `skills/open-icon-animation/` — never scale
  a stroked SVG; animate a wrapper or use the story engine).
- **Disabled**: host colour token at reduced contrast; geometry unchanged.
- **Profile avatar** active (inferred from app screenshots): a ring around the avatar photo; for
  the glyph fallback use `user-filled`.

## 6. Badges and dots

- Instagram's notification badge is **not part of the glyph**: a separate element, 8 px dot for
  a 24 px icon (≈ 8u), or an 18 px-min pill with a count, coloured with the `--ig-badge` token
  (observed: `IGDSBadge.react` + its CSS classes).
- In this library glyphs stay single-ink `currentColor`; the host overlays the badge. Position
  (inferred from screenshots): centred near (20,4)–(21,3) of the 24u box, overlapping the
  glyph's top-right; the host draws a 1.5u surface-coloured ring around it so it never merges
  with the stroke. Scale the dot to ≈ 1/3 of the icon size (5–6 px at 16 px).
- Never bake a red dot, a ring, or a number into a glyph file.
