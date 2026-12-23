# Open Icon Library

Open-source monochrome SVG, subset sprite, and React interface icon library: 175 glyphs on a 24-unit grid, 208 tree-shakable React exports, 175 per-icon subpaths, a pure subset sprite builder and CLI, release digest history, and an optional on-demand motion runtime. Zero runtime dependencies, MIT licensed. Maintained by Haoyang (Phil) Li (`phil8-li`).

- **Live browser:** [phil8-li.github.io/open-icon-library](https://phil8-li.github.io/open-icon-library/)
- **Setup guide:** [setup.md](https://phil8-li.github.io/open-icon-library/setup.md) · **LLM index:** [llms.txt](https://phil8-li.github.io/open-icon-library/llms.txt) · **Compare & FAQ:** [compare/](https://phil8-li.github.io/open-icon-library/compare/)
- **Docs:** [API](docs/API.md) · [Compatibility](docs/COMPATIBILITY.md) · [Migration](docs/MIGRATION.md) · [Search](docs/SEARCH.md) · [Optics](docs/OPTICS.md) · [Motion](docs/MOTION.md) · [Accessibility & RTL](docs/ACCESSIBILITY.md) · [Performance](docs/PERFORMANCE.md) · [Troubleshooting](docs/TROUBLESHOOTING.md)

## Install

`@phil8-li/open-icon-library` is not on the public npm registry (`npm install @phil8-li/open-icon-library` returns HTTP 404). Install from the pinned GitHub commit tarball:

```sh
npm install https://codeload.github.com/phil8-li/open-icon-library/tar.gz/7a5bd004d5d39de3ba06283eeafe904f64bfc40d
```

## Quick start

### React (barrel or per-icon subpath)

```tsx
import { SearchIcon } from "@phil8-li/open-icon-library/react"
import ArrowRight from "@phil8-li/open-icon-library/icons/arrow-right"

<button aria-label="Search"><SearchIcon size={16} /></button>
<button aria-label="Next"><ArrowRight size={16} rtl={isRtl} /></button>
```

Components forward refs, default to `size = 24`, scale strokes proportionally when `absoluteStrokeWidth` is true, swap icons with a 16 px master in `svg/compact/` (marked by `compactSvg` in [icons.json](icons.json)) for positive numeric `size <= 16`, mirror the 27 directional glyphs when `rtl={true}`, hide decorative icons (`aria-hidden="true"`, `focusable="false"`), and set `role="img"` when `aria-label` or `aria-labelledby` is provided.

### Subset SVG sprite (HTML, Vue, Svelte, or React)

Ship only the symbols your pages reference with the `open-icons` command (`--no` prevents npm from fetching an unrelated package when this package is not installed):

```sh
npx --no open-icons sprite --scan src --names search,menu,x --out public/icons.svg
```

`--scan src` collects literal `#icon-<name>` references from HTML, Vue, Svelte, JSX, and templates (and warns on run-time expressions). List icons rendered through a wrapper component (such as `<Icon name="search" />` below) with `--names`, or omit `--names` when every reference is a literal `#icon-<name>`. Pass `--compact` to add `#icon-<name>-16` symbols and `--css-stroke` to vary stroke weight per `<use>` with `--icon-stroke`. You can also build a subset in code with `createSprite(icons, names, options)` from `@phil8-li/open-icon-library/sprite`.

For plain HTML, inline `public/icons.svg` (or the full `sprite.svg`, whose root is hidden with 0 px layout shift) once and reference symbols by id:

```html
<svg width="16" height="16" aria-hidden="true" focusable="false"><use href="#icon-search"></use></svg>
```

In React apps with many icons, a subset sprite paired with a small `<use>` component cuts gzipped wire bytes compared to per-icon JS modules (raw bytes are larger; see [docs/PERFORMANCE.md](docs/PERFORMANCE.md)). Pass the names used by `<Icon name="..." />` through `--names`:

```tsx
import { createElement as h } from "react"

export function Icon({ name, size = 24, ...props }) {
  const labeled = Boolean(props["aria-label"] || props["aria-labelledby"])
  return h(
    "svg",
    {
      width: size,
      height: size,
      "aria-hidden": labeled ? undefined : true,
      role: labeled ? "img" : undefined,
      focusable: "false",
      ...props,
    },
    h("use", { href: `#icon-${name}` }),
  )
}
```

Flip only the 27 directional icons (`inventory.json#rtlMirrored`) in RTL layouts:

