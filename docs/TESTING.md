# Verification

Run from the repository root with Node 22, 24, or 26 (Node 24 is the primary CI baseline). Headless Chromium is required only for `scripts/render-sheet.mjs`, `scripts/render-frames.mjs`, and browser harnesses.

## Standard commands

| Script | What it runs |
| --- | --- |
| `npm run test:smoke` | Fast core unit checks (`test/icons.test.mjs`, `test/stroke.test.mjs`, `test/sprite.test.mjs`) |
| `npm test` | Complete Node test suite across all `test/*.test.mjs` files |
| `npm run test:regression` | `npm test` plus `--check` for `sync-assets.mjs`, `build-inventory.mjs`, `build-history.mjs`, and `tools/aeo-gen.mjs` |
| `npm run test:integration` | Packed-archive README verification and `0.1.0` contract tests (`test/readme.test.mjs`, `test/compat.test.mjs`) |
| `npm run test:compatibility` | `0.1.0` contract, TypeScript resolution (`bundler`/`nodenext` when `tsc` is installed), and upgrade/downgrade rehearsal |
| `npm run test:performance` | Timing runs for search and optics gates (available after full 0.2.0 integration) |
| `npm run test:stress` | `scripts/stress-motion.mjs --cycles 100 --icons 200 --json` (20,000 ops/engine) |
| `npm run test:soak` | `scripts/stress-motion.mjs --cycles 2000 --icons 200 --json` (400,000 ops/engine) |

**Note on `test:stress` and `test:soak`:** Both run accelerated synchronous/tight-loop lifecycle cycles to catch listener, timer, and observer leaks quickly. They are **not** a real-time wall-clock soak test.

## Full static and metadata verification

```sh
npm ci
npm run test:regression
node check.mjs --only static
node tools/aeo-audit.mjs
npm pack --dry-run
```

## Acceptance coverage

- **Geometry and stroke:** 8, 12, 16, 20, and 24 unit grids, invalid sizes and viewBox widths, compact 16 px variants, and CSS custom property strokes.
- **Subset sprites and CLI:** deterministic catalog ordering, `compact` (`#icon-<name>-16`), `cssStroke` (`var(--icon-stroke, N)` and non-24 `calc(...)`), zero layout shift on hidden root, source scanning with runtime-name warnings, atomic `--out`, and `--check`.
- **Release history and reproducibility:** `HISTORY_CLOSED`, `HISTORY_STALE`, `HISTORY_REMOVED`, Lucide provenance guard against closed releases without git, and identical bytes across clean rebuilds on Node 22, 24, and 26.
- **Distribution and compatibility:** packed `.tgz` install in an empty directory, README code block execution, 100% `0.1.0` contract parity, and upgrade/downgrade rehearsal. Record skips (for example `tsc` when not installed) separately from passing checks.
