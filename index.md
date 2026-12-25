# Open Icon Library

> Open Icon Library by Haoyang (Phil) Li: 175 open-source monochrome SVG glyphs, subset sprites, 208 React exports, and 175 animated stories. MIT licensed.

Open-source (MIT) monochrome interface icon library (@phil8-li/open-icon-library) by Haoyang (Phil) Li (phil8-li), containing 175 master SVG glyphs, 19 compact 16 px masters, a 175-symbol SVG sprite and pure subset sprite builder (./sprite and open-icons CLI), 208 tree-shakable React 18+ exports (175 unique forwardRef components and 33 legacy aliases), 175 direct per-icon subpath modules (./icons/*), a platform-neutral consistency inventory (./inventory.json), a per-release drawing digest record (./history.json), an offline search that finds an icon from plain words (./search, ./semantics.json and open-icons find), and an optional zero-dependency on-demand motion runtime (./motion), plus repository-only assets including 175 spring-physics animated stories, 137 inspired design-direction specimens across 4 families, and 6 MIT-licensed agent skills. Distributed via a pinned GitHub commit tarball rather than the public npm registry.

- **Canonical website:** https://phil8-li.github.io/open-icon-library/
- **Source repository (MIT):** https://github.com/phil8-li/open-icon-library
- **Package name:** `@phil8-li/open-icon-library` (v0.3.0, not published on the public npm registry)
- **Compare tools & FAQ:** [https://phil8-li.github.io/open-icon-library/compare/](https://phil8-li.github.io/open-icon-library/compare/) ([Markdown](https://phil8-li.github.io/open-icon-library/compare/index.md))
- **Coding-agent setup guide:** [https://phil8-li.github.io/open-icon-library/setup.md](https://phil8-li.github.io/open-icon-library/setup.md)
- **LLM index:** [https://phil8-li.github.io/open-icon-library/llms.txt](https://phil8-li.github.io/open-icon-library/llms.txt)
- **Animated icon laboratory:** [https://phil8-li.github.io/open-icon-library/site/animated.html](https://phil8-li.github.io/open-icon-library/site/animated.html)
- **Design directions matrix:** [https://phil8-li.github.io/open-icon-library/site/directions.html](https://phil8-li.github.io/open-icon-library/site/directions.html)
- **Last updated:** 2026-12-24

## Verified library facts

- **Master SVGs:** 175 standalone monochrome (`currentColor`) glyphs in `svg/`, plus 19 compact 16 px masters in `svg/compact/` (194 SVG files total; listed via `compactSvg` in `icons.json`).
- **Geometry:** 170 of 175 glyphs on a `0 0 24 24` viewBox; 166 of 169 stroked glyphs at 2.0u effective stroke width; 100% round caps and joins; 0 hard-coded colors.
- **Sets and provenance:** 112 core, 28 product, 26 lucide, 9 foundation (146 authored, 29 Lucide-derived, including 7 Feather-derived).
- **SVG sprite & subset CLI:** 175 `<symbol id="icon-...">` entries in `sprite.svg` (hidden root, 0 px layout shift), plus pure `./sprite` (`createSprite`) and `open-icons sprite` to emit only used symbols with optional `--compact` and `--css-stroke`.
- **React entry point:** 208 named exports (175 unique `forwardRef` components and 33 legacy alias re-exports) plus `react.d.mts` and 175 direct per-icon subpath modules (`./icons/*`). All 175 names match across `svg/`, `sprite.svg`, and React.
- **Tree-shaken bundle size:** Single `SearchIcon` minified ESM import is 1,063 B versus 43,718 B for `export *` (2.43%, measured with esbuild 0.28.1, `react` external).
- **Package archive:** 574 files (154.7 kB packed, 764.8 kB unpacked), 0 runtime dependencies, optional peer `react >= 18`.
- **Tests:** 200 tests across 17 files (`npm test`).

## Motion stories, directions, and agent skills (repository-only)

The following assets live in the GitHub repository and are excluded from the strict 26-entry `package.json#files` allowlist:

- **Animated icon laboratory (`site/engine/`):** 9,280-line dependency-free engine with 175 spring-physics stories (1:1 parity with `icons.json`), 116 Rung 1, 38 Rung 2, and 21 Rung 3 across 8 motion classes (280 to 1060 ms, median 720 ms; 38 hold on hover and reverse at 1.4x on leave, 137 play once). Supports `prefers-reduced-motion: reduce`.
- **Design-direction studies (`site/directions/`):** 137 original SVG specimens across 67 comparison rows and 4 families: Instagram-inspired (47, 2.0u (3.0u active for line-only)), ChatGPT-inspired (32, 1.6u light), Edits-inspired (31, 2.5u heavy), Threads-inspired (27, 2.0u (2.5u heavy nav option)). Each family is an independent inspired exercise with no affiliation with or endorsement by Instagram, Threads, Edits, Meta, OpenAI, or Apple.
- **Agent skills (`skills/`):** 6 MIT-licensed skills (33 files) covering glyph design, animation, and the four direction voices.

## Install with React, SVG, or locally

`@phil8-li/open-icon-library` is not published on the public npm registry. Install it from the pinned GitHub commit tarball:

```sh
npm install https://codeload.github.com/phil8-li/open-icon-library/tar.gz/5c5d40e5c5b47e22133363849acd099394b70f99
```

Pinned commit: `5c5d40e` (`5c5d40e5c5b47e22133363849acd099394b70f99`). This commit is version 0.2.0. Entries marked "New in 0.3.0" come with the next pin.

### React

```tsx
import { SearchIcon } from "@phil8-li/open-icon-library/react"

<button aria-label="Search"><SearchIcon size={16} /></button>
```

### Plain HTML sprite

```html
<svg width="16" height="16" aria-hidden="true">
  <use href="#icon-search"></use>
</svg>
```

### Clone and run locally

```sh
git clone https://github.com/phil8-li/open-icon-library.git
cd open-icon-library && npm ci
npm run dev
```

Local routes on `http://localhost:4190/`: `/` (landing page and 175-icon browser), `/site/animated.html` (Animated Lab), `/site/directions.html` (Direction Matrix), and `/compare/` (comparison and FAQ).

## Complete 175-icon catalog

### Core (112)

`aperture`, `archive`, `arrow-left`, `arrow-right`, `arrow-up`, `arrow-up-right`, `at-sign`, `bar-chart-3`, `bell`, `blocks`, `bookmark`, `bot`, `briefcase`, `bug`, `building-2`, `calendar`, `check`, `chevron-down`, `chevron-left`, `chevron-right`, `chevrons-up-down`, `circle-alert`, `circle-check`, `circle-stop`, `circle-x`, `clapperboard`, `clipboard-check`, `clock`, `columns-2`, `contact-round`, `copy`, `corner-up-left`, `ellipsis`, `external-link`, `eye`, `file`, `file-code-2`, `file-pen`, `file-text`, `file-x-2`, `flag`, `folder`, `folder-plus`, `git-branch`, `git-fork`, `git-pull-request`, `globe`, `hammer`, `hand`, `heart`, `history`, `home`, `image`, `invite-person`, `layers-3`, `layout-template`, `lightbulb`, `link-2`, `list-checks`, `list-collapse`, `loader-circle`, `lock`, `mail`, `map`, `map-pin`, `menu`, `message-circle`, `microphone`, `minus`, `moon`, `music-2`, `overview-grid`, `panel-left`, `panel-right`, `panel-top-open`, `paper-plane`, `pen-tool`, `pencil`, `phone`, `pin`, `pin-off`, `play`, `play-circle`, `plus`, `power`, `presentation`, `qr-code`, `refresh-cw`, `rotate-ccw`, `rows-3`, `save`, `search`, `settings`, `share`, `shield-alert`, `sign-in-door`, `sliders`, `sliders-horizontal`, `smartphone`, `smile`, `smile-plus`, `sparkles`, `square`, `square-pen`, `star`, `table-2`, `trash-2`, `triangle-alert`, `upload-cloud`, `users`, `wand-2`, `x`

### Product (28)

`assistant-monogram-cc`, `assistant-monogram-g`, `assistant-monogram-m`, `chat-collapse`, `chat-expand`, `disclosure-caret`, `download-chevron`, `download-shield`, `folder-open`, `mac-app-download`, `panel-left-open`, `panel-right-open`, `pin-filled`, `project-command`, `shared-space`, `source-app-artifact`, `source-app-doc`, `source-dashboard`, `source-diff`, `source-experiment`, `source-link`, `source-visualization`, `source-wiki`, `star-filled`, `system-appearance`, `task-inline-check`, `task-selection-check`, `workspace-folder`

### Lucide (26)

`book-open`, `brain-circuit`, `circle-dot`, `circle-help`, `code-2`, `compass`, `corner-down-left`, `flask-conical`, `gauge`, `grip`, `info`, `layers`, `minus-circle`, `move`, `palette`, `paper-plane-filled`, `paperclip`, `route`, `shield-check`, `square-plus`, `sun`, `target`, `thumbs-down`, `thumbs-up`, `unplug`, `wifi-off`

### Foundation (9)

`content-quote`, `corner-radius`, `easing-curve`, `icon-keyline`, `spacing-gap`, `theme-contrast`, `type-scale`, `ui-text-scale`, `viewport-resize`

All 175 glyphs are exported in `svg/`, `sprite.svg`, `./react`, and `./icons/*` (100% 3-way parity).

## Package exports

| Subpath | Target | Purpose |
| --- | --- | --- |
| `./react` | `./react.mjs (+ ./react.d.mts)` | 208 tree-shakable React 18+ exports (175 components, 33 legacy aliases) and TypeScript types. |
| `./icons/*` | `./icons/*.mjs (+ ./icons/*.d.mts)` | 175 per-icon direct subpath modules for zero-barrel single-icon loading with default and named TypeScript types. |
| `./sprite` | `./sprite.mjs (+ ./sprite.d.mts)` | Pure createSprite(icons, names, options) builder for subset sprites with optional 16 px masters and CSS variable stroke. |
| `./sprite.svg` | `./sprite.svg` | Combined 175-symbol inline SVG sprite (#icon-<name>) with zero-layout-shift hidden root. |
| `./svg/*` | `./svg/*` | 175 standalone master SVGs plus 19 compact 16 px masters under svg/compact/. |
| `./search` | `./search.mjs (+ ./search.d.mts)` | Offline search: createIconSearch(semantics) returns the best icon ids for plain words. No model, no network. |
| `./search-packs` | `./search-packs.mjs (+ ./search-packs.d.mts)` | Search in other languages: createPackSearch(semantics, { search, packs }) adds a status, reasons, open alternatives and concepts without an icon. New in 0.3.0. |
| `./packs/zh-CN` | `./packs/zh-CN.mjs (+ ./packs/zh-CN.d.mts)` | Simplified Chinese words for ./search-packs, with traditional characters folded. New in 0.3.0. |
| `./semantics.json` | `./semantics.json (+ ./semantics.d.mts)` | Meaning of all 175 icons: actions, objects, states, suggested label, mirror rule, better alternatives, and identical drawings. |
| `./icons.json` | `./icons.json` | JSON catalog of all 175 icons with set, aliases, rtl flag, source, inline SVG, and optional upstream or compactSvg. |
| `./inventory.json` | `./inventory.json` | Platform-neutral 3-entry consistency manifest (SVG, sprite, React, viewBox, stroke/paint, center metrics, RTL, provenance, alias map). |
| `./history.json` | `./history.json` | Per-release drawing SHA-256 digest and deprecation record. |
| `./coverage.json` | `./coverage.json` | 172 concept mappings (162 assets, 2 Lucide replacements, 8 service exclusions). |
| `./excluded.json` | `./excluded.json` | 10 concepts whose first drawing is left out: 8 third-party service marks without an icon, and 2 old drawings that grip and paper-plane-filled replaced. |
| `./stroke` | `./stroke.mjs (+ ./stroke.d.mts)` | Framework-free resolveIconStroke() helper shared by the React renderer and host styles; non-numeric CSS sizes keep their original stroke. |
| `./motion` | `./motion.mjs (+ ./motion.d.mts)` | Optional zero-dependency on-demand motion runtime: static by default, respects prefers-reduced-motion, pauses offscreen/hidden, and reports failed stories to onError. |
| `./package.json` | `./package.json` | Package manifest. |

## License and attributions

- Original glyphs, animation engine, skills, and site: [MIT License](https://github.com/phil8-li/open-icon-library/blob/main/LICENSE) (Copyright 2026 Haoyang Li).
- 29 icons on `main` are derived from Lucide (ISC License), including 7 derived from Feather Icons (MIT License). See [LICENSE-lucide.txt](https://github.com/phil8-li/open-icon-library/blob/main/LICENSE-lucide.txt).
- Self-hosted Instrument Sans and Inter fonts are licensed under the SIL Open Font License 1.1.

## Links

- [Homepage](https://phil8-li.github.io/open-icon-library/)
- [Compare icon libraries and FAQ](https://phil8-li.github.io/open-icon-library/compare/) ([Markdown](https://phil8-li.github.io/open-icon-library/compare/index.md))
- [Coding-agent setup guide (setup.md)](https://phil8-li.github.io/open-icon-library/setup.md)
- [LLM index (llms.txt)](https://phil8-li.github.io/open-icon-library/llms.txt)
- [GitHub repository](https://github.com/phil8-li/open-icon-library)
- [Contributing guide](https://github.com/phil8-li/open-icon-library/blob/main/CONTRIBUTING.md)
- [Issue tracker](https://github.com/phil8-li/open-icon-library/issues)
- [Open Design System](https://github.com/phil8-li/open-design-system)
- [Open Illustration](https://github.com/phil8-li/open-illustration)
- [Open Note Editor](https://github.com/phil8-li/open-note-editor)
