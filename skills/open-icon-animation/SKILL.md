---
name: open-icon-animation
description: Choose, author, migrate and review flat-ink motion ("stories") for @phil8-li/open-icon-library glyphs at 16–32 px. Use when picking the motion for a hover, a selected tab, an action or a notification; moving an existing story to new artwork or to an app; re-rigging a story after a glyph redraw; or reviewing motion with frame strips.
license: MIT
---

# Open Icon Animation

Animate **what the trigger means**. One part acts, the rest holds still, and the icon lands exactly on
a static glyph.

```text
Meaning → Clarity → Physical credibility → Delight      (strict order)
```

Work through §1 in order. Each step ends with an answer you can write down; the next step needs it.

---

## 1. The five decisions

```text
Trigger Semantics → Existing Story Reuse → Anchors & Moving Parts → Key Poses → End State & Interruption
```

### 1. Trigger semantics: what does this moment tell the user?

| Trigger | It says | Shape | Clock | Ends on |
| --- | --- | --- | --- | --- |
| **Hover** preview | what this control does | one-shot, or `holds: true` when the open state is the preview | 600–850 ms, or 340–420 ms held | rest, or the held pose until the pointer leaves |
| **Selection** (tab, nav item) | you are here now | one-shot, on the new item only, once per change | about 380 ms | the *selected* static glyph, which is already correct in frame 0 |
| **Action** (send, delete, copy) | it happened | the consequence, after the app accepts the command | the action's own story | rest, or the glyph of the new state |
| **Notification** | something arrived | the source rings once per event | the signal's own story | rest |

Load, restore, re-select, focus and a changed badge count are not triggers. They render the static glyph.

The same glyph can need different stories. A paper plane *departs* on send and *unfolds* on selection:
a departure on selection says that a message was sent.

**Done when** you can name the trigger, the consequence for the user, and one verb for it.

### 2. Existing story reuse: is there already a right answer?

Open `catalog/<name>/story.mjs`. Read `means`, `says` and `animate`, then render it (§4).

