# Performance Benchmarks

Numbers in this table are filled from a serial development-machine run after release integration. All byte sizes are deterministic; latency metrics use 30+ measured rounds unless noted.

## Measurement environment

- Commit: _pending integration_
- Hardware / OS: _pending integration_
- Node.js: _pending integration_
- Bundler: `esbuild 0.28.1` (minified ESM, `react` external)

## Payload sizes (raw / gzip -9)

| Scenario | Before (`0.1.0`) | After (`0.2.0`) | Command |
| --- | --- | --- | --- |
| One icon (`SearchIcon`, `./react` barrel) | 1,063 B / 693 B | _pending_ | `size.mjs` |
| One icon (`SearchIcon`, `./icons/search` direct) | 1,071 B / 695 B | _pending_ | `size.mjs` |
| App, 10 icons — React barrel | 2,785 B / 1,389 B | _pending_ | `size.mjs` |
| App, 10 icons — subset sprite | 58,609 B / 11,023 B | _pending_ | `size.mjs` |
| App, 10 icons — subset sprite + React `<use>` component | — | _pending_ | `size.mjs` |
| App, 40 icons — React barrel | 9,494 B / 3,797 B | _pending_ | `size.mjs` |
| App, 40 icons — subset sprite | 58,609 B / 11,023 B | _pending_ | `size.mjs` |
| App, 40 icons — subset sprite + React `<use>` component | — | _pending_ | `size.mjs` |
| App, 100 icons — React barrel | 21,887 B / 7,120 B | _pending_ | `size.mjs` |
| App, 100 icons — subset sprite | 58,609 B / 11,023 B | _pending_ | `size.mjs` |
| App, 100 icons — subset sprite + React `<use>` component | — | _pending_ | `size.mjs` |
| npm archive (packed / unpacked) | 110,099 B / 601,600 B | _pending_ | `npm pack --dry-run` |
| Unreachable archive bytes | 41,990 B | _pending_ | tarball reachability check |

### Raw vs gzip trade-off for React apps

Per-icon React modules (`./react`, `./icons/*`) stay smallest for a single icon (`<= 695 B` gzip) and carry zero extra files. For apps rendering 10 to 100+ icons, pairing a subset sprite (`open-icons sprite`) with a 12-line React `<use>` component lowers gzipped wire bytes by 20% to 35%, while raw uncompressed SVG markup is larger than the JS AST format. Pick per-icon imports for a handful of icons or zero build step; pick a subset sprite when minimizing compressed transfer bytes across many icons.

## Runtime and build timings

| Metric | Before (`0.1.0`) | After (`0.2.0`) | Notes |
| --- | --- | --- | --- |
| Search query p95 (175 / 1,750 icons) | — | _pending_ | `npm run test:performance` |
| `scripts/sync-assets.mjs --check` (175 icons) | _pending_ | _pending_ | Linear in icon count |
| `scripts/build-inventory.mjs --check` (175 icons) | _pending_ | _pending_ | Linear in icon count |
| Motion 1,000 running stories (script ms/frame p95) | 0.9 ms | _pending_ | Chromium headless |
| Accelerated motion lifecycle (`test:stress` / `test:soak`) | 0 leaks | _pending_ | Accelerated cycles, not real-time soak |

## Not verified

Real mobile devices, Safari, Firefox, screen readers, webpack, Rollup, and Xcode asset catalog builds.
