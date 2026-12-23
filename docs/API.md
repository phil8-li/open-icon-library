# API Reference

All package entries are ESM with zero runtime dependencies. React `>= 18` is an optional peer dependency required only for `./react` and `./icons/*`.

An icon id `<id>` maps deterministically to four addresses:

- Per-icon React module: `@phil8-li/open-icon-library/icons/<id>`
- Standalone SVG: `@phil8-li/open-icon-library/svg/<id>.svg` (16 px master: `svg/compact/<id>.svg`)
- Sprite symbol id: `#icon-<id>` (`#icon-<id>-16` with `compact: true` / `--compact`)
- React component name(s): listed in `inventory.json` and `icons.json`

## `./react`

Barrel exporting all 208 named React components (175 canonical components and 33 reference-equal legacy aliases) plus `IconProps` and `LucideIcon` types.

```tsx
import { SearchIcon, ArrowRight } from "@phil8-li/open-icon-library/react"

<button aria-label="Search"><SearchIcon size={16} /></button>
<button aria-label="Next"><ArrowRight size={20} strokeWidth={1.75} absoluteStrokeWidth rtl /></button>
```

Props: `size?: number | string` (default `24`), `absoluteStrokeWidth?: boolean` (default `false`), `rtl?: boolean` (default `false`), plus standard `SVGProps<SVGSVGElement>`.

## `./icons/*`

Direct single-icon module (`default` and named alias exports) without evaluating the barrel.

```tsx
import Search from "@phil8-li/open-icon-library/icons/search"

<Search size={16} aria-label="Search" />
```

## `./sprite`

Pure SVG sprite subset builder. Works in Node and browsers without file-system access.

```js
import icons from "@phil8-li/open-icon-library/icons.json" with { type: "json" }
import { createSprite } from "@phil8-li/open-icon-library/sprite"

const svg = createSprite(icons, ["search", "x", "menu"], {
  compact: true,
  cssStroke: true,
})
```

- `icons`: `readonly SpriteIcon[]` (`{ name, svg, compactSvg? }`)
- `names`: `Iterable<string>` — deduplicated; output symbols follow `icons` order.
- `options.compact?: boolean` — adds `<symbol id="icon-<name>-16">` when `compactSvg` exists.
- `options.cssStroke?: boolean` — rewrites the symbol's own `stroke-width="N"` to `var(--icon-stroke, N)` on a 24-unit viewBox or `calc(var(--icon-stroke, M) * f)` (`f = w / 24`, `M = N / f`) on non-24 grids.
- Errors: throws `SPRITE_EMPTY` when `names` is empty; throws `SPRITE_UNKNOWN_ICON` (with `error.names` and up to 3 near-name suggestions) when any name is absent from `icons`.

## `open-icons` CLI (`bin/open-icons.mjs`)

```sh
npx --no open-icons sprite --scan src --out public/icons.svg --compact --css-stroke
npx --no open-icons sprite --names search,x,menu --out public/icons.svg --check
```

- `--names a,b`: explicit icon names (repeatable, comma-separated).
- `--scan <path>...`: scans `.html`, `.htm`, `.vue`, `.svelte`, `.astro`, `.js`, `.mjs`, `.jsx`, `.ts`, `.tsx`, `.php`, `.erb`, `.twig` for `#icon-<name>` and `#icon-<name>-16`. Skips `node_modules`, dot folders, symlinks, and files over 2 MB. Warns with `file:line` when a name is built at run time (`#icon-${`, `"#icon-" +`).
- `--out <file>`: atomic write (temp file in same directory + rename). Default writes to stdout.
- `--check`: compares generated sprite with `--out` and exits `1` if missing or stale.
- Exit codes: `0` success, `1` error or stale `--check`, `2` invalid arguments.

## `./sprite.svg`

Prebuilt combined sprite containing all 175 primary `#icon-<name>` symbols with a zero-layout-shift hidden `<svg>` root.

```html
<!-- Inline once in document body -->
<svg width="16" height="16" aria-hidden="true" focusable="false">
  <use href="#icon-search"></use>
</svg>
```

## `./svg/*`

Standalone monochrome master SVG files (`svg/<id>.svg`) and 16 px compact masters (`svg/compact/<id>.svg`).

```js
import { readFileSync } from "node:fs"
const searchSvg = readFileSync(
  new URL("./node_modules/@phil8-li/open-icon-library/svg/search.svg", import.meta.url),
  "utf8",
)
```

## `./stroke`

Framework-free stroke calculator shared by the React renderer.

```js
import { resolveIconStroke, isPositive } from "@phil8-li/open-icon-library/stroke"

const w = resolveIconStroke(16, 2, true, 24) // 3
```

Non-numeric CSS lengths (`"1em"`, `"var(--icon-size)"`) and non-positive or non-decimal values (`0`, `-1`, `"0x10"`) return `strokeWidth` unchanged.

## `./motion`

Optional standalone on-demand animation controller. Static by default, honours `prefers-reduced-motion`, and pauses offscreen or on hidden tabs.

```js
import { createMotionController } from "@phil8-li/open-icon-library/motion"

const motion = createMotionController({
  loadStory: (name) => import(`./stories/${name}.mjs`).then((m) => m.default),
})
const unbind = motion.bind(buttonEl, slotEl, "search")
unbind()
motion.dispose()
```

## Data manifests

| Entry | Purpose | Example |
| --- | --- | --- |
| `./icons.json` | Array of 175 icon records (`name`, `set`, `aliases`, `source`, `svg`, optional `rtl`, `compactSvg`, `upstream`) | `import icons from "@phil8-li/open-icon-library/icons.json" with { type: "json" }` |
| `./inventory.json` | Platform-neutral manifest (`schemaVersion: 1`, `icons`, `aliases`, `rtlMirrored`, `summary`) | `import inv from "@phil8-li/open-icon-library/inventory.json" with { type: "json" }` |
| `./history.json` | Per-release SHA-256 drawing digests and deprecation records (`schemaVersion: 1`) | `import hist from "@phil8-li/open-icon-library/history.json" with { type: "json" }` |
| `./coverage.json` | Concept-to-asset coverage table | `import cov from "@phil8-li/open-icon-library/coverage.json" with { type: "json" }` |
| `./excluded.json` | Excluded concepts and reasons (unresolved provenance and third-party service marks) | `import excl from "@phil8-li/open-icon-library/excluded.json" with { type: "json" }` |
| `./package.json` | Package manifest | `import pkg from "@phil8-li/open-icon-library/package.json" with { type: "json" }` |

## Error codes

| Code | Source | Cause and recovery |
| --- | --- | --- |
| `SPRITE_EMPTY` | `createSprite` | No icon names passed. Pass at least one valid icon name. |
| `SPRITE_UNKNOWN_ICON` | `createSprite` | One or more names not in `icons` (`error.names` lists them). Fix spelling or check `icons.json`. |
| `HISTORY_CLOSED` | `scripts/build-history.mjs` | Drawings changed after a release closed. Raise `version` in `package.json`. |
| `HISTORY_STALE` | `scripts/build-history.mjs` | `history.json` does not match `svg/`. Run `node scripts/build-history.mjs`. |
| `HISTORY_REMOVED` | `scripts/build-history.mjs` | Drawing deleted without prior deprecation. Deprecate in an earlier closed release or restore the SVG. |
