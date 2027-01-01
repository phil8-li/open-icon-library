# Craft foundations

Rules for drawing a glyph that is crisp, legible, and of a piece with its peers.
Values are for the library's house style (24u canvas, 2u stroke). The direction
skills may change the *character* of a glyph, but not these mechanics. Where a
rule has an exception, it lists the limit and who signs it off. Anything beyond
the limit fails.

## 1. Grid and live area

```text
0 ─ 1 ─ 2 ───────────────────────── 22 ─ 23 ─ 24
    │   └─ live area (centre-lines) ─┘    │
    └── ink limit (centre-line ± 1u stroke half-width)
```

| Rule | Normal limit | Exception limit (needs a recorded reviewer waiver) | Eligible shapes |
|---|---|---|---|
| Canvas | `viewBox="0 0 24 24"` | none. Compact 20u assets are a separate target (see §11) | n/a |
| Centre-lines | inside 2–22 | up to 1u beyond on **points and curves only** (ink to 0.5u from the edge) | triangle apex, circle/heart tops, sparkle points, house roof apex |
| Footprint (dominant centre-line extent) | 18–20u | 16u for intentionally small glyphs (plus, x, check, single chevrons) | glyphs whose peers are equally small |
| Ink-box centre | within 0.75u of (12,12) | up to 1.25u for optical centring | asymmetric masses: play, phone, hammer, pin |

- **Grid:** snap anchors (segment endpoints, `M` points, circle centres and
  radii, rect x/y/width/height) to the **0.5u grid**. Bézier **control
  points are exempt**. They set curvature, so judge them by handle ratio
  (§4), not by grid position. The audit measures anchors only.
- Prefer 45° and 90° for straight strokes. Other angles are fine when the
  metaphor needs them (send, pencil), with endpoints still on the grid.

## 2. Keyline shapes

Pick the keyline that matches the glyph's mass, so circles, squares and
rectangles read as the same size:

| Keyline | Centre-line box | Use for |
|---|---|---|
| Circle | **r 9.5** centred (authored default); r 10 only to match an existing r10 row | circle-* family, clock, globe, smile |
| Square | 18 × 18 at (3,3) | square, image, panels, app tiles |
| Portrait | 16 × 20 at (4,2) | file, phone, bookmark, shield |
| Landscape | 20 × 16 at (2,4) | mail, aperture, folder |

