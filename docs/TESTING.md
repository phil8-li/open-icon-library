# Tests

Use Node.js 22, 24 or 26. Run `npm ci` once, then run the commands from the root of the repository.

| Command | What it runs | What it proves |
| --- | --- | --- |
| `npm test` | All files in `test/` | Everything below that needs no browser, with the type check and the downgrade rehearsal |
| `npm run test:smoke` | Icons, stroke, sprite, search | The parts work. The fastest check |
| `npm run test:regression` | `npm test`, all `--check` gates, the optics check | Generated files are current and every drawing passes. Run it before a pull request |
| `npm run test:integration` | The packed archive, the README, the 0.1.0 contract, the borders between parts | A user gets what the documents say |
| `npm run test:compatibility` | `test/compat.test.mjs` | Old code runs and compiles. New, 0.1.0, new again in one project |
| `npm run test:performance` | `search-eval.mjs --timing`, `check-optics.mjs --timing` | Prints the times. It has no time limit that can fail on a busy machine |
| `npm run test:stress` | 20,000 story starts and stops | No timer, frame, observer or listener stays |
| `npm run test:soak` | 400,000 of them | The same for longer. It is a fast loop, not hours of real time |
| `node tools/bench-records.mjs` | A build of 1,750 icons, 20 times | Checks each run against a 10-second target |

[The 1,750-icon report](records-benchmark.json) shows a median of 3681.6 ms and a maximum of 9742.3 ms on an 18-core Apple M5 Max with 48 GB of memory and Node.js v26.8.2, including site generation. Other runs can exceed the target. Each run copies the same 175 records ten times with distinct ids and search terms. Identical primary and compact pairs share one measurement within a build. This measures 1,750 records, not 1,750 different shapes. Before sharing measurements, the same four steps took 7,523.4 ms median, 14,407.2 ms p95 and 15,859.1 ms maximum across 20 runs on the same machine and base commit. Two runs exceeded the limit. The consistency and search checks run separately. The machine, base commit, working-tree status and command are in the report.

The site has two checks of its own: `node check.mjs --only static` and `node tools/aeo-audit.mjs`.

The downgrade rehearsal needs commit `9165c7a` in your clone. In a shallow clone it is skipped, and the test output says so.

## Which test guards what

| Area | File |
| --- | --- |
| Ids, React names, sprite and SVG say the same | `test/icons.test.mjs`, `test/consistency.test.mjs` |
| Records: same bytes, one folder for a new icon, wrong records | `test/single-source.test.mjs` |
| Drawing rules and the rasteriser | `test/optics.test.mjs`, [rules](OPTICS.md) |
| Props, sizes, line widths, ARIA, mirroring | `test/react-runtime.test.mjs`, `test/hardening.test.mjs`, `test/stroke.test.mjs` |
| Sprite builder and command | `test/sprite.test.mjs` |
| Search quality, limits, hostile input | `test/search.test.mjs` |
| Language packs: wrong packs, negation, alternatives, missing concepts, same English results | `test/search-packs.test.mjs` |
| Stories: clock, pause, errors, clean-up | `test/motion.test.mjs` |
| Stories: what your app changes in the meantime | `test/motion-host.test.mjs` |
| Release record, Lucide credit, same bytes from a clean build | `test/history.test.mjs` |
| Bundle sizes | `test/tree-shaking.test.mjs` |
| README, install pin, names and links in the documents | `test/readme.test.mjs` |
| Old code, types, downgrade | `test/compat.test.mjs` |
| Site stories | `test/animation.test.mjs` |
| Borders between parts, numbers on the landing page | `test/integration.test.mjs` |

## Outside the test suite

`scripts/render-sheet.mjs` and `scripts/render-frames.mjs` make pictures for a person to look at. They need `google-chrome` on your `PATH`. `render-frames.mjs` also takes the path in `CHROME`, and its `--sheet` needs ImageMagick.

Browser checks with real React, a real pointer and WebKit ran for 0.2.0 with a harness that is not in this repository. [COMPATIBILITY.md](COMPATIBILITY.md) says what ran and what did not.
