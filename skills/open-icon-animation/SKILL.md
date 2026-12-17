---
name: open-icon-animation
description: Author, rig, review, and refine physically grounded, flat-ink animations for @phil8-li/open-icon-library glyphs (16–32 px). Use when designing icon hover/click motion, enforcing small-size visual clarity and stroke invariance, tuning real-life spring physics, or upgrading the animated specimen sheet.
license: MIT
---

# Open Icon Animation

Animate the **meaning of the icon** without sacrificing its readability at 16 px, original geometry, visual weight, or interaction semantics.

Priority order (strict):
```text
Meaning → Clarity → Physical credibility → Delight
```
Delight never overrides clarity.

Read before authoring:
- [Visual invariants & 16–32 px clarity](references/visual-invariants.md)
- [Organic physical motion & material profiles](references/physical-motion.md)
- [Physics primitives](../../site/engine/physics.mjs)
- [Authoritative-clock playback engine](../../site/engine/player.mjs)
- [Shared story builders](../../site/engine/story-builders.mjs)

---

## 1. Write the 9-question animation brief first

Before touching SVG paths, answer all nine questions in plain words:

1. **Meaning:** What does this icon represent?
2. **Single verb:** What is the one physical action depicted?
3. **Moving part:** Which exact path/subpath performs the action?
4. **Stationary anchor:** Which part holds still so the eye reads the motion?
5. **Physical constraint:** Where is the hinge, rail, socket, or contact point?
6. **Defining silhouette:** What is the clearest peak pose?
7. **State model:** Is it a one-shot action (`holds: false`) or a held preview (`holds: true`)?
8. **16 px test:** Does the primary action remain unmistakably legible at 16 CSS px without magnification?
9. **Rest restoration:** How does it land smoothly on exact static rest?

---

## 2. Climb the three-rung story ladder only as high as needed

| Rung | Use when | Canonical examples |
| --- | --- | --- |
| **1 · Act with what is there** | Existing geometry can perform its real-world physical act | `bell`, `folder`, `sliders`, `arrow-right`, `book-open`, `flag`, `bot`, `music` |
| **2 · Add marks** | The physical act produces a visible consequence in the same flat ink | `microphone` (sound arcs), `lightbulb` (filament + rays), `unplug` (spark gap), `message-circle` (typing dots) |
| **3 · Draw** | Drawing is the act itself, or the clearest semantic option | `check`, `circle-check`, `x`, closed-loop trace |

Justify climbing past Rung 1 in `whyRung`. A higher rung is not automatically better.

---

## 3. Non-negotiable visual invariants (16–32 px)

1. **Flat `currentColor` ink only:** Never paint surface-dependent background patches (`fill: var(--surface-tonal)`), gradients, drop shadows, blurs, or glows. Use pure `userSpaceOnUse` SVG `<mask>` and `<clipPath>` for geometric occlusion so every icon stays transparent on any light, dark, or tinted surface.
2. **Constant stroke weight in every frame:** Never apply `scale()` / `scaleX()` / `scaleY()` to stroked icon shapes (it fattens or thins 2 px strokes). Use translation, rotation around exact pivots, coordinate/vertex morphing, and geometric masks.
3. **Swept ink bounds & clearances:** Keep in-place translations within ~15% of the icon's actual `viewBox` (not assuming 24×24—respect 8×8, 16×16, and 20×20 glyphs) AND verify actual transformed stroke bounds (including stroke radius, caps, and joins) never clip edges or merge adjacent strokes (`>= 1 CSS px` clearance at 16 px). Departing objects (such as `paper-plane`) must explicitly clip to the viewBox and bring a fresh copy in with zero blank frame.
4. **Pose snapping, not frame rounding:** Never round every animated frame's coordinates to integers (creates jitter). Align held axis-aligned poses cleanly in device-pixel space when helpful, and preserve smooth subpixel motion in flight.
5. **Resolve anatomy before mutating anatomy:** Snapshot child collections (`const kids = [...c.children]`) *before* calling `wrapPart()` or `explodePath()` so live DOM `HTMLCollection` indices never shift silently (e.g., never read `c.children[5]` after wrapping `c.children[1..4]`).
6. **Untransformed mask hosts:** Never attach a moving `<mask>` directly to a transformed `<g>` that also translates in its own space—wrap the masked target inside a stationary `<g mask="url(#...)">` host.
7. **Continuous retract-and-draw:** Never jump `strokeDashoffset` from `-L` to `+L` (WAAPI interpolates through `0`, flashing the complete stroke). Advance monotonically across the empty gap `0 → -L → -(L + gap) → -(2L + gap)`.

