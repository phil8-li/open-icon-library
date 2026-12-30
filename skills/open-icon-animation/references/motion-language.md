# Motion language of the Open Icon Library stories

Reverse-engineered from the 175 stories in `site/engine/stories/*.mjs`, the shared
builders, `physics.mjs`, and measured frame strips (`scripts/render-frames.mjs --all
--metrics`). Labels follow the REA convention:

- **observed**: read directly from story code or measured from rendered frames
- **derived**: computed from those numbers (medians, counts)
- **inferred**: our interpretation of intent; treat it as guidance

Re-measure after changing stories, and update §4 in the same change:
`node scripts/render-frames.mjs --all --analyze-only --metrics /tmp/m.json`.

---

## 1. The one-sentence grammar

> **One part does the icon's verb, in the direction the meaning points. The rest holds
> still, or answers a little later as one rigid part. The icon pauses at the pose that
> defines the verb, then lands exactly on the static glyph.**

The grammar comes from four habits that recur across the set (observed):

| Habit | How it shows up in code | Share of set |
| --- | --- | --- |
| **Anchor + actor**: a frame, tray, ring, body or axle holds while one part acts | `wrapPart(subset)` / `explodePath` + transforms on that subset only | ~80% of stories move a subset, not the whole glyph |
| **First move goes the meaning's way**: no wind-up against the direction | `anticipate: 0` on every `lunge`; `followPair` tip leads | all 24 directional stories |
| **Apex breath ("Ma")**: a short hold at the defining pose | `hold: 150–180` in `lunge`/`breathe`, or two equal keys in `timeline`/`keys` | most one-shots |
| **Exact rest**: the last frame is the static icon | `sampleKeyframes` pins the last 20 ms; `_restoreRest` swaps back the original SVG | 175/175: the original node and markup are back after every run. The last moving frame differs by ≤ 0.8% (`endDiff`; the tool flags 1%) |

## 2. Verbs (what the icons do)

Each story's `means` follows the form *"a <thing>: it <verb>…"*. Its verb is
one of 12 families (derived from `means` across all 175):

| Verb family | Meaning it carries | Representative stories | Typical primitive |
| --- | --- | --- | --- |
| **point / go** | navigate, next, direction | `arrow-*`, `chevron-*`, `corner-*`, `sign-in-door` | `followPair` lunge 1–3u, tip leads 22–28 ms |
| **deliver / depart** | send, upload, share, download | `paper-plane`, `share`, `upload-cloud`, `mac-app-download` | lunge along vector; clipped exit that uncovers the next object |
| **open / reveal** | containers, drawers, disclosure | `folder`, `mail`, `archive`, `trash-2`, `panel-*`, `lock`, `menu` | hinge / slide, `holds: true` |
| **turn / cycle** | settings, refresh, loading, time | `settings`, `refresh-cw`, `loader-circle`, `sun`, `clock` | `calmTurn` / keyed turn onto a symmetry angle |
| **ring / signal** | notifications, alerts, sound | `bell`, `phone`, `smartphone`, `circle-alert`, `triangle-alert` | `swing` (`bell`), keyed ring from speed 0 (`phone`), strike that drops the badge (alerts) |
| **emit** | sound, light, sparkle, typing | `microphone`, `lightbulb`, `star`, `message-circle` | Rung 2 added marks: arcs, rays, dots |
| **press / toggle** | radio, stop, power, switch | `circle-dot`, `circle-stop`, `power`, `sliders` | in-place press by radius, edges or a short travel |
| **write / draw** | edit, check, confirm, compose | `check`, `circle-check`, `x`, `pencil`, `pen-tool`, `file-text` | re-strike that keeps part of the stroke; ink that grows from a tip |
| **grow / measure** | add, charts, gauges, scales | `plus`, `bar-chart-3`, `gauge`, `type-scale`, `spacing-gap` | vertex morph, `lunge` on lengths |
| **gesture** | like, approve, wave, look | `heart`, `thumbs-up`, `hand`, `eye`, `smile`, `users` | `breathe`, pivots at the wrist, lid morph |
| **lift / carry** | copy, briefcase, layers | `copy`, `briefcase`, `layers`, `book-open` | `arcLunge`, paper spring, lagged tilt |
| **connect / branch** | links, git, routes | `link-2`, `git-branch`, `route`, `brain-circuit` | draw along path, node pulses |

## 3. Story archetypes

Every story follows one of seven shapes (observed):

