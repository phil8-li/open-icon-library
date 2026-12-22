# Contributing to Open Icon Library

Thank you for helping improve `@phil8-li/open-icon-library`. This repository holds 175 monochrome interface glyphs (`svg/`), 2 compact 16 px masters (`svg/compact/`), generated catalog/sprite/React assets, an animation engine (`site/engine/`), four original inspired design-direction studies (`site/directions/`), and six agent skills (`skills/`).

Design rules live in [DESIGN.md](DESIGN.md). Read it before any UI edit, and add new rules there.

## Prerequisites

- **Node.js 24** (`node -v`)
- Run `npm ci` (or `npm install`) to install dev dependencies (`esbuild` and `react`) required by the full test suite.

## Local Development

Start the zero-dependency local server from the repository root:

```sh
npm run dev
```

This serves the site with `Cache-Control: no-store` at `http://localhost:4190/`:

- `/` — unified landing page and live 175-icon browser
- `/site/animated.html` — animated icon laboratory
- `/site/directions.html` — 4-family design-direction matrix

Legacy alias paths (`/animated.html`, `/directions.html`, `/sticker-sheet.html`) redirect to their canonical routes.

## Adding or Editing a Glyph

1. Read `skills/open-icon-design/SKILL.md` for the 24-unit grid, 2-unit stroke, round caps/joins, `currentColor` paint, and squircle corner rules.
2. Add or edit the source SVG in `svg/<name>.svg`. Do not embed `<script>`, comments, `<defs>`, or hard-coded colors. If adding a brand-new glyph, add its metadata row (`name`, `set`, `aliases`, `source`) to `icons.json` first.
3. Optional: add a simplified 16 px master under `svg/compact/<name>.svg` when a glyph needs denser-size tuning (for example `thumbs-up` and `thumbs-down`).
4. Regenerate derived assets (`icons.json`, `coverage.json`, `sprite.svg`, `drawings.mjs`):

   ```sh
   node scripts/sync-assets.mjs
   ```

   When replacing a Lucide-sourced glyph with an original drawing, re-attribute it explicitly:

   ```sh
   node scripts/sync-assets.mjs --authored <name>
   ```

5. Check geometry and compare alongside peer glyphs at 16 px:

   ```sh
   node scripts/audit-icons.mjs
   ```

6. Verify `sync-assets` reports no drift:

   ```sh
   node scripts/sync-assets.mjs --check
   ```

Note: `package.json#files` is a strict 16-entry allowlist. Do not add site assets, scripts, or skills to `package.json#files`.

## Animation Stories & Direction Studies

- **Animation stories (`site/engine/`):** Every glyph in `icons.json` must have a matching story in `ICON_STORIES` (enforced by `test/animation.test.mjs`). Follow `skills/open-icon-animation/SKILL.md` (flat `currentColor` ink, constant stroke weight, exact return to rest, `prefers-reduced-motion` support).
- **Direction specimens (`site/directions/<family>/`):** Keep each family's `index.json` array in sync with its `.svg` files so `site/directions.html` loads with zero 404 requests. Every direction specimen must be an original drawing applying geometric principles—never copied paths or third-party logos.

## Verification Before Opening a Pull Request

Run all three checks and confirm they exit `0`:

```sh
npm test
node scripts/sync-assets.mjs --check
node scripts/build-inventory.mjs --check
node check.mjs --only static
```

`npm test` runs 37 tests covering:

- Catalog, sprite, SVG files, and 208 React exports (`test/icons.test.mjs`)
- Coverage map completeness, `sync-assets --check`, Lucide-only `upstream` provenance, and React stroke scaling (`test/icons.test.mjs`)
- 3-entry consistency manifest (`inventory.json`), viewBox/clearance invariants, RTL set, and exclusion checks (`test/consistency.test.mjs`)
- 1:1 `ICON_STORIES` parity and spring physics primitives (`test/animation.test.mjs`)
- Framework-free `resolveIconStroke()` absolute-stroke and invalid-size guards (`test/stroke.test.mjs`)
- React runtime edge cases, compact masters, CSS strokes, accessibility defaults, RTL mirroring, and per-icon subpaths (`test/react-runtime.test.mjs`)
- Standalone `./motion` runtime, reduced-motion, offscreen/visibility pausing, `site/engine/player.mjs` lifecycle, and leak regression (`test/motion.test.mjs`)
- Single-icon and multi-icon ESM tree-shaking budgets (`test/tree-shaking.test.mjs`)

## Pull Requests & Licensing

- Keep pull requests focused on one logical change (a glyph redraw, a new icon + story, or a site fix).
- Do not include personal local filesystem paths or third-party brand logos.
- Original contributions are licensed under the [MIT License](LICENSE). Lucide and Feather drawings retain their ISC and MIT notices in [LICENSE-lucide.txt](LICENSE-lucide.txt).
