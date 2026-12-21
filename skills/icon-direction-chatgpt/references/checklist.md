# Checklist — ChatGPT-inspired direction

Run on every specimen (or batch) after rendering the review sheet. Each row
is pass/fail; a single fail blocks. Paste this table into the reviewer
prompt.

## A. Format

| # | Check | Pass when |
|---|---|---|
| A1 | Root | `viewBox="0 0 24 24"`, `fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"` |
| A2 | Paint | only `currentColor` (`fill="currentColor"`, `stroke="none"` allowed on children); no hex colours, masks, filters, `style`, ids, transforms |
| A3 | File name | a shared concept id, `<id>-filled`, or one of the family extras (`sidebar new-chat voice copy regenerate share`) |
| A4 | Provenance | drawn from our measurements; no reference path data, no logos (OpenAI knot, ChatGPT app icon). The originality overlay (SKILL.md review step 2b) shows distinctive compounds at ≤ 0.5 contour agreement within 0.2u, or they have passed manual review. Generic primitives are exempt |

## B. Geometry

| # | Check | Pass when |
|---|---|---|
| B1 | Stroke | one weight, 1.6u, on every stroked element |
| B2 | Live area | ink within 2.2–21.8 on both axes |
| B3 | Footprint | matches the SKILL.md footprint table: hero band 18.4–19.6. Per-glyph keylines: disc Ø 19.6 ± 0.1; share 17.6 × 19 ± 0.3; play 14.7 × 16.2 ± 0.3; search 16.2 ± 0.3; pencil 16.7 ± 0.3; regenerate 15.4 × 16.8 ± 0.3; plus 17.6 ± 0.2; sidebar 17.6 / 11.6 ± 0.2; close 14.6 ± 0.2 |
| B4 | Centring | bbox centre within 0.3u of (12, 12). Directional glyphs: play bbox centre (12.75, 12), and the rendered alpha centroid within 0.4u of (12, 12), else optical review |
| B5 | Terminals | all open ends round; no flat / angled / tapered ends |
| B6 | Corners | tier by *shorter centre-line side*: M [12, 16) r 2.8–3.2, L [16, 18.2] r 3.4–3.6 (documented exception: camera body uses L). One tier per element; equal stacked/nested boxes share one radius; polygon vertices per the SKILL.md fillet table (play 1.6–1.7, house apex 1.7, base 2.8) |
| B6b | Keyline fit | parts meant to sit on a keyline circle really do (gear tips are arcs on r 8.8, not chords) |
| B7 | Gaps | per the SKILL.md gap classes, as **visible** widths measured at the shortest boundary distance: touch 0; separation ≥ 1.4; knock-out ≥ 1.6 (≥ 2 to a disc edge); meaning-carrying cut ≥ 1.8; open-frame exit ≥ 2. Formulas: stroke↔stroke `d − 1.6`, stroke↔fill `d − 0.8`, fill↔fill `d`. No 0.1–0.6u slivers. Counters: sun interior ≥ 2, lens ≥ 4, gear hole ≥ 4 |
| B8 | Detail budget | ≤ 3 *semantic* parts (a repeated motif such as the five voice bars or three dots counts as one); at most one interior detail (lens, door, sun, hub) |

## C. Character

| # | Check | Pass when |
|---|---|---|
| C1 | Quiet weight | reads lighter than the house/Instagram 2u set at the same size |
| C2 | Softness | containers on their radius tier (B6), which reads soft (≈ 22 % on full frames); directional points (nib, foot, arrow tips) stay articulate |
| C3 | Metaphor | uses the family metaphor (square-and-pencil, square-on-square, arrow-out-of-tray, two-line sidebar, five-bar voice, lower-left speech foot, arched-door home) |
| C4 | Signatures present across the set | disc send, lower-left speech foot, hollow top-right sun, thin small action glyphs, asymmetric two-line sidebar |
| C5 | Not generic | could not pass for a Lucide default; would be sorted into this family among Instagram / Threads / Edits sheets |

## D. States

| # | Check | Pass when |
|---|---|---|
| D1 | Filled only for state | `-filled` exists only for home, heart, message, bell, user, bookmark, play, pencil, send, voice |
| D2 | Same silhouette | outline and `-filled` ink bboxes match (≤ 0.1u). **Accent-disc pairs (send, voice) are exempt**: they are checked by D4 instead |
| D3 | Knock-outs | visible widths: universal floor 1.6; home door ≥ 4; bell clapper gap ≥ 1.8; eraser cut ≥ 1.8; head/torso ≥ 2. A stroked filled shape needs a centre-line opening = visible + 1.6 |
| D4 | Disc rules | disc partners: Ø 19.6 at (12, 12), `stroke="none"`, even-odd knock-out, symbol on its own keyline, every knock-out contour ≥ 2u from the disc edge, slots 1.6 wide on a 3.2 pitch |
| D5 | Badge / slash | ≥ 1.8u clearance ring (1.2 px at 16 px); badge Ø 4.4–5 top-right; slash 45° full box |

## E. Rendering

| # | Check | Pass when |
|---|---|---|
| E1 | 16 px | every glyph identifiable at 16 px without its label, light and dark, on **both a DPR 1 and a DPR 2 sheet** |
| E2 | Weight parity | compare within groups (outlines / filled / discs), never across them. Measure rasterised ink coverage on the 24 × 24 canvas (outlines measured 0.09–0.25; sparse marks like more 0.04 and sidebar 0.08 are expected lows); send outliers to optical review rather than resizing automatically. Dense glyphs shrink, the stroke never changes |
| E3 | Sheet flags | rendered with `--grid --cols 2` at `--dpr 2` **and** `--dpr 1`, with the same title pattern as the previous iteration |
| E4 | Review | deterministic geometry checks (B2–B7, D2–D4) pass first. Then an independent visual reviewer is given the **artwork** (sheets + SVGs + reference board), not only the skill text. Each claim verified against the SVG source and measured ink/gaps; rejections logged with numbers in `ref-corpus/chatgpt/ledger.md`; confirmation pass received |
| E5 | Change discipline | every geometry change traces to a concrete claim (glyph + measurable defect) or a checklist fail. Empty or summary-only critiques produce a ledger entry, not edits. New sheets when geometry, render config or comparison assets change, or on request |