1. **Lunge & return** (one-shot): act → breathe → spring home. Used by directional
   glyphs, tools and gestures. `lunge(d, {out≈165, hold≈150, spring: home})`.
2. **Open & hold** (`holds: true`): a clock of 300–460 ms, with the open pose
   visible at about 220 ms, that stays there while hovered. On leave the clock runs in reverse at 1.4×. Used by
   containers and panels (18 of the 30 container stories).
3. **Driver & answer**: a driver acts first and a second body answers. `bell` is a
   coupled pendulum: clapper 240 ms period, shell 340 ms starting at +55 ms; the
   navigation variant uses +45 ms, see [selection-motion.md](selection-motion.md). In a
   framed icon the mark drives and the frame answers as one rigid part (§5.2).
4. **Emit from source**: marks appear at the physical source and travel outward
   (`microphone` arcs at the grille, `lightbulb` rays, `message-circle` typing
   dots staggered 75 ms).
5. **Turn onto symmetry**: rotate exactly by a symmetry angle of the glyph (45° for the
   eight rays of `sun`, 90° for `circle-help` and for two of the eight teeth of `settings`,
   360° for `refresh-cw`) so the last frame matches rest without a cross-fade.
6. **Re-strike** (Rung 3): the stroke draws back in about 110 ms but keeps a readable part,
   then strikes out again in drawing order. `check` keeps 78%, `circle-x` a 5u ×,
   `content-quote` the left 30% of each line.
7. **Depart & uncover**: the object leaves through a clip at the viewBox edge, and the
   next one waits under it, hidden by a mask in the leaving object's own shape
   (`paper-plane`, `-filled`). In numbers: the next plane is 1.6u behind on the flight line, the
   mask adds a 2.8u halo, the leaving plane is out at 290 ms, and the next glides home by 560 ms.

## 4. Timing and rhythm (measured)

Derived from `render-frames --all --metrics`: all 175 stories, 1×, a sample every
10 ms with the exact end, the 48 px primary master in Chrome. Percentiles use linear
interpolation. Three different clocks have three rows:

- **Declared duration**: `story.duration` in the source.
- **Playback clock**: `clockMs`, when the run ends or holds. Equal to the declared
  duration for all 175 stories today; a longer track or morph would extend it.
- **Visible settle / arrival**: `settleMs`. One-shots: the last sample more than 2%
  of the rest ink away from rest. Held: the first sample from which every later one
  stays within 2% of the held pose.

| | p10 | median | p90 | max |
| --- | --- | --- | --- | --- |
| One-shot declared duration (137 stories) | 620 ms | **740 ms** | 840 ms | 940 ms |
| One-shot playback clock | 620 ms | **740 ms** | 840 ms | 940 ms |
| One-shot peak pose | 120 ms | **180 ms** | 320 ms | 590 ms |
| One-shot visible settle | 430 ms | **610 ms** | 740 ms | 860 ms |
| Held declared duration (38 stories) | 340 ms | **380 ms** | 500 ms | 660 ms |
| Held playback clock | 340 ms | **380 ms** | 500 ms | 660 ms |
| Held visible arrival | 167 ms | **220 ms** | 442 ms | 640 ms |
| `maxJump`, all 175 | 2.8% | **7.4%** | 20.7% | 28.8% |
| Settle or arrival at 16, 20 and 24 px, and of the 16 px masters | *unmeasured* | *unmeasured* | *unmeasured* | *unmeasured* |
| Wall-clock time on a display; visible close after leave | *unmeasured* | *unmeasured* | *unmeasured* | *unmeasured* |

Visible values depend on the 2% line: the same one-shot curves give a median of 620 ms at 1% and 580 ms at 5%.

The lexicon that produces this rhythm (counted from the story source):

| Parameter | Common values | Role |
| --- | --- | --- |
| Drive `out` | 150, **165–170**, 180–190, 210 ms | time to the defining pose |
| Apex `hold` | **150–180** ms (110 for brisk, 200 for gestures) | the "Ma" breath |
| Follow-through `lag` | **26–28** ms (22 for chevrons) | arrow tail behind tip |
| Cascade stagger `at` | 30–65 ms (75 for typing dots) | sequential parts |
| Return spring | `SPRINGS.home` (2.2 Hz, ζ 0.9) **37×**, `firm` 21×, `brisk` 10×, `soft` 10× | calm landing, almost no rebound |
| Material springs | `MOTION.detent` 7×, `lid` 6×, `paper` 5× | no story file uses `pointer`, `panel`, `loose` or `quiet` |

