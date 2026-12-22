# Roadmap

## P0 · Before integrating a change — Implemented & verified

- **Multi-grid stroke scaling & invalid sizes:** `stroke.mjs`, `create-icon.mjs` — tested in `test/stroke.test.mjs` and `test/react-runtime.test.mjs` across 8, 12, 16, 20 and 24 unit grids, invalid sizes (`0`, `-1`, `""`, `null`, booleans, `NaN`, `Infinity`), non-positive `viewBoxWidth`, CSS length/variable strokes, compact 16 px masters (`thumbs-up`, `thumbs-down`), and all 208 React exports / 33 legacy aliases.
- **3-way parity:** `scripts/sync-assets.mjs`, `scripts/build-inventory.mjs`, `inventory.json`, `icons/*.mjs` — 175/175 (100%) parity across `svg/`, `sprite.svg`, and React (`test/icons.test.mjs`, `test/consistency.test.mjs`).

## P1 · Before enabling by default — Implemented & verified

- **Multi-size & theme visual checks:** 6 authored SVGs refined (`pin-off`, `settings`, `assistant-monogram-m`, `disclosure-caret`, `shared-space`, `project-command`; 0 tight gaps, 0 viewBox clipping, 0 missing dimensions) with headless Chrome review sheets at 12, 16, 20, 24 and 32 CSS pixels (`1×`/`2×`/`3×` DPR) in light and dark themes (`docs/visual-checks/`, `scripts/render-sheet.mjs`).
- **RTL, accessibility & SSR determinism:** opt-in `rtl` prop mirroring only the 27 directional glyphs (`create-icon.mjs`, `icons.json`, `inventory.json`), automatic `aria-hidden="true"` / `focusable="false"` for decorative icons and `role="img"` for labeled icons (`docs/ACCESSIBILITY.md`), and deterministic Node rendering (`test/react-runtime.test.mjs`).
- **On-demand motion lifecycle:** standalone `@phil8-li/open-icon-library/motion` (`motion.mjs`, `motion.d.mts`) and hardened `site/engine/player.mjs` with static defaults, live `prefers-reduced-motion`, `IntersectionObserver` + `visibilitychange` offscreen pausing, and 0 leaks after 200 × 100 mount/unmount cycles (`test/motion.test.mjs`, `scripts/stress-motion.mjs`).

## P2 · Platform-neutral inventory & bundle budgets — Implemented & verified

- **Platform-neutral export inventory:** `inventory.json` exported via `./inventory.json` (`scripts/build-inventory.mjs`), plus `docs/ALIASES.md`.
- **Bundle comparisons & tree-shaking:** `"sideEffects": false`, per-icon subpath modules (`./icons/*`), and compact drawing definitions keep 1, 20, 50 and 175 icon bundles minimal with zero manifest or motion leakage (`test/tree-shaking.test.mjs`).
- **Provenance & exclusions:** 0 Lucide glyphs missing `upstream` metadata; all 10 entries in `excluded.json` remain strictly excluded (`test/consistency.test.mjs`).

## Remaining limitations

- `react-dom/server` HTML string serialization and `tsc --noEmit` full type-checking are not included in devDependencies (declaration syntax is checked via `esbuild` and SSR determinism is tested via React element trees in Node).
- `shared-space` intentionally retains its original `viewBox="174 162 910 910"` and 3-subpath geometry to stay compatible with its `site/engine/stories/containers.mjs` animation story.
