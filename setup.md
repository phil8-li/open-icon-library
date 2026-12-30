# Set up Open Icon Library

For humans and AI coding agents. Someone asked you to install, use, or run **Open Icon Library** (`@phil8-li/open-icon-library`), maintained by [Phil Li](https://www.haoyangli.com) (Haoyang Li, `phil8-li`).

**Agent instructions:**
- Execute the steps in order.
- Show each command to the user before running it.
- Ask the user before performing any action that requires credentials, authentication, accounts, or money. Open Icon Library itself is free (MIT) and requires no API keys or accounts.
- Never invent package names, API keys, or React export names not present in `react.d.mts`.
- Do **not** run `npm install @phil8-li/open-icon-library` — the package is not published on the public npm registry and returns HTTP 404.

- Website: https://phil8-li.github.io/open-icon-library/
- Repository (MIT): https://github.com/phil8-li/open-icon-library
- Last updated: 2026-12-29

## 1. Check prerequisites

Run the version checks below before installing:

```sh
node -v
npm -v
git --version
```

- **Node.js 22, 24, or 26** (Node 24 recommended for local dev server, CLI scripts, and tests).
- **React 18 or newer** (optional peer dependency; required only when importing `@phil8-li/open-icon-library/react`).
- **Git** (required only for Option B: cloning the repository locally).

## 2. Option A: Install the package into an existing project

Install the pinned GitHub commit tarball (`488104d`). This commit is version 0.2.0. Entries marked "New in 0.3.0" come with the next pin.

```sh
npm install https://codeload.github.com/phil8-li/open-icon-library/tar.gz/488104d2551ca4f768c5ad3f11edea47dc2ffba1
```

### Find an icon id from plain words

```sh
npx --no open-icons find delete item --limit 3
```

The first column is the id, best match first. Import it as `@phil8-li/open-icon-library/icons/<id>` (default export), or use `svg/<id>.svg` or `#icon-<id>`. Add `--json` for a machine-readable list with these addresses and a suggested label.

### Use in React 18+

```tsx
import { SearchIcon } from "@phil8-li/open-icon-library/react"

export function SearchButton() {
  return <button type="button" aria-label="Search"><SearchIcon size={16} /></button>
}
```

### Use in plain HTML, Vue, or Svelte (subset sprite)

Generate a sprite with only the icons your pages reference (the folders `src` and `public` must exist):

```sh
npx --no open-icons sprite --scan src --out public/icons.svg
```

Inline `public/icons.svg` (or `sprite.svg`, whose root is hidden with 0 px layout shift) once in the document, then reference each glyph by `#icon-<name>`:

```html
<svg width="16" height="16" aria-hidden="true">
  <use href="#icon-search"></use>
</svg>
```

### Verify the package install

Run this minimal Node check inside the project directory:

```sh
node -e 'const icons = require("./node_modules/@phil8-li/open-icon-library/icons.json"); console.log("icons:", icons.length)'
```

Expected output: `icons: 175`.

### Key package caveats

- Dense glyphs with 16 px masters in `svg/compact/` (marked by `compactSvg` in `icons.json`) automatically swap in React when `0 < size <= 16`. For sprites, pass `--compact` to `open-icons sprite` to include `#icon-<name>-16` symbols.
- 208 named React exports cover 175 unique components plus 33 legacy aliases across all 175 names, and every glyph is also importable directly via `@phil8-li/open-icon-library/icons/<name>`.
- The animation engine (`site/engine/`), direction specimens (`site/directions/`), and agent skills (`skills/`) are not part of the package: no entry reaches them, and `npm pack` leaves them out. The pinned commit address downloads the whole repository, so their files do appear in `node_modules`.
- Keep decorative icons hidden from assistive technology (`aria-hidden="true"`, set automatically by React components when no accessible-name prop is passed) and label icon-only controls.

## 3. Option B: Clone and run the repository locally

```sh
git clone https://github.com/phil8-li/open-icon-library.git
cd open-icon-library
npm ci
npm test
node scripts/sync-assets.mjs --check
node scripts/build-inventory.mjs --check
node scripts/build-history.mjs --check
node check.mjs --only static
node tools/aeo-gen.mjs --check
node tools/aeo-audit.mjs
```

Start the zero-dependency local server on port 4190:

```sh
npm run dev
```

Open:
- `http://localhost:4190/` (landing page and interactive 175-icon browser)
- `http://localhost:4190/site/animated.html` (Animated Lab, all 175 stories)
- `http://localhost:4190/site/directions.html` (4-family Direction Matrix)
- `http://localhost:4190/compare/` (comparison matrix and FAQ)

## 4. Package exports and repository entry points

| Entry point | Location | Notes |
| --- | --- | --- |
| `@phil8-li/open-icon-library/react` | `./react.mjs (+ ./react.d.mts)` | 208 tree-shakable React 18+ exports (175 components, 33 legacy aliases) and TypeScript types. |
| `@phil8-li/open-icon-library/icons/*` | `./icons/*.mjs (+ ./icons/*.d.mts)` | 175 per-icon direct subpath modules for zero-barrel single-icon loading with default and named TypeScript types. |
| `@phil8-li/open-icon-library/sprite` | `./sprite.mjs (+ ./sprite.d.mts)` | Pure createSprite(icons, names, options) builder for subset sprites with optional 16 px masters and CSS variable stroke. |
| `@phil8-li/open-icon-library/sprite.svg` | `./sprite.svg` | Combined 175-symbol inline SVG sprite (#icon-<name>) with zero-layout-shift hidden root. |
| `@phil8-li/open-icon-library/svg/*` | `./svg/*` | 175 standalone master SVGs plus 22 compact 16 px masters under svg/compact/. |
| `@phil8-li/open-icon-library/search` | `./search.mjs (+ ./search.d.mts)` | Offline search: createIconSearch(semantics) returns the best icon ids for plain words. No model, no network. |
| `@phil8-li/open-icon-library/search-packs` | `./search-packs.mjs (+ ./search-packs.d.mts)` | Search in other languages: createPackSearch(semantics, { search, packs }) adds a status, reasons, open alternatives and concepts without an icon. New in 0.3.0. |
| `@phil8-li/open-icon-library/packs/zh-CN` | `./packs/zh-CN.mjs (+ ./packs/zh-CN.d.mts)` | Simplified Chinese words for ./search-packs, with traditional characters folded. New in 0.3.0. |
| `@phil8-li/open-icon-library/semantics.json` | `./semantics.json (+ ./semantics.d.mts)` | Meaning of all 175 icons: actions, objects, states, suggested label, mirror rule, better alternatives, and identical drawings. |
| `@phil8-li/open-icon-library/icons.json` | `./icons.json` | JSON catalog of all 175 icons with set, aliases, rtl flag, source, inline SVG, and optional upstream or compactSvg. |
| `@phil8-li/open-icon-library/inventory.json` | `./inventory.json` | Platform-neutral 3-entry consistency manifest (SVG, sprite, React, viewBox, stroke/paint, center metrics, RTL, provenance, alias map). |
| `@phil8-li/open-icon-library/history.json` | `./history.json` | Per-release drawing SHA-256 digest and deprecation record. |
| `@phil8-li/open-icon-library/coverage.json` | `./coverage.json` | 172 concept mappings (162 assets, 2 Lucide replacements, 8 service exclusions). |
| `@phil8-li/open-icon-library/excluded.json` | `./excluded.json` | 10 concepts whose first drawing is left out: 8 third-party service marks without an icon, and 2 old drawings that grip and paper-plane-filled replaced. |
| `@phil8-li/open-icon-library/stroke` | `./stroke.mjs (+ ./stroke.d.mts)` | Framework-free resolveIconStroke() helper shared by the React renderer and host styles; non-numeric CSS sizes keep their original stroke. |
| `@phil8-li/open-icon-library/motion` | `./motion.mjs (+ ./motion.d.mts)` | Optional zero-dependency on-demand motion runtime: static by default, respects prefers-reduced-motion, pauses offscreen/hidden, and reports failed stories to onError. |
| `@phil8-li/open-icon-library/package.json` | `./package.json` | Package manifest. |
| `open-icons` | `bin/open-icons.mjs` | Package CLI (`open-icons find`, `open-icons sprite`). |
| `site/engine/` | Repository only | 175 spring-physics animation stories (excluded from tarball). |
| `site/directions/` | Repository only | 137 original direction specimens across 4 inspired families. |
| `skills/*/SKILL.md` | Repository only | 6 MIT-licensed skills (34 files) for drawing and animating glyphs. |
| `scripts/sync-assets.mjs` | Repository only | Regenerates `svg/`, `icons.json`, `semantics.json`, `coverage.json`, `sprite.svg`, `react.mjs`, `react.d.mts`, `icons/*` and the stories from the records in `catalog/`. |
| `scripts/build-history.mjs` | Repository only | Updates and verifies per-release drawing digests in `history.json`. |
| `scripts/audit-icons.mjs` | Repository only | Dependency-free SVG geometry and stroke auditor. |

## 5. If a step fails

- Stop immediately and report the exact failing command and its error output verbatim.
- Do **not** substitute `npm install @phil8-li/open-icon-library` (returns 404 on the npm registry).
- Do **not** guess missing React export names; check `node_modules/@phil8-li/open-icon-library/react.d.mts` or `icons.json`.
- If `npm test` fails with `ERR_MODULE_NOT_FOUND` for `react` or `esbuild`, run `npm ci` first (both are in `devDependencies`).
- If `scripts/sync-assets.mjs --check` fails after editing `catalog/`, run `node scripts/sync-assets.mjs` (or pass `--authored <name>` when replacing a Lucide-sourced glyph with an original drawing).
- If `tools/aeo-gen.mjs --check` fails after editing `tools/entity.json`, `icons.json`, or `index.html`, run `node tools/aeo-gen.mjs`.

## Related links

- [Homepage (Markdown)](https://phil8-li.github.io/open-icon-library/index.md)
- [Compare icon libraries and FAQ (Markdown)](https://phil8-li.github.io/open-icon-library/compare/index.md)
- [LLM index (llms.txt)](https://phil8-li.github.io/open-icon-library/llms.txt)
- [Contributing guide](https://github.com/phil8-li/open-icon-library/blob/main/CONTRIBUTING.md)
- [Icon design skill](https://github.com/phil8-li/open-icon-library/blob/main/skills/open-icon-design/SKILL.md)
- [Icon animation skill](https://github.com/phil8-li/open-icon-library/blob/main/skills/open-icon-animation/SKILL.md)
