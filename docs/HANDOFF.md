# Open Icon Library handoff

The `/stroke` entry computes a stroke for the actual view box without React. The React renderer shares that computation. Non-numeric CSS sizes keep their original stroke.

## Start here

Read [AGENTS.md](../AGENTS.md), [requirements](REQUIREMENTS.md), [architecture](ARCHITECTURE.md), and [API reference](API.md). Exercise `resolveIconStroke(size, strokeWidth, absolute, viewBoxWidth)` and `createSprite(icons, names, options)` before changing implementations.

An icon appears in a compact toolbar, a large menu, and a static export. In React, pass `absoluteStrokeWidth` when you need a constant rendered stroke width across numeric sizes; in subset sprites, pass `--css-stroke` and set `--icon-stroke`. Inlining `sprite.svg` adds 0 px of layout shift.

## Updating a glyph

Edit `svg/` (and optionally `svg/compact/`) for geometry, and `icons.json` for aliases and RTL eligibility. Run the generators in order:

```sh
node scripts/sync-assets.mjs           # --authored <names> to re-attribute or --modified <names> for Lucide adjustments
node scripts/build-inventory.mjs
node scripts/build-history.mjs
node tools/aeo-gen.mjs
```

Never edit generated modules (`sprite.svg`, `react.mjs`, `react.d.mts`, `icons/*`, `inventory.json`, or generated AEO files) by hand. `history.json` is a source record: never rebuild it from scratch. When closing a release, run `node scripts/build-history.mjs --release YYYY-MM-DD`. When updating the pinned install commit SHA in `tools/entity.json`, `README.md`, and AEO files, run `node tools/set-install-pin.mjs <40-char-sha>`.

## Verification

Run `npm run test:regression`, `node check.mjs --only static`, and `node tools/aeo-audit.mjs` on Node 22, 24, and 26. See [docs/TESTING.md](TESTING.md) for the full command map (`test:smoke`, `test:regression`, `test:integration`, `test:performance`, `test:stress`, `test:soak`, `test:compatibility`).

- `test/readme.test.mjs` packs the archive, installs it in a clean temporary directory, links React, imports every specifier in `README.md`, runs the motion block, and verifies the pinned install SHA.
- `test/compat.test.mjs` checks every `0.1.0` contract item (`test/fixtures/contract-0.1.0.json`), compiles a TypeScript consumer under `bundler` and `nodenext` when `tsc` is available (recording a skip otherwise), and rehearses upgrade/downgrade (`0.2.0` -> `0.1.0` -> `0.2.0`).
- `test/sprite.test.mjs` checks `createSprite()` against `sprite.svg`, 500 fixed-seed random subsets, `compact` and `cssStroke` on 24-unit and non-24 grids, error codes, and the `open-icons sprite` CLI.
- `test/history.test.mjs` checks `HISTORY_CLOSED`, `HISTORY_STALE`, `HISTORY_REMOVED`, `--release`, the history-backed Lucide provenance guard (in 1-commit clones and without `.git`), and byte-identical clean rebuilds.

Record the commit, operating system, exact command, and any unverified case (such as Safari, Firefox, real mobile devices, screen readers, or native Xcode builds) when handing work to the next maintainer. Pass only public, reproducible examples between projects.

## Related library

[Open Design System](https://github.com/phil8-li/open-design-system) — Use semantic size roles while preserving each source view box.
