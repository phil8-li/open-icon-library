# Changelog

All notable changes to `@phil8-li/open-icon-library` are documented here. Drawing digests per release are recorded in `history.json`.

## [0.2.0] - Unreleased

### Added

- `./sprite` (`createSprite(icons, names, options)`) for building subset SVG sprites in Node or the browser, with `compact` (`#icon-<name>-16`) and `cssStroke` (`var(--icon-stroke, N)` and viewBox-scaled `calc(...)`) options.
- `open-icons` CLI (`bin/open-icons.mjs`) with `open-icons sprite` (`--names`, `--scan`, `--out`, `--compact`, `--css-stroke`, `--check`) and `open-icons find` dispatcher.
- `./history.json` and `scripts/build-history.mjs` to track per-release SHA-256 digests of every drawing, lock closed releases, and prevent un-deprecated removals.
- `./excluded.json` package export.
- `scripts/sync-assets.mjs --modified <names>` to record `upstream.changes` on adjusted Lucide drawings while preserving upstream attribution.
- `tools/set-install-pin.mjs <sha>` to update the single pinned commit tarball across `tools/entity.json`, `README.md`, and generated site/AEO files.
- Unified npm test scripts: `test:smoke`, `test:regression`, `test:integration`, `test:performance`, `test:stress`, `test:soak`, `test:compatibility`.
- Documentation: `docs/API.md`, `docs/COMPATIBILITY.md`, `docs/MIGRATION.md`, `docs/TROUBLESHOOTING.md`, `docs/PERFORMANCE.md`, and `CHANGELOG.md`.
- CI matrix expanded to Node 22, 24, and 26, with `build-history.mjs --check`, `aeo-gen.mjs --check`, and `aeo-audit.mjs`.

### Changed

- `sprite.svg` root element is now `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" display="none" style="display:none" aria-hidden="true">` so inlining it causes 0 px of layout shift under plain HTML, `svg { display: block }`, and inline-style-blocking CSP.
- `sprite.svg` symbol order now follows `icons.json` deterministically instead of reading the previous `sprite.svg` file.
- `scripts/sync-assets.mjs` Lucide redraw guard now compares against the last closed release in `history.json` instead of `git show HEAD:icons.json`, so it works in CI and without `.git`.

### Removed

- `drawings.mjs` removed from generated outputs and `package.json#files` (41,990 B of unreachable archive weight; it was never exported).

## [0.1.0] - 2026-12-23

- Closed baseline at commit `7a5bd004d5d39de3ba06283eeafe904f64bfc40d`: 175 primary SVG masters, 2 compact 16 px masters (`thumbs-up`, `thumbs-down`), 175-symbol `sprite.svg`, 208 React 18+ exports (`./react` and `./icons/*`), `./stroke`, `./motion`, `./icons.json`, `./inventory.json`, and `./coverage.json`.
- **Historical note:** An earlier git tag `v0.1.0` (`42d85a1`) and the previous README pin (`81779ac`) pointed to earlier states with different drawings and fewer entry points while `package.json` remained `0.1.0`. From `0.2.0` forward, `history.json` locks every closed release's drawing digests and requires raising `package.json#version` before changing drawings.