```css
[dir="rtl"] .icon-mirror { transform: scaleX(-1); }
```

### Optional on-demand motion

```js
import { createMotionController } from "@phil8-li/open-icon-library/motion"

const motion = createMotionController({
  loadStory: (name) => import(`./my-stories/${name}.mjs`).then((m) => m.default),
  onError: ({ code, story, cause }) => console.error(code, story, cause),
})
const unbind = motion.bind(buttonEl, slotEl, "search")
// Static by default, respects prefers-reduced-motion, pauses offscreen & on hidden tabs.
unbind()
motion.dispose()
```

The icon can be swapped, resized, moved or removed during a story: the story moves a copy beside your `<svg>`, and your own nodes stay in place. `onError` gets every story that fails to load, is not a story, or throws. See [the motion runtime](docs/MOTION.md) for node ownership, the error table and a React example.

## What ships

The package (`v0.2.0`, `"sideEffects": false`, optional peer `react >= 18`) ships 23 allowlisted entries (570 files, 140.1 kB packed, 731.5 kB unpacked):

| Surface | Entry / path | Notes |
| --- | --- | --- |
| Standalone SVGs | `./svg/*` | 175 primary masters + 19 compact 16 px masters (`svg/compact/`); `currentColor`, round caps/joins |
| Subset sprite & CLI | `./sprite`, `open-icons sprite` | Pure `createSprite(icons, names, options)` + `--scan` / `--names` / `--compact` / `--css-stroke` / `--check` |
| Semantic search | `./search`, `./semantics.json`, `open-icons find` | Offline: finds an icon id from plain words. 175 records ([docs/SEARCH.md](docs/SEARCH.md)) |
| Combined sprite | `./sprite.svg` | All 175 primary `#icon-<name>` symbols, hidden root (0 px layout shift) |
| React components | `./react`, `./icons/*` | 208 named exports (175 components + 33 aliases); `SearchIcon` is 1,063 B / 693 B gzip (esbuild 0.28.1) |
| Stroke & motion | `./stroke`, `./motion` | Framework-free `resolveIconStroke()`; standalone reduced-motion-safe motion runtime |
| Data manifests | `./icons.json`, `./inventory.json`, `./history.json`, `./coverage.json`, `./excluded.json` | Catalog, geometry/RTL inventory, per-release SHA-256 digests, concept map, exclusions |

All 175 canonical names exist in `svg/`, `sprite.svg`, `./react`, and `./icons/*` (at `<= 16 px`, React swaps icons with a compact master; sprites need `--compact`). Repository-only surfaces (excluded from the archive): 175 spring-physics stories (`site/engine/`, 9,280 lines), 137 original direction specimens (`site/directions/`, 4 families, no brand affiliation), and 6 MIT agent skills (`skills/`).

## Local development and verification

Requires Node.js 22, 24, or 26 (Node 24 recommended):

```sh
git clone https://github.com/phil8-li/open-icon-library.git
cd open-icon-library && npm ci
npm run dev                 # http://localhost:4190/
npm run test:regression     # full test suite + sync/inventory/history/AEO checks
node check.mjs --only static && node tools/aeo-audit.mjs
```

See [CONTRIBUTING.md](CONTRIBUTING.md), [AGENTS.md](AGENTS.md), [CHANGELOG.md](CHANGELOG.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/TESTING.md](docs/TESTING.md), [docs/ROADMAP.md](docs/ROADMAP.md), and [docs/HANDOFF.md](docs/HANDOFF.md).

## License

- Original glyphs, code, skills, and site: [MIT License](LICENSE).
- 29 Lucide-derived glyphs (including 7 from Feather): [LICENSE-lucide.txt](LICENSE-lucide.txt) (ISC / MIT).
- Self-hosted fonts under `site/fonts/`: SIL Open Font License 1.1.
