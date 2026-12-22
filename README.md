# Open Icon Library

Open-source monochrome SVG, combined sprite, and React interface icon library: 175 glyphs on a 24-unit grid, 208 tree-shakable React exports (100% 3-way parity), 175 per-icon subpath modules, optional on-demand motion runtime, 175 animated stories, and 6 agent skills. Zero runtime dependencies, MIT licensed. Maintained by Haoyang (Phil) Li (`phil8-li`), extracted from Command Space.

- **Website & live icon browser:** [phil8-li.github.io/open-icon-library](https://phil8-li.github.io/open-icon-library/)
- **Coding-agent setup guide:** [setup.md](https://phil8-li.github.io/open-icon-library/setup.md)
- **LLM index:** [llms.txt](https://phil8-li.github.io/open-icon-library/llms.txt)
- **Compare icon libraries & FAQ:** [compare/](https://phil8-li.github.io/open-icon-library/compare/)
- **Source assets:** [SVG files](svg/) · [sprite.svg](sprite.svg) · [icons.json](icons.json)

## What it includes

The package (`@phil8-li/open-icon-library`, v0.1.0, `"sideEffects": false`) ships 544 files (`109.6 kB` packed, `599.5 kB` unpacked) through a strict 16-entry `package.json#files` allowlist with zero runtime dependencies and an optional peer dependency on `react >= 18`:

| Surface | Count | In tarball | Notes |
| --- | --- | --- | --- |
| Master SVGs (`svg/`) | 175 | Yes | `currentColor`, 0 hard-coded colors, 100% round caps and joins |
| Compact 16 px masters (`svg/compact/`) | 2 | Yes | `thumbs-up` and `thumbs-down` (auto-swap in React at `0 < size <= 16`) |
| Combined SVG sprite (`sprite.svg`) | 175 symbols | Yes | `#icon-<name>` IDs; primary masters only |
| React barrel (`./react`) | 208 exports | Yes | 175 unique `forwardRef` components + 33 legacy aliases (`react.d.mts` included) |
| Per-icon subpaths (`./icons/*`) | 175 modules | Yes | Direct single-icon ESM + TypeScript declarations (`icons/<name>.mjs` + `.d.mts`) |
| Stroke helper (`./stroke`) | 1 export | Yes | `resolveIconStroke()` shared by React and host styles (`stroke.d.mts` included) |
| On-demand motion (`./motion`) | Standalone runtime | Yes | Default-static, live `prefers-reduced-motion`, offscreen/hidden pausing (`motion.d.mts` included) |
| Consistency inventory (`./inventory.json`) | 175 entries | Yes | Platform-neutral 3-entry parity, viewBox/stroke/optical center, RTL, provenance, and alias map |
| JSON catalog (`icons.json`) | 175 entries | Yes | Name, set, aliases, `rtl`, source, inline SVG, optional `upstream` / `compactSvg` |
| Animation stories (`site/engine/`) | 175 stories | No (repo only) | 8,785-line dependency-free spring-physics stories (1:1 parity with `icons.json`) |
| Direction studies (`site/directions/`) | 137 specimens | No (repo only) | 4 inspired families across 67 comparison rows (no brand affiliation) |
| Agent skills (`skills/`) | 6 skills (33 files) | No (repo only) | MIT-licensed `SKILL.md` guides, references, and helper scripts |

The 175 glyphs span 4 sets (`core`: 112, `product`: 28, `lucide`: 26, `foundation`: 9) with 146 authored and 29 Lucide-derived icons (all 29 carrying `upstream` metadata, 7 Feather-derived). Of the 175 glyphs, 170 use a `0 0 24 24` viewBox, 27 carry directional `rtl: true` metadata, and 0 have sub-1u tight gaps or viewBox clipping.

Measured with `esbuild` 0.28.1 (minified ESM, `react` external), importing `SearchIcon` alone outputs **1,071 B** (`680 B` gzip) via `./react` or **1,079 B** (`684 B` gzip) via `./icons/search`, versus **42,860 B** (`13,586 B` gzip) for `export *` across all 208 exports (2.50% of the full bundle). All 175 glyphs now have 100% 3-way parity across `svg/`, `sprite.svg`, and React (see [docs/ALIASES.md](docs/ALIASES.md) and [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md)).

## Who it is for

- **Frontend and React engineers** who want a compact, monochrome, tree-shakable icon set via React 18+ exports, standalone SVGs, or an inline SVG sprite without runtime dependencies.
- **Product and icon designers** who want to inspect glyphs at 16–32 px on light and dark grounds, test `1.5` vs `2.0` stroke weights, or compare four independent stroke-and-corner direction studies.
- **Contributors and AI coding agents** authoring, auditing, or animating new glyphs using deterministic sync scripts and MIT-licensed Markdown skills.

## Install and quick start

`@phil8-li/open-icon-library` is not published on the public npm registry (`npm install @phil8-li/open-icon-library` returns HTTP 404). Install it from the pinned GitHub tarball:

```sh
npm install https://codeload.github.com/phil8-li/open-icon-library/tar.gz/81779ac93a0605e38f51489b5f2ec0d268cf8c4f
```

> **Pin note:** Commit `81779ac` (2026-12-09) is the pinned tarball release (175 glyphs, 200 React exports; 109 authored and 66 Lucide-derived). If you want the 90 refined glyphs added on `main` (`7725695`, 2026-12-21; 146 authored and 29 Lucide-derived), use the `7725695` tarball URL documented in [setup.md](https://phil8-li.github.io/open-icon-library/setup.md).

### React (barrel or direct per-icon subpath)

```tsx
import { SearchIcon } from "@phil8-li/open-icon-library/react"
// Or import a single glyph directly without evaluating the barrel:
import ArrowRight from "@phil8-li/open-icon-library/icons/arrow-right"

<button aria-label="Search"><SearchIcon size={16} /></button>
<button aria-label="Next"><ArrowRight size={16} rtl={isRtl} /></button>
```

React components forward refs, default to `size = 24`, scale child `strokeWidth` proportionally (preserving CSS custom properties without `NaN`), swap `thumbs-up` and `thumbs-down` to their compact 16 px masters only for positive numeric `size <= 16`, mirror only the 27 directional glyphs when `rtl={true}`, set `aria-hidden="true"` and `focusable="false"` automatically on decorative icons, and apply `role="img"` when a non-empty `aria-label` or `aria-labelledby` is supplied.

### Optional on-demand motion

```js
import { createMotionController } from "@phil8-li/open-icon-library/motion"

const motion = createMotionController({
  loadStory: (name) => import(`./my-stories/${name}.mjs`).then((m) => m.default),
})
const binding = motion.bind(buttonEl, slotEl, "search")
// Static by default, respects prefers-reduced-motion, pauses offscreen & on hidden tabs.
// Clean up on unmount:
binding.dispose()
motion.dispose()
```

### Plain HTML sprite

With plain HTML, inline `sprite.svg` once and reference a symbol by name:

```html
<svg width="16" height="16" aria-hidden="true"><use href="#icon-search"></use></svg>
```

Action glyphs use a 24-unit grid, typically shown at 16 px. The file viewBox, paint, and related states are recorded in the assets. Keep decorative icons hidden from assistive technology and give icon-only actions an accessible name. [Open Design System](https://github.com/phil8-li/open-design-system) owns the Command Space brand mark plus interface icon sizing, layout, and motion. Artwork lives in [Open Illustration](https://github.com/phil8-li/open-illustration).

## Interactive site and local development

Browse the hosted pages or run them locally with Node.js 24:

- [Landing page and 175-icon browser](https://phil8-li.github.io/open-icon-library/)
- [Animated icon laboratory](https://phil8-li.github.io/open-icon-library/site/animated.html) (all 175 stories, 3 rungs, 8 motion classes, timeline scrubber)
- [Design directions matrix](https://phil8-li.github.io/open-icon-library/site/directions.html) (137 specimens across 4 inspired families)
- [Comparison and FAQ](https://phil8-li.github.io/open-icon-library/compare/)

```sh
git clone https://github.com/phil8-li/open-icon-library.git
cd open-icon-library && npm ci
npm run dev
```

`npm run dev` starts the zero-dependency local server (`site/server.mjs`) at `http://localhost:4190/` (serving `/`, `/site/animated.html`, `/site/directions.html`, and `/compare/`).

## Design skills

The [icon design skill](skills/open-icon-design/SKILL.md) is the starting point for drawing or refining a glyph. It covers the glyph brief, the 24-unit grid and keylines, the 2-unit stroke, squircle corners, terminals, 16 px pixel fitting, and the render, critique, fix, and re-verify review loop. It references the [library audit](skills/open-icon-design/references/library-audit.md). Regenerate the live audit with `node scripts/audit-icons.mjs --md audit.md --json audit.json`, and render review sheets (requires headless Chrome) with `node scripts/render-sheet.mjs --out sheet.png --grid svg/<name>.svg`.

Four design-direction skills define distinct, original voices, each learned from a reference family's geometric principles and never copied from its paths or logos (with no affiliation with or endorsement by Instagram, Threads, Edits, Meta, OpenAI, or Apple):

- [Instagram-inspired](skills/icon-direction-instagram/SKILL.md): **primary**, default voice (`2.0u`, 47 specimens)
- [ChatGPT-inspired](skills/icon-direction-chatgpt/SKILL.md): light assistant voice (`1.6u`, 32 specimens)
- [Edits-inspired](skills/icon-direction-edits/SKILL.md): heavy creator-tool voice (`2.5u`, 31 specimens)
- [Threads-inspired](skills/icon-direction-threads/SKILL.md): conversation voice (`2.0u`, 27 specimens)

The [direction router](skills/open-icon-design/references/direction-router.md) explains which direction to use and how to keep the families apart.

## Animation skill and engine

The [icon animation skill](skills/open-icon-animation/SKILL.md) defines the visual clarity invariants (16–32 px legibility, flat `currentColor` ink, constant stroke weight, geometric `<mask>` occlusion), 3-rung storytelling framework (116 Rung 1, 38 Rung 2, 21 Rung 3; 280–1,060 ms, median 720 ms), and spring-physics rules for all 175 animated glyphs under `site/engine/`. The engine is excluded from the npm tarball.

Render frame strips (requires headless Chrome) or analyze motion metrics with:

```sh
node scripts/render-frames.mjs --analyze-only --all
node scripts/render-frames.mjs --out-dir /tmp/strips <names>
```

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Add or edit a reviewed SVG under `svg/`, run `node scripts/sync-assets.mjs` (pass `--authored <name>` when replacing a Lucide glyph with an original drawing) to regenerate `icons.json`, `coverage.json`, `sprite.svg`, and `drawings.mjs`, and verify with:

```sh
npm test
node scripts/sync-assets.mjs --check
node scripts/build-inventory.mjs --check
node check.mjs --only static
node tools/aeo-gen.mjs --check
node tools/aeo-audit.mjs
```

The [coverage map](coverage.json) accounts for 172 registered facade and product concepts plus authored marks used outside the registry (162 assets, 2 licensed replacements for Grip and filled paper plane, and 8 service exclusions). The [excluded inventory](excluded.json) records the 2 original versions with unresolved provenance and 8 third-party service identities.

## Maintainer handoff

The `@phil8-li/open-icon-library/stroke` entry (`stroke.mjs`, typed by `stroke.d.mts`) exports `resolveIconStroke(size, strokeWidth, absolute, viewBoxWidth)`, which computes a stroke for the actual view box without React. The React renderer shares that computation. Non-numeric CSS sizes keep their original stroke.

Read the [handoff](docs/HANDOFF.md), [requirements](docs/REQUIREMENTS.md), [architecture](docs/ARCHITECTURE.md), [roadmap](docs/ROADMAP.md) and [test guide](docs/TESTING.md).

## License and attributions

- [MIT License](LICENSE) for original glyphs, animation engine, skills, and site.
- Lucide (ISC) and Feather (MIT) drawings retain their upstream notices in [LICENSE-lucide.txt](LICENSE-lucide.txt).
- Self-hosted `Instrument Sans` and `Inter` fonts under `site/fonts/` are licensed under the SIL Open Font License 1.1.
