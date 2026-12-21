---
name: open-icon-animation
description: Author, rig, review, and refine flat-ink hover/click animations ("stories") for @phil8-li/open-icon-library glyphs shown at 16–32 px. Use when designing a new icon animation, improving or re-rigging an existing story after a glyph redraw, reviewing motion with frame strips, tuning spring physics, or keeping motion coherent with a design direction (Instagram, Threads, Edits, ChatGPT).
license: MIT
---

# Open Icon Animation

Animate **what the icon means**. Keep it readable at 16 px, keep the original
geometry and stroke weight, and land exactly on the static glyph.

```text
Meaning → Clarity → Physical credibility → Delight      (strict order)
```

Read before authoring:
- [Storytelling](references/storytelling.md): meaning → 1- or 2-beat story,
  anti-patterns, and how to animate each design direction.
- [Motion language](references/motion-language.md): measured verbs,
  archetypes, timing table and signature moves of the existing 175 stories.
- [Visual invariants](references/visual-invariants.md) ·
  [Physical motion & materials](references/physical-motion.md)
- Engine: [physics.mjs](../../site/engine/physics.mjs) ·
  [player.mjs](../../site/engine/player.mjs) ·
  [story-builders.mjs](../../site/engine/story-builders.mjs) ·
  [svg-parts.mjs](../../site/engine/svg-parts.mjs)

A story is an entry in `site/engine/stories/<motionClass>.mjs`:
`{ rung, motionClass, means, says, whyRung, holds, duration, animate(svg, ctx) }`.
`npm test` enforces 1:1 parity between stories and `icons.json`.

---

## 1. Brief (answer before touching code)

1. **Meaning**: what the user gets when they press the icon (a consequence, not a noun).
2. **Verb**: one physical action. See the verb families in motion-language §2.
3. **Actor / anchor**: the part that moves, and the part that holds still so the motion reads.
4. **Constraint**: the hinge, rail, pivot or contact point. Read it from the glyph's geometry.
5. **Defining pose**: the single frame that shows the verb. The story exists to reach it.
6. **Shape**: 1-beat (action → rest), 2-beat (action → consequence → rest), or
   held state (`holds: true`: arrive in 340–420 ms and stay while hovered).
7. **Direction voice**: which design direction the glyph is drawn in (storytelling §6).

Climb the rung ladder only as far as needed and justify it in `whyRung`:
**1** act with the existing parts → **2** add marks in the glyph's own ink →
**3** draw (only when drawing *is* the act).

## 2. Non-negotiables (every frame, 16–32 px)

1. **Frame 0 is the static icon.** One-shots end exactly on it. No blank first frame, no pop.
2. **Flat ink.** Use `currentColor` at full opacity. A fill is a state (outline → solid), never a
   grey shade (`fill-opacity` tints are banned). Occlude with `<mask>` / `<clipPath>`, never by
   painting the background colour.
3. **Constant stroke.** Never `scale()` stroked ink. Move vertices, lengths, or parts. Added
   marks use the glyph's stroke width (2u at 24).
4. **Stay in the box.** Swept ink stays inside the viewBox (≤0.6u excursion) unless a departing
   object is deliberately clipped. Keep ≥1 CSS px of white between moving strokes at 16 px.
5. **The meaning holds in every frame.** At the peak pose the icon still says the same thing:
   a plus never passes through ×, and an arrow never winds up backwards.
6. **Rig from the glyph, not from constants.** Read endpoints, boxes and pivots with
   `getBBox()`, `getPointAtLength()` and attributes, so the story survives redraws (see §6).
7. **Rhythm band.** Peak at 150–200 ms, breathe about 150 ms, home by about 620 ms. One-shots run
   600–850 ms and held arrivals 340–420 ms. See motion-language §4.
8. **Engine hygiene.** Snapshot children before `wrapPart`/`explodePath`. Keep mask hosts
   untransformed. Retract-draw runs monotonically. Register any inline style you set in
   `ctx.cleanups`.

## 3. Build with the shared vocabulary

| Need | Use |
| --- | --- |
| Directional push (tip leads, tail follows) | `followPair` in directional.mjs, `lunge(d, {anticipate: 0})` |
| Held open / closed state | `go` / `hinge` / `settle(1, {within})` + `holds: true` |
| Outline → solid state (Instagram voice) | `solidFillStory({ reveal: "bloom" \| "rise" \| "drop" })` in story-builders |
| Ringing / hanging parts | `swing`, coupled driver → driven with a 35–55 ms offset |
| Carried paper | `arcLunge` + `MOTION.paper` |
| Symmetric turn | `calmTurn(deg)` onto the symmetry angle |
| Grow-to-add | `animatePlusArms` (arms reach in sequence, a plus in every frame) |
| Drawing act without a blank frame | re-strike: keep part of the stroke and redraw the rest (`tickCheckStroke`) |
| Material springs | `MOTION.pointer / paper / detent / lid / panel / loose / quiet` |