Medians by motion class (derived):

| Class · mode | n | clock | peak | settle (once) or arrival (hold) | peak change |
| --- | --- | --- | --- | --- | --- |
| containers · hold | 18 | 340 | 250 | 220 | 44% |
| containers · once | 12 | 800 | 205 | 660 | 75% |
| directional · once | 24 | 730 | 160 | 600 | 76% |
| drawing · once | 30 | 690 | 165 | 500 | 25% |
| gestures · hold | 1 | 340 | 180 | 160 | 151% |
| gestures · once | 9 | 780 | 230 | 650 | 82% |
| mechanical · hold | 4 | 360 | 245 | 200 | 70% |
| mechanical · once | 16 | 760 | 180 | 605 | 54% |
| rotational · hold | 1 | 500 | 500 | 470 | 95% |
| rotational · once | 16 | 810 | 220 | 710 | 43% |
| signals · hold | 10 | 420 | 290 | 295 | 26% |
| signals · once | 19 | 660 | 240 | 530 | 38% |
| tools · hold | 4 | 640 | 330 | 620 | 100% |
| tools · once | 11 | 720 | 190 | 620 | 74% |

*Peak change* is the pixel change from rest at the peak pose, as a fraction of
the rest ink. Values below ~15% are hard to see at 16 px. Values above 100% mean
the glyph has moved away from its own footprint.

**Rhythm rule (inferred):** reach the pose in 150–200 ms, breathe for about 150 ms, and be home by
820 ms at the latest. A peak before 100 ms feels twitchy. In the set, 126 of 137 one-shots have a
600–850 ms clock and 133 settle by 820 ms; 31 of 38 held stories have a 300–460 ms clock and 23 arrive
at 150–260 ms. §8 names every clock outside the band. This rule is for hover. A selection has about 380 ms:
see [selection-motion.md](selection-motion.md).

## 5. Signature moves (what makes ours recognisable)

1. **Tip-leads-tail arrows**: the arrowhead moves first and the shaft follows
   22–28 ms later, so the stroke looks drawn forward instead of slid
   (`followPair`). Measured median peak change of the class: 76%.
2. **Frames that hold, or answer**: a tray, cloud or door holds perfectly still when the part that
   acts against it is large (`share`, `upload-cloud`, `sign-in-door`). When a small mark acts, its
   housing answers 20–60 ms later, 0.4–0.6u per axis: `folder-plus` sinks, `square-plus` pushes its
   walls out, `circle-x` is shoved down each diagonal, `info` pushes its ring down, the alerts drop
   under the blow, and `message-circle` rocks on its tail.
3. **Calm landings**: returns use near-critical springs (ζ 0.85–0.95). There is
   no rubber-band rebound, and every one-shot lands on the static pixels.
4. **Symmetry turns**: rotations end on the glyph's own symmetry, so loops never
   pop.
5. **Flat-ink occlusion**: hidden parts are cut with `<mask>`/`<clipPath>`
   geometry, never painted over with a background colour (`folder`, `eye`,
   `users`, `lock`).
6. **Physical coupling**: driver → driven offsets of 35–55 ms (`bell` 55,
   `users` 45, `viewport-resize` and the `copy` tilt 35).
7. **Hover-held open states**: containers open and stay open while hovered,
   then close faster (1.4×) on leave.

## 6. Transitions

| Transition | Rule (observed) |
| --- | --- |
| Rest → first frame | Frame 0 must equal the static icon. Measured `startDiff` ≤ 0.8% for 175/175 |
| Enter → peak | New keys: `inOut` or smoothstep, so speed is 0 at t = 0. The older `lunge(…, { ease: "out" })` stories start at full speed; keep them while `maxJump` stays under 28%. Never against the direction |
| Peak → home | Near-critical spring (`home`/`quiet`). Overshoot ≤ ~5% of travel |
| Hover → start | After 50 ms of intent. Touch never starts a hover story. An early leave lets a one-shot finish |
| Held → leave | Reverse the same clock at 1.4×. Re-entering mid-reverse resumes from the playhead |
| Any → reduced motion | Playback stops and the static SVG is back at once |
| Draw | Draw back but keep a readable part, pause about 25 ms, then draw in writing order. Never jump the dash offset through 0 |
| Depart | Clip to the viewBox. Uncover the next object from under the leaving one; do not fly two across the frame |

## 7. Ink and weight conventions

