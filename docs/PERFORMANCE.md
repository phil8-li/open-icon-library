# Performance

All numbers are **development-machine numbers**: Apple M5 Pro, 15 cores, 48 GB, macOS 27.2, Node 24.24.0. They are not from a phone or from real users.

- Before: `0.1.0`, commit `7a5bd00`. After: `0.2.0`, commit `932b147`, with a clean tree.
- Sizes are minified with esbuild 0.28.1 with React left out, then `gzip -9`. Bytes and counts are exact, so one run is enough (n = 1).
- Other work ran on the machine during the timing, with a load average of 100 to 210 on 15 cores. Read a time as an upper guide, not as the speed of an idle machine.

## Sizes

| What a page loads | Before, raw / gzip | After, raw / gzip |
| --- | --- | --- |
| One icon, `./react` | 1,059 / 691 B | 1,059 / 691 B |
| One icon, `./icons/search` | 1,063 / 691 B | 1,063 / 691 B |
| 10 icons, React modules | 2,785 / 1,389 B | 2,785 / 1,389 B |
| 10 icons, sprite | 58,609 / 11,023 B | 3,137 / 841 B |
| 10 icons, sprite and the `<Icon>` component of the README | none | 3,409 / 1,066 B |
| 40 icons, React modules | 9,494 / 3,797 B | 9,713 / 3,863 B |
| 40 icons, sprite | 58,609 / 11,023 B | 12,177 / 2,381 B |
| 40 icons, sprite and `<Icon>` | none | 12,449 / 2,606 B |
| 100 icons, React modules | 21,887 / 7,120 B | 23,276 / 7,369 B |
| 100 icons, sprite | 58,609 / 11,023 B | 30,838 / 5,167 B |
| 100 icons, sprite and `<Icon>` | none | 31,110 / 5,392 B |
| `sprite.svg`, all icons | 58,609 / 11,023 B | 56,607 / 9,944 B |

Before 0.2.0 every sprite page loaded all 175 symbols. React modules with 100 icons grew by 3.5%, because the 16 px masters are a second drawing.

**Which one is smaller?** For a few icons, take the React modules. For many icons, a sprite with `<Icon>` is 23%, 31% and 24% smaller than the React modules of 0.1.0 at 10, 40 and 100 icons after gzip. Without compression it is 22%, 31% and 42% larger.

| Optional part, all of it | Minified / gzip |
| --- | --- |
| `./motion` | 22,236 / 7,587 B (6,014 B in 0.1.0) |
| `./search` | 6,873 / 3,061 B |
| `semantics.json` | 88,644 / 21,040 B |
| `./sprite` | 3,100 / 1,673 B |
| `./stroke` | 207 / 175 B |
| `./react` with all 208 names | 43,718 / 13,249 B |

`./motion` missed its goal of 6,700 B. The extra code gives the copy its own ids, follows your changes and reports errors. A test fails when an optional entry grows by more than 3%.

Repeat the sizes. The test prints 1,063 / 693 B for one icon, because its import statement has a longer name:

```sh
node --test --test-reporter=tap test/tree-shaking.test.mjs
node bin/open-icons.mjs sprite --names search,menu,x,plus,settings,chevron-down,check,trash-2,pencil,home --out icons.svg
```

The rows for 40 and 100 icons use a longer list of the same kind. That list and the harness are not in this repository.

## Search quality

| Set of requests | n | Right icon in the first five |
| --- | --- | --- |
| Written before the search existed. Those who wrote the search did not see it | 229 | 99.6% (228), first place 88.6%. The 0.1.0 site search: 5.7% |
| Written from the drawings and ids, first run | 168 | 95.2% (160). Then the word list was widened, and it is 99.4% now |
| Used to tune the search | 300 | 100%. The control BM25F: 99.7% |
| Pairs of similar icons in the right order | 76 | 100% |

The requests are short, English, and written for this test. They are not a sample of real users. The first set is not in the repository, so that it can stay a test. 55 of its 229 requests also appear in the other sets; without them the result is 99.4% (173 of 174).

```sh
node scripts/search-eval.mjs
```

## Times

| Metric | Before | After | n and command |
| --- | --- | --- | --- |
| One search, 175 icons, p95 | none | 0.08 ms | 1,000 queries, `node scripts/search-eval.mjs` |
| One search, 1,750 icons, p95 | none | 0.88 ms | the same |
| Build the search index, median | none | 15.3 ms | 30 rounds, the same. The goal of 10 ms is not shown |
| 1,000 stories at once, script time per frame, p95 | 0.9, 1.1, 0.9, 0.9 ms | 1.0, 1.2, 1.0, 1.0 ms | 120 frames in each of 4 runs, headless Chromium, harness not in the repository. The goal of 1.0 ms was met in 3 of 4 |
| `check-optics.mjs`, CPU time, median | none | 1.5 s | 30 runs. `--timing` prints the wall time |
| `build-inventory.mjs --check`, CPU time, median | 0.7 s | 2.2 s | 30 runs. It measures the ink of each drawing now |

Both generators grow in line with the number of icons, measured up to 1,750.

`npm run test:stress` starts and stops 20,000 stories, and `npm run test:soak` 400,000. The long one took 50 s, and no timer, frame, observer or listener was left. These are fast loops with a mock DOM, not hours of real use.

## Drawing quality

| Defect on a 1x screen | Before | After |
| --- | --- | --- |
| Icons that lose a hole at 12, 16, 20 px | 8, 2, 2 | 0, 0, 0 |
| Icons with parts that run together at 12, 16, 20 px | 9, 6, 3 | 0, 0, 0 |
| Page shift from an inlined sprite | 162 px | 0 px |
| React roots lost, of 200 clicks that swap an icon during a story | 80 | 0 |

The first two rows come from pictures of all icons in headless Chromium. The last row was the same on React 18.3.1 and 19.2.4.
