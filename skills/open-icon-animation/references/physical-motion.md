# Organic Physical Motion & Material Profiles

Not every icon should bounce, and not every motion should use a spring. Choose the physical model from the real-world mechanism first:

| Mechanism | Engine primitive | Material profile | Example icons |
| --- | --- | --- | --- |
| **Directional pointer** | `lunge` / `followPair` | `MOTION.pointer` (`3.1 Hz, ζ 0.85`) | `arrow-right`, `chevron-down`, `share`, `upload-cloud` |
| **Carried paper / card** | `arcLunge` + lagged tilt | `MOTION.paper` (`2.8 Hz, ζ 0.68`) | `copy`, `book-open`, `bookmark` |
| **Hinged lid / flap** | `hinge` / `go` around pinned rim | `MOTION.lid` (`2.5 Hz, ζ 0.78`) | `trash-2`, `archive`, `mail`, `folder` |
| **Mechanical latch / detent** | `settle` / `impulse` | `MOTION.detent` (`4.2 Hz, ζ 0.90`) | `lock`, `power`, `unplug`, `gauge` |
| **Heavy panel / divider** | `go` / `lunge` | `MOTION.panel` (`2.2 Hz, ζ 0.94`) | `columns-2`, `layout-template`, `panel-left` |
| **Hanging / loose part** | `swing` / `follow` | `MOTION.loose` (`3.8 Hz, ζ 0.48`) | `bell` clapper, `bot` antenna, `bug` antennae |
| **Cloth / wave** | Phase-lagged Bezier morph | Custom wave envelope | `flag` |
| **Biological blink / wave** | Asymmetric `breathe` / wrist arc | Fast close, brief beat, gentle reopen | `eye`, `hand` |
| **Departing craft** | Clipped exit + fresh entry along curved bank | Tangent-coupled bank | `paper-plane`, `send` |
| **Calm rest recovery** | `settle` | `MOTION.quiet` (`2.4 Hz, ζ 0.95`) | Return leg of one-shot stories |

## Shared builders of the site engine

These live in `site/engine/` and are not part of the package.

| Need | Use |
| --- | --- |
| Directional push (tip leads, tail follows) | `followPair` in directional.mjs, `lunge(d, {anticipate: 0})` |
| Held open / closed state | `go` / `hinge` / `settle(1, {within})` + `holds: true` |
| Outline → solid state (Instagram voice) | `solidFillStory({ reveal: "bloom" \| "rise" \| "drop" })` in story-builders.mjs |
| Ringing / hanging parts | `swing`, coupled driver → driven with a 35–55 ms offset |
| Carried paper | `arcLunge` + `MOTION.paper` |
| Symmetric turn | `calmTurn(deg)` onto the symmetry angle |
| Grow-to-add | `animatePlusArms` (arms reach in sequence, a plus in every frame) |
| Drawing act without a blank frame | re-strike: keep part of the stroke and redraw the rest (`tickCheckStroke`) |
| Exact keys by elapsed time | `ctx.morph` with the clock in [selection-motion.md](selection-motion.md#1-the-clock) |

Engine source: [physics.mjs](../../../site/engine/physics.mjs) · [player.mjs](../../../site/engine/player.mjs) ·
[story-builders.mjs](../../../site/engine/story-builders.mjs) · [svg-parts.mjs](../../../site/engine/svg-parts.mjs)

Use `physicalSpring({ mass, stiffness, damping })` when deriving springs directly from physical ratios so heavier assemblies accelerate slower and settle differently from lightweight parts.