- Flat `currentColor`. The intended standard is full-opacity strokes and fills
  (§8 lists violations).
- 2u stroke at 24 (or the glyph's native weight), added marks included. `npm test` fails on an
  `addExtra` with a literal `currentColor` stroke under 2u, and on any `stroke-opacity` in a story file.
- No `scale()` on stroked ink. Size changes are made by moving vertices
  (`animatePlusArms`) or by a radius (`circle-dot`).

## 8. Known deviations in the current set

Measured by `render-frames` on all 175 stories and confirmed in the source. What the last refinement
pass changed (34 stories; the other 141 have identical metrics):

| All 175 stories | Before | Now |
| --- | --- | --- |
| Flags | 15 | **1** |
| Low change (`peakDiff` under 12%) | 13 flagged | **0** |
| Pop (`maxJump` over 35%) | 1: `paper-plane`, 57.0% | **0**; `paper-plane` 27.8% |
| Peak before 80 ms | 4 | **0** |
| Added strokes under 2u | 8 stories | **0** |
| One-shots that settle after 850 ms | 4 | **1**: `bell`, 860 ms |

The low-change group shows what coupling does. In 14 framed icons the mark is 10–23% of the ink, so alone it
changed 4–13%. With 0.4–0.6u of frame travel per axis the peak change is 33–42%, and `maxJump` stays under 9%.
A low change is a reason to look at 16 px, and then to add a second body, not amplitude.

What is left:

| Finding | Stories (observed) |
| --- | --- |
| The one flag: 29% of the ink at 160 ms | `eye`. A closed lid is the story |
| `maxJump` 27–29% (limit 35%) | `chevron-right` 28.8, `chevron-left` 28.7, `chevron-down` 28.3, `paper-plane` 27.8, `grip` 27.4 |
| Peak change 12–15%, no flag | `building-2`, `list-checks`, `smile-plus`, `circle-stop`, `smile`, `plus`, `flask-conical` |
| Peak at 80–90 ms | `folder`, `workspace-folder` 80; `palette`, `presentation` 90 |
| Settle 840–860 ms | `bell` 860; `globe`, `paperclip`, `sun` 840 |
| One-shot clock outside 600–850 ms | `eye` 560; `hand`, `circle-help`, `paperclip` 860–880; `blocks`, `brain-circuit`, `history`, `loader-circle`, `globe`, `bell`, `sun` 880–940 |
| Held clock outside 300–460 ms | `disclosure-caret` 280; `flask-conical`, `source-experiment`, `theme-contrast` 500; `pen-tool`, `square-pen`, `file-pen` 640–660 (they write a line first) |
| Start above speed 0 | `paper-plane`, `-filled`: a low speed on purpose, because a ramp costs time that the flight must win back. Also `swing` and `ease: "out"` stories |
| Opacity below 1 for part of a story | `wifi-off` dims its arcs to 26%. `building-2`, `flask-conical`, `source-experiment`, `assistant-monogram-g` and `-m` fade added marks in, and `brain-circuit` fades its pulses out; `folder`, `workspace-folder`, `globe` and `smile` cross-fade a part |
| Added dots under 2u across | `flask-conical`, `source-experiment`: bubbles of 1.56 and 1.9u |

Do not copy these into a new story. They are not defects to fix on sight either: change one only when it is the task.

## 9. Refinement pass

1. **Audit the set.** `node scripts/render-frames.mjs --all --out-dir <before> --zoom 72 --metrics
   <before>/metrics.json`. Sort by flags. Score the strips with the rubric in batches of about 12. Keep the
   `before/` strips: they are the baseline for every later pair.
2. **Pick targets.** Redo and refine verdicts first, then the icons people see most.
3. **Prefer shared fixes.** `tickCheckStroke`, `crossFromCentre`, `exclamationStrike`, `animatePlusArms`,
   `departingPlaneStory`, `animateBarChart3` and `animateFileCodeBrackets` serve several icons. Re-verify every member
   of the family.
4. **Change the story, not only the numbers,** when the verdict is redo, and rewrite `means` / `says` / `whyRung`.
5. **Pair the evidence.** Same flags, `after/` beside `before/`, one changed variable per round. Keep the approved version.
6. **After a glyph redraw** (child order, count or coordinates), run `--analyze-only` on the changed names. A story error,
   `startDiff`/`endDiff` above 1% or 0% change means a stale rig. A wrong part gives **no** flag: also look at the strip.
