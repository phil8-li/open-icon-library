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

> **Something holds still. One part does the icon's verb, in the direction the
> meaning points. It pauses at the pose that defines the verb, then lands exactly
> on the static glyph.**

The grammar comes from four habits that recur across the set (observed):

| Habit | How it shows up in code | Share of set |
| --- | --- | --- |
| **Anchor + actor**: a frame, tray, ring, body or axle holds while one part acts | `wrapPart(subset)` / `explodePath` + transforms on that subset only | ~80% of stories move a subset, not the whole glyph |
| **First move goes the meaning's way**: no wind-up against the direction | `anticipate: 0` on every `lunge`; `followPair` tip leads | all 24 directional stories |
| **Apex breath ("Ma")**: a short hold at the defining pose | `hold: 150–180` in `lunge`/`breathe`; `hold` set in 105 places | most one-shots |
| **Exact rest**: the last frame is the static icon | `sampleKeyframes` pins the last 20 ms; `_restoreRest` swaps back the original SVG | 175/175: the original node and markup are back after every run. The last moving frame differs by ≤ 0.8% (`endDiff`; the tool flags 1%) |

## 2. Verbs (what the icons do)

Each story's `means` follows the form *"a <thing>: it <verb>…"*. Its verb is
one of 12 families (derived from `means` across all 175):

| Verb family | Meaning it carries | Representative stories | Typical primitive |
| --- | --- | --- | --- |
| **point / go** | navigate, next, direction | `arrow-*`, `chevron-*`, `corner-*`, `sign-in-door` | `followPair` lunge 2–3u, tip leads 26–28 ms |
| **deliver / depart** | send, upload, share, download | `paper-plane`, `share`, `upload-cloud`, `mac-app-download` | lunge along vector; clipped exit + fresh entry |
| **open / reveal** | containers, drawers, disclosure | `folder`, `mail`, `archive`, `trash-2`, `panel-*`, `lock`, `menu` | hinge / slide, `holds: true` |
| **turn / cycle** | settings, refresh, loading, add-by-symmetry | `settings`, `refresh-cw`, `loader-circle`, `plus`, `star`, `sun` | `calmTurn` / `settle(deg)` onto a symmetry angle |
| **ring / signal** | notifications, alerts, sound | `bell`, `phone`, `smartphone`, `circle-alert`, `triangle-alert` | `swing` (damped pendulum), coupled driver→driven |
| **emit** | sound, light, sparkle, typing | `microphone`, `lightbulb`, `sparkles`, `message-circle`, `wifi-off` | Rung 2 added marks: arcs, rays, dots |
| **press / toggle** | radio, stop, power, switch | `circle-dot`, `circle-stop`, `power`, `sliders` | detent `impulse`, in-place press |
| **write / draw** | edit, check, confirm, compose | `check`, `circle-check`, `x`, `pencil`, `pen-tool`, `file-text` | `ctx.draw` retract-draw / appear |
| **grow / measure** | charts, gauges, scales | `bar-chart-3`, `gauge`, `type-scale`, `spacing-gap` | vertex morph, `lunge` on lengths |
| **gesture** | like, approve, wave, look | `heart`, `thumbs-up`, `hand`, `eye`, `smile`, `users` | `breathe`, pivots at the wrist, lid morph |
| **lift / carry** | copy, briefcase, layers | `copy`, `briefcase`, `layers`, `book-open` | `arcLunge`, paper spring, lagged tilt |
| **connect / branch** | links, git, routes | `link-2`, `git-branch`, `route`, `brain-circuit` | draw along path, node pulses |

## 3. Story archetypes

Every story follows one of seven shapes (observed):

1. **Lunge & return** (one-shot): act → breathe → spring home. Used by directional
   glyphs, tools and gestures. `lunge(d, {out≈165, hold≈150, spring: home})`.
2. **Open & hold** (`holds: true`): a clock of 340–420 ms, with the open pose
   visible at about 220 ms, that stays there while hovered. On leave the clock runs in reverse at 1.4×. Used by
   containers and panels (18 of the 30 container stories).
3. **Coupled pendulum**: a driver swings first and the driven body answers 35–55
   ms later on a slower period (`bell`: clapper 240 ms period, shell 340 ms
   starting at +55 ms; the navigation variant uses +45 ms, see
   [selection-motion.md](selection-motion.md)).
4. **Emit from source**: marks appear at the physical source and travel outward
   (`microphone` arcs at the grille, `lightbulb` rays, `message-circle` typing
   dots staggered 80 ms).
