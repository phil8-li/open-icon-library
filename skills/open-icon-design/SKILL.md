---
name: open-icon-design
description: Design, redraw, audit, and review interface glyphs for @phil8-li/open-icon-library on its 24-unit grid. Use when drawing a new icon, refining or normalising an existing one, choosing a design direction (Instagram-inspired primary, Threads, Edits, ChatGPT), checking 16 px legibility, measuring the library with scripts/audit-icons.mjs, or running the render → critique → fix review loop. Routes to the icon-direction-* skills for family-specific character.
license: MIT
---

# Open Icon Design

Draw glyphs that **read at 16 px, belong to one family, and are entirely our
own**. This skill holds the craft and the process; the `icon-direction-*`
skills hold each visual family's character.

Priority order (strict):

```text
Meaning → Legibility at 16 px → Same apparent size → Family coherence → Direction character → Polish
```

Read before drawing:

- [Library audit: the measured visual language of our glyphs](references/library-audit.md)
- [Craft foundations: grid, keylines, stroke, corners, terminals, pixel fitting](references/craft-foundations.md)
- [Direction router: which family skill to use and how to keep them distinct](references/direction-router.md)
- [Visual review loop: render → critique → fix → re-verify, with exact commands](references/visual-review-loop.md)
- [Originality and provenance: what you may and may not take from references](references/originality-and-provenance.md)

---

## 1. Write the glyph brief first

Answer these in plain words before you touch a path:

1. **Concept id and meaning.** What does the user do or see when this icon appears?
2. **Metaphor.** What single object or gesture carries the meaning? Is it common across platforms, or do we have to teach it?
3. **Direction.** Which family skill applies? Instagram is the default (see the [router](references/direction-router.md)).
4. **Category.** Container, arrow/chevron, person, media, communication, toggle/state, or object. Each category has its own construction recipe in the direction skill's `references/anatomy.md`.
5. **Peers.** List three existing glyphs it will sit next to (e.g. `bell` next to `message-circle`, `heart`, `search`). Match their footprint and weight.
6. **States.** Does it need an outline/filled pair, a badge, or a slashed "off" variant? Plan both shapes now so they share a skeleton.
7. **16 px test.** What is the one detail that must survive at 16 px? Remove anything that competes with it.

## 2. Construct on the grid

