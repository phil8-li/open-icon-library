# Library audit: the measured visual language of our glyphs

How the 175 glyphs in `svg/` are actually drawn. Every number below was
measured by [`scripts/audit-icons.mjs`](../../../scripts/audit-icons.mjs) on the
2026-12-20 tree, unless it is labelled **observed** (seen on rendered review
sheets) or **inferred** (a design reading of the numbers). Units are 24-grid
units (u). At 16 px, 1u = 0.67 px.

Regenerate the numbers after any change:

```sh
node scripts/audit-icons.mjs --md /tmp/audit.md --json /tmp/audit.json   # --top N for a longer outlier table
```

The JSON has one record per glyph: `inkBox`, `geometrySize`, `occupancy`,
`padding`, `density`, `cornerRadii`, `cornerHandle`, `rectRadii`,
`circleRadii`, `minGap`/`minGapAt`, `grid.half`, `transforms`, `markup`,
`colours`, `flags[]`, `score`.

## 1. House conventions (the dominant style)

| Property | Value | Share |
|---|---|---|
| Canvas | `viewBox="0 0 24 24"` | 163 / 175 |
| Paint | `fill="none" stroke="currentColor"` outline | 147 stroke, 22 mixed, 6 solid |
| Stroke | 2u effective on the 24 grid | 153 / 169 stroked |
| Caps / joins | `round` / `round` | all but 2 joins |
| Elements | path 315 · circle 79 · rect 45 · line 7 · g 61 | |
| Sets | core 75 · lucide 63 · product 28 · foundation 9 | 103 authored, 66 Lucide-derived stroked glyphs |

## 2. Authored vs Lucide-inherited

The authored glyphs, especially the `core` set, define the house voice. The
Lucide drawings are close cousins with different habits. Measured on stroked
glyphs:

| Metric | Authored | Lucide | What it means |
|---|---|---|---|
| Centre-line extent / 20u live area (p10 / median / p90) | 0.81 / 0.95 / 1.00 | 0.95 / 1.00 / 1.00 | Authored glyphs sit slightly **inside** the live area (18–20u). Lucide fills it edge to edge. |
| Min ink padding to canvas edge (median) | 1.5u | 1.0u | Authored glyphs breathe more. |
| Ink density (ink area / 576; p10 / median / p90) | 0.12 / 0.24 / 0.37 | 0.17 / 0.26 / 0.36 | Same weight band. Outside 0.12–0.40 reads light or heavy. |
| Anchor points on the 0.5u grid (Bézier control points excluded) | 83 % (core 91 %) | 61 % | Authored geometry snaps its anchors to half units. Control handles (`.7`, `1.3`) are free |
| 90° corner handle ratio (median) | **0.66** | 0.55 | **Signature:** authored corners are cubic fillets with long handles (e.g. `c0-.7.3-1 1-1` for r1, `c-1.3 0-2-.7-2-2` for r2), a softer squircle-like corner. Lucide uses true circular arcs (`a2 2 0 0 1 2-2`). |
| Path corners drawn as arc / cubic | 47 / 133 | 137 / 7 | Same signature, counted. |
| Smallest clear gap, where one exists (authored p10 / median) | 0.48 / 1.21u | Lucide glyphs have no free-standing gaps < 1.6u | Most glyphs keep ≥ 1u. The tail is the sliver bugs listed below. |
| Open terminals per glyph (median) | 4 | 4 | Open strokes with round caps are normal. Closed containers carry inner marks. |

**Inferred house voice:** a friendly geometric outline. It uses a medium 2u
monoline, soft squircle corners (handle ≈ 0.66), round terminals everywhere,
and an 18–20u footprint with ~1.5u breathing room. Detail is low to moderate:
one silhouette plus one or two inner marks.

## 3. Shape vocabulary (measured radii)