A circle needs a slightly larger nominal size than a square to look equal.
r 9.5 (19u) ≈ square 18u ≈ portrait 16 × 20.
[Optical size](../../../docs/OPTICS.md#optical-size) explains why, and how to
check it in a row.

## 3. Stroke

- 2u everywhere, set on the root. Never vary stroke width to add emphasis. Use
  a solid fill (state) or a size change instead.
- Never scale geometry that carries a stroke. `scale(1.1111)` on a 1.8 stroke
  gives 2u, but it pushes every anchor off the grid and every radius onto odd
  values (3 → 3.33).
- **Optical weight** (ink area / 576):
  - Compound glyphs (≥ 2 strokes or a container): 0.13–0.39. Above that the
    glyph looks like a blot at 16 px. Remove inner details or enlarge the
    counters.
  - Single-stroke glyphs (minus, chevrons, check, x) are naturally below
    0.13. The `light` flag is **advisory** for them.
  - Filled states: judge them against their outline twin on the sheet, not by
    density.

## 4. Corners

**Signature corner:** a cubic fillet with handle ratio ≈ 0.66 (control-arm
length / tangent length). That is softer than a circular arc (0.552). Write it
as relative cubic segments (the anchors land on the grid; the handles don't
have to):

- r 1: `c0-.7.3-1 1-1` (vertical → horizontal)
- r 2: `c0-1.3.7-2 2-2`
- r 2.5: `c0-1.7.8-2.5 2.5-2.5`

**Normative radius table** (centre-line radius; use exactly these values):

| Element | Size | Radius | Notes |
|---|---|---|---|
| Inner joins, door/handle corners | any | 1 | the minimum visible radius at 16 px |
| Small cell / tile | ≤ 8u | 1.5 | grid cells, blocks, keys |
| Tight container | 9–14u | 2 | nested panes, phone screens, badges |
| Default container | 15–18u | 3 | square, panels, cards, viewport |
| Soft container | 18–20u | 4 | calendar, app-like tiles; one tier per glyph |
| Hero container drawn as a path | 16–20u | 2–2.5 with signature fillets | home, aperture, folder |
| Nested element | n/a | ≤ outer radius − inset, where inset = centre-line distance between the two outlines; never < 1 | |

Rules:

- One radius per element, on every corner of that element.
- Siblings in a family share the radius (`square` and `square-plus`; all panels).
- `rect rx` is fine for plain rounded rectangles (circular arcs). Use a path
  with signature fillets when the container is the hero shape.
- Sharp corners are reserved for meaning: arrow tips, sparkle points, the
  check's vertex. They're still drawn with `stroke-linejoin="round"`.

## 5. Terminals

- Round caps on every open stroke. A cap adds 1u past the endpoint, so place
  endpoints 1u inside the edge you want the ink to reach.
- **Terminal clearance**, measured ink edge to ink edge: a terminal that points
  at another stroke must either **touch** it (centre-lines meet or overlap,
  which reads as a join) or keep **≥ 1.5u** of clear space (1u minimum).
  Anything between 0 and 1u is a sliver: a hairline of paper that vanishes or
  shimmers at 16 px. Measured offender: wand-2's crossbar end, 0.12u from the body.
- Arrowheads: 45° legs. Legs are 4–5u for full arrows and 3u inside small
  containers. Use the same leg length across a family.

## 6. Gaps, wedges and counters

- **Parallel gap** (two strokes running side by side), ink edge to ink edge:
  **≥ 1.5u** preferred, **1u** minimum. For 2u strokes that means centre-lines
  **3.5u apart** (preferred) or **3u apart** (minimum).
- **Junction wedge** (two strokes leaving a shared point at an angle): near
  the apex the white is always filled in. What matters is that it **opens to
  ≥ 1u of clear space before the shorter stroke ends**. Otherwise the whole
  wedge reads as a dark notch at 16 px. For 2u strokes, at distance d from the
  apex:
  - a stroke leaving a straight stroke at angle θ: clear = d·sin θ − 2, so
    it needs d ≥ 3 / sin θ (90° → 3u, 45° → 4.25u, 30° → 6u);
  - two strokes symmetric about a bisector, opening angle θ: clear =
    2d·sin(θ/2) − 2 (90° → 2.1u, 60° → 3u).

  So arrowhead wings at 45° to their shaft need ≥ 4.25u of wing to show white
  between wing and shaft. Shorter wings (≤ 3u, inside containers) read as a
  solid head, which is acceptable only when deliberate. Near-tangent departures
  (git-branch's old branch) never open. Depart at 35–45° or more and give the
  stroke the length the formula asks for.
- **Counter** (enclosed white): ≥ 2u across (inner ink edge to ink edge). For
  an r stroked circle that means r ≥ 2.
- **Dots:** r 1 (secondary) or r 1.5 (emphasis), filled with `currentColor` and
  `stroke="none"`. r 0.8 fades at 16 px.

The audit's `tight-gap` flag finds parallel gaps, terminal clearances, and
wedges that never open, all below 1u. Check the reported `minGapAt` point on
the zoom and apply the rules above.

## 7. Optical sizing and pixel fitting

A stroke edge lands on a device pixel boundary when

```text
device_edge = (centre_line ± 1) × size_px / 24 × DPR      is an integer
```

| Render | 1u in device px | 2u stroke | Centre-lines with both edges on pixels |
|---|---|---|---|
| 24 px, DPR 1 | 1 | 2 px | any integer |
| 12 px, DPR 1 | 0.5 | 1 px | odd integers |
| 16 px, DPR 1 | 0.667 | 1.33 px | none: always antialiased, so consistency matters more than alignment |
| 16 px, DPR 2 | 1.333 | 2.67 px | none |
| 32 px, DPR 1 | 1.333 | 2.67 px | none |

So at 16 px you can't pixel-snap. Rely on **consistency**: integer
centre-lines everywhere make every stroke blur the same way, so the glyph looks
even. Inspect the raster rather than predicting it. Render at DPR 1 **and** DPR
2, on light **and** dark (dark backgrounds make strokes look thicker and gaps
smaller, so judge gaps on dark).

- **What survives at 16 px:** gaps ≥ 1.5u, one silhouette, one inner mark.
- **What fails:** slivers < 1u; more than 3 parallel strokes in 12u (they
  merge into grey); dots < r 1; text-like marks shorter than 3u; nested
  containers with < 2u inset.
- **Detail budget:** one silhouette plus at most two inner features. If a glyph
  needs more, simplify the metaphor (one text line per page instead of two,
  three circuit nodes instead of five).

## 8. States and variants

- **Outline ↔ filled pairs share the outer silhouette.** Filling the
  centre-line path alone would shrink the silhouette by 1u (the missing
  stroke half-width). So the filled variant keeps the stroke: the same path
  with `fill="currentColor"` **and** the root stroke (`stroke="currentColor"
  stroke-width="2" stroke-linejoin="round"`).
- **Inner marks become knock-outs.** Add the mark's outline as an extra
  subpath in the same `<path>` with `fill-rule="evenodd"`. Draw the knock-out
  ≥ 1.5u wide (it loses 1u to the surrounding stroke, so draw it 1u larger than
  the outline mark's ink). Don't paint a background-coloured stroke on top.
  Glyphs must stay single-colour.
- **"Off" variants:** a 45° slash with centre-line (3,3) → (21,21). Break the
  underlying glyph so there is ≥ 1u of clear space (ink edge to ink edge) on
  each side of the slash ink. Never just overlay it.
- **Badges:** a circle with r 3–4 at the top right. Break the base glyph so
  there is a ≥ 1.5u clear ring between the base ink and the badge ink.
- Exact per-family state rules live in each direction's `references/states.md`.

## 9. Markup hygiene

Canonical file:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="…"></path></svg>
```

Not allowed: transform wrappers (identity ones included), `style=`,
`opacity`, `fill-opacity`, `data-*`, ids, `<defs>` / `<clipPath>` / `<mask>`
(express occlusion geometrically), hard-coded colours or CSS variables. Use
`<circle>`, `<rect>` and `<line>` freely. Animation stories rig child elements
by order, so keep element order stable when you redraw.

## 10. Construction sequence (worked example: a new `bell-off`)

1. **Keyline:** portrait mass, so the bell body sits in 16 × 18 at (4,3). Look
   at peers `bell` (18 × 20) and `message-circle` and match their footprint:
   ≈ 18u tall.
2. **Two thumbnails:** sketch two silhouettes at 16 px: the bell with a slash,
   and the bell with a slash plus a clapper. Keep the one that still reads at
   16 px. Here the clapper survives only if the slash leaves it ≥ 1.5u clear.
3. **Landmarks on the grid:** dome top (12,3), shoulders r 6 around (12,9),
   rim y = 17, flare to x = 4 / 20, clapper arc centre (12,20).
4. **Reserve the white first:** the slash runs (3,3) → (21,21). With 1u of
   clear space (ink to ink) each side, the body's centre-lines must stop
   3u from the slash centre-line, measured along the perpendicular
   (1u slash half-width + 1u clear + 1u body half-width).
5. **Skeleton:** draw the body as one open path (dome → right flare → rim →
   left flare), broken at the slash, and the clapper as a short arc. Use
   anchors on the 0.5u grid.
6. **Fillets:** rim corners r 1 with the signature handles (`c0-.7.3-1 1-1`
   pattern), and dome arcs as circular `a6 6`.
7. **Check 16 px:** render with `scripts/render-sheet.mjs --grid` at DPR 1
   and 2. Confirm the slash band stays open on dark, the clapper doesn't touch
   the rim (≥ 1.5u), and the ink centre is within 0.75u.
8. **Audit:** `node scripts/audit-icons.mjs`. A new glyph has no baseline, so
   the bar is **zero flags** (or a written waiver per §1). Then send it
   through the review loop.

## 11. Targets

| Target | Path | Canvas / stroke | Rules that bind |
|---|---|---|---|
| Library glyph | `catalog/<name>/icon.svg` | 24u / 2u | everything in this file and the audit |
| Compact master | `catalog/<name>/icon-16.svg` | 24u viewBox / 2u, `width` and `height` 16 | §12, and the root and steps in [docs/OPTICS.md](../../../docs/OPTICS.md#draw-a-16-px-master); tests in `test/optics.test.mjs` |
| Direction specimen | `site/directions/<family>/<concept>.svg` | 24u viewBox; stroke and character per the direction skill | §§ 1–2, 5–9 mechanics; stroke, footprint and corners follow the direction |

## 12. A 16 px master, or an exception?

`node scripts/check-optics.mjs --glyph <name>` decides whether there is a problem. `light` is the paper that the worst
counter still shows. `join` is the ink level at which two parts first touch.

| Finding | Fails when | At |
|---|---|---|
| `closed@12` | `light` < 0.50 | 12 px |
| `closed@16` | `light` < 0.55 | 16 px |
| `merged@12` | `join` ≥ 0.505 | 12 px |
| `merged@16` | `join` ≥ 0.40 | 16 px |

1. **Fix the 24u master** when the change does no harm there. It costs an app nothing.
2. **Draw a compact master** when 16 px fails, or when two parts merge at 12 px, and the primary must stay as it is.
   Aim past the line, not at it: `light` ≥ 0.8 and `join` ≤ 0.28 at both sizes, as in the three newest.

   | Glyph | Was | Now @12 / @16 | The one change |
   |---|---|---|---|
   | `wifi-off` | `merged@16` 0.443 | 0.274 / 0.185 | The slash moves away from the arcs |
   | `users` | `merged@12` 0.525 | 0.111 / 0.052 | The front person is narrower and the back shoulder moves 0.5u out |
   | `source-app-artifact` | `closed@12` 0.267, `closed@16` 0.444 | `light` 0.816 / 0.998 | The spark is solid |

3. **Write an exception** in `scripts/optics-exceptions.json` when the miss is only at 12 px and tiny, and 16 px is
   clear. `trash-2` misses `closed@12` by 0.006 (0.494) and shows 1.00 at 16 px. The first compact master in a
   small app also brings the size switch, about 1.3 kB (0.6 kB gzip) with 10 icons: too much for 0.006.

A compact master is judged at 12 and 16 px only, so a finding at 20 px stays with the primary: `source-app-artifact`
keeps its `closed@20` exception. Keep the element count and order of the primary, because stories find parts by
position, and play the hover story on the 16 px master too. For a Lucide glyph, run
`node scripts/sync-assets.mjs --modified <name>`. When the finding is gone, delete its exception row: a row that
excuses nothing fails the gate.
