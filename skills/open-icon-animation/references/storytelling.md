# Storytelling for 16 px icons

An icon animation is a **story of one or two beats** about what the icon means.
It plays in under a second, at 16 px, beside other icons. That leaves no room
for anything that does not explain the icon.

Use this file together with the measured vocabulary in
[motion-language.md](motion-language.md). It covers hover and state previews. For
the moment a navigation item becomes selected, see
[selection-motion.md](selection-motion.md).

---

## 1. From meaning to story in four questions

1. **What does the user get when they press this?** Name the consequence, not
   the object. Bell → *you get alerted*. Trash → *the thing goes away*. Heart →
   *you like it*. Plus → *something is added*. Share → *it leaves you for someone
   else*.
2. **Which part of the drawing performs that consequence?** It is usually the
   part that would move on the real object: the clapper, the lid, the arrow, the
   nib, the door. Everything else becomes the anchor.
3. **What is the single defining pose?** This is the frame you would choose if
   you could show only one: lid open, arrow out of the tray, tick complete,
   heart full. The story exists to reach that pose and hold it briefly.
4. **How does it come back?** One-shot stories land on the exact static glyph.
   Held stories stay at the defining pose while hovered and reverse on leave.

If the answer to (1) is only "it is a <noun>", the icon has no verb. Choose the
quietest honest act (a symmetric turn, a small settle) or a Rung 2 mark from
its source. Do not invent drama.

## 2. Story shapes

### 1-beat: setup → action → rest
For simple verbs (point, open, turn, press). Most of the set uses this shape.

```
rest ──► action (150–200 ms, ease-out, in the meaning's direction)
     ──► breath at the defining pose (≈150 ms)
     ──► home (near-critical spring) ──► exact rest      total ≈ 620–780 ms
```

Example: `arrow-right`. The tip leads 2.9u right, the shaft follows 28 ms
behind, it breathes for 155 ms, and it springs home.

### 2-beat: setup → action → consequence → rest
For cause and effect. The second beat is the *result* of the first and arrives
35–80 ms later on a different body or as a new mark.

```
rest ──► action (driver)  ──► consequence (driven / mark) ──► breath ──► rest
          0 ms                 +35–80 ms
```

Examples: in `bell` the clapper strikes and the shell answers 55 ms later. In
`microphone` the voice arrives and arcs emit from the grille. In
`viewport-resize` the arrows push and the frame widens 35 ms later. In `heart`
(liked) the heart contracts and then fills.

### Held state: action → defining pose (held)
For containers and toggles, where the hover preview *is* the state (`holds:
true`): the drawer opens, the folder opens, the bookmark fills. The clock is 340–420 ms;
the pose is visible at about 220 ms (median) and stays.

### Three beats or more
Very rarely justified at 16 px. If you need three beats, the story is probably
two stories. Cut one.

## 3. Choosing the rung honestly

| Rung | Use when | Typical mistake |
| --- | --- | --- |
| 1 · act with existing parts | The drawing already contains the moving part | Moving the whole glyph when only a part should move |
| 2 · add marks | The act produces something visible (sound, light, typing, fill) | Marks thinner than the glyph stroke, or marks with no physical source |
| 3 · draw | Drawing is the act (tick, cross, writing) | Retracting a stroke that has no drawing meaning, which leaves a blank frame |

## 4. Anti-patterns