| Element | Measured values | Rule to keep |
|---|---|---|
| Full circles (circle-* family) | authored **r9.5** (circle-alert, circle-check, circle-x, clock, globe); Lucide r10 (info, circle-help, circle-dot, compass, minus-circle, play-circle, target, contact-round) | **Default r9.5** (the authored norm, 1.5u padding). Use r10 only to match an existing r10 row, and don't mix 9.5 and 10 in one row of UI. |
| Large containers (≥ 16u) | rect rx 3–4u (calendar 4, square 4, viewport-resize 3); path fillets r2–2.5 (home, aperture) | Use the normative table in [craft-foundations §4](craft-foundations.md#4-corners): 3u default, 4u soft, 2–2.5 signature fillets for hero paths. |
| Small containers (≤ 8u cells) | rx 1.5 (blocks), 2.5 (overview-grid) | 1.5u for cells (overview-grid's 2.5 is the outlier). |
| Inner fillets | r1 at joins (home door, pin) | 1u is the minimum visible radius at 16 px. |
| Dots / points | r0.8 (calendar) … r1.2–1.4 … r2.2 (easing-curve) | **Inconsistent.** Use r1 for secondary dots and r1.5 for emphasis. r0.8 fades at 16 px (**observed**). |

Inconsistencies seen on the sheets (**observed**, confirmed in SVG):
`square` rx4 vs `square-plus` rx2 at identical 18u size. `panel-top-open`
(rx 3.33 after scale) vs `panel-left` / `panel-right` rx2. `overview-grid`
rx2.5 vs `blocks` rx1.5.

## 4. Departures from the conventions (inventory)

| Kind | Count | Glyphs |
|---|---|---|
| Non-24 viewBox | 12 | `source-dashboard`, `source-diff`, `source-link`, `source-visualization` (−1.768 zoom → 1.57u stroke); `source-experiment`, `source-wiki` (−1.895 zoom → 1.55u); `mac-app-download`, `system-appearance` (20u); `download-chevron` (16u); `task-inline-check` (12u → 3.6u stroke); `disclosure-caret` (8u); `shared-space` (910u) |
| Scale wrappers `<g transform="translate(..) scale(s)">` with s ≠ 1 | 20 | mostly Lucide at s = 1.1111 with stroke 1.8 (chevrons-up-down, corner-up-left, external-link, git-branch, git-pull-request, history, image, list-collapse, loader-circle, map, moon, panel-top-open, play, refresh-cw, rotate-ccw, search, table-2); `minus` s = 1.4286; `pen-tool` s = 1.0204; `at-sign` scale(.875 1) |
| Nudge wrappers (translate only) | 7 | star, star-filled (y +0.45), file-code-2, paperclip, thumbs-up, thumbs-down, source-diff |
| Identity wrappers (dead markup) | 26 | archive, copy, info, mail, share, sun, users, … |
| Other stroke weights | 16 | chat-collapse/expand 1.75, download-shield 1.7, plus the viewBox cases above |
| Hard-coded colour | 2 | `source-app-artifact`, `source-app-doc` (violet var + white) |
| Runtime markup / defs | 7 + 2 | markup flag: `folder-open` (inline `style` pinning 16 px, `opacity="0"` ghost path, `fill-opacity`), `source-app-artifact` / `source-app-doc` (no width/height, colour), `shared-space`, `disclosure-caret`, `mac-app-download` (no width/height), `panel-right-open`; defs flag: `panel-left-open` / `panel-right-open` (`<defs><clipPath>` with a React `useId` id, `width="6px"`) |
| Sliver gaps < 1u (local-minimum clearances between strokes) | 9 | wand-2 0.12 (crossbar end short of the body), assistant-monogram-m 0.22, spacing-gap 0.40 (bar to arrow tip), pin-off 0.47, type-scale 0.50 (feet), file-pen 0.73, folder-open 0.78, upload-cloud 0.83, hand 0.90 |
| Ink within 1u of the edge | 5 | sparkles 0.50, hammer 0.58, triangle-alert 0.67, layers-3 0.70, home 0.88 (triangle and home are acceptable optical overshoot; hammer and layers-3 are also off-centre) |
| Density outside the band | 18 | heavy: globe, table-2. Light: single-stroke glyphs (check, chevrons, minus, plus, x), which are light by nature, plus chat-collapse/expand, download-chevron, mac-app-download, source-link, task-*-check |

The script counts a clearance only where it is a local minimum, so the
tapering white inside a junction wedge isn't reported as a sliver. Wedges have
their own rule: the white must open to ≥ 1u before the shorter stroke ends
(formula in [craft-foundations §6](craft-foundations.md#6-gaps-wedges-and-counters)).
Judge them on the zoom. git-branch's old near-tangent branch failed it. The
globe's lens (meridians leave the poles at 45°) passes, and so does
clapperboard's stripe/frame junction, though narrowly.

The script and the visual reviewer worked independently, and they agree.
Seven of the reviewer's ten gap complaints are on the sliver list (wand-2,
type-scale, upload-cloud, file-pen, hand, pin-off, spacing-gap). The others
are wedge or counter cases: clapperboard (a junction), pen-tool (a counter
< 2u), and globe (retracted after measurement). qr-code measures exactly 1.0u:
at the threshold, and it looks tight because its counters are small.

## 5. Visual-language consensus from six reviewer passes

Six review sheets (30 glyphs each, `--grid --dpr 2 --cols 2`) were critiqued
independently. The reviewers agreed (**observed**) on:

- **Stroke:** medium 2u monoline. It holds at 16 px without looking bold at 32 px.
- **Corners:** soft geometric, typically 2–4u on containers, with rounded joins even on angular symbols.
- **Footprint:** 18–20u dominant dimension. Occasional 1u optical overshoot past the live area is fine.
- **Terminals:** consistently round, including arrowheads and short inner marks.
- **Detail:** restrained. One strong silhouette plus at most two or three inner features.
- **Weakest families:** the `source-*` product glyphs (thin, small, duplicated), the panel open states (solid fill blocks), plus/minus parity, and the file family (`file-code-2` and `file-x-2` shells narrower than `file`).

## 6. Ranked outliers (refinement queue)

Score = sum of weighted flags (see `audit()` in the script) plus reviewer
findings. Verified against the SVG source.

| # | Glyph | Why |
|---|---|---|
| 1 | folder-open | Inline `style` pins 16 px (renders tiny at other sizes), ghost `opacity=0` path, tint fill |
| 2–3 | source-app-artifact, source-app-doc | Hard-coded violet/white fills, illustration style, identical silhouettes |
| 4–9 | source-dashboard, source-visualization, source-diff, source-wiki, source-experiment, source-link | Zoomed viewBox → 1.55–1.57u stroke, 15.7u footprint, off-grid; dashboard and visualization are identical |
| 10 | task-inline-check | 12u canvas → 3.6u stroke; far heavier than task-selection-check |
| 11 | mac-app-download | 20u canvas, 2.1u stroke, ink centre y = 10.8 (sits high) |
| 12 | download-chevron | 16u canvas, 2.55u stroke |
| 13–14 | chat-expand, chat-collapse | 1.75u stroke, 14u extent, 4u shafts become specks at 16 px |
| 15 | download-shield | 1.7u stroke |
| 16 | minus | scale(1.4286), spans 2..22 vs plus 5..19 |
| 17 | circle-stop | Solid 20u rounded square, no circle |
| 18–20 | panel-left-open, panel-right-open, panel-top-open | Solid pane blocks; `useId` clip ids; panel-top-open scale-wrapped and rounder |
| 21 | spacing-gap | Filled 2.6u bars, 0.4u gap to arrow tips |
| 22 | wand-2 | Crossbar end stops 0.12u short of the wand body |
| 23 | type-scale | Crossbar end stops short of the A leg; feet 0.5u apart |
| 24 | pen-tool | scale(1.0204), 1.96 stroke; dense nib junction, counter < 2u |
| 25 | git-branch / git-pull-request | scale(1.1111); git-branch's branch leaves the trunk almost tangentially (a wedge that never opens). Depart at 35–45° when you redraw |
| 26 | hand | 0.9u finger gaps merge at 16 px |
| 27 | upload-cloud | Arrowhead 0.83u from the cloud terminals |
| 28 | globe | *Soft.* Density 0.40 (heavy). Its pole wedges open and the reviewer passes it at 16 px. Lowest priority |
| 29 | pin-off, file-pen, folder-open | 0.47 / 0.73 / 0.78u gaps |
| 30 | shared-space, disclosure-caret | Foreign canvases, solid marks, 9 distinct radii (shared-space) |

Also: `square` vs `square-plus` radius; `hammer` and `layers-3` edge and
centring; `table-2` density 0.40; `at-sign` 1.87u stroke; the 1.1111
scale-wrapped Lucide batch; and the r9.5 / r10 circle split. Leave the
`assistant-monogram-*` letterforms alone: they are filled marks by design.

> [!NOTE]
> Some non-24 canvases are deliberate compact assets that tests assert
> (`system-appearance` 20u / 1.75 stroke; `task-inline-check` absolute-stroke
> behaviour in `test/icons.test.mjs`). Change those only together with the
> test and with a written rationale.
