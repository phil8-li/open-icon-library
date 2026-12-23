# Contributing to Open Icon Library

Thank you for helping improve `@phil8-li/open-icon-library`. This repository holds 175 monochrome interface glyphs (`svg/`), 19 compact 16 px masters (`svg/compact/`), generated catalog/sprite/React assets, release digest history (`history.json`), an animation engine (`site/engine/`), four original inspired design-direction studies (`site/directions/`), and six agent skills (`skills/`).

Design rules live in [DESIGN.md](DESIGN.md) and invariants live in [AGENTS.md](AGENTS.md). Read both before editing.

## Prerequisites

- **Node.js 22, 24, or 26** (`node -v`; Node 24 recommended)
- Run `npm ci` to install dev dependencies (`esbuild` and `react`) required by the full test suite.

## Local Development

Start the zero-dependency local server from the repository root:

```sh
npm run dev
```

This serves the site with `Cache-Control: no-store` at `http://localhost:4190/`:

- `/` — unified landing page and live 175-icon browser
- `/site/animated.html` — animated icon laboratory
- `/site/directions.html` — 4-family design-direction matrix
- `/compare/` — comparison matrix and FAQ

Legacy alias paths (`/animated.html`, `/directions.html`, `/sticker-sheet.html`) redirect to their canonical routes.

## Adding or Editing a Glyph

1. Read `skills/open-icon-design/SKILL.md` for the 24-unit grid, 2-unit stroke, round caps/joins, `currentColor` paint, and squircle corner rules.
2. Add or edit the source SVG in `svg/<name>.svg`. Do not embed `<script>`, comments, `<defs>`, or hard-coded colors. If adding a brand-new glyph, add its metadata row (`name`, `set`, `aliases`, `source`) to `icons.json` first.
3. Optional: add a simplified 16 px master under `svg/compact/<name>.svg` when the optics check reports a closed counter or merged parts at 12 or 16 px. [docs/OPTICS.md](docs/OPTICS.md) says how.
4. Regenerate derived assets (`icons.json`, `coverage.json`, `sprite.svg`, `react.mjs`, `react.d.mts`, `icons/*`), inventory, and release history:

   ```sh
   node scripts/sync-assets.mjs
   node scripts/build-inventory.mjs
   node scripts/build-history.mjs
   ```

   When replacing a Lucide-sourced glyph with an original drawing, re-attribute it explicitly:

   ```sh
   node scripts/sync-assets.mjs --authored <name>
   ```

   When adjusting a Lucide-sourced drawing while keeping Lucide attribution, record `upstream.changes`:

   ```sh
   node scripts/sync-assets.mjs --modified <name>
   ```

   If `build-history.mjs` reports `HISTORY_CLOSED`, bump `"version"` in `package.json` before committing drawing changes.

5. Check geometry and compare alongside peer glyphs at 16 px:

   ```sh
   node scripts/check-optics.mjs
   node scripts/audit-icons.mjs
   ```

Note: `package.json#files` is a strict 23-entry allowlist. Do not add site assets, scripts, docs, or skills to `package.json#files`.

## Animation Stories & Direction Studies

- **Animation stories (`site/engine/`):** Every glyph in `icons.json` must have a matching story in `ICON_STORIES` (enforced by `test/animation.test.mjs`). Follow `skills/open-icon-animation/SKILL.md`.
- **Direction specimens (`site/directions/<family>/`):** Keep each family's `index.json` array in sync with its `.svg` files so `site/directions.html` loads with zero 404 requests. Every specimen must be an original drawing.

## Verification Before Opening a Pull Request

Run all checks and confirm they exit `0`:

```sh
npm run test:regression
node check.mjs --only static
node tools/aeo-audit.mjs
```

`npm run test:regression` runs `npm test` plus `--check` for `sync-assets.mjs`, `build-inventory.mjs`, `build-history.mjs`, and `tools/aeo-gen.mjs`. The test suite covers:

- Catalog, sprite, SVG files, and 208 React exports (`test/icons.test.mjs`)
- 3-entry consistency manifest (`inventory.json`), viewBox/clearance invariants, RTL set, and exclusions (`test/consistency.test.mjs`)
- Subset sprite builder (`./sprite`) and `open-icons sprite` CLI (`test/sprite.test.mjs`)
- Release history digest tracking and Lucide provenance guard (`test/history.test.mjs`)
- Packed-archive README import and snippet verification (`test/readme.test.mjs`)
- 0.1.0 contract compatibility, TypeScript resolution, and upgrade/downgrade rehearsal (`test/compat.test.mjs`)
- 1:1 `ICON_STORIES` parity and spring physics primitives (`test/animation.test.mjs`)
- Framework-free `resolveIconStroke()` guards (`test/stroke.test.mjs`)
- React runtime edge cases, compact masters, CSS strokes, accessibility, RTL, and per-icon subpaths (`test/react-runtime.test.mjs`)
- Standalone `./motion` runtime and leak checks (`test/motion.test.mjs`)
- Hardening checks across all 175 icons (`test/hardening.test.mjs`)
- Single-icon and multi-icon ESM tree-shaking budgets (`test/tree-shaking.test.mjs`)

## Pull Requests & Licensing

- Keep pull requests focused on one logical change.
- Do not include personal local filesystem paths or third-party brand logos.
- Original contributions are licensed under the [MIT License](LICENSE). Lucide and Feather drawings retain their ISC and MIT notices in [LICENSE-lucide.txt](LICENSE-lucide.txt).