5. **Turn onto symmetry**: rotate exactly by the glyph's symmetry angle (90°
   plus/cross, 72° star, 180° six-tooth gear, 360° circular arrows) so the last
   frame matches rest without a cross-fade.
6. **Retract-draw** (Rung 3): the stroke retracts in ≤75 ms, then redraws in
   drawing order with `ease: draw` (`check`, `circle-x`, `file-text`).
7. **Depart & replace**: the object leaves through a clip at the viewBox edge
   while a fresh copy enters from the opposite side (`paper-plane`, `-filled`).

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

| | p10 | median | p90 |
| --- | --- | --- | --- |
| One-shot declared duration (137 stories) | 620 ms | **740 ms** | 860 ms |
| One-shot playback clock | 620 ms | **740 ms** | 860 ms |
| One-shot peak pose | 110 ms | **180 ms** | 300 ms |
| One-shot visible settle | 370 ms | **610 ms** | 754 ms |
| Held declared duration (38 stories) | 334 ms | **380 ms** | 500 ms |
| Held playback clock | 334 ms | **380 ms** | 500 ms |
| Held visible arrival | 151 ms | **220 ms** | 372 ms |
| Settle or arrival at 16, 20 and 24 px, and of the 16 px masters | *unmeasured* | *unmeasured* | *unmeasured* |
| Wall-clock time on a display; visible close after leave | *unmeasured* | *unmeasured* | *unmeasured* |

Visible values depend on the 2% line. A second measurement with a 288 px raster gives
the same medians at 2%; at 1% / 5% it gives 620 / 570 ms for one-shots and 230 / 170 ms
for held stories.

An older version of this table said 139 / 36 stories and 780 ms. Those were the
stories before a refinement pass changed them. It also gave the held clock as the
arrival, because the tool copied one into the other.

The lexicon that produces this rhythm (counted from the story source):

| Parameter | Common values | Role |
| --- | --- | --- |
| Drive `out` | 150, **165–170**, 180–190, 210 ms | time to the defining pose |
| Apex `hold` | **150–180** ms (110 for brisk, 200 for gestures) | the "Ma" breath |
| Follow-through `lag` | **26–28** ms | arrow tail behind tip |
| Cascade stagger `at` | 30–65 ms (80 for typing dots) | sequential parts |
| Return spring | `SPRINGS.home` (2.2 Hz, ζ 0.9) **37×**, `firm` 22×, `brisk` 12×, `soft` 11× | calm landing, almost no rebound |
| Material springs | `MOTION.detent` 7×, `lid` 6×, `paper` 5× | few stories use them yet (room to grow) |

Medians by motion class (derived):

| Class · mode | n | clock | peak | settle (once) or arrival (hold) | peak change |
| --- | --- | --- | --- | --- | --- |
| containers · hold | 18 | 340 | 230 | 220 | 44% |
| containers · once | 12 | 800 | 200 | 660 | 75% |
| directional · once | 24 | 730 | 165 | 600 | 76% |
| drawing · once | 30 | 700 | 120 | 480 | 21% |
| gestures · hold | 1 | 340 | 180 | 160 | 151% |
| gestures · once | 9 | 780 | 220 | 650 | 82% |
| mechanical · hold | 4 | 360 | 245 | 200 | 70% |
| mechanical · once | 16 | 760 | 180 | 605 | 54% |
| rotational · hold | 1 | 500 | 500 | 470 | 95% |
| rotational · once | 16 | 880 | 220 | 750 | 36% |
| signals · hold | 10 | 430 | 325 | 250 | 15% |
| signals · once | 19 | 680 | 140 | 530 | 28% |
| tools · hold | 4 | 640 | 330 | 615 | 101% |
| tools · once | 11 | 720 | 180 | 620 | 74% |

*Peak change* is the pixel change from rest at the peak pose, as a fraction of
the rest ink. Values below ~15% are hard to see at 16 px. Values above 100% mean
the glyph has moved away from its own footprint.

**Rhythm rule (inferred):** decisive in 150–200 ms, a breath of about 150 ms, home
by about 620 ms. Stories that peak after 330 ms or settle after 800 ms feel slow
next to the rest of the set. Stories that peak before 80 ms feel twitchy. This rule is
for hover. A selection has about 380 ms: see [selection-motion.md](selection-motion.md).

## 5. Signature moves (what makes ours recognisable)

1. **Tip-leads-tail arrows**: the arrowhead moves first and the shaft follows
   26–28 ms later, so the stroke looks drawn forward instead of slid
   (`followPair`). Measured median peak change of the class: 76%.
