---
name: open-icon-animation
description: Choose, author, migrate and review flat-ink motion ("stories") for @phil8-li/open-icon-library glyphs at 16–32 px. Use when picking motion for a hover, selected tab, action or notification; moving a story to new artwork or an app; re-rigging after a glyph redraw; or reviewing frame strips.
license: MIT
---

# Open Icon Animation

Animate **what the trigger means**. One part acts, the rest holds or answers, and the icon lands exactly on a
static glyph. Strict priority: meaning → clarity → physical credibility → delight.

## 1. The five decisions

```text
Trigger Semantics → Existing Story Reuse → Anchors & Moving Parts → Key Poses → End State & Interruption
```

### 1. Trigger semantics: what does this moment tell the user?

| Trigger | It says | Shape | Clock | Ends on |
| --- | --- | --- | --- | --- |
| **Hover** preview | what this control does | one-shot, or `holds: true` to preview an open state | 600–850 ms, or 300–460 ms held | rest, or the held pose until leave |
| **Selection** (tab, nav item) | you are here now | one-shot, new item only, once per change | about 380 ms | the *selected* static glyph, already correct in frame 0 |
| **Action** (send, delete, copy) | it happened | the consequence, after the app accepts the command | its own | rest, or the new state's glyph |
| **Notification** | something arrived | the source rings once per event | its own | rest |

Load, restore, re-select, focus and a changed badge count are not triggers: render the static glyph.

**Done when** you can name the trigger, its consequence for the user, and one verb.

### 2. Existing story reuse: is there already a right answer?

Read the entry in `catalog/<name>/story.mjs`, then render it (§5).

