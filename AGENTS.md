# Working on Open Icon Library

Read [docs/HANDOFF.md](docs/HANDOFF.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before editing.

## Purpose

`@phil8-li/open-icon-library` is a zero-dependency monochrome SVG, subset sprite, and React 18+ interface icon library (175 canonical glyphs, 208 React exports, optional on-demand motion, MIT licensed). The host application owns accessible labels, interactive controls, product aliases, and theme styles.

## Module borders

- **Hand-edited sources:** `svg/*.svg`, `svg/compact/*.svg`, metadata fields of `icons.json` (`name`, `set`, `aliases`, `source`, `rtl`, `upstream`), `history.json`, `coverage.json`, `excluded.json`, `create-icon.mjs`, `stroke.mjs`, `motion.mjs`, `sprite.mjs`, `bin/*.mjs`, `scripts/*.mjs`, `tools/*.mjs`, `tools/entity.json`.
- **Generated files (never edit by hand):** `icons.json` (`svg` / `compactSvg` fields), `sprite.svg`, `icons/*.mjs`, `icons/*.d.mts`, `react.mjs`, `react.d.mts`, `inventory.json`, `index.html` (marked blocks and install pin), `index.md`, `setup.md`, `llms.txt`, `compare/*`, `robots.txt`, `sitemap.xml`.
- **Repository-only (excluded from npm tarball):** `site/`, `skills/`, `scripts/`, `tools/`, `docs/`, `test/`, `.github/`.

## Invariants (do not break)

- **I1 Purity:** No runtime entry (`./react`, `./icons/*`, `./stroke`, `./motion`, `./sprite`) reads the network, clock, file system, or global state. No telemetry.
- **I2 Bundle isolation:** `./react`, `./icons/*`, and `./motion` never import `./sprite` or `./search`. `SearchIcon` stays `<= 695 B` gzip on both `./react` and `./icons/search`.
- **I3 Motion DOM safety:** A motion run never removes, moves, or re-inserts a DOM node owned by the host. When a run ends, host nodes and attributes match what the host left.
- **I4 Backward compatibility:** Every `0.1.0` icon id, alias, sprite id, `svg/` path, subpath export, and JSON field stays valid, and `LegacyAlias === PrimaryComponent` (object identity).
- **I5 Geometry gate:** Every master SVG passes geometry checks or has an explicit exception.
- **I6 Source-only generation:** Generated files depend on source files only, never on `git` or prior generated outputs. `history.json` is a source record, never rebuilt from scratch.
- **I7 Single rule owner:** One symbol builder (`sprite.mjs#spriteSymbol`), one digest function (`scripts/build-history.mjs#drawingDigest`), and one rasteriser. Never duplicate a rule.

## Budgets

- Runtime dependencies: `0`. Optional peer: `react >= 18`.
- `SearchIcon` minified gzip (esbuild, React external): `<= 695 B` on `./react` and `./icons/search`.
- Unreachable bytes in packed npm tarball: `0 B`.
- Static site core byte budget (`check.mjs`): `<= 160.0 KiB`.

## Commands

```sh
npm ci
npm test                      # full unit and integration suite (Node 22, 24, 26)
npm run test:smoke            # fast core checks (icons, stroke, sprite)
npm run test:regression       # npm test + sync-assets, inventory, history, aeo-gen checks
npm run test:integration      # packed archive README and 0.1.0 contract checks
npm run test:compatibility    # 0.1.0 contract + upgrade/downgrade rehearsal
npm run test:stress           # accelerated motion lifecycle check (100 cycles x 200 icons)
npm run test:soak             # accelerated motion lifecycle check (2,000 cycles x 200 icons)
node check.mjs --only static  # static site & package allowlist gate
node tools/aeo-audit.mjs      # AEO, metadata, and hygiene audit
```

Regenerate derived outputs after editing sources:

```sh
node scripts/sync-assets.mjs           # pass --authored <names> or --modified <names> for Lucide edits
node scripts/build-inventory.mjs
node scripts/build-history.mjs
node tools/aeo-gen.mjs
```

Use synthetic fixtures. Preserve MIT, ISC (Lucide), and MIT (Feather) notices. Do not depend on sibling checkouts, private endpoints, or local paths. Update source, generated outputs, tests, and handoff docs together.