| Anti-pattern | Why it fails | Do instead |
| --- | --- | --- |
| **Wiggle for attention**: a shake or jiggle with no physical cause | Reads as an error or "look at me". It says nothing about the icon | Shake only things that ring or buzz (`bell`, `smartphone`). Otherwise use the verb |
| **Generic scale pop**: grow to 1.1× and back | It thickens 2u strokes, and every icon becomes the same story | Move vertices (`concentricHeartD`), lengths (`animatePlusArms`), or one part |
| **Motion that contradicts meaning** | `plus` turning through 45° shows a × ("close") at the peak. An arrow that winds up backwards points the wrong way | Check the peak frame alone: does it still mean the icon? |
| **Decorative orbit / float** | Roaming the whole glyph around costs clarity and leaves the viewBox | Keep the anchor still and move ≤15% of the viewBox |
| **Blank first frame** | Hovering makes the icon vanish (`bar-chart-3` grows bars from 0) | Start from the rest pose. Grow or redraw from the current geometry |
| **Tonal fills** (`fill-opacity` 0.2–0.5) | Grey is not in the ink palette. It muddies at 16 px and on tinted surfaces | Use full fill or no fill. A fill is a *state* (outline → solid), not a shade |
| **Thin added marks** (1–1.6u) | They disappear at 16 px and look borrowed from another family | Use the glyph's own stroke (2u) or a full-ink dot |
| **Shards** | Clipping a departing shape for 200+ ms leaves unreadable fragments | Exit fast (≤150 ms) and enter while the old copy is still mostly visible |
| **Twitch / sluggish** | A peak before 80 ms or a settle after 800 ms breaks the set's rhythm | Peak 150–200 ms, breathe about 150 ms, home by about 620 ms |

## 5. The peak-frame test

Pause the story at its ★ peak column in the frame strip, cover the label, and
ask a colleague (or an independent visual reviewer) what the icon is and what just happened. If they
need the label, the story is not legible yet. Fix the story before tuning
springs.

## 6. Animating each design direction

Motion must agree with how the icon is drawn. The four design-direction skills
(`skills/icon-direction-*`) define the drawing. These rules define how each
direction moves. Statements marked *inferred* are motion guidance derived from
the drawing conventions. Cross-check them against each direction's
`references/states.md`.

### Instagram (primary voice)
- **The signature move is outline → solid.** Active states are solid fills with
  the counters closed (home, heart, bookmark, profile, reels, explore). The
  hover or tap story for a toggleable glyph is the *state change itself*. The
  outline fills from its centre of mass or from the bottom up in 180–240 ms and
  holds while hovered (`holds: true`). On leave the fill drains at 1.4×.
- **Heart like = contract then fill.** The heart contracts about 1u inward by
  vertex morph, then the solid fill arrives with a slight overshoot about 0.6u
  past the outline. That is one beat, under 450 ms. Never scale the stroke, and
  never use a grey translucent "pulse".
- Fill is drawn as a full-ink path inside the outline, clipped to it, so the
  outline weight never changes. Masks cut any counters that remain (the home
  door, the bookmark notch).
- Amplitude is friendly but brief: one overshoot at most, no wobble trains.
- Directional actions such as send and share use the tip-leads lunge. The paper
  plane leaves along its nose.

### Threads (secondary)
- *Inferred:* the drawing is quiet and conversational, with round terminals,
  monochrome and generous negative space. Motion is calmer and smaller than
  Instagram. Use about 70% of the default amplitude, ζ ≥ 0.9, and no overshoot.
- Prefer **stroke-based** stories: draws, arrow cycles (repost arrows turn by
  their symmetry angle), and reply curves that extend. Fill transitions stay
  binary (heart outline → solid) and drop the overshoot.

### Edits (secondary: video editing)
- *Inferred:* tool-like and precise. Motion borrows from editing hardware:
  **detents and snaps** (`MOTION.detent`), playheads that scrub linearly, and
  frame-step timing (small discrete steps for trim or split handles).
- Allowed exception: linear or stepped easing for scrub, timeline and playback
  verbs. Everything else uses the shared springs.
- Split, trim and cut stories are two beats: the blade closes, then the clip
  separates by 1–1.5u.

### ChatGPT (additional)
- *Inferred:* soft and friendly geometry with even weight. Motion is gentle and
  **breathing**: slow-in/slow-out (`breathe`, `MOTION.quiet`), marks that emerge
  (voice bars rising, a send arrow lifting straight up), and no impacts or shakes.
- Prefer morphs that keep the silhouette continuous (circle ↔ squircle, dots ↔
  waveform) over discrete swaps.

### Cross-direction invariants
Whatever the direction, stories keep the exact rest frame, flat full ink,
constant stroke, the anchor + actor rule, and the set's rhythm band. A direction
may change *amplitude*, *damping* and *easing family*. It may not change those
invariants.
