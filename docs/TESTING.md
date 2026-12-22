# Verification

Run from the repository root with Node 24. See [setup instructions](../README.md) for additional prerequisites (headless Chrome is required only for `scripts/render-sheet.mjs` and `scripts/render-frames.mjs`).

```sh
npm ci
node scripts/sync-assets.mjs --check
node scripts/build-inventory.mjs --check
npm test
node check.mjs --only static
node tools/aeo-gen.mjs --check
node tools/aeo-audit.mjs
```

Long-running leak & lifecycle stress test (200 icons × 100 mount/unmount cycles = 20,000 ops per engine, run separately from fast CI):

```sh
node scripts/stress-motion.mjs --cycles 100 --icons 200 --json
```

## Acceptance scenario

An icon appears in a compact toolbar, a large menu and a static export. Its apparent stroke and alignment stay consistent.

Tests cover 8, 12, 16, 20 and 24 unit grids, invalid sizes and viewBox widths, compact 16 px variants, CSS custom property strokes, decorative vs labeled accessibility attributes, opt-in directional RTL mirroring (27 directional glyphs only), 100% 3-way parity between sprite, React and individual SVG output, per-icon subpath imports (`./icons/*`), standalone on-demand motion (`./motion`) with offscreen/reduced-motion safety, and bundle size comparisons (1, 20, 50, and 175 glyphs).

## Distribution check

Run `npm pack --dry-run`, inspect the file list, then install the packed `.tgz` archive in an empty directory outside this checkout without parent dependencies. Verify `@phil8-li/open-icon-library/stroke`, `./svg/*`, `./sprite.svg`, `./icons.json`, `./inventory.json`, `./motion`, `./icons/search`, `./react`, and error handling for invalid inputs and missing subpaths. Record skips (for example `tsc` or `react-dom/server` if not installed) separately from passing checks.
