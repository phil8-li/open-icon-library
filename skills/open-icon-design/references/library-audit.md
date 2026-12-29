# Library audit: the measured visual language of our glyphs

How the 175 primary glyphs in `svg/` are drawn. Every number was measured by
[`scripts/audit-icons.mjs`](../../../scripts/audit-icons.mjs) on the 0.3.0
tree, unless it is labelled **observed** (seen on rendered review sheets) or
**inferred** (a design reading of the numbers). Units are 24-grid units (u). At
16 px, 1u = 0.67 px.

Two scripts, two jobs:

- `audit-icons.mjs` describes and ranks. It never fails. Use it to compare a
  draft with the family.
- `check-optics.mjs` decides. CI runs it on all 197 masters, and it exits 1 on a
  finding. The rules, the limits and the exceptions are in
  [docs/OPTICS.md](../../../docs/OPTICS.md).

Regenerate the numbers after any change:

```sh
node scripts/audit-icons.mjs --md audit.md --json audit.json   # --top N for a longer outlier table
node scripts/check-optics.mjs --json optics.json
```

The audit JSON has one record per glyph: `inkBox`, `geometrySize`, `occupancy`,
`padding`, `density`, `cornerRadii`, `cornerHandle`, `rectRadii`,
`circleRadii`, `minGap`/`minGapAt`, `grid.half`, `transforms`, `markup`,
`colours`, `flags[]`, `score`.

## 1. House conventions (the dominant style)

| Property | Value | Share |
|---|---|---|
| Canvas | `viewBox="0 0 24 24"` | 170 / 175 |
| Paint | `fill="none" stroke="currentColor"` outline | 148 stroke, 20 mixed, 7 solid |
| Stroke | 2u effective on the 24 grid | 165 / 168 stroked |
| Caps / joins | `round` / `round` | all |
| Elements | path 308 · circle 81 · rect 46 · line 4 · g 9 | |
| Sets | core 112 · product 28 · lucide 26 · foundation 9 | 146 authored, 29 Lucide-derived |
| 16 px masters | `svg/compact/` | 22 |

## 2. Authored vs Lucide-inherited

The authored glyphs, especially the `core` set, define the house voice. The
Lucide drawings are close cousins with different habits. Measured on stroked
glyphs (140 authored, 28 Lucide):

| Metric | Authored | Lucide | What it means |
|---|---|---|---|
| Centre-line extent / 20u live area (p10 / median / p90) | 0.83 / 0.93 / 1.00 | 0.87 / 1.00 / 1.00 | Authored glyphs sit slightly **inside** the live area (18–20u). Lucide fills it edge to edge. |
| Min ink padding to canvas edge (median) | 1.5u | 1.0u | Authored glyphs breathe more. |
| Ink density (ink area / 576; p10 / median / p90) | 0.13 / 0.25 / 0.36 | 0.14 / 0.26 / 0.34 | Same weight band. |
| Anchor points on the 0.5u grid (Bézier control points excluded) | 86 % (core 87 %) | 72 % | Authored geometry snaps its anchors to half units. Control handles (`.7`, `1.3`) are free |
| 90° corner handle ratio (median) | **0.67** | 0.55 | **Signature:** authored corners are cubic fillets with long handles (e.g. `c0-.7.3-1 1-1` for r1, `c-1.3 0-2-.7-2-2` for r2), a softer squircle-like corner. Lucide uses true circular arcs (`a2 2 0 0 1 2-2`). |
| Path corners drawn as arc / cubic | 8 / 216 | 52 / 3 | Same signature, counted. |
| Smallest clear gap, where one exists (p10 / median) | 1.2 / 1.5u | none under 1.6u | No glyph has a gap under 1u. |
| Open terminals per glyph (median) | 4 | 4 | Open strokes with round caps are normal. Closed containers carry inner marks. |

**Inferred house voice:** a friendly geometric outline. It uses a medium 2u
monoline, soft squircle corners (handle ≈ 0.66), round terminals everywhere,
and an 18–20u footprint with ~1.5u breathing room. Detail is low to moderate:
one silhouette plus one or two inner marks.

## 3. Shape vocabulary (measured radii)

