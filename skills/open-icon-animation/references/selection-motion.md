# Selection motion, anchors and migration

Four complete examples for the moment a navigation item becomes selected, how to measure their anchors again on
other artwork, two migration cases, and the counter-examples.

The runnable version is `site/nav-selection-stories.mjs`, with its host in `site/nav-selection-demo.mjs` and its
tests in `test/nav-selection.test.mjs`. It uses only the public `./motion` entry.

Contents: [1 Clock](#1-the-clock) · [2 Examples](#2-four-examples) · [3 Anchors](#3-measure-the-anchors-again) ·
[4 Migration](#4-migrate-an-existing-story) · [5 Counter-examples](#5-counter-examples)

---

## 1. The clock

Coordinates are the 24 × 24 grid of the glyph, `y` points **down**, and a positive angle turns **clockwise**. That is
the direction of SVG `rotate(deg cx cy)`. Times are ms from the start of the run.

Between two neighbouring keys `(t0, v0)` and `(t1, v1)`:

```text
u     = (ms − t0) / (t1 − t0)
value = v0 + (v1 − v0) · (3u² − 2u³)
```

The speed is 0 at every key, so each key is a pose and not a corner. Before the first key and after the last one the
part stays at the value of that key.

```js
const smoothstep = (u) => u * u * (3 - 2 * u)
function valueAt(keys, ms) {
  if (ms <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) {
    const [t0, v0] = keys[i - 1], [t1, v1] = keys[i]
    if (ms === t1) return v1
    if (ms < t1) return v0 + (v1 - v0) * smoothstep((ms - t0) / (t1 - t0))
  }
  return keys.at(-1)[1]
}
```

Drive all parts from one `run.morph({ duration: 380, onUpdate: (_u, ms) => draw(ms) })`. `run.track()` is wrong for these
keys: it samples every 10 ms and pins the last 20 ms to rest. It misses the keys at 28, 78, 132, 136, 174, 238 and 322 ms, and at
360 ms it would snap the bell from −0.36° to 0. Keep `track()` for spring curves in hover stories.

When a value is 0, write the original `d` or remove `transform`. Then 0 ms and 380 ms are the static glyph, byte for byte.

## 2. Four examples

`duration: 380`, `holds: false`. The numbers reproduce one design on the glyphs of this library. For other artwork, keep the
*structure* and [measure the anchors again](#3-measure-the-anchors-again).

### `home`: the entrance opens

| | |
| --- | --- |
| Holds | Roof, walls and foundation. The house does not bounce |
| Acts | The negative space of the doorway: wider and taller, with a round arch |
| Keys `k` | (0, 0) (136, 1) (174, 1) (307, −0.075) (365, 0) |
| Geometry | half width `w = 2.5 + 1.35k` (2.5 → 3.85), straight height `h = 4.5 + 1.95k` (4.5 → 6.45) |
| Selected glyph | `home` with `fill="currentColor"`. The doorway stays open to the outside |

The doorway is an indentation in the one closed path. Rewrite only its end, and keep the text of the shell:

```text
M{12−w} 21 …shell… H{12+w} V{21−h} A{w} {w} 0 0 0 {12−w} {21−h} Z
```

The arch radius equals `w`, so it is always a true half circle. The visible opening is `2w − 2` because of the 2u stroke:
2.5 px at rest and 4.75 px at the peak on a 20 px icon.

### `paper-plane-filled`: the wings unfold

| | |
| --- | --- |
| Holds | The nose, and the inner end of the crease |
| Acts | Upper wing and lower wing, one on each side of the crease |
| Keys, upper `kU` | (0, 0) (115, 1) (153, 1) (290, −0.09) (362, 0) |
| Keys, lower `kL` | (0, 0) (28, 0) (150, 1) (173, 1) (322, −0.06) (380, 0) |
| Full offset of the outer crease ends | upper (−0.95, −1.52) from (6.355, 12.444), lower (+1.18, +1.24) from (7.27, 14.224) |
| Selected glyph | `paper-plane-filled`, no stroke. The crease is a gap that is open to the outside |

Each wing turns as one piece about its own inner crease end, (15.486, 7.265) and (16.473, 9.004). The corners are circles
of radius 3.608; move the circle centres and rebuild the tangent lines, so that corners stay round. With `P` the outer crease
end, `T` the inner one and `ΔP` the offset above, a circle centre `C` of that wing moves by `ΔP · (C − T) / (P − T)`, as
complex numbers. That gives (+0.127, −1.812) for the upper circle at (4.917, 6.071) and (+1.759, +0.268) for the lower one at
(12.233, 19.153). The nose circle (19.996, 6.096) does not move. The narrowest crease is 1.80u, near 315 ms.

Both the site stories (`paper-plane` and `paper-plane-filled`) and the navigation selection story use this 380 ms wing unfold around the fixed nose and inner crease so the full rounded plane stays readable in every frame.

### `bell`: the clapper leads

| | |
| --- | --- |
| Holds | The badge and the button. The badge is a sibling of the icon slot, so no story can reach it |
| Acts | Clapper first, then the shell |
| Keys, clapper, about (12, 12) | (0, 0°) (78, −15°) (180, 10°) (268, −4°) (352, 0°) |
| Keys, shell, about its crown (12, 3) | (0, 0°) (**45**, 0°) (132, −9°) (238, 5°) (320, −1.4°) (380, 0°) |
| Selected glyph | `bell` with `fill="currentColor"` on the closed path only |

**45 ms is the navigation variant. The site's hover story keeps its 55 ms delay** (`signals.mjs`, `at: 55`, 940 ms). Do not
align one with the other.

The gap between shell and clapper is 1.5u at rest and about 0.57u near 160 ms, which is less than 1 px on a 20 px icon.
Look at 130 to 190 ms at the real size.

### `search`: hold the handle and scan

| | |
| --- | --- |
| Holds | The tip of the handle, where the hand is |
| Acts | Lens and handle as one rigid body |
| Pivot | The handle end that is farther from the lens centre: (16.5, 16.5) is 8.49u away, **(21, 21)** is 14.85u |
| Keys, degrees | (0, 0) (110, −5) (130, −5) (260, 3.5) (270, 3.5) (370, 0) (380, 0) |
| Selected glyph | `search` with `stroke-width="2.75"`. The lens stays hollow |

Give both parts the same `rotate(deg tipX tipY)`. The stroke width does not change during the run.

### What they measure

Selected glyph against itself at rest, 48 px, every 10 ms:

| | `peakDiff` | `maxJump` | Settle |
| --- | --- | --- | --- |
| home | 11.3% at 140 ms | 1.4% | 260 ms |
| paper-plane-filled | 26.7% at 150 ms | 3.3% | 290 ms |
| bell | 24.4% at 120 ms | 5.6% | 340 ms |
| search, 2.75u stroke | 54.3% at 110 ms | 10.7% | 350 ms |

`home` is below the tool's 12% line. The doorway still almost doubles, so look at the frames; do not add amplitude for the number.

The same drawing at the same time, new keys against a squeezed story (`maxJump`):

| Outline glyph | Site story | Squeezed to 380 ms | New keys, 380 ms |
| --- | --- | --- | --- |
| search | 11.7% (760 ms) | 23.1% | 15.8% |
| bell | 18.5% (940 ms) | 40.1% | 18.5% |

Compare only inside one row. A solid glyph has more ink at rest, so the same movement gives a lower percentage. More than 35% starts
a frame-by-frame review. None of these numbers shows dropped frames or what people prefer.

## 3. Measure the anchors again

The keys carry the rhythm. The anchors belong to one drawing. For other artwork:

1. **Bring it to one grid.** Read `viewBox` and every parent `transform`. Scale lengths by `viewBox width / 24`. Convert a
   screen direction into the part's own axes before you use it.
2. **Name the parts by shape.** Write a selector for each part, and throw when it finds nothing or finds two.
3. **Compute the anchor** from the drawing:

   | Example | Compute | Then scale |
   | --- | --- | --- |
   | home | The two foot points of the doorway and the start of its arch. `w0` = half their distance, `h0` = foot to arch | peak `w = 1.54 w0`, `h = 1.43 h0`. Reduce both if the wall beside the opening gets thinner than the stroke |
   | paper plane | Inner and outer end of each crease edge. Nose circle from the corner arc | outer offset ≈ 0.16 to 0.17 × the crease length, away from the crease on each side |
   | bell | Crown = top centre of the closed shell path. Clapper pivot = on the shell's axis, 9u of 14u down its height | keep the angles, then measure the gap in every frame |
   | search | Both ends of the handle. The one farther from the lens centre is the pivot | keep the angles, then check that the lens stays in the box |

4. **Check three frames before you tune:** rest (identical markup), the defining pose, and the tightest gap.
5. **Test a wrong drawing.** Remove or change a part. The story must throw, the controller reports `story-threw`, and the static icon stays.

If the artwork has no such part (a house without a door, a search glass without a handle), the example does not apply. Go back
to the verb and choose another part.

## 4. Migrate an existing story

Audit first: read the entry, render it, and decide with [SKILL.md §1.2](../SKILL.md#2-existing-story-reuse-is-there-already-a-right-answer).

### `layers`: keep

| | |
| --- | --- |
| Source | `site/engine/stories/containers.mjs`, `layers`: one-shot, 780 ms |
| Parts | front sheet = the `<rect>`, back sheet = the open `<path>` |
| Motion | front (0.85, 0.85), then back (−0.8, −0.8) 40 ms later, each with a hold, then a spring home |
| Trap | The parts are inside `translate(24 0) scale(-1 1)`. Local +x is **left** on screen: the front sheet goes down-left |
| Measured | peak 82% at 200 ms, settle 640 ms, `maxJump` 9%, no flags |
| Decision | **Keep** for hover. The two sheets separate, which is what the icon means |

### `file-code-2`: keep

| | |
| --- | --- |
| Source | `mechanical.mjs`, `file-code-2` through `animateFileCodeBrackets`: one-shot, 740 ms |
| Parts | page and fold hold; the two chevrons at the lower left act |
| Motion | left −1.5u, right +1.5u on x, together, then a spring home |
| Trap | `source-diff` uses the same helper. An edit for one icon moves both |
| Measured | peak 31% at 180 ms, settle 590 ms, `maxJump` 3%, no flags |
| Decision | **Keep** for hover. The page is the anchor and the code opens |

### Move them to an app

An app cannot import `site/engine/`. A migration keeps the parts, axes, order and curve, and changes two things: it selects
parts by shape, and it uses the public `run.track()`. The curve is a plain function of ms; `lunge` and its spring in
`site/engine/physics.mjs` have no dependencies, so copy them into the app with the licence notice.

```js
// migration story: layers, for the public ./motion entry
const layersStory = (lunge, spring) => ({
  duration: 780,
  animate(svg, run) {
    const front = svg.querySelector("rect")
    const back = [...svg.querySelectorAll("path")].find((el) => !/z\s*$/i.test(el.getAttribute("d")))
    if (!front || !back) throw new Error("layers: the drawing changed. Measure the parts again.")
    // The parent <g> is mirrored: +x is left on screen. Same numbers as the site story.
    const go = lunge(0.85, { out: 190, hold: 170, ease: "out", spring })
    const answer = lunge(-0.8, { at: 40, out: 180, hold: 150, ease: "out", spring })
    run.track(front, { x: go, y: go })
    run.track(back, { x: answer, y: answer })
  },
})
```

```js
// migration story: file-code-2, for the public ./motion entry
const bracketStory = (lunge, spring) => ({
  duration: 740,
  animate(svg, run) {
    // A chevron is twice as tall as wide. The page and its fold are not.
    const chevrons = [...svg.querySelectorAll("path")]
      .map((el) => ({ el, box: el.getBBox() }))
      .filter(({ box }) => Math.abs(box.height - 2 * box.width) < 0.1)
      .sort((a, b) => a.box.x - b.box.x)
    if (chevrons.length !== 2) throw new Error("file-code-2: the drawing changed. Measure the parts again.")
    const open = (to) => lunge(to, { out: 180, hold: 150, ease: "inOut", spring })
    run.track(chevrons[0].el, { x: open(-1.5) })
    run.track(chevrons[1].el, { x: open(1.5) })
  },
})
```

Compare a migration with its source at the same times, every 10 ms. A pure move to a new consumer has a difference of 0.
Measured for these two stories against the site stories, through `createMotionController`:

| | `layers` | `file-code-2` |
| --- | --- | --- |
| Largest difference from the site story, all samples | 0% (79 samples) | 0% (75 samples) |
| Elements in another order: the site story, by position | 154% off | 92% off |
| Elements in another order: the story above, by shape | 0% | 0% |
| A part removed or changed | `story-threw`, static icon kept | `story-threw`, static icon kept |

Use a selection variant of either icon only if the app has a selected state for it. Then keep the parts and axes, write new
380 ms keys, and leave the hover story alone.

## 5. Counter-examples

| Do not | What goes wrong | Do instead |
| --- | --- | --- |
| **Scale a part or the whole icon** | `scale(1.15)` on `home` draws the 2u stroke at 2.3u, and all edges move at once. Peak change is 114%, ten times the doorway, and it says nothing about home. The tool flags `scale() on stroked ink` | Move vertices or one part. The doorway changes 11% and names the icon |
| **Flash the opacity** | At `opacity: .2` only 22% of the ink is left at 120 ms: the selected item looks disabled exactly when the user looks at it. The tool flags `glyph mostly vanishes` | Show the selected glyph at full ink in frame 0, then move a part |
| **Paint a crease or gap** with a white stroke or the background colour | It is right on one surface. On a tinted, dark or selected background a white line appears, and with white ink the gap is gone. A painted crease also cannot open | Cut the gap into the path, open to the outside, or use a `<mask>`. Check on a coloured surface |
| **Guess a part by its path index** | Swap the two paths of `bell`: `paths[0]` is now the shell. It swings first, about the clapper's pivot. Rest and end are still exact, and the tool shows **no flag** | Select by shape: the shell's `d` ends with `Z`, the clapper's does not. Throw if a part is missing |
| **Squeeze a longer story** into the selection time | Bell `maxJump` 18.5% → 40.1% | Write new keys for the shorter time |
| **Play the action story on selection** | The plane departs, and opening a chat looks like a sent message | One story for each trigger |

Many site stories select by position. That works only while the element order of the master stays the same, and no check fails when
it changes. Select by shape in every new or migrated story.