---

## 4. Organic real-life physics & timing

Do not give every icon the same cubic lunge and generic spring. Match the motion model to the **material and physical mechanism**:

- **Material spring profiles (`MOTION` in `physics.mjs`):**
  - `MOTION.pointer` (`3.1 Hz, ζ = 0.85`): Directional arrows, carets, crisp pointer cues.
  - `MOTION.paper` (`2.8 Hz, ζ = 0.68`): Lifted cards, copied sheets, book pages, silk bookmarks.
  - `MOTION.detent` (`4.2 Hz, ζ = 0.90`): Switches, power stems, lock latches, snap toggles.
  - `MOTION.lid` (`2.5 Hz, ζ = 0.78`): Hinged trash/archive lids, hinged flaps, doors.
  - `MOTION.panel` (`2.2 Hz, ζ = 0.94`): Heavy layout dividers, drawers, sidebars (almost zero rebound).
  - `MOTION.loose` (`3.8 Hz, ζ = 0.48`): Clappers, antennae, secondary trailing parts.
  - `MOTION.quiet` (`2.4 Hz, ζ = 0.95`): Calm controlled return to exact rest.
- **Curved arcs where real hands/air carry objects:** Use `arcLunge([dx, dy], { bend })` (zero-derivative arch `16 * q^2 * (1 - q)^2`) for carried paper (`copy`), banking planes (`paper-plane`), and expressive gestures. Keep rails, sliders, and straight arrows linear.
- **Causal secondary motion:** Distinguish *welded* joints (exact shared coordinates), *following* parts (`follow(driver, { lag, gain })` / `followPair`), and *impact* impulses (`impulse({ at, v0, spring })`).
- **Nuanced anticipation vs first-move clarity:**
  - *Directional arrows & open/close controls:* First visible motion goes strictly in the meaning's direction—never move an arrow backward before forward.
  - *Pressed/grasping controls & expressive gestures:* Internal or orthogonal preparation (inward pinch before lift, axial unlock before shackle pivot) is encouraged because it clarifies physical causality without reversing direction.
- **Timing starting ranges:** Hover intent `50 ms`; primary action `130–250 ms`; secondary lag `25–80 ms`; meaningful apex breath `70–170 ms` (shorter `~60 ms` for a natural eye blink); held-state arrival `220–420 ms`; complete one-shot `450–850 ms`.

---

## 5. Interaction lifecycle & definition of done

- **One authoritative story clock (`player.mjs`):** WAAPI effects and SVG morphs advance from one shared timeline (`renderAt(ms)`), supporting `play`, `pause`, `resume`, `seek(ms)`, live `setPlaybackRate`, and `1.4×` reverse.
- **Interruptibility:** Re-hovering a held story mid-reverse calls `resumeForward()` from the exact playhead (zero snap to rest). One-shot stories complete smoothly on early leave.
- **Accessibility:** Keyboard focus/click can preview any story; touch never sticks on `:hover`; live `prefers-reduced-motion: reduce` changes immediately stop active playback and restore static SVGs.

### Definition of done
- [ ] Anatomy snapshot taken before DOM mutation; zero silent dropped elements.
- [ ] Exact rest identity at `t = 0` and clean restoration on completion.
- [ ] Legible at **16, 20, 24, and 32 px** in light and dark themes; zero clipping or stroke collisions.
- [ ] Constant stroke weight across every frame; zero background-paint patches.
- [ ] Scrubbed at `0.25×` and frame-stepped via `seek(ms)` in the Animated Sticker Sheet inspector.
- [ ] `npm test` passes (100% catalog parity, zero duplicate stories, physics & tree-shaking checks).
