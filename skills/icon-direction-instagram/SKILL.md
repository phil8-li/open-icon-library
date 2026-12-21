---
name: icon-direction-instagram
description: Design or review open-icon-library glyphs in the Instagram direction — the library's PRIMARY/default voice. Use when drawing a new 24-unit glyph, an outline/filled (active) pair, or a navigation/feed/profile/DM/Reels/create/settings icon that should feel like modern Instagram (2u round strokes, 1u padding, squircle media containers, solid-knockout active states), or when checking a glyph against that language.
license: MIT
---

# Icon direction — Instagram (primary)

## Character in one paragraph

Big, friendly, quiet glyphs. Everything is a **2u round-cap, round-join stroke** on a 24-unit grid
with only **1u of padding**: full-size shapes put ink on 1..23, so icons look a size larger than
typical UI sets at the same pixel size. Media and creation containers are **squircles** (long
continuous corners), objects are **circular-arc rounded rectangles**, structural shapes (ribbon,
grid) stay **sharp** with round joins. Diagonals **run into the bottom-right corner** (search
handle, comment tail). Interiors are nearly empty; the few details are **solid dots** about 1.5×
the stroke. Active states never introduce a new drawing: enclosed glyphs become **the same
silhouette, solid, with interior details knocked out**; line-only glyphs become **the same lines
at 3u**. No gradients, no colour, no logo marks.

## When to use

- Default for every new or redrawn glyph in `@phil8-li/open-icon-library` unless a product surface
  asks for another family (Threads, Edits, ChatGPT directions).
- Navigation bars, feed/post actions, profile tabs, DMs, Reels/video, create flow, settings lists.
- Any icon that needs an **outline (inactive) ↔ filled (active)** pair.
- Reviewing a glyph for family fit before it ships.

Read with: [principles](references/principles.md) (measured evidence) ·
[anatomy](references/anatomy.md) (recipes by category) · [states](references/states.md) ·
[checklist](references/checklist.md). Library-wide rules live in `skills/open-icon-design/`
(when present) and the animation contract in `skills/open-icon-animation/`.

## Non-negotiables

1. `viewBox="0 0 24 24"`, root `fill="none" stroke="currentColor" stroke-width="2"
   stroke-linecap="round" stroke-linejoin="round"`. `currentColor` only; filled parts use
   `fill="currentColor"` (stroke inherited) — never a second colour, gradient, mask or id.
2. Stroke is **2u** at 24 (1.33 px at 16 px). The only other weight is **3u** for active
   line-only glyphs. Never scale a stroked group to fit.
3. Occupancy: full-size glyphs reach **ink 1..23** (centerline 2..22). Nothing crosses 1..23.
   Compact/open glyphs (plus, close, download, more) sit on ink 2..22 or 3..21 so their weight
   matches the containers (see optical table in principles.md).
4. Corner vocabulary only: squircle (media/creation), circular arc r 3–4 (objects), sharp+round
   join (ribbons, grids, crosses). Do not mix two corner kinds in one container.
5. Gaps between separate parts ≥ 1.5u of clear space (≥ 1 px at 16 px); knockout gaps in solid
   states ≥ 1.5u (aim 2u).
6. One idea per glyph; at most one interior detail (a dot, a play, a plus, a needle, a fold).
7. Originality: draw from scratch from this recipe and the measurements; never trace, copy or
   near-replicate a reference path; never draw the Instagram camera logo (rounded square + lens
   + corner dot) or any service mark. Cameras must have a hump; squircles must carry content
   other than a lone circle+dot.

## Construction recipe

1. **Pick the archetype** (anatomy.md): container · object · pictogram · line/operator · arrow.
2. **Block the frame**: containers on centerline 2..22 (squircle blend k = 7.5u, handle 0.2k from
   the virtual corner); objects on 2..22 or 3..21 with r = 3–4; tall pictograms (pin, lock,
   bookmark, bell) use full height 2.5..21.5 and narrower width (17–18u ink).
3. **Place the single detail** on the optical centre (triangles shifted so the centroid sits
   ≈0.3u right of 12; lenses offset up-left when a handle must reach the corner).
4. **Run diagonals to the corner**: handles/tails end within 1.5u of (22,22) at centerline.
5. **Soften vertices** of triangles/darts with ~1.5–2.5u blends; leave notches (concave) sharp
   with the round join doing the work.
6. **Check ink**: run the bounds check (ink inside 1..23, gaps ≥ 1.5u), then draw the active
   state per states.md.
7. **Render & review** (below). Adjust in 0.25u steps; keep coordinates on 0.05u.

## States (summary — full rules in states.md)

| Glyph kind | Inactive | Active |
|---|---|---|
| Enclosed (home, heart, comment, message, bookmark, reels, create, explore, user, bell, location, lock, camera, play, send) | 2u outline | same silhouette solid; interior detail knocked out with ≥1.5u gap |
| Line-only (search, plus, close, chevrons, check) | 2u lines | same geometry at 3u, ink extent unchanged |
| Mixed (lock, bell) | outline | body solid, secondary part (shackle, clapper) stays 2u stroke |
| Badges | — | solid dot r 2.5–3u at top-right, 1u clear ring cut from the glyph (see states.md) |

## Do / Don't

- **Do** fill the frame: a 20u squircle, a 21u circle, a 22u-wide heart.
- **Do** keep interiors empty; prefer a solid dot over a ring for small marks.
- **Do** pair every enclosed outline with a solid active and verify silhouettes are identical.
- **Do** use the plane for DM/send and the round, corner-tailed bubble for comments.
- **Don't** add hatching, inner lines, sparkles or second details.
- **Don't** shrink to Lucide-style 3..21 centerline for containers — that reads as "generic".
- **Don't** use butt/square caps or miter joins; don't use 1.5u hairlines.
- **Don't** make active states by adding a new shape (e.g. a circle behind the glyph).
- **Don't** draw logos, rounded-square-plus-lens-plus-dot cameras, or Meta/Threads marks.

## Review protocol (render → visual review → fix)

1. Generate/edit SVGs in `site/directions/instagram/` (filenames = concept ids, `-filled` for
   actives).
2. Bounds check (ink inside 1..23, part gaps): rasterise at 20× and read ink extents.
3. Render the sheet with identical flags every iteration:
   `node scripts/render-sheet.mjs --out <ref-corpus>/reviews/dir-instagram/specimen-vN.png --grid --dpr 2 --cols 2 --title "Instagram direction vN" site/directions/instagram`
4. Send the sheet (+ reference board, + SVG paths) to an independent visual reviewer; ask for a
   ranked per-glyph critique with fixes in grid units; verify each claim against the SVG.
5. Fix, re-render as vN+1, and ask the reviewer to confirm. Keep before/after sheets.
6. Walk [checklist.md](references/checklist.md); `npm test` must stay green.