| Finding | Decision |
| --- | --- |
| The verb fits, separate parts move, no unexplained flag | **Keep** it unchanged, and say why |
| Same story, new artwork or consumer | **Migrate**: same parts, axes and order; [measure the anchors again](references/selection-motion.md#4-migrate-an-existing-story) |
| Wrong verb for this trigger: a plane *departs* on send, *unfolds* on selection | **New variant** beside the unchanged original |
| Wrong or illegible for its own trigger | **Redo**, with a before/after pair |

**Done when** you have written keep, migrate, variant or redo, with the story's file and line.

### 3. Anchors & moving parts: what holds, what acts, around which point?

- **Anchor**: the part that holds. **Actor**: the smallest part that performs the verb.
- **Constraint**: the hinge, rail, pivot or contact point, computed from the glyph (`getBBox()`, `getPointAtLength()`).
- Find each part by **what it is**: tag, open or closed path, box, distance from another part. If it is missing,
  throw: the controller keeps the static icon.
- Check for a parent transform. `layers` is mirrored, so +x in the drawing is left on screen.

Climb only as far as needed: **1** act with existing parts → **2** add marks → **3** draw, only when drawing *is* the act.

**Done when** each moving part has a selector, a pivot or axis, and a named anchor.

### 4. Key poses: which frame says it?

1. Choose the **defining pose**: the one frame you would show. It still names the icon.
2. Write `(ms, value)` keys for each part: rest → defining pose → short hold → small counter-move → rest. Driven
   parts follow the driver by 20–60 ms. Apply the laws in §2.
3. For a shorter clock, **write new keys**. Squeezed to 380 ms, the site bell goes from 18.5% to 40.1%
   `maxJump`; new keys keep 18.5%.
4. Check the tightest frame between two parts, not only the peak.

For a selection, read [selection motion](references/selection-motion.md): clock, four complete examples, counter-examples.

**Done when** every part starts at 0 and ends at 0 (or the held pose), and the smallest gap is a number.

### 5. End state & interruption: what is true if it stops at any moment?

- **The host owns the state.** It puts the correct glyph, `aria-current` and focus in place first, then plays.
- **Order on a change:** return if it is already selected → `stop(oldSlot)` → old slot shows its outline → new
  slot shows its selected glyph → `play(newSlot)` once. Render, change `aria-current` and play in one task.
- **I3:** a story draws only on the `<svg>` that `animate()` receives. It never removes, moves or re-inserts a
  node of the app. After it, nodes and attributes are as the app left them.
- At time 0 and at the end, write the original attribute, not a rounded copy.
- **Check these interruptions:** A→B→C and A→B→A 80 ms apart, a story that loads after `stop()`, reduced motion
  before and during a run, unmount, and a failed load. Each leaves the right static glyph, the same
  button and badge nodes, no `[data-fx-active]` and `getStats().activeRuns === 0`.

**Done when** each case has a result, or is written down as not verified.

## 2. Four craft laws

1. **Couple the container.** A small mark (check, plus, ×, bang) that moves alone in its frame is lost at 16–20 px.
   If `peakDiff` is under 15%, let the mark drive and its housing answer as one rigid part, 0.4–0.6u per axis, the
   way the mark pushes: tuck, nod, rim push, or tilt about a contact point. Move parts or vertices, never
   `scale()`. `folder-plus` went from 5.6% to 38.8%.
2. **2u ink parity.** Added marks have the glyph's own stroke (2u at 24), full ink and 1u of white; 1.0–1.6u hairlines
   turn grey at 16 px. They arrive by length, by radius or from under existing ink, never by a fade. A mark that
   crosses ink carries its own cut (`qr-code`).
3. **Smooth onset and departure.** Start at speed 0 with `inOut` or smoothstep keys (`ease: "out"` and `swing()` start
   at full speed). Peak at 100 ms or later. A 2u line that moves over 2u in 10 ms flashes: keep `maxJump` under 28%
   (the tool flags 35%). When an object leaves, uncover the next one (`paper-plane`).
4. **Hover clock.** One-shots: 600–850 ms, visibly home by 820 ms. Held: 300–460 ms, visibly arrived at about
   150–260 ms. To shorten a story, remove travel; do not speed it up.

## 3. Non-negotiables (every frame, 16–32 px)

1. **Frame 0 is the static glyph** of the current state. One-shots end exactly on it.
2. **Flat ink.** `currentColor` at full opacity. A fill is a state (outline → solid). Cut gaps with geometry,
   `<mask>` or `<clipPath>`, so that any surface shows.
3. **Constant stroke.** Move vertices, lengths or parts.
4. **Stay in the box.** At most 0.6u outside the viewBox, unless a departing object is clipped on purpose.
   Keep 1 CSS px between moving strokes at 16 px; if the static glyph has less, measure the smallest gap
   and look at those frames.
5. **The meaning holds in every frame.** A plus never passes through ×, and an arrow never winds up backwards.
6. **Engine hygiene.** Snapshot children before `wrapPart`/`explodePath`. Keep mask hosts untransformed. Register
   inline styles that you set in `ctx.cleanups`.

Read more: [failure examples](references/visual-invariants.md) · [springs and builders](references/physical-motion.md) ·
[finding a story, design directions](references/storytelling.md) ·
[measured verbs, timing, known deviations](references/motion-language.md).

## 4. Public package or this site?

- **An app** imports `@phil8-li/open-icon-library/motion` and nothing from `site/engine/`. It passes its own stories to
  `createMotionController({ stories, loadStory, onError })`; they draw with `run.track`, `morph`, `waapi` and `draw`.
  The controller snapshots `stories` at creation: lazy or dynamic stories go through `loadStory(name, { signal })` or
  `registerStory(name, story)`, and errors (`story-threw`, `story-load-failed`) report through `onError({ code, story, slot, cause })`.
  For a selection: `bind(button, slot, name, { hover: false })`, `stop(oldSlot)`, `play(newSlot)`. `play()` gives `null`
  when nothing starts, which is correct with reduced motion. The app's `<svg>` stays in place, hidden, while a copy
  beside it moves. Host contract: [docs/MOTION.md](../../docs/MOTION.md).
- **This site** plays the <!--fact:animatedStories-->179<!--/fact--> `ICON_STORIES` with `site/engine/`.

## 5. Review loop

1. **Render.** `node scripts/render-frames.mjs --out-dir <dir> --zoom 72 <names…>` (set `CHROME` to your browser).
   Keep the flags identical between rounds.
2. **Measure.** Fix every flag or justify it in the story's comment. A flag asks for a look at the
   frames; less amplitude does not fix it, and it proves no dropped frame.
3. **Look at 16 px first**, light and dark, then the zoom. A wrong part gets no flag: swap the two paths of
   the site bell, and the shell moves first.
4. **Change one variable**, render again and compare the pair.
5. **Get an independent review** of strips and source with the rubric. Confirm each claim before you act.
   Without a reviewer, write "not independently reviewed".

The tool plays only `ICON_STORIES`, on the 48 px primary master. Capture app stories and 16 px masters yourself.

**Name the clock you quote:** *declared* (`duration`), *playback* (`clockMs`), or *visible* (`settleMs`: one-shots home,
held stories arrived; medians 610 and 220 ms). Write *unmeasured* for a value that you did not measure.

### Rubric (0–2 each, 12 max; 1 is between)

| | 2 = good | 0 = failing |
| --- | --- | --- |
| **S** story | Acts out the trigger's meaning | Decorative or contradicts it |
| **P** purpose | One clear verb, actor + anchor | Wiggle, scale-pop, orbit |
| **L** 16 px | Recognisable in every frame, light and dark | Shards, merged strokes, no visible change |
| **F** rest fidelity | Frame 0 and the end are exact | Blank frame or wrong rest |
| **C** clearance & ink | In the box, constant stroke, full ink | Clipping, scaling, tonal fills |
| **R** rhythm | In the band of its trigger | Sluggish or twitchy (peak <100 ms) |

**keep** ≥11 with no 0 · **polish** amplitude or timing · **refine** execution · **redo** story wrong or illegible.
To improve many stories, follow [the refinement pass](references/motion-language.md#9-refinement-pass).

## Definition of done

All five "Done when" lines are answered. Kept stories, and the originals of new variants, have no diff. `means` / `says` /
`whyRung` describe the real motion. Every flag is gone or justified. `npm test` is green.

## Scaffolding from an icon program

If an icon has a `program.mjs` with `motion: { anchor, actors, pivot }`, run `npm run icon:story -- <program.mjs> --out catalog/<id>/story.mjs` to generate a starter `story.mjs` with the element selectors and computed `[px, py]` pivot pre-wired. The scaffold leaves `verb`, `means`, `says`, `whyRung`, and key poses as explicit `TODO`s and throws `ICON_STORY_INCOMPLETE` until you author real motion — never ship a default wiggle. See [docs/ICON-PROGRAM.md](../../docs/ICON-PROGRAM.md).
