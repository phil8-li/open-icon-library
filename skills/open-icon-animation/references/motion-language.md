# Motion language of the Open Icon Library stories

Reverse-engineered from the 175 stories in `site/engine/stories/*.mjs`, the shared
builders, `physics.mjs`, and measured frame strips (`scripts/render-frames.mjs --all
--metrics`). Labels follow the REA convention:

- **observed**: read directly from story code or measured from rendered frames
- **derived**: computed from those numbers (medians, counts)
- **inferred**: our interpretation of intent; treat it as guidance

Re-measure after changing stories:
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
| **Apex breath ("Ma")**: a short hold at the defining pose | `hold: 150–180` in `lunge`/`breathe`; `hold` set in 60+ calls | most one-shots |
| **Exact rest**: the last frame is the static icon | `sampleKeyframes` pins the last 20 ms; `_restoreRest` swaps back the original SVG | 175/175. Measured `endDiff = 0` for every one-shot except 3 (see §8) |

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
2. **Open & hold** (`holds: true`): arrive at the open pose in 340–420 ms and
   stay there while hovered. On leave the clock runs in reverse at 1.4×. Used by
   containers and panels (17 of the 30 container stories).
3. **Coupled pendulum**: a driver swings first and the driven body answers 35–55
   ms later on a slower period (`bell`: clapper 240 ms period, shell 310 ms
   starting at +55 ms).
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

All values are derived from `render-frames --all --metrics`. The clock runs at
1× and frames are sampled every 10 ms.

| | p10 | median | p90 |
| --- | --- | --- | --- |
| One-shot total clock (139 stories) | 700 ms | **780 ms** | 880 ms |
| One-shot peak pose | 80 ms | **180 ms** | 330 ms |
| One-shot visible settle (last frame >2% off rest) | — | **620 ms** | — |
| Held story arrival (36 stories) | 340 ms | **380 ms** | 500 ms |

The lexicon that produces this rhythm (counted from the story source):

| Parameter | Common values | Role |
| --- | --- | --- |
| Drive `out` | 150, **165–170**, 190, 210 ms | time to the defining pose |
| Apex `hold` | **150–180** ms (110 for brisk, 200 for gestures) | the "Ma" breath |
| Follow-through `lag` | **26–28** ms | arrow tail behind tip |
| Cascade stagger `at` | 30–65 ms (80 for typing dots) | sequential parts |
| Return spring | `SPRINGS.home` (2.2 Hz, ζ 0.9) **38×**, `firm` 23×, `brisk` 18×, `soft` 14× | calm landing, almost no rebound |
| Material springs | `MOTION.detent` 6×, `lid` 3×, `paper` 2× | few stories use them yet (room to grow) |

Medians by motion class (derived):

| Class · mode | n | clock | peak | settle | peak change |
| --- | --- | --- | --- | --- | --- |
| directional · once | 24 | 740 | 170 | 610 | 108% |
| rotational · once | 16 | 880 | 190 | 760 | 54% |
| containers · hold | 17 | 340 | 260 | 340 | 46% |
| containers · once | 13 | 800 | 200 | 660 | 87% |
| mechanical · once | 16 | 760 | 180 | 620 | 76% |
| signals · once | 19 | 780 | 170 | 560 | 51% |
| signals · hold | 10 | 420 | 360 | 420 | 16% |
| gestures · once | 10 | 780 | 230 | 650 | 78% |
| drawing · once | 30 | 800 | 110 | 610 | 21% |
| tools · once | 11 | 800 | 190 | 690 | 94% |

*Peak change* is the pixel change from rest at the peak pose, as a fraction of
the rest ink. Values below ~15% are hard to see at 16 px. Values above 100% mean
the glyph has moved away from its own footprint.

**Rhythm rule (inferred):** decisive in 150–200 ms, a breath of about 150 ms, home
by about 620 ms. Stories that peak after 330 ms or settle after 800 ms feel slow
next to the rest of the set. Stories that peak before 80 ms feel twitchy.

## 5. Signature moves (what makes ours recognisable)

1. **Tip-leads-tail arrows**: the arrowhead moves first and the shaft follows
   26–28 ms later, so the stroke looks drawn forward instead of slid
   (`followPair`). Measured peak change ≈ 108%.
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
| Rest → first frame | Frame 0 must equal the static icon. Measured `startDiff = 0` for 172/175. |
| Enter → peak | Ease out (`out` cubic or `soft`), never linear, never against the direction |
| Peak → home | Near-critical spring (`home`/`quiet`). Overshoot ≤ ~5% of travel |
| Held → leave | Reverse the same clock at 1.4×. Re-entering mid-reverse resumes from the playhead |
| Draw | Retract ≤75 ms, a short empty gap, then draw in writing order. Never jump the dash offset through 0 |
| Depart | Clip to the viewBox. A fresh copy must be readable before the old one is gone |

## 7. Ink and weight conventions

- Flat `currentColor`. The intended standard is full-opacity strokes and fills
  (§8 lists violations).
- 2u stroke at 24 (or the glyph's native weight). Added marks should match it.
- No `scale()` on stroked ink. Size changes are made by moving vertices
  (`concentricHeartD`, `animatePlusArms`).

## 8. Known deviations in the current set (audit, before refinement)

Measured by `render-frames` and confirmed in the source. The refinement pass
(see the SKILL.md refinement workflow) works from this list.

| Problem | Stories (observed) |
| --- | --- |
| Translucent tonal fills (`fill-opacity` 0.2–0.46), which read as grey and break flat ink | `heart`, `home`, `panel-left`, `panel-right`, `panel-top-open` |
| Added marks thinner than the glyph stroke (1.1–1.75u vs 2u), which go faint at 16 px | `home` (1.75), `search` (1.55), `folder-open` (1.6), `moon` (1.5), `calendar` (1.35), `icon-keyline` (1.1–1.2), `lightbulb` (1.5–1.8), `microphone`, `phone`, `qr-code` (1.6), `smartphone` (1.5), `sparkles` (1.4), `aperture` (0.68) |
| Frame 0 ≠ rest: the glyph vanishes when hover starts | `bar-chart-3`, `source-dashboard`, `source-visualization` (78% of ink missing at t=0) |
| Motion contradicts meaning | `plus` passes through a × at 60 ms ("add" reads as "close") |
| Too little visible change (<12% of ink at peak) | `circle-alert`, `shield-alert`, `download-shield`, `info`, `aperture`, `calendar`, `message-circle` (held dots: 10%) |
| Ink leaves the viewBox by >1.5u | `search` 3.9u, `refresh-cw`/`rotate-ccw` 3.1u, `history` 2.6u, `pen-tool` 2.4u, `pencil` 5.9u, `clapperboard` 4.9u, `briefcase` 1.9u, `corner-up-left` 1.9u, `hammer` 1.6u |
| Illegible middle frames | `paper-plane`, `paper-plane-filled`: 250–450 ms show only clipped shards |
