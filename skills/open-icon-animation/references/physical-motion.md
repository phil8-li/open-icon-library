# Organic Physical Motion & Material Profiles

Not every icon should bounce, and not every motion should use a spring. Choose the physical model from the real-world mechanism first:

The examples are what the shipped stories use today.

| Mechanism | Engine primitive | Spring or clock | Example icons |
| --- | --- | --- | --- |
| **Directional pointer** | `lunge` / `followPair` | `SPRINGS.home` (`2.2 Hz, ζ 0.9`) | `arrow-right`, `chevron-down`, `share`, `upload-cloud` |
| **Carried paper / card** | `arcLunge` + tilt 35 ms later; a sheet on `settle` | `MOTION.paper` (`2.8 Hz, ζ 0.68`) | `copy`, `folder-open` |
| **Hinged lid / flap** | `hinge` / `go` around a pinned rim or leg | `MOTION.lid` (`2.5 Hz, ζ 0.78`) | `trash-2`, `archive`, `lock` |
| **Flap as a path morph** | `keys` on one path, no swap of parts | `inOut`, 270 ms | `mail` |
| **Mechanical latch / detent** | `go` / `lunge` | `MOTION.detent` (`4.2 Hz, ζ 0.90`) | `unplug`, `gauge`, the pop of `lock`, the pedal of `trash-2` |
| **Panel / divider** | `lunge`; `settle` for an open state | `SPRINGS.home`; `SPRINGS.firm` (`3.2 Hz, ζ 0.85`) | `columns-2`, `layout-template`; `panel-left` |
| **Hanging / loose part** | `swing` | period 240–250 ms, decay 0.44–0.54 | `bell` clapper, `bot` antenna, `bug` antennae |
| **Ringing or buzzing body** | keyed swing that starts at speed 0 | seven keys, smaller each time, home by 450–660 ms | `phone`, `smartphone` |
| **Small mark in a housing** | two keyed tracks: the mark, then the housing 20–60 ms later | `inOut`, housing 0.4–0.6u per axis | `folder-plus`, `square-plus`, `info`, `triangle-alert` |
| **Cloth / wave** | Phase-lagged Bezier morph | Custom wave envelope | `flag` |
| **Biological blink / wave** | Path morph of both lids; keyed wrist arc | `eye`: close 160 ms, shut 45 ms, open 290 ms | `eye`, `hand` |
| **Departing craft** | Clipped exit; the next craft waits under a mask in the leaving one's shape | slow while the whole outline is in the frame, fast when the clip has taken most of it | `paper-plane`, `paper-plane-filled` |
| **Calm rest recovery** | the return leg of `lunge` | `SPRINGS.home` | most one-shot stories |

`MOTION.pointer`, `panel`, `loose` and `quiet` exist, but no story file uses them: a story on one of them will not match its neighbours.

## Shared builders of the site engine

These live in `site/engine/` and are not part of the package.

| Need | Use |
| --- | --- |
| Directional push (tip leads, tail follows) | `followPair` in directional.mjs, `lunge(d, {anticipate: 0})` |
| Held open / closed state | `go` / `hinge` / `settle(1, {within})` + `holds: true` |
| Outline → solid state (Instagram voice) | `solidFillStory({ reveal: "bloom" \| "rise" \| "drop" })` in story-builders.mjs |
| New keys at speed 0 | `keys(points, "inOut")`; the local `timeline()` in signals.mjs and drawing.mjs |
| Small mark in a housing | `wrapPart` on each, two tracks. Alerts share `exclamationStrike` in signals.mjs |
| Hanging parts | `swing`, coupled driver → driven with a 35–55 ms offset. It starts at full speed; for a whole body write keys |
| Carried paper | `arcLunge` + `MOTION.paper` |
| Symmetric turn | `calmTurn(deg)` onto the symmetry angle |
| Grow-to-add | `animatePlusArms` (arms reach in sequence, a plus in every frame; `peakDeltaV` limits the upright arm) |
| Drawing act without a blank frame | re-strike: keep part of the stroke and redraw the rest (`tickCheckStroke`, `crossFromCentre`, `strokeSpan` in drawing.mjs) |
| Added stroke that opens and closes by length | `emitStroke` in signals.mjs |
| Exact keys by elapsed time | `ctx.morph` with the clock in [selection-motion.md](selection-motion.md#1-the-clock) |

Engine source: [physics.mjs](../../../site/engine/physics.mjs) · [player.mjs](../../../site/engine/player.mjs) ·
[story-builders.mjs](../../../site/engine/story-builders.mjs) · [svg-parts.mjs](../../../site/engine/svg-parts.mjs)

For a mechanism that no row covers, `physicalSpring({ mass, stiffness, damping })` derives a spring from physical ratios. No shipped story needs it.