**First principle: match the apparent size, not the box.** In a row, no icon
may look larger, smaller, heavier or lighter than its neighbours. A square needs
a smaller box than a circle, and a solid shape a smaller one than an outline.
Judge it in a toolbar row without boxes. [Optical size](../../docs/OPTICS.md#optical-size)
has the size for each shape and the command for the row.

Follow [craft foundations](references/craft-foundations.md). The essentials:

- `viewBox="0 0 24 24"`, `fill="none" stroke="currentColor" stroke-width="2"
  stroke-linecap="round" stroke-linejoin="round"` on the root, and no colour
  anywhere else. Fills use `currentColor` only.
- Keep centrelines inside the **live area 2–22** (ink stays ≥ 1u from the
  canvas edge). Pick a keyline shape: circle r≈9.5–10, square 18×18,
  portrait 16×20, landscape 20×16.
- Put **anchors** on the **0.5u grid** (Bézier control points are exempt).
  Keep horizontal and vertical centre-lines on integers so every stroke
  antialiases the same way. At 16 px nothing pixel-snaps, so consistency is
  what makes a glyph look crisp.
- Keep **clear gaps ≥ 1.5u** between parallel strokes (centre-lines 3.5u
  apart), 1u at the very least. Terminals either touch or keep ≥ 1.5u. A
  0.1–0.9u sliver is always a bug. A junction wedge must open to 1u before
  its shorter stroke ends (craft foundations §6 has the formula).
- **Corners**: use the normative radius table in craft foundations §4, one
  radius per element.
- **No wrappers.** Never ship `<g transform="… scale(…)">` or a zoomed
  `viewBox` to resize upstream geometry. Redraw instead. Wrappers thin the
  stroke (1.55–1.87u measured) and push every coordinate off the grid.
- **No runtime markup** in static assets: no `style=`, `opacity="0"` ghost
  paths, React `useId` ids, `data-*`, or hard-coded colours.

## 3. Apply the direction

Open the chosen `skills/icon-direction-<family>/SKILL.md` and follow its
non-negotiables, construction recipe, and state rules. For a library glyph the
direction adjusts **character** (corner tier, terminal treatment, how fill is
used for active states, metaphor choice), never the house invariants above.
If a direction calls for a different stroke weight or canvas, use that only for
specimens under `site/directions/<family>/`. Library glyphs keep 2u on 24.
The [targets table](references/craft-foundations.md#11-targets) lists which
rules bind library glyphs, compact masters, and specimens.

## 4. Measure, render, critique, fix

```sh
# Requires Node >= 20
node scripts/audit-icons.mjs --md /tmp/audit.md --json /tmp/audit.json
node scripts/render-sheet.mjs --out /tmp/before.png    --grid --dpr 2 --cols 2 svg/heart.svg svg/bell.svg
node scripts/render-sheet.mjs --out /tmp/before-1x.png --grid --dpr 1 --cols 2 svg/heart.svg svg/bell.svg
```

Then run the full [visual review loop](references/visual-review-loop.md):
before sheets at DPR 2 (construction) and DPR 1 (the real 16 px test) →
reviewer critique (ranked, per glyph, fixes in grid units) → verify every
claim against the SVG → fix → after sheets with identical flags → reviewer
confirmation → audit exit bar. The bar for a redraw is no new flags. The bar
for a new glyph is zero flags, or a recorded waiver within the exception
limits in craft foundations §1.

## 5. Ship

- Edit `catalog/<name>/icon.svg`, then regenerate `svg/`, the catalog, sprite and
  React geometry from it (`node scripts/sync-assets.mjs`; pass `--authored <name>` when
  you redraw a Lucide-inherited glyph so its provenance becomes ours).
- A glyph that fails `closed` or `merged` at 12 or 16 px: fix it, draw a compact master or write an exception, as
  [craft foundations §12](references/craft-foundations.md#12-a-16-px-master-or-an-exception) decides.
- `npm test` must be green.
- In the commit message, name the glyphs, the audit flags you cleared, and
  the review-sheet paths.
- If you changed a glyph's element order or count, tell whoever owns its
  animation story (`catalog/<name>/story.mjs`). Stories rig specific child elements.

## Pass/fail checklist (short form)

| # | Check | Pass |
|---|---|---|
| 1 | Canonical root attributes, `viewBox 0 0 24 24`, `currentColor` only | audit: no `viewbox`, `stroke`, `colour`, `markup` flags |
| 2 | No transform wrappers or zoomed viewBox | audit: no `scale-wrapper`, `nudge-wrapper`, `viewbox-zoom`, `identity-wrapper` |
| 3 | Ink ≥ 1u from the edge, centred within 0.75u (or within the waiver limits) | audit: no `edge`, `off-centre`, or a recorded waiver |
| 4 | Footprint matches peers (18–20u centre-line extent) | audit: no `small` (advisory for intentionally small glyphs); reviewer agrees on the sheet |
| 5 | Optical weight within the family band | audit: no `heavy`; `light` is advisory for single-stroke glyphs |
| 6 | Clear gaps ≥ 1u, no slivers, wedges open | audit: no `tight-gap`, or the point is a wedge that passes craft foundations §6 |
| 7 | One radius per element from the normative table; anchors on the 0.5u grid | audit: no `radii-mix`, `off-grid` |
| 8 | Reads at 16 px on light and dark at DPR 1 and 2 | reviewer confirmation on the DPR 1 and DPR 2 after sheets |
| 9 | Original drawing, no brand marks | [provenance rules](references/originality-and-provenance.md) |
| 10 | Direction character recognisable | the direction skill's `references/checklist.md` passes |

## 6. Authoring by code (optional icon program)

When designing a new icon or iterating on proportions, you may write a declarative `program.mjs` (named parts, relations like `touches`, `clearOf`, `centeredOn`, `alignedWith`, `offsetFrom`, `cutOutOf`, optional `compact` 16 px rules, and `motion` metadata) instead of hand-calculating SVG path coordinates. Hand-drawn `icon.svg` remains a full citizen; `program.mjs` is optional in `catalog/<id>/`.

```sh
npm run icon:brief -- <id> --class round|square|tall|wide|diagonal|letter|sparse --peers a,b,c
npm run icon:draw  -- <program.mjs> --out catalog/<id>
npm run icon:fit   -- <program.mjs>
npm run icon:story -- <program.mjs> --out catalog/<id>/story.mjs
```

- `icon:draw` enforces the house rules (24u canvas, 2u stroke, normative radii, live area 2–22, gaps >= 1.5u, and `scripts/check-optics.mjs`) and emits deterministic, zero-transform SVG.
- `icon:fit` compares ink extent and ink share against the icon's optical class and proposes edits to named parts (never scales the finished SVG).
- Full reference: [docs/ICON-PROGRAM.md](../../docs/ICON-PROGRAM.md) and `scripts/icon-program/examples/`.
