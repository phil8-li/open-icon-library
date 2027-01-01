# Icon Program: design an icon by code

Write an icon as a small JavaScript program of **named parts**, **declarative relations**, and **motion metadata**, then compile it into canonical 24 px SVG (and optional 16 px `icon-16.svg`). Hand-drawn SVG remains a full first-class path in `catalog/<id>/`; `program.mjs` is an optional source file alongside `icon.svg` and never enters the published npm archive.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run icon:brief -- <id> --class <class> --peers a,b,c` | Write a glyph brief, 3-idea checklist, and starter `program.mjs` |
| `npm run icon:draw -- <program.mjs> [--out <dir\|file>] [--check]` | Compile deterministic `icon.svg` (and `icon-16.svg` if `compact` is defined) and run built-in + optics checks |
| `npm run icon:fit -- <program.mjs> [--class <class>] [--json]` | Check ink extent, ink share, and gaps against the icon's optical class and propose named-part edits |
| `npm run icon:story -- <program.mjs> [--out <file>]` | Scaffold starter `story.mjs` with `anchor`, `actors`, and `pivot` filled in (throws `ICON_STORY_INCOMPLETE` until authored) |

## End-to-end workflow

### 1. Write the brief and three ideas

Start with meaning, optical class, three peers it will sit beside, and three metaphor ideas before writing coordinates:

```sh
npm run icon:brief -- chat-draft --class round --peers message-circle,search,bell --out-dir /tmp/chat-draft
```

Fill in the three metaphor ideas in `brief.md` and pick the single silhouette + inner detail that survives at 16 px.

### 2. Write the icon program (`program.mjs`)

A program exports a plain object (or a zero-argument function returning one):

```js
export default {
  id: "microphone",
  class: "tall", // round | square | tall | wide | diagonal | letter | sparse
  parts: {
    // Declaration order sets SVG element order (preserved for animation stories).
    stem: {
      type: "line",
      length: 3,
      angleDeg: 90,
      touches: { target: "cradle", at: "bottom", selfAnchor: "top" },
    },
    cradle: {
      type: "arc",
      startDeg: 0,
      endDeg: 180,
      arms: 2,
      clearOf: { target: "capsule", side: "radial", gap: 2 },
    },
    capsule: {
      type: "rect",
      y: 2,
      width: 6,
      height: 13,
      rx: 3,
      centeredOn: { target: "canvas", axis: "x" },
    },
  },
  motion: {
    anchor: ["stem", "cradle"],
    actors: ["capsule"],
    pivot: "capsule.center",
    group: "signals",
  },
}
```

#### Primitives

- `circle`: `{ type: "circle", cx, cy, r, fill?, stroke? }`
- `rect`: `{ type: "rect", x, y, width, height, rx?, ry?, softCorners?: true | ratio }` (`softCorners: true` emits signature cubic fillets with handle ratio `0.667`)
- `line`: `{ type: "line", from, to }` or `{ x1, y1, x2, y2 }` or `{ length, angleDeg }`, with `as: "path"` (default) or `"line"`
- `polyline` / `polygon`: `{ type: "polyline", points, closed?, radius?, cornerRadii?, softCorners? }`
- `arc`: `{ type: "arc", cx, cy, r, startDeg, endDeg, arms?, opening?: { toward, spreadDeg }, tailTo?, closed? }`
- `barrel`: `{ type: "barrel", tip, length, width, angleDeg?, tipLength? }` (rotated pointed stroke such as a pencil)
- `path`: `{ type: "path", d, fill?, stroke?, fillRule? }`

#### Declarative relations

Place relations either inline on a part or in a top-level `relations: [...]` list. Dependencies are topologically sorted; cycles fail with `ICON_CYCLIC_RELATION`. Every position is resolved into flat coordinates — zero `transform=` wrappers and zero SVG `id` attributes are ever emitted.

- `centeredOn` / `centredOn`: `"canvas" | "<part>" | [x, y] | { target, axis: "both" | "x" | "y" }`
- `alignedWith`: `{ target: "<part>" | "canvas", edge: "left"|"right"|"top"|"bottom"|"centerX"|"centerY", selfEdge?, offset? }`
- `touches`: `{ target: "<part>", at: "<anchor>", selfAnchor?: "<anchor>" }`
- `clearOf`: `{ target: "<part>", side: "top"|"bottom"|"left"|"right"|"radial", gap }` — ink-edge-to-ink-edge clearance; gaps below `1.5u` fail with `ICON_TIGHT_GAP` naming both parts and the exact delta to fix
- `offsetFrom`: `{ target: "<part>", anchor?, selfAnchor?, dx?, dy? }`
- `cutOutOf`: `{ target: "<part>", gap: 1.5 }` — mask-free geometric path cutout (breaks the target stroke with clear white around the cutter, emitting plain `<path>` geometry with zero `<mask>` or `<clipPath>`)

### 3. Compile the draft (`icon:draw`)

```sh
npm run icon:draw -- /tmp/chat-draft/program.mjs --out /tmp/chat-draft/icon.svg
```

Built-in rules run automatically using the single source of truth in `scripts/check-optics.mjs`, `scripts/raster.mjs`, and `scripts/audit-icons.mjs`:

- `viewBox="0 0 24 24"`, `stroke-width="2"`, round caps/joins, `currentColor` / `none` only
- Normative corner radius table (`1, 1.5, 2, 2.5, 3, 4` or full pill)
- Half-unit (`0.5u`) anchor grid check (`grid: "relaxed"` opts out for rotated diagonals)
- Live area `2..22` (ink edge >= 1u)
- Minimum gaps >= 1.5u (strictly refuses a 0.5u sliver with `ICON_TIGHT_GAP` naming both parts)
- Minimum counter openings and pinhole checks across 12–64 px

### 4. Inspect in a neighbour row

Render the draft next to its peers at 16, 20, and 24 px on light and dark surfaces:

```sh
node scripts/render-sheet.mjs --out /tmp/chat-draft/row.png --sizes 16,20,24 --dpr 1 svg/message-circle.svg /tmp/chat-draft/icon.svg svg/search.svg
```

### 5. Fit to the family (`icon:fit`)

```sh
npm run icon:fit -- /tmp/chat-draft/program.mjs
```

`icon:fit` compares the compiled draft's ink extent and ink share against its optical shape class (`round`, `square`, `tall`, `wide`, `diagonal`, `letter`, `sparse`). When a draft is too big, too heavy, too small, or has a tight gap, `icon:fit` refuses it with concrete edits to **named program parts** (for example `bubble: reduce r from 10.5 to 9.5 (-1u)` or `innerBar: remove or shorten inner part`), and never scales the finished drawing.

### 6. Add a 16 px compact rule (only if needed)

If `check-optics.mjs` or the 16 px sheet shows a closed counter or merged parts, add a `compact` block to the same `program.mjs` to omit secondary parts or open gaps:

```js
compact: {
  omit: ["innerDetail"],
  override: {
    slot: { clearOf: { target: "lid", side: "bottom", gap: 3 } },
  },
}
```

Running `icon:draw --out catalog/<id>` emits both `icon.svg` (`width="24" height="24"`) and `icon-16.svg` (`width="16" height="16"`).

### 7. Scaffold and author the animation story (`icon:story`)

```sh
npm run icon:story -- /tmp/chat-draft/program.mjs --out catalog/<id>/story.mjs
```

The scaffold fills in `anchor`, `actors`, selectors, and the computed `pivot` from `program.mjs`, leaving `verb`, `means`, `says`, `whyRung`, and key poses explicitly marked `TODO` and throwing `ICON_STORY_INCOMPLETE` until authored. Follow [the animation skill](../skills/open-icon-animation/SKILL.md) to replace the guard with real `(ms, value)` key poses — never ship a default wiggle.

### 8. Place in `catalog/<id>/` and run the library checks

Put `icon.json`, `icon.svg`, optional `icon-16.svg`, `story.mjs`, and optional `program.mjs` inside `catalog/<id>/`, then regenerate and verify:

```sh
node scripts/sync-assets.mjs
node scripts/build-inventory.mjs
node scripts/build-history.mjs
node tools/aeo-gen.mjs
node scripts/check-optics.mjs
npm run test:regression
```

## Reference examples

`scripts/icon-program/examples/` holds six verified reference programs spanning six shape classes (`message-circle`, `square`, `bookmark`, `archive`, `pencil`, `ellipsis`, plus `microphone` showing radial `clearOf`) that compile to pixel-equivalent masters without altering any released files in `catalog/`.