| Element | Measured values | Rule to keep |
|---|---|---|
| Full circles | **r9.5**: circle-alert, circle-check, circle-stop, circle-x, clock, contact-round, globe, play-circle. r10: circle-dot, circle-help, compass, info, minus-circle, smile, target. r9: theme-contrast | **Default r9.5** (the authored norm, 1.5u padding). Use r10 only to match an existing r10 row, and don't mix 9.5 and 10 in one row of UI. The 16 px masters keep the radius of their primary. |
| Large containers (≥ 16u) | rect rx 2–4u (calendar 4, square 4, viewport-resize 3, square-plus 2, panel-* 2) | Use the normative table in [craft-foundations §4](craft-foundations.md#4-corners): 3u default, 4u soft, 2–2.5 signature fillets for hero paths. |
| Small containers (≤ 8u cells) | rx 1.5 (blocks), 2.5 (overview-grid) | 1.5u for cells (overview-grid's 2.5 is the outlier). |
| Inner fillets | r1 to r1.5 (pin) | 1u is the minimum visible radius at 16 px. |
| Dots / points | r0.5 with a 2u stroke, r1 to r1.8 filled, r2.2 (easing-curve) | **Inconsistent.** Use r1 for secondary dots and r1.5 for emphasis. r0.8 fades at 16 px (**observed**). |

Still open: `square` rx4 vs `square-plus` rx2 at identical 18u size, and
`overview-grid` rx2.5 vs `blocks` rx1.5.

## 4. Departures from the conventions (inventory)

| Kind | Count | Glyphs |
|---|---|---|
| Non-24 viewBox | 5 | `system-appearance` (20u); `download-chevron` (16u); `task-inline-check` (12u); `disclosure-caret` (8u); `shared-space` (910u) |
| Other stroke weights | 3 | `download-chevron` 2.55u, `system-appearance` 2.1u, `task-inline-check` 3.6u. Each has a written exception |
| Scale wrappers | 0 | |
| Nudge wrappers (translate only) | 3 | paperclip, thumbs-up, thumbs-down |
| Hard-coded colour | 0 | |
| Extra markup | 1 | folder-open |
| Ink within 1u of the edge | 5 | paper-plane 0.39 and paper-plane-filled 0.40, each with a written exception; smile-plus 0.95, gauge 0.98, brain-circuit 0.99 |
| Smallest gaps | none < 1u | folder-plus 1.00, source-app-artifact 1.06, assistant-monogram-m 1.11, settings 1.17, hand 1.19, pen-tool 1.25, file-pen 1.26 |
| Off centre by 0.75u or more | 1 | play 2.1u, on purpose |
| Density outside 0.134–0.39 | 16 | heavy: globe. Light: single-stroke glyphs (check, chevrons, minus, plus) and the lone task checks, which are light by nature, plus chat-collapse/expand, content-quote, grip, list-checks |
| Counters or gaps below the small-size limits | 5 | layers-3, qr-code, sparkles and source-app-artifact at 20 px; trash-2 at 12 px. Each has a written exception |

The script counts a clearance only where it is a local minimum, so the
tapering white inside a junction wedge isn't reported as a sliver. Wedges have
their own rule: the white must open to ≥ 1u before the shorter stroke ends
(formula in [craft-foundations §6](craft-foundations.md#6-gaps-wedges-and-counters)).
Judge them on the zoom.

## 5. Visual-language consensus from six reviewer passes

Six review sheets (30 glyphs each, `--grid --dpr 2 --cols 2`) were critiqued
independently. The reviewers agreed (**observed**) on:

- **Stroke:** medium 2u monoline. It holds at 16 px without looking bold at 32 px.
- **Corners:** soft geometric, typically 2–4u on containers, with rounded joins even on angular symbols.
- **Footprint:** 18–20u dominant dimension. Occasional 1u optical overshoot past the live area is fine.
- **Terminals:** consistently round, including arrowheads and short inner marks.
- **Detail:** restrained. One strong silhouette plus at most two or three inner features.

## 6. Refinement queue

Highest scores of `audit-icons.mjs` that are not deliberate, with what the
source shows:

| Glyph | Why |
|---|---|
| paperclip, thumbs-up, thumbs-down | A translate wrapper instead of redrawn geometry |
| link-2, source-link | 15.3u extent, 20 % of anchors on the half grid. Two names for one picture |
| shared-space | 0 % of anchors on the half grid, 10 corner radii. A solid mark on its own 910u canvas; its story depends on the three subpaths |
| file, file-text, file-code-2, file-x-2, source-app-doc, source-app-artifact, source-diff | Four or more corner radii in one glyph |
| square / square-plus, overview-grid / blocks | Radius mismatch in one family (§3) |

Leave the `assistant-monogram-*` letterforms alone: they are filled marks by
design.

> [!NOTE]
> Some non-24 canvases are deliberate compact assets that tests assert
> (`system-appearance` 20u / 1.75 stroke; `task-inline-check` absolute-stroke
> behaviour in `test/icons.test.mjs`). Change those only together with the
> test and with a written rationale.