| Finding | Decision |
| --- | --- |
| The verb fits the trigger, separate parts move, no unexplained flag | **Keep.** Change nothing, and say why |
| Same story, new artwork or a new consumer | **Migrate**: same parts, axes and order. Measure the anchors again ([migration](references/selection-motion.md#4-migrate-an-existing-story)) |
| The verb is wrong for this trigger | **New variant** beside the original. The hover story stays as it is |
| The story is wrong or illegible for its own trigger | **Redo**, with a before/after pair |

`layers` and `file-code-2` already move separate parts. For their hover, the answer is *keep*.

**Done when** you have written keep, migrate, variant or redo, with the story's file and line.

### 3. Anchors & moving parts: what holds, what acts, around which point?

- **Anchor**: the frame, tray, ring, roof or nose that does not move. **Actor**: the smallest part that
  performs the verb.
- **Constraint**: the hinge, rail, pivot or contact point. Compute it from the glyph: endpoints, arc
  centres, `getBBox()`, `getPointAtLength()`.
- Find each part by **what it is**: a tag, a closed or open path, an attribute, its box or its distance
  from another part. If the part is not there, throw. The controller then keeps the correct static icon.
- Check for a parent transform. `layers` is mirrored, so +x in the drawing is left on screen.

Climb the ladder only as far as needed: **1** act with existing parts → **2** add marks in the glyph's own
ink → **3** draw, only when drawing *is* the act.

**Done when** each moving part has a selector, a pivot or axis, and a named anchor beside it.

### 4. Key poses: which frame says it?

1. Choose the **defining pose** first: the one frame you would show if you had only one. It still names the icon.
2. Write keys as `(ms, value)` for each part: rest → defining pose → short hold → small counter-move → rest.
   The driver leads and the driven part follows 28–55 ms later.
3. For a shorter clock, **write new keys**. Squeezing a longer story makes every step faster: the site bell
   goes from 18.5% to 40.1% `maxJump` at 380 ms, while new keys at 380 ms stay at 18.5%.
4. Check the tightest frame between two parts, not only the peak.

[Selection motion](references/selection-motion.md) has the clock formula, four complete examples (home, paper
plane, bell, search), how to measure their anchors again, and the counter-examples.

**Done when** every part has keys that start and end at 0, and the smallest gap is a number.

### 5. End state & interruption: what is true if it stops at any moment?

- **The host owns the state.** It puts the correct glyph, `aria-current` and focus in place first, then plays.
  A story decorates a state that is already right.
- **Order on a change:** return if it is already selected → `stop(oldSlot)` → old slot shows its outline → new
  slot shows its selected glyph → `play(newSlot)` once. Render, change `aria-current` and play in one task.
- **I3:** a story draws only on the `<svg>` that `animate()` receives. It never removes, moves or re-inserts a
  node of the app. After it, nodes and attributes are as the app left them.
- At time 0 and at the end, write the original attribute, not a rounded copy of it.
- **Check these interruptions:** A→B→C and A→B→A 80 ms apart, a story that loads after `stop()`, reduced motion
  before and during a run, unmount, and a failed load. Each must leave the right static glyph, the same
  button and badge nodes, no `[data-fx-active]` and `getStats().activeRuns === 0`.

**Done when** each case above has a result, or is written down as not verified.

## 2. Public package or this site?

| | An app that installs the package | The site in this repository |
| --- | --- | --- |
| Import | `@phil8-li/open-icon-library/motion` | `site/engine/` (not in the package) |
| Player | `createMotionController({ stories })` | `IconMotionPlayer`, `playSlot`, `seekSlot` |
| Stories | You write them and pass them in. The package has none | 175 in `ICON_STORIES` |
| Helpers | `run.track`, `morph`, `waapi`, `draw` | also `lunge`, `swing`, `wrapPart`, `MOTION`, ... |
| Selection | `bind(button, slot, name, { hover: false })`, `stop(oldSlot)`, `play(newSlot)` | not used |
| Your `<svg>` during a run | stays in place, hidden; a copy beside it moves | replaced by a copy, then put back |

App code uses only the left column. `play()` needs a bound slot. It gives `null` when nothing starts, for example
with reduced motion, and that is a correct result. [docs/MOTION.md](../../docs/MOTION.md) has the host contract.

A site story is `{ rung, motionClass, means, says, whyRung, holds, duration, animate(svg, ctx) }` in
`catalog/<name>/story.mjs`. `node scripts/sync-assets.mjs` copies it to `site/engine/stories/`. `npm test` checks that every icon has one.

## 3. Non-negotiables (every frame, 16–32 px)

1. **Frame 0 is the static glyph** of the current state. One-shots end exactly on it.
2. **Flat ink.** `currentColor` at full opacity. A fill is a state (outline → solid). Cut gaps with geometry,
   `<mask>` or `<clipPath>`, so that any surface shows through.
3. **Constant stroke.** Move vertices, lengths or parts. Added marks use the glyph's stroke width (2u at 24).
4. **Stay in the box.** At most 0.6u outside the viewBox, unless a departing object is clipped on purpose.
   Keep 1 CSS px of clear space between moving strokes at 16 px where the drawing has it; if the static
   glyph has less, measure the smallest gap and look at those frames.
5. **The meaning holds in every frame.** A plus never passes through ×, and an arrow never winds up backwards.
6. **Rhythm.** Hover one-shots peak at 150–200 ms and are home by about 620 ms. Selection has its own band (§1.1).
7. **Engine hygiene.** Snapshot children before `wrapPart`/`explodePath`. Keep mask hosts untransformed. Register
   inline styles that you set in `ctx.cleanups`.

Details: [visual invariants](references/visual-invariants.md) · [materials and builders](references/physical-motion.md) ·
[meaning → story, and the four design directions](references/storytelling.md) ·
[measured verbs, timing and known deviations](references/motion-language.md).

## 4. Review loop

```text
render ──► measure ──► look at 16 px ──► change one variable ──► render again ──► compare the pair
```

1. **Render.** `node scripts/render-frames.mjs --out-dir <dir> --zoom 72 <names…>` (set `CHROME` to your browser).
   Keep the flags identical between rounds. `--at 110,130` adds moments; `--analyze-only` gives numbers only.
2. **Measure.** Fix every flag or justify it in the story's comment. A flag asks for a look at the frames. It does
   not prove a dropped frame or a user's preference, and lower amplitude is not a fix for it.
3. **Look at the small sizes first**, light and dark, then the zoom. The tool cannot see a wrong part: the site
   bell with its two paths swapped moves the shell first and gets no flag.
4. **Get an independent review** of the strips and the story source with the rubric below. Confirm each claim in
   the code or an `--at` render before you act on it. Without a reviewer, write "not independently reviewed".

The tool plays only `ICON_STORIES`, on the 48 px primary master. A story in an app and a 16 px compact master
need their own capture.

### Three clocks, three names

| 175 site stories, median | One-shot (137) | Held (38) |
| --- | --- | --- |
| Declared duration (`story.duration`) | 740 ms | 380 ms |
| Playback clock (`clockMs`: the run ends or holds) | 740 ms | 380 ms |
| Visible settle (last sample >2% off rest) | 610 ms | — |
| Visible arrival (within 2% of the held pose from here on) | — | 220 ms |
| Settle at 16 px, wall-clock time, time to close after leave | *unmeasured* | *unmeasured* |

`settleMs` is the visible value: settle for one-shots, arrival for held stories. Quote each number with its row
name. If you did not measure it, write *unmeasured*.

### Rubric (0–2 each, 12 max)

| | 2 = good | 1 = weak | 0 = failing |
| --- | --- | --- | --- |
| **S** story | Acts out the trigger's meaning | Related but generic | Decorative or contradicts it |
| **P** purpose | One clear verb, actor + anchor | Busy, or the whole glyph moves | Wiggle, scale-pop, orbit |
| **L** 16 px | Readable in light and dark, glyph recognisable in every frame | Readable only at 32 px | Shards, merged strokes, or no visible change |
| **F** rest fidelity | Frame 0 and the end are exact | Small mismatch or a short pop | Blank frame or wrong rest |
| **C** clearance & ink | In the box, constant stroke, full ink | ≤1u excursion, thin marks | Clipping, scaling, tonal fills |
| **R** rhythm | In the band of its trigger | Slightly slow or fast | Sluggish or twitchy (peak <80 ms) |

**keep** ≥11 with no 0 · **polish** amplitude or timing · **refine** execution · **redo** story wrong or illegible.
To improve many stories at once, follow [the refinement pass](references/motion-language.md#9-refinement-pass).

## Definition of done

- [ ] The five decisions are written down. For a site story, `means` / `says` / `whyRung` describe the real motion.
- [ ] Kept stories have no diff. Hover stories are unchanged when you add a variant.
- [ ] Every flag is gone or justified. The strip was looked at in 16 px light and dark.
- [ ] Parts are found by shape, and a changed drawing throws.
- [ ] Interruption cases have results. Unmeasured and unreviewed items are named.
- [ ] `npm test` is green.