2. **Anchored frames**: trays, clouds, doors, rings and frames hold perfectly
   still while the arrow or part acts against them (`share`, `upload-cloud`,
   `sign-in-door`, `circle-check`).
3. **Calm landings**: returns use near-critical springs (ζ 0.85–0.95). There is
   no rubber-band rebound, and every one-shot lands on the static pixels.
4. **Symmetry turns**: rotations end on the glyph's own symmetry, so loops never
   pop.
5. **Flat-ink occlusion**: hidden parts are cut with `<mask>`/`<clipPath>`
   geometry, never painted over with a background colour (`folder`, `eye`,
   `users`, `lock`).
6. **Physical coupling**: driver → driven offsets of 35–55 ms (`bell`,
   `viewport-resize`, `copy` tilt, `users`).
7. **Hover-held open states**: containers open and stay open while hovered,
   then close faster (1.4×) on leave.

## 6. Transitions

| Transition | Rule (observed) |
| --- | --- |
| Rest → first frame | Frame 0 must equal the static icon. Measured `startDiff` ≤ 0.8% for 175/175 |
| Enter → peak | Ease out (`out` cubic or `soft`), never linear, never against the direction |
| Peak → home | Near-critical spring (`home`/`quiet`). Overshoot ≤ ~5% of travel |
| Hover → start | After 50 ms of intent. Touch never starts a hover story. An early leave lets a one-shot finish |
| Held → leave | Reverse the same clock at 1.4×. Re-entering mid-reverse resumes from the playhead |
| Any → reduced motion | Playback stops and the static SVG is back at once |
| Draw | Retract ≤75 ms, a short empty gap, then draw in writing order. Never jump the dash offset through 0 |
| Depart | Clip to the viewBox. A fresh copy must be readable before the old one is gone |

## 7. Ink and weight conventions

- Flat `currentColor`. The intended standard is full-opacity strokes and fills
  (§8 lists violations).
- 2u stroke at 24 (or the glyph's native weight). Added marks should match it.
- No `scale()` on stroked ink. Size changes are made by moving vertices
  (`concentricHeartD`, `animatePlusArms`).

## 8. Known deviations in the current set

Measured by `render-frames` and confirmed in the source. The earlier list (translucent
fills, a missing first frame, `plus` passing through ×, ink far outside the viewBox) is
fixed: today no story leaves the viewBox by more than 0.4u.

| Finding | Stories (observed) |
| --- | --- |
| Pop flag: 57% change in 10 ms at 160 ms | `paper-plane` (a thin line that moves more than its own width per sample) |
| Less than 50% of the ink in one frame | `eye` (29% at 120 ms: the blink is the story) |
| Less than 12% change at the peak | `calendar`, `circle-check`, `circle-x`, `download-shield`, `file-x-2`, `folder-plus`, `info`, `message-circle`, `shield-alert`, `shield-check`, `source-app-doc`, `square-plus`, `triangle-alert` |
| Added marks thinner than 2u | `icon-keyline` (1.1–1.2), `moon`, `smartphone` (1.5), `lightbulb` (1.5–1.8), `microphone`, `phone`, `qr-code` (1.6), `aperture` (1) |
| One-shots that peak before 80 ms | `smartphone` 30, `layout-template` 50, `content-quote`, `minus-circle` 70 |
| One-shots that settle after 900 ms | `clock` and `settings` 960 |

A low change is a reason to look at 16 px, not a reason to add amplitude.

## 9. Refinement pass

1. **Audit the set.** `node scripts/render-frames.mjs --all --out-dir <before> --zoom 72 --metrics
   <before>/metrics.json`. Sort by flags. Score the strips with the rubric in batches of about 12. Keep the
   `before/` strips: they are the baseline for every later pair.
2. **Pick targets.** Redo and refine verdicts first, then the icons people see most.
3. **Prefer shared fixes.** `tickCheckStroke`, `animatePlusArms`, `departingPlaneStory`, `animateBarChart3` and
   `animateFileCodeBrackets` serve several icons. Re-verify every member of the family.
4. **Change the story, not only the numbers,** when the verdict is redo, and rewrite `means` / `says` / `whyRung`.
5. **Pair the evidence.** Same flags, `after/` beside `before/`, one changed variable per round. Keep the approved version.
6. **After a glyph redraw** (child order, count or coordinates), run `--analyze-only` on the changed names. A story error,
   `startDiff`/`endDiff` above 1% or 0% change means a stale rig. A wrong part gives **no** flag: also look at the strip.
