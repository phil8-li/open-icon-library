# Roadmap

## Implemented in 0.1.0 and 0.2.0

- **Multi-grid stroke scaling & invalid sizes:** `stroke.mjs`, `create-icon.mjs` — tested across 8, 12, 16, 20, and 24 unit grids, invalid sizes, non-positive `viewBoxWidth`, CSS length/variable strokes, compact 16 px masters, and all 208 React exports / 33 legacy aliases.
- **Subset sprite delivery & CLI (`0.2.0`):** pure `createSprite()` (`./sprite`), `open-icons sprite` CLI (`--names`, `--scan`, `--out`, `--compact`, `--css-stroke`, `--check`), and hidden zero-layout-shift `sprite.svg` root.
- **Deterministic generation & release history (`0.2.0`):** `history.json` and `scripts/build-history.mjs` record per-release SHA-256 digests, lock closed releases, block un-deprecated removals, and back `sync-assets.mjs`'s Lucide provenance guard without requiring `git` or prior outputs.
- **Lean archive (`0.2.0`):** removed unreachable `drawings.mjs` (41,990 B saved); all shipped files are reachable through `package.json#exports` or `bin`.
- **RTL, accessibility & SSR determinism:** opt-in `rtl` prop mirroring only the 27 directional glyphs, automatic `aria-hidden="true"` / `focusable="false"` for decorative icons and `role="img"` for labeled icons, and deterministic Node rendering.
- **On-demand motion lifecycle:** standalone `@phil8-li/open-icon-library/motion` with static defaults, live `prefers-reduced-motion`, `IntersectionObserver` + `visibilitychange` offscreen pausing, and zero leaks under accelerated stress cycles.
- **Cross-Node CI & compatibility (`0.2.0`):** CI runs on Node 22, 24, and 26; `test/compat.test.mjs` guards the `0.1.0` contract and upgrade/downgrade path.

## Remaining limitations

- Real devices, Safari, Firefox, screen readers, webpack, Rollup, and Windows high-contrast themes outside Chromium emulation are not verified here.
- Native Apple (SwiftUI / SF Symbols) stroke-to-path export and Xcode Asset Catalog builds are not included or verified; see [COMPATIBILITY.md](COMPATIBILITY.md).
- `shared-space` retains its `viewBox="174 162 910 910"` and 3-subpath geometry to stay compatible with its `site/engine/stories/containers.mjs` animation story.
