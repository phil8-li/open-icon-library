# Optics: how a drawing is checked

`node scripts/check-optics.mjs` draws every master on a grid of 960 x 960 cells and checks it against the rules below. It needs Node only: no
browser and no package. It covers all files in `svg/` and `svg/compact/`, prints one line per finding, and exits 1 when there is one.

```sh
node scripts/check-optics.mjs                    # the gate
node scripts/check-optics.mjs --glyph gauge      # one icon, with its measured values
node scripts/check-optics.mjs --json optics.json # every value for every master
node scripts/check-optics.mjs --timing
```

One unit (`u`) is 1/24 of the canvas. At 12 px one unit is half a pixel; at 16 px it is two thirds.

## Optical size

**Icons in a row must look the same size. They should not have the same box.** This is the first rule of a drawing, before detail and polish.

A square fills its corners, so it looks larger than a circle of the same width. A diagonal leaves two corners empty and looks smaller. So the box of an
icon depends on its shape. These are the sizes of the ink, with the round ends of the lines:

| Shape | Aim for | Example |
| --- | --- | --- |
| Square | 20u | `square`, `image` |
| Round | 20u to 21u | `clock`, `refresh-cw` |
| Tall | 20u to 21u high | `microphone`, `bookmark` |
| Wide | 22u across | `mail`, `archive` |
| Diagonal | 20u to 21u | `link-2`, `pencil` |
| Letter | 18u high | `bold`, `italic` |
| Open lines and dots | about 19u | `ellipsis`, `menu` |

Weight counts too. A solid shape looks heavier than an outline, so draw it smaller: `stop` is 14u. A dense drawing looks larger than an open one.

![Two toolbars. In the first, the link is small and the microphone and the image are large. In the second, all eight look the same size.](visual-checks/optical-size.png)

1. **Start with the neighbours.** Put the draft in a toolbar row, without boxes, at 16, 20 and 24 px on light and dark:
   `node scripts/render-sheet.mjs --toolbar --no-boxes --out row.png --row "Text:bold,italic,link-2,rotate-ccw"`.
2. **Ask which icon stands out.** If one looks larger, smaller, heavier or lighter, redraw it. Move the points. Never scale the drawing: that changes the 2u line.
3. **Change the family together.** `rotate-ccw`, `refresh-cw`, `redo`, `history` and `loader-circle` share one ring, so one of them cannot change alone.
4. **Play the story again.** A larger drawing can leave the canvas while it turns.

`node scripts/optical-report.mjs` lists the icons outside the range of their shape. The ranges are in `scripts/lib/optical-classes.mjs`. The list names suspects;
the row decides. Some icons stay outside on purpose, and each has a written reason.

## Rules

| Rule | Limit | Why |
| --- | --- | --- |
| `drawable` | plain shapes, groups, fills and round strokes | What cannot be drawn cannot be checked. Masks, clip paths, `<use>`, dashes and transparency stop here, and so does a file that is broken: an open tag, an attribute without a value, a path that is cut off |
| `stroke` | every stroke 2u, give or take 0.05 | One weight for the family. Each other width in a drawing is its own finding |
| `cap-join` | round | One kind of line end |
| `colour` | `currentColor` and `none` only | The icon takes the colour of the text. A part with no fill set is black, and that counts too |
| `centre` | ink box within 0.8u of the canvas centre, per axis | Icons line up in a row |
| `small` | centre lines span 14u or more | An icon keeps its size next to others |
| `edge` | ink stays 0.9u away from the canvas edge | Nothing is cut off |
| `pinhole` | no enclosed paper from 0.01u² to 1u² | Such a hole flickers between open and closed |
| `weight` | ink covers 5% to 42% of the canvas | Lighter fades, heavier is a blot |
| `class-size` | ink max extent within the icon's shape-class range (`scripts/lib/optical-classes.mjs`) | Icons of one shape read the same size next to neighbours |
| `class-weight` | ink share within the icon's shape-class range (`scripts/lib/optical-classes.mjs`) | Icons of one shape share visual weight; eye-reviewed keeps use written exceptions |
| `closed@N` | `light` at least 0.55 at 16 and 20 px, 0.50 at 12, 24, 32, 48 and 64 px | An enclosed counter stays visible |
| `merged@N` | `join` below 0.40 at 16 and 20 px, below 0.505 at the other sizes | Separate parts stay separate |
| `duplicate` | no two primary drawings with the same 48 px picture | One picture, one name |

`light` looks at each counter of 1u² or more. It takes the lightest pixel that lies at least a quarter inside the counter and reports how much paper
that pixel shows, from 0 to 1. The worst counter decides. `join` is the ink level at which two separate parts first touch, by a side or a corner.

Both are measured on a 1x screen, with the canvas on a whole pixel. A 2x screen at 12 px behaves like 24 px here. 16 and 20 px carry a margin, because
a browser flattens curves in its own way and can move one pixel past 50%.

