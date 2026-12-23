# Open Icon Library handoff

The /stroke entry computes a stroke for the actual view box without React. The React renderer shares that computation. Non-numeric CSS sizes keep their original stroke.

## Start here

Read [requirements](REQUIREMENTS.md) and [architecture](ARCHITECTURE.md). Exercise `resolveIconStroke(size, strokeWidth, absolute, viewBoxWidth)` before changing the implementation.

An icon appears in a compact toolbar, a large menu and a static export. Its apparent stroke and alignment stay consistent.

## Updating a glyph

Edit `svg/` for geometry and `icons.json` for aliases and RTL eligibility. Run `node scripts/sync-assets.mjs` to regenerate the sprite, drawings, React barrel, declarations and individual modules. Never edit generated modules by hand. A direct import such as `import Search from "@phil8-li/open-icon-library/icons/search"` reads only the selected glyph and shared renderer, without evaluating the barrel.

Run `node scripts/sync-assets.mjs --check` and `npm test`. The tests cover 8, 12, 16, 20 and 24 unit grids, compact masters (15/16 vs 17/24), consumer `viewBox` overrides with `rtl` and `absoluteStrokeWidth`, `size={null}`/empty normalization, whitespace-only accessibility props, non-decimal string rejection (`0x10`/`0b10`/`0o10`), aliases, RTL, standalone `./motion` at 1,000 mounts, and the minified/gzipped bundle sizes (`SearchIcon` `<= 695 B` gzip on both `./react` and `./icons/search`). The renderer tests inspect React element trees in Node; verify actual server markup in the installed consumer as well.

## Hardening summary (`feat/hardening-20261223`)

- **Fixed `README.md` motion snippet:** updated `const unbind = motion.bind(...)` followed by `unbind()` (matching `motion.mjs` and `motion.d.mts`, where `bind()` returns `() => void`) and added a test executing the README snippet directly.
- **Hardened `create-icon.mjs` and `stroke.mjs`:** consumer `viewBox` overrides (supporting standard SVG whitespace and comma separators `/[\s,]+/`) now drive effective `minX`/`width` for `rtl={true}` mirroring and `absoluteStrokeWidth={true}` scaling; `size={null}`, `size=""`, and whitespace-only sizes normalize to `24`; whitespace-only `aria-label`, `aria-labelledby`, `role`, and `title` fall back cleanly to decorative defaults while boolean and string `focusable` (`true`, `false`, `"true"`, `"false"`) remain intact; `stroke.mjs` rejects hex/binary/octal literals (`0x10`, `0b10`, `0o10`); static glyph children and master `viewBox` metrics are pre-baked at module init while keeping `SearchIcon` at `1,063 B` min / `693 B` gzip (`./react`) and `1,071 B` min / `695 B` gzip (`./icons/search`).
- **Optimized `motion.mjs` for 1,000 simultaneous mounts:** replaced per-binding `AbortController` allocation with direct `removeEventListener` teardown and tracked `busyBindings` so `visibilitychange`, `pauseAll()`, `resumeAll()`, and `stopAll()` run in `O(active)` time with zero leaked listeners, timers, observers, or rAFs.
- **Aligned site preview & retry recovery:** `site/catalog-meta.mjs` scales strokes to each glyph's viewBox width (`resolvePreviewStroke`) and caches parsed base SVG templates (`parseIconSvg`); `site/landing/app.js` clears cached `enginePromise` on rejection and guards callers so transient dynamic import failures recover cleanly on retry.
- **Synced AEO metadata:** updated `tools/entity.json` (`headShortSha: "8e54741"`, `counts.scripts: 6`, test/bundle counts) and regenerated all 8 AEO files via `node tools/aeo-gen.mjs`.

### Verification record

- **Environment:** Linux x86_64 (Debian, 64-core AMD EPYC 7B13, 117 GiB RAM), Node.js `v24.23.0`, npm `11.21.3`, Google Chrome `159.0.8154.112` (headless CDP).
- **Commands verified:**
  - `node scripts/sync-assets.mjs --check`
  - `node scripts/build-inventory.mjs --check`
  - `npm test` (47 tests across 8 files, 0 failures)
  - `node check.mjs --only static` (10/10 PASS, core byte budget `149.6 KiB / 160.0 KiB`)
  - `node tools/aeo-gen.mjs --check` and `node tools/aeo-audit.mjs` (50/50 PASS)
  - `node scripts/stress-motion.mjs --cycles 100 --icons 200 --json` (20,000 ops/engine, 0 leaks)
  - `npm pack --dry-run` (544 files, `110.1 kB` packed / `601.6 kB` unpacked) + isolated clean-directory tarball consumer verification (both without React and with React `19.2.4`).
  - Real headless Chrome 159 CDP verification: 1,575/1,575 serialized React-element vs Chrome DOM checks across all 175 icons (0 mismatches), 700/700 site preview vs React-element stroke parity checks (0 mismatches), live `/` transient HTTP 500 -> HTTP 200 `loadEngine()` retry recovery, and 1,000-item virtual list scroll + theme switch (`frameDuration` p95 `33.3 ms -> 16.7 ms` across 5 rounds / 450 frames; 1,000-mount `motion.mjs` median bind+mount `152.1 ms -> 12.0 ms`, median dispose `22.0 ms -> 1.3 ms`).
- **Unverified optional tools (not installed in `devDependencies`):** `react-dom/server` (`renderToStaticMarkup` / client hydration — real React SSR) and TypeScript `tsc --noEmit` were not run inside this checkout because neither package is listed in `package.json#devDependencies`; SVG output parity was verified via deterministic serialized React elements parsed in real Chromium DOM, and declaration export parity was verified via `scripts/build-inventory.mjs --check` and `test/consistency.test.mjs`.

See [the roadmap](ROADMAP.md) and [verification steps](TESTING.md). Record the commit, operating system, exact command and any unverified case when handing work to the next maintainer. Pass only public, reproducible examples between projects.

## Related library

[Open Design System](https://github.com/phil8-li/open-design-system) — Use semantic size roles while preserving each source view box.
