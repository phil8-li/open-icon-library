# Performance

All numbers are **development-machine numbers**: Apple M5 Pro, 15 cores, 48 GB, macOS 27.2, Node 24.24.0. They are not from a phone or from real users.

- Before: `0.1.0`, commit `9165c7a`. After: `0.2.0`, commit `df2f5a8` for the sizes, times and memory, and `64e1624` for the clicks in the last table. No drawing changed between these two.
- Sizes are minified with esbuild 0.28.1 with React left out, then `gzip -9`. Bytes and counts are exact, so one run is enough (n = 1).
- Other work ran on the machine during the timing, with a load average of 10 to 45 on 15 cores. Read a time as an upper guide, not as the speed of an idle machine.

## Sizes

| What a page loads | Before, raw / gzip | After, raw / gzip |
| --- | --- | --- |
| One icon, `./react` | 1,059 / 691 B | 1,059 / 691 B |
| One icon, `./icons/search` | 1,063 / 691 B | 1,063 / 691 B |
| 10 icons, React modules | 2,785 / 1,389 B | 2,785 / 1,389 B |
| 10 icons, sprite | 58,609 / 11,023 B | 3,137 / 841 B |
| 10 icons, sprite and `<Icon>` | none | 3,411 / 1,069 B |
| 10 icons, sprite with `--compact` and `<Icon>` | none | 3,411 / 1,069 B |
| 40 icons, React modules | 9,494 / 3,797 B | 9,926 / 3,880 B |
| 40 icons, sprite | 58,609 / 11,023 B | 12,154 / 2,367 B |
| 40 icons, sprite and `<Icon>` | none | 12,428 / 2,595 B |
| 40 icons, sprite with `--compact` and `<Icon>` | none | 13,352 / 2,704 B |
| 100 icons, React modules | 21,887 / 7,120 B | 23,735 / 7,419 B |
| 100 icons, sprite | 58,609 / 11,023 B | 30,773 / 5,142 B |
| 100 icons, sprite and `<Icon>` | none | 31,047 / 5,370 B |
| 100 icons, sprite with `--compact` and `<Icon>` | none | 35,679 / 5,744 B |
| `sprite.svg`, all icons | 58,609 / 11,023 B | 58,633 / 10,290 B |