## 4. Review loop (every new or changed story)

```text
render strip ──► automated metrics ──► visual critique ──► fix ──► re-render ──► confirm
```

1. **Render.** `node scripts/render-frames.mjs --out-dir <dir> --zoom 72 <names…>` writes one
   strip per icon: 8 evenly spaced frames plus the ★ peak pose, with rows for 16/32 px on light
   and dark and a 72 px zoom. Red ticks mark the viewBox, and the energy curve and flags sit
   underneath. Keep the flags identical between iterations. Add `--at 110,130` to inspect
   specific moments.
2. **Measure.** The same run prints metrics (use `--analyze-only` for numbers only, `--metrics`
   for JSON):
   `startDiff`/`endDiff` (rest fidelity), `minInk` (blank frames), `maxJump` (pops),
   `overflow` (u beyond the viewBox), `scaled` (stroke scaling), `peakMs`/`peakDiff`, `settleMs`.
   Fix every flag or justify it in the story comment.
3. **Critique.** Send the strip PNGs (≤30 images per reviewer conversation; downsample with
   `magick in.png -resize 50% out.png` and make before/after pairs with `magick a b -append`) plus
   the story source to an independent visual reviewer with the rubric below.
   Ask for ranked issues with fixes in ms and grid units.
4. **Verify the critique.** Visual reviewers can misread images. Confirm each claim against the code,
   the SVG numbers, or a `--at` render before acting.
5. **Fix and re-render** with identical flags. Then request confirmation on the before/after pair.

## 5. Scoring rubric (0–2 each, 12 max)

| | 2 = good | 1 = weak | 0 = failing |
| --- | --- | --- | --- |
| **S** story | Acts out the meaning or consequence | Related but generic | Decorative or contradicts the meaning |
| **P** purpose | One clear verb, actor + anchor | Busy, or the whole glyph moves | Wiggle, scale-pop, orbit |
| **L** 16 px | Action readable in light and dark, glyph recognisable in every frame | Readable only at 32 px | Shards, merging strokes, or no visible change (<12% ink) |
| **F** rest fidelity | Frame 0 and the end are exact, no pop | Small mismatch or a short pop | Blank frame or wrong rest |
| **C** clearance & ink | In the box, constant stroke, flat full ink | ≤1u excursion, thin marks | Clipping, scaling, tonal fills |
| **R** rhythm | Peak 150–200 ms, settled by ~620 ms | Slightly slow or fast | Sluggish (>850 ms) or twitchy (peak <80 ms) |

Verdicts: **keep** ≥11 with no 0 · **polish** (amplitude or timing) · **refine** (story fine,
execution weak) · **redo** (story wrong or illegible).

## 6. Refinement workflow (improving existing stories)

1. **Audit the set.** `node scripts/render-frames.mjs --all --out-dir <before> --zoom 72 --metrics
   <before>/metrics.json`. Sort by flags, then have a visual reviewer score the strips in batches of about 12
   with the rubric. Keep the `before/` strips. They are the baseline for every later pair.
2. **Pick targets.** Take redo and refine verdicts first, then high-traffic glyphs (heart, home,
   search, bell, message, share, bookmark, plus, settings, send, trash, copy, check).
3. **Prefer shared fixes.** Many stories share a builder (`tickCheckStroke`,
   `animatePlusArms`, `departingPlaneStory`, `animateBarChart3`). Fixing the builder fixes the
   whole family. Re-verify every member.
4. **Change the story, not just the numbers,** when the verdict is redo. Rewrite `means` /
   `says` / `whyRung` so they describe the new motion truthfully.
5. **Pair evidence.** Write after-strips with identical flags to `after/strips/<name>.png`,
   make before/after pairs, get visual-review confirmation, then commit.
6. **Glyph redraws.** When a glyph's SVG changes (child order, count, or coordinates), run
   `--analyze-only` on the changed names. Any `startDiff`/`endDiff` > 0, a story error, or 0%
   change means the rig is stale. Re-rig from the new geometry (§2.6) and re-verify.

## 7. Interaction lifecycle

- One authoritative clock (`StoryRun.renderAt(ms)`) drives WAAPI effects and morphs:
  `play`, `pause`, `resume`, `seek(ms)`, live rate, and reverse at 1.4× on leave for held stories.
- Hover intent is 50 ms. Re-hovering mid-reverse resumes forward from the playhead. One-shots
  finish on an early leave.
- `prefers-reduced-motion: reduce` stops playback and restores the static SVG immediately. Touch
  never sticks on hover.

## Definition of done

- [ ] Brief answered. `means` / `says` / `whyRung` describe the actual motion.
- [ ] `render-frames` shows no flags, or each remaining flag is justified in a code comment.
- [ ] Strip reviewed at 16 px light and dark. Visual-review confirmation is recorded for the before/after pair.
- [ ] Rig reads the glyph's own geometry wherever practical.
- [ ] `npm test` is green: parity, physics, and assets.
