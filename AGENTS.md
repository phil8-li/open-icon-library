# Working on Open Icon Library

A guide for a coding agent or a person who changes this repository. To only use the package, read [README.md](README.md) or [setup.md](setup.md).

## Purpose

<!--fact:masterSvgs-->
175<!--/fact--> monochrome icons as SVG files, React components, sprites and search data. No runtime dependency; React 18 or newer is an optional peer. The app that uses them owns labels, controls, theme and product names.

## Map

| Path | What it is | Edit by hand |
| --- | --- | --- |
| `catalog/<id>/` | The one record of an icon: `icon.json`, `icon.svg`, `icon-16.svg` for 16 px and below, `story.mjs` ([how](CONTRIBUTING.md#change-or-add-an-icon)) | yes |
| `catalog/_catalog.json`, `catalog/_stories/` | The categories, and the shared top of each story file | yes |
| `svg/`, `icons.json`, `semantics.json`, `site/engine/stories/`, `CATEGORY_BY_NAME` in `site/catalog-meta.mjs` | From the records, by `scripts/sync-assets.mjs` | never |
| `history.json` | Digest of each drawing in each release | no: `build-history.mjs` writes it, and it is never rebuilt from nothing. One exception: the `deprecated` map of the open release ([steps](CONTRIBUTING.md#retire-an-icon)) |
| `coverage.json`, `excluded.json` | Which concept has which icon, and what is left out | yes; `source` in `coverage.json` is generated |
| `create-icon.mjs`, `stroke.mjs`, `sprite.mjs`, `search.mjs`, `search-packs.mjs`, `motion.mjs` with their `.d.mts` | The runtime | yes |
| `packs/` | Words for search in other languages, one file for each language | yes |
| `bin/` | The `open-icons` command | yes |
| `icons/`, `react.mjs`, `react.d.mts`, `sprite.svg` | From `scripts/sync-assets.mjs` | never |
| `inventory.json` | From `scripts/build-inventory.mjs` | never |
| `scripts/optics-exceptions.json` | Written exceptions from the drawing rules | yes, with a reason |
| `tools/entity.json` | Site facts. Catalog counts, compact names and fields listed in `tools/catalog-text.json` come from `tools/aeo-gen.mjs` | other facts only |
| `index.md`, `setup.md`, `llms.txt`, `compare/`, `robots.txt`, `sitemap.xml`, marked blocks and the install pin in `index.html` | From `tools/aeo-gen.mjs` | never |
| `catalog/`, `site/`, `skills/`, `docs/`, `test/`, `scripts/`, `tools/` | Not in the package archive | yes, except the files named above |

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) shows how data flows between them and why the rules below exist.

## Invariants

- **I1** `./react`, `./icons/*`, `./stroke`, `./sprite`, `./search`, `./search-packs`, `./packs/*` and `./motion` read no network, file or storage, and send no usage data. Only the command touches files.
- **I2** `./react`, `./icons/*` and `./motion` never import `./sprite`, `./search`, `./search-packs` or a pack. `./search` never imports `./search-packs`, and neither imports a pack. No runtime part imports a JSON file.
- **I3** A story never removes, moves or re-inserts a node of the app. After it, the nodes and attributes are as the app left them.
- **I4** Every id, React name, sprite id, `svg/` path, entry and JSON field of 0.1.0 stays. A second React name is the same object as the first.
- **I5** Every master passes `check-optics.mjs`, or has one written exception for that one measured value.
- **I6** Generated files depend on source files only: not on git, and not on their own last version.
- **I7** Each rule has one owner: the record format in `build-from-records.mjs`, `spriteSymbol` in `sprite.mjs`, `drawingDigest` in `build-history.mjs`, `rasterize` in `raster.mjs`. Import it; do not copy it.

## Must not change

- The files in a closed release of `history.json`, and `test/fixtures/contract-0.1.0.json`.
- The rule that React uses the 16 px master from more than 0 to 16, and that `rtl` is off by default.
- Licence notices for Lucide (ISC) and Feather (MIT).
- `package.json#name`. Never print `npm install` with the bare name: it is not registered.

## Commands

```sh
npm ci
npm run test:smoke                     # after a small edit
npm run test:regression                # before a commit
node check.mjs --only static           # the site and the package list
node tools/aeo-audit.mjs               # facts, links and metadata of the site
```

After an edit of a source, generate in this order:

```sh
node scripts/sync-assets.mjs
node scripts/build-inventory.mjs
node scripts/build-history.mjs
node tools/aeo-gen.mjs
```

[docs/TESTING.md](docs/TESTING.md) lists all commands and which test guards what.

## Budgets

| What | Limit | Checked by |
| --- | --- | --- |
| Runtime dependencies | 0 | review |
| One icon, after minify and gzip | 695 B on both paths | `test/tree-shaking.test.mjs` |
| `./motion`, `./search`, `./search-packs`, `./sprite`, `./stroke` | measured value plus 3% | the same |
| A language pack, after minify and gzip (UTF-8) | 9,216 B (UTF-8; default ASCII escapes are larger and also reported) | the same |
| Files in the archive that no entry reaches | 0 | `test/compat.test.mjs` |
| Package archive | 162,000 B packed. It was 145,000 B before the language packs and 155,000 B in the first pack draft; the hardened zh-CN pack and engine add about 20,000 B | `test/compat.test.mjs`, `npm pack --dry-run` |
| Core files of the landing page | 160 KiB | `check.mjs` |

## Add a feature

1. Name two real uses. If you find one, do not build it.
2. Find the owner of the rule in the map. Add an option there before you add an entry.
3. A new entry needs: a module with a `.d.mts`, `exports` and `files` in `package.json`, a row in `exports` of `tools/entity.json`, a section in [docs/API.md](docs/API.md), its codes in [docs/LIMITS.md](docs/LIMITS.md), a size limit in `test/tree-shaking.test.mjs` and a use in the type test of `test/compat.test.mjs`.
4. An error gets a `code`. Its message starts with the code and says what to do.
5. Write the test first for a defect, and see it fail.
6. Add a line to [CHANGELOG.md](CHANGELOG.md), and a step to [docs/MIGRATION.md](docs/MIGRATION.md) if a user can notice the change.

For a new or changed icon, follow [CONTRIBUTING.md](CONTRIBUTING.md#change-or-add-an-icon).

## Release

Follow the seven steps in [docs/HANDOFF.md](docs/HANDOFF.md#release). Do not push, tag or publish unless the maintainer asked for it.

## Known traps

- **`HISTORY_CLOSED` after a small edit of a drawing.** 0.2.0 is closed. Raise `version`; do not edit the record.
- **An edit in `svg/`, `icons.json`, `semantics.json` or `site/engine/stories/`.** They are output. `sync-assets.mjs` stops at a drawing that you edited there, but it replaces the other files. Edit `catalog/<id>/`.
- **Element order in a drawing.** Stories find parts by position. A reordered SVG passes most checks and moves the wrong part.
- **One number in several files.** The site generator updates icon counts and compact names. Check archive measurements separately in `tools/entity.json` and the archive size in `README.md`. The README is inside the archive, so an edit of it can change the size.
- **The packed size depends on the npm version.** The published number is from npm 11 with Node.js 24.
- **A static import in `bin/find.mjs`.** The packs load only with `--lang`. Keep the literal `import()` there: a test runs the command without them.
- **`--check` says "old" in `aeo-gen`** after an edit of `index.html`: the generator owns blocks in that file.
- **Fake DOMs in tests.** `motion.mjs` needs more DOM methods than it looks. See [docs/MIGRATION.md](docs/MIGRATION.md#a-fake-dom-in-your-tests).
- **A performance test on a busy machine.** Compare CPU time or paired runs. Do not tune a constant for one slow run.
- **`blind.tsv` is a guard, not a training set.** New requests go to `tuning.tsv`. The same holds for `zh-blind.tsv`, `zh-blind-v2.tsv`, `zh-unrelated-v2.tsv` and `zh-tuning.tsv`: do not read the blind or unrelated holdout files to write a pack.

Use made-up or openly licensed data. Do not write private addresses or local paths into the repository.

## Git identity

- Never commit with an `@google.com` email. Use `phil8-li <phil8-li@users.noreply.github.com>` as the author and committer of every commit.
- Before you commit, check `git config user.email`. If it ends in `@google.com`, run `git config user.email phil8-li@users.noreply.github.com` in this repository.