`<Icon>` is the [component of the README](../README.md#or-use-it-in-html-vue-svelte-or-a-template). The React modules hold the drawings for 16 px, and a sprite has them only with `--compact`. Of the 10, 40 and 100 icons, 0, 3 and 14 have one.

The raw bytes under "After" include the two paper planes and the three 16 px drawings of 0.3.0. They also include the eleven icons that 0.3.0 resized, which make the rows with 40 and 100 icons 25 B and 67 B smaller. The `sprite.svg` row now has 182 icons. The planes moved a row by 41 B at most. The 16 px drawings are in four rows: React modules and `--compact`, at 40 and 100 icons. They add 228 B to 839 B there, and the gzip values of these four rows are measured with them. The six inline component rows and the optional sprite and full React entries were measured on Node 26.8.2. The optional entries use the default gzip level. The rows with 40 and 100 icons were measured again on Node 24.23.0 after the resize. The rows with 10 icons did not change.

Before 0.2.0 every sprite page loaded all 175 symbols. In 0.2.0, React modules with 100 icons grew by 3.5%, because the 16 px masters are a second drawing.

**Which one is smaller?** The shares below are from 0.2.0, before the three 16 px drawings of 0.3.0. For a few icons, take the React modules. For many icons, a sprite with `<Icon>` is 23%, 31% and 24% smaller than the React modules of 0.1.0 at 10, 40 and 100 icons after gzip. With the 16 px drawings, which the modules of 0.2.0 also hold, it is 23%, 30% and 20% smaller. Without compression the sprite is larger: 22%, 31% and 42%, and with the 16 px drawings 22%, 37% and 59%.

| Optional part, all of it | Minified / gzip |
| --- | --- |
| `./motion` | 22,289 / 7,608 B (6,014 B in 0.1.0) |
| `./search` | 6,894 / 3,063 B |
| `./search-packs` (0.3.0) | 12,708 / 5,485 B |
| `./packs/zh-CN` (0.3.0), UTF-8 (`charset: "utf8"`) | 16,202 / 9,119 B (9,118 B at `gzip -9`) |
| `./packs/zh-CN` (0.3.0), default ASCII (`\uXXXX` escapes) | 25,601 / 9,876 B (9,848 B at `gzip -9`) |
| `semantics.json` | 88,644 / 21,040 B |
| `./sprite` | 3,171 / 1,706 B |
| `./stroke` | 207 / 175 B |
| `./react` with all 208 names | 44,495 / 13,402 B |

`./motion` missed its goal of 6,700 B. The extra code gives the copy its own ids, follows your changes and reports errors. A test fails when an optional entry grows by more than 3%.

esbuild writes Chinese characters as `\uXXXX` escapes unless you set `charset: "utf8"`, which inflates the bundle (shown in both rows above). The 9,216 B language-pack budget is measured on UTF-8 minified + gzip output; `test/tree-shaking.test.mjs` logs both UTF-8 and default ASCII sizes.

Repeat the sizes. The test prints 1,063 / 693 B for one icon, because its import statement has a longer name:

```sh
node --test --test-reporter=tap test/tree-shaking.test.mjs
node bin/open-icons.mjs sprite --names search,menu,x,plus,settings,chevron-down,check,trash-2,pencil,home --out icons.svg
```

The first command prints every row for 10, 40 and 100 icons of 0.2.0, and fails when this table is wrong. The icons are in [`test/fixtures/app-icons.txt`](../test/fixtures/app-icons.txt). For 0.1.0, bundle the same names from an install of `9165c7a`; its sprite is always the whole `sprite.svg`.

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
| One search, 175 icons, p95 | none | 0.04, 0.05, 0.05 ms | 1,000 queries in each of 3 runs, `node scripts/search-eval.mjs` |
| One search, 1,750 icons, p95 | none | 0.32, 0.42, 0.36 ms | the same |
| Build the search index, median | none | 3.4, 3.3, 3.6 ms | 30 rounds in each run, the same. The goal is 10 ms. With a load average near 200 it was 15.3 ms |
| 1,000 stories at once, script time per frame, p95 | 0.6, 0.6, 0.6 ms | 0.6, 0.6, 0.7 ms | 120 frames in each of 3 runs, headless Chromium, harness not in the repository. The goal is 1.0 ms. With a load average near 200 it was met in 3 of 4 runs |
| Bind and start 1,000 stories | 7.8, 7.6, 7.5 ms | 10.4, 9.6, 10.1 ms | the same 3 runs. A start does more work than before: the copy gets its own ids, and an observer follows your changes |
| `check-optics.mjs`, CPU time, median | none | 1.1 s | 30 runs. `--timing` prints the wall time |
| `build-inventory.mjs --check`, CPU time, median | 0.6 s | 1.7 s | 30 runs. It measures the ink of each drawing now |

Both generators grow in line with the number of icons, measured up to 1,750.

`npm run test:stress` starts and stops 20,000 stories, and `npm run test:soak` 400,000. The long one took 9 s, and no timer, frame, observer or listener was left. These are fast loops with a mock DOM, not hours of real use.

## Memory

| Metric | Before | After | n and command |
| --- | --- | --- | --- |
| Heap that stays after 200 stories | 26 KB | 20 KB | 3 runs, the same result. Headless Chromium, a forced collection before and after, 20 icons |
| Heap that stays after 20,000 stories | 29, 29, 29 KB | 25, 25, 24 KB | 3 runs, the same method. 100 times the stories add about 4 KB, so nothing is kept for each story |
| Heap of the search index and its data | none | 1.8 MB | 3 runs in Node. After 100,000 searches 12 to 15 KB more |
| Peak of `open-icons find` and `sprite`, whole process | none | 61, 62 MB | 3 runs. An empty Node process has 47 MB |
| Peak of `build-inventory.mjs --check` | 111 MB | 216 MB | median of 30 runs, `/usr/bin/time -l` |
| Peak of `check-optics.mjs` | none | 182 MB | the same |

The heap rows show what stays. The peak of a browser tab was not measured, and neither was power. The harness for the first two rows is not in this repository.

## Drawing quality

| Defect on a 1x screen | Before | After |
| --- | --- | --- |
| Icons that lose a hole at 12, 16, 20 px | 8, 2, 2 | 0, 0, 0 |
| Icons with parts that run together at 12, 16, 20 px | 9, 6, 3 | 0, 0, 0 |
| Page shift from an inlined sprite | 162 px | 0 px |
| React roots lost, of 200 clicks that swap an icon during a story | 80 | 0 |

The first two rows come from pictures of all icons in headless Chromium. The last row was the same on React 18.3.1 and 19.2.4.
