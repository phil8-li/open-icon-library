# Changelog

What a user of `@phil8-li/open-icon-library` can notice. `history.json` lists each drawing that a release added or changed. For the steps of an upgrade, read [docs/MIGRATION.md](docs/MIGRATION.md).

## [0.3.0] - Unreleased

### Fixed

- Release dates and versions no longer change the migration baseline. The search guide documents the final React import.
- The React sprite example compiles without JSON imports and uses explicit compact names. Ink checks count partial keyframe ranges. Repeated contribution examples have distinct search terms.
- Ink checks include single-keyframe fades for every trigger and reduced motion. Scaled builds run all search checks, including per-icon budgets. Build times identify the measured machine.
- Generated descriptions, FAQ answers and search scores follow their keys. Rollback refreshes site counts and explains both history outcomes.
- Story generation handles comments and trailing commas and checks playback. Catalog counts update only in marked text and generated fields. Text search prints the first React import.
- Record validation rejects invalid categories, blank masters and extra stories. Generated counts and motion guidance reflect the catalog.

### Added

- **Search with Chinese words.** `./search-packs` (`createPackSearch`) reads language packs on top of the English search, and `./packs/zh-CN` is the first one. It reads Simplified Chinese, traditional characters, and Chinese mixed with English. `open-icons find <words> --lang zh-CN` does the same in a terminal. You can write a pack of your own.
- **An answer that says how sure it is.** `status` tells a match from an open question, a weak one and none. `reasons` say why an icon matched, `direction` whether it may flip, and `missing` names a concept that no icon shows, such as print or mute.
- **Three text toolbar icons (`bold`, `italic`, `keyboard-hide`).** The catalog grows to 182 glyphs and 215 React exports. Each has a hover story, and search finds them in English and Chinese. The letters are as tall as the large A of `type-scale`.
- **Four recording and player icons (`stop`, `pause`, `redo`, `waveform`, plus `waveform@16`).** The catalog grows from 175 to 179 glyphs (212 React exports, 23 compact 16 px masters) with matching flat-ink hover stories. Both English and Chinese search now resolve `stop`, `pause`, `redo`, and `waveform`, no longer report pause and redo as missing, and never return a stop icon as the answer for pause.
- **Single-source version and counts, plus an offline front-door install pin check.** `tools/aeo-gen.mjs` now derives `softwareVersion` and live documentation counts/tables directly from `package.json` and `inventory.json`, and `test/readme.test.mjs` installs the exact pinned commit offline into an empty directory to verify every README promise.
- **Roadmap redraw proposals for `list-collapse` and `route`.** Added non-breaking proposed drawings and comparisons under `docs/proposals/list-collapse-and-route.md` while keeping the released drawings unchanged.
- **Navigation selection motion demo and skill v2.** Added an isolated 380 ms selection-motion fixture (`site/nav-selection-demo.html`, `site/nav-selection-stories.mjs`, `site/nav-selection-demo.mjs`) using the public `./motion` runtime for Home, Chats, Notifications, and Search, plus a trigger-first selection workflow in `skills/open-icon-animation/` (`references/selection-motion.md`) and held-story arrival measurement in `scripts/render-frames.mjs`.
- **Three more drawings for 16 px and below (`users`, `wifi-off`, `source-app-artifact`).** Compact 16 px masters grow from 19 to 22 (written optics exceptions drop from 21 to 17) while 24 px masters stay unchanged.
- Two error codes: `ICON_PACK_VERSION` and `ICON_PACK_INVALID`.
- For maintainers: **one icon, one record.** `catalog/<id>/` holds the names, the drawings, the search words and the story of an icon, and `sync-assets.mjs` writes `svg/`, `icons.json`, `semantics.json`, the stories and the rest from it. No published file changed by a byte. `tools/bench-records.mjs` times a build of 1,750 icons.
- For maintainers: **design an icon by code (`scripts/icon-program/`).** Optional `program.mjs` files in `catalog/<id>/` (with `icon:brief`, `icon:draw`, `icon:fit`, `icon:story`) compile named parts, declarative relations (`touches`, `clearOf`, `centeredOn`, `alignedWith`, `offsetFrom`, `cutOutOf`), and 16 px `compact` rules into deterministic SVG checked against the library's optics and optical-class limits, plus motion scaffolding that throws `ICON_STORY_INCOMPLETE` until authored. Six reference programs in `scripts/icon-program/examples/` prove parity across six shape classes without touching released icons or the npm tarball.