At the other sizes a `join` of exactly 0.50 passes, because a gap of half a pixel is common there and a browser may round it either way. When you change a
drawing, aim for less than 0.45.

A 16 px master is judged at 12 and 16 px. Its primary is then judged from 20 px up, because the React components switch at 16 px. The sprite and the
files in `svg/` do not switch: at 16 px or less, take the file from `svg/compact/` when there is one.

The grid has 40 cells to one unit, and a cell is ink when its centre is inside the shape. The area of a curve is right to within 0.2%, and of a 2u line at 45
degrees to within 0.5%, because every row of such a line rounds the same way. A fill thinner than one cell stops with `drawable`, because it could
fall between the centres.

The report from `--json` also holds the share of solid pixels at 16 and 24 px, the share of points off the half-unit grid, and the corner radii.
These have no limit, because we have no proof that a limit would make icons better.

## What ink mass is, and what it is not

`inventory.json` has these fields for every icon:

| Field | Meaning |
| --- | --- |
| `opticalCenter` | centre of all ink, in units from the canvas centre. Each piece of ink counts by its area |
| `boxCenter` | centre of the smallest box around the ink. Version 0.1.0 published this value as `opticalCenter` |
| `inkCoverage` | share of the canvas that is ink, 0 to 1 |
| `readableFrom` | smallest of 12, 16, 20, 24, 32, 48 and 64 px from which the icon passes `closed` and `merged` at that size and at every larger one, with its 16 px master where it has one |

They describe the primary drawing; only `readableFrom` also reads the 16 px master. `readableFrom` uses the limits above with their margin and does not know
the written exceptions, so it is careful: `24` does not mean that the icon is unreadable at 20 px.

Ink mass is a measurement of area. It is not a model of the eye. The eye also reacts to closed shapes, direction and contrast, and it does not weigh a thin
outline by its ink alone. Use `opticalCenter` as a starting point and look at the result:

- `sign-in-door` has its box in the middle of the canvas, while the centre of its ink is 3.4u to the right. Both are true, and neither says where the eye
  puts the middle.
- We have no measured rule for how much of the offset to apply, so this page gives none.
- To line up icons in a list, keep the canvas. The drawings are already placed on it.

## Add an exception

An exception says that a departure is on purpose. Add a row to `scripts/optics-exceptions.json`:

```json
{"glyph":"play","rule":"centre","value":2.1,"reason":"Optical shift. A triangle has most of its ink at the left, so its box sits to the right."}
```

- `glyph` is the name, or `name@16` for the 16 px master. `rule` is the name from the table. `value` is the number that the gate printed; for
  `duplicate` it is the name of the other icon.
- The row counts only while the measured value stays within 0.05 of `value`. When the drawing changes more than that, the gate asks again.
- One row excuses one finding. A second hole of the same size, or a second stroke width, needs its own row and its own reason.
- `value` is a number, or a name for `duplicate`. A row without one excuses nothing.
- A row that excuses nothing is a finding too (`stale-exception`). Remove it.
- Give a reason that a reader can check. Fix the drawing when you can. Do not raise a limit to avoid a row.

## Draw a 16 px master

Add one when the gate reports `closed` or `merged` at 12 or 16 px and the primary cannot change without harm. Put it in `catalog/<name>/icon-16.svg` with this root:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
```

1. **Drop a part before you shrink a gap.** At 12 px the canvas is 12 pixels wide, and a line takes one. `layers-3` shows two layers, `sparkles` has one star and a
   plus, `gauge` has a solid hub.
2. **Keep 2u of paper** between lines and inside counters. Give a ring a radius of 3u. At 2.5u it stays open at 12 px in some places and closes in
   others, depending on where the pixels fall.
3. **Put straight lines on odd coordinates.** A 2u line on x = 5 covers 4u to 6u, which is one whole pixel at 12 px. On x = 6 it is two half-grey pixels.
   At 16 px no coordinate gives a sharp line, so 12 px decides.
4. **Match the family.** Circles stay at radius 9.5, and a page keeps the width of the other pages. Compare it with its neighbours at 16 px, not only with its primary.
5. **Keep the order of the elements** when you can. The animation stories pick parts by position, and the site plays them on the 16 px master too.
6. Run `node scripts/sync-assets.mjs`, `node scripts/build-inventory.mjs` and `node scripts/check-optics.mjs`. Then look at
   `node scripts/render-sheet.mjs --out sheet.png --sizes 12,16,20,24 --dpr 1 svg/<name>.svg svg/compact/<name>.svg`. The gate can prove that a counter is
   open. It cannot tell whether the drawing is good or still means the same thing.

## What is not checked

- Fractional positions, zoom levels and sizes between the seven. An icon at 14 px or at x = 10.5 can lose a detail that passes here.
- Safari and Firefox. The rasteriser was compared with Chromium only.
- A heavier `strokeWidth` from the host. It closes counters earlier; the limits hold for the native 2u stroke.
- Meaning. A clear drawing of the wrong thing passes.
