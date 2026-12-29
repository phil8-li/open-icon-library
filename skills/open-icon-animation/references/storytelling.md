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
   nib, the door. Everything else becomes the anchor, or the body that the act is felt by.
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
rest ──► action (150–200 ms, from speed 0, in the meaning's direction)
     ──► breath at the defining pose (≈150 ms)
     ──► home (near-critical spring) ──► exact rest      total 600–850 ms
```

Example: `layout-template`. The divider glides 3.6u right in 230 ms, the header rule
answers 45 ms later, both breathe, and they spring home.

### 2-beat: setup → action → consequence → rest
For cause and effect. The second beat is the *result* of the first and arrives
20–80 ms later on a different body or as a new mark.

```
rest ──► action (driver)  ──► consequence (driven / mark) ──► breath ──► rest
          0 ms                 +20–80 ms
```

Examples: in `bell` the clapper strikes and the shell answers 55 ms later. In
`viewport-resize` the arrows push and the frame widens 35 ms later. In
`folder-plus` the plus sinks in and the folder settles under it 35 ms later. In
`triangle-alert` the stem lands at 245 ms and the triangle is at its lowest at
305 ms. In `clock` the minute hand lands on twelve and the hour hand steps.

**This is the shape for a small mark in a frame.** At 16 px a check, plus, × or bang that moves
alone changes too few pixels to see. The frame makes the act visible because it is most of the
ink, and it moves only because the mark pushed it, so the story stays about the mark. Ask what the
push does to that object: a folder sinks, a wall gives way, a ring is shoved along the
stroke, a bubble rocks on its tail.

### Held state: action → defining pose (held)
For containers and toggles, where the hover preview *is* the state (`holds:
true`): the lid lifts, the folder opens, the heart fills. The clock is 300–460 ms;
the pose is visible at about 220 ms (median) and stays.

### Three beats or more
Very rarely justified at 16 px. If you need three beats, the story is probably
two stories. Cut one.

## 3. Choosing the rung honestly

| Rung | Use when | Typical mistake |
| --- | --- | --- |
| 1 · act with existing parts | The drawing already contains the moving part | Moving the whole glyph when only a part should move |
| 2 · add marks | The act produces something visible (sound, light, typing, fill) | Marks thinner than the glyph stroke, marks that fade in, or marks with no physical source |
| 3 · draw | Drawing is the act (tick, cross, writing) | Retracting a stroke that has no drawing meaning, which leaves a blank frame |

## 4. Anti-patterns

| Anti-pattern | Why it fails | Do instead |
| --- | --- | --- |
| **Wiggle for attention**: a shake or jiggle with no physical cause | Reads as an error or "look at me". It says nothing about the icon | Shake only things that ring or buzz (`bell`, `smartphone`). Otherwise use the verb |
| **Generic scale pop**: grow to 1.1× and back | It thickens 2u strokes, and every icon becomes the same story | Move vertices or edges (`square-plus` pushes its walls out by `x`, `y`, `width`, `height`), lengths (`animatePlusArms`), or one part |
| **The mark acts and the frame ignores it** | Under 15% of the ink changes; at 16 px nothing happened | Keep the mark's size and couple the frame (§2, 2-beat) |
| **Motion that contradicts meaning** | `plus` turning through 45° shows a × ("close") at the peak. An arrow that winds up backwards points the wrong way | Check the peak frame alone: does it still mean the icon? |
| **Decorative orbit / float** | Roaming the whole glyph around costs clarity and leaves the viewBox | Keep the anchor still and move ≤15% of the viewBox. A frame answer is ≤0.6u per axis and needs a push that caused it |
| **Blank first frame** | Hovering makes the icon vanish (bars that grow from 0) | Start from the rest pose, as `bar-chart-3` does now: each bar dips and climbs back to its value |
| **Tonal fills** (`fill-opacity` 0.2–0.5) | Grey is not in the ink palette. It muddies at 16 px and on tinted surfaces | Use full fill or no fill. A fill is a *state* (outline → solid), not a shade |
| **Thin added marks** (1–1.6u) | They turn grey at 16 px and look borrowed from another family | Use the glyph's own stroke (2u) or a full-ink dot. If 2u does not fit, use fewer marks: `aperture` dropped its blade seams, `lightbulb` has four rays |
| **Shards** | Two clipped halves in the frame at once are unreadable, and two moving outlines flash (57% in 10 ms) | One object leaves and uncovers the next one, which waits under it (`paper-plane`, 28%) |
| **Twitch / sluggish** | A peak before 100 ms or a settle after 820 ms breaks the set's rhythm | Peak at 150–200 ms, breathe about 150 ms, home by 740 ms. Remove travel to get there: `clock` runs one hour instead of two, `settings` two teeth instead of four |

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
  outline fills from its centre of mass, from the bottom up or from the top down, looks
  full within about 180 ms, and holds while hovered (`holds: true`). On leave the fill drains at 1.4×.
- **Heart like = bloom from the core.** A disc-shaped reveal grows from the heart's core
  behind the untouched outline, on a 340 ms clock. Never scale the stroke, and
  never use a grey translucent "pulse".
- The fill is a full-ink copy of the glyph's own path, shown by a mask (`solidFillStory`), so the
  outline weight never changes. The doorway of `home` stays open, because the copy is the same path.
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