### Changed

- **Twelve icons match the size of their neighbours.** `link-2`, `source-link`, `moon` and the five ring icons (`rotate-ccw`, `refresh-cw`, `redo`, `history`, `loader-circle`) are 1 to 3 units larger. `microphone`, `image` and `calendar` are 1 to 2 units smaller. The dots of `ellipsis` are larger. The rule is in [docs/OPTICS.md](docs/OPTICS.md#optical-size).
- **Redrawn `paper-plane` and `paper-plane-filled`.** Both masters now share a `-29.6°` nose heading and rounded corners; `paper-plane` terminates its inner crease cleanly inside the wing, and `paper-plane-filled` uses `fill="currentColor" stroke="none"` with a true open transparent crease to the outside across SVG, React, and sprites. The site departure stories now fly along the updated nose axis. All public IDs, React names, aliases, Lucide attribution (`upstream.changes: ["primary"]`), and closed releases (`0.1.0`, `0.2.0`) are preserved.
- **34 site hover stories refined for 16 px craft and smooth onset.** Coupled inner marks to rigid frame responses across framed icons, brought every added stroke in the refined stories to the glyph's own 2u weight, eliminated the send-story flash via masked replacement, and tightened slow rotational/orbital stories inside the hover window (`durationMaxMs` 1060 → 940 ms). Measured on all 175 stories, review flags drop from 15 to 1 (`eye`, a closed lid), and the largest change in 10 ms from 57.0% to 28.8%.
- **Tighter `skills/open-icon-animation/`.** `SKILL.md` drops from 2,030 to 1,679 words, keeps the five decisions, and adds four craft laws: couple the container, 2u ink parity, smooth onset and departure, hover clock. The references give the new measurements, name what still departs from the laws, and match the shipped stories. `skills/open-icon-design/` says when to draw a 16 px master and when to write an exception.
- The site now shows the selected icon on its construction grid and at actual size, with controls to play its motion and copy SVG or a React import, and the social card (`site/assets/og.jpg`) now displays the 0.3.0 rounded paper plane.
- The package is 161.5 kB packed (599 files, 752.8 kB unpacked), within the 162,000 B archive budget. The engine (`./search-packs`, 5,485 B gzip, including multi-span compound bridging, single-character root fallback, and single-term Top-3 related backfill) and the hardened zh-CN pack (`./packs/zh-CN`, 9,212 B UTF-8 gzip / 9,976 B default ASCII gzip via Node default zlib, including 506 Traditional-to-Simplified fold pairs, negative-state vocabulary, single-character roots, and IME homophones) are most of it; redundant docblocks in `motion.mjs` and `search-packs.mjs` were trimmed to preserve archive headroom for the four new icons without changing executable bytes. The new compact drawings also increase some React bundles.

`./search`, `semantics.json` and `open-icons find --json` without `--lang` preserve all 0.2.0 icon records and add `stop`, `pause`, `redo`, `waveform`, `bold`, `italic`, and `keyboard-hide`. Thirteen released drawings changed (the two planes, and eleven of the twelve above; `redo` is new), seven icons were added (`stop`, `pause`, `redo`, `waveform`, `bold`, `italic`, `keyboard-hide`), and four 16 px masters were added (`source-app-artifact@16`, `users@16`, `waveform@16`, `wifi-off@16`), recorded in `history.json`.

## [0.2.0] - 2026-12-24

### Added

- **Search.** `./search` (`createIconSearch`) and `./semantics.json` find an icon from plain English words, offline. `open-icons find <words>` does the same in a terminal, and so do the search boxes of the site.
- **Subset sprites.** `./sprite` (`createSprite`) and `open-icons sprite` build a sprite with only the icons that you name or that your files use. `compact` adds the 16 px drawings as `#icon-<id>-16`. `cssStroke` lets one use set its line width with `--icon-stroke`. `--check` finds an old file in CI. `--scan` says which files of a folder it did not read.
- **17 more drawings for 16 px and below.** React uses them by itself.
- **`onError`** in `createMotionController`, with the codes `story-load-failed`, `story-invalid`, `story-threw` and `stage-failed`. Without it, a failure prints one warning for each code and story, at most 50.
- **`./history.json`**: a digest of each drawing for each release. A drawing of a closed release cannot change without a new version. `open-icons find` and the React types show an icon that a release deprecates. No icon is deprecated yet.
- **`./excluded.json`** as an entry. `icons.json` has `upstream.changes` for Lucide drawings that we adjusted.
- **`boxCenter`, `inkCoverage` and `readableFrom`** for each icon in `inventory.json`.
- For maintainers: `scripts/check-optics.mjs` checks every drawing at seven sizes, `scripts/build-history.mjs` keeps the release record, `scripts/search-eval.mjs` measures the search, `sync-assets.mjs --modified` keeps the credit of an adjusted Lucide drawing, and `tools/set-install-pin.mjs` moves the install commit. CI runs on Node.js 22, 24 and 26. There are commands for smoke, regression, integration, performance, stress, soak and compatibility tests.
- Documents for the API, limits and errors, search, motion, optics, compatibility, migration, performance and troubleshooting.

### Changed

- **`gauge`, `pen-tool`, `pin-off`, `smartphone` and `source-wiki`** have more space inside, so that they stay open at 20 px. **`shared-space`** has simpler numbers and looks the same.
- **`opticalCenter` in `inventory.json` has new values:** the centre of the ink. The old values, the centre of the box, are in `boxCenter`.
- **A story moves a copy beside your icon**, so the slot has one more child while it plays. Your nodes stay where they are.
- **`sprite.svg` takes no space** when you put it into a page. Its symbols follow the order of `icons.json`.
- A React app with 100 icons is 3.5% larger after gzip, because of the 16 px drawings. `./motion` grew from 6,014 to 7,608 B after gzip.
- `sync-assets.mjs` compares Lucide drawings with the last closed release instead of the last commit, so the check also works in CI and without git.

### Fixed

- An icon that changes during its story no longer breaks the page. A click that swapped an icon could remove the whole React root.
- A story that did not load, or that threw, was silent.
- A `loadStory()` that stopped its own story did not get the abort signal, and the load stayed open.
- The build of `sprite.svg` depended on the last `sprite.svg`.
- A `sprite.svg` that you put into a page moved the content down.

### Removed

- `drawings.mjs`. No entry reached it, and it was 41,104 B of the installed package.

## [0.1.0] - 2026-12-23

- Closed baseline at commit `9165c7a2023da943fdf1c4021238a51e8acc8adf`: 175 primary SVG masters, 2 compact 16 px masters (`thumbs-up`, `thumbs-down`), 175-symbol `sprite.svg`, 208 React 18+ exports (`./react` and `./icons/*`), `./stroke`, `./motion`, `./icons.json`, `./inventory.json`, and `./coverage.json`.
- **Historical note:** An earlier git tag `v0.1.0` (`42d85a1`) and the previous README pin (`81779ac`) pointed to earlier states with different drawings and fewer entry points while `package.json` remained `0.1.0`. From `0.2.0` forward, `history.json` locks every closed release's drawing digests and requires raising `package.json#version` before changing drawings.
