# Contributing

Thank you for the help. This page takes you from a clone to a pull request. The look of the icons is described in [the design skill](skills/open-icon-design/SKILL.md), the look of the site in [DESIGN.md](DESIGN.md), and the rules that a change must keep in [AGENTS.md](AGENTS.md#invariants).

## Set up

You need Node.js 22, 24 or 26.

```sh
git clone https://github.com/phil8-li/open-icon-library.git
cd open-icon-library
npm ci
npm run test:smoke
npm run dev
```

`npm run dev` serves the site on `http://localhost:4190/`: the icon browser at `/`, the stories at `/site/animated.html`, the direction studies at `/site/directions.html` and the comparison at `/compare/`.

## Change or add an icon

1. **Look for it first.** `node bin/open-icons.mjs find <what you need>` may show that the icon exists.
2. **Raise the version** in `package.json` if the current release is closed in `history.json`. Otherwise `build-history.mjs` stops with `HISTORY_CLOSED`.
3. **Draw** `svg/<id>.svg`: a grid of 24 units, lines of 2 units, round ends, `currentColor`. No scripts, comments, `<defs>` or fixed colours.
4. **For a new icon**, also add by hand:
   - a row in `icons.json`: `name`, `set`, `aliases`, `source`
   - a record in `semantics.json`, in the order of the ids, and a few requests in `test/fixtures/search/tuning.tsv`
   - the same category in `site/catalog-meta.mjs`
   - a story in `site/engine/stories/`
5. **Generate** the other files:

   ```sh
   node scripts/sync-assets.mjs
   node scripts/build-inventory.mjs
   node scripts/build-history.mjs
   node tools/aeo-gen.mjs
   ```

6. **Check the drawing.** If the check names a closed hole or merged parts at 12 or 16 px, add a [16 px master](docs/OPTICS.md#draw-a-16-px-master):

   ```sh
   node scripts/check-optics.mjs
   ```

7. **Look at it** beside its neighbours at 12, 16, 20 and 24 px. The check cannot see whether a drawing is good.

If you change one of the 29 Lucide drawings, `sync-assets.mjs` stops and asks who should get the credit. [Troubleshooting](docs/TROUBLESHOOTING.md#sync-assets-stops-at-a-lucide-drawing) has both answers.

A new icon also changes the counts 175 and 208. They stand in `tools/entity.json`, `index.html`, `README.md`, `DESIGN.md` and in some tests, on purpose: an icon must not appear or disappear by accident. Run `npm test`, and update each place that it names.

## Retire an icon

Deprecate it first. The ids of 0.1.0 stay for good ([I4](AGENTS.md#invariants)), so for them this is also the last step.

1. **Raise the version** in `package.json` if the current release is closed, and run `node scripts/build-history.mjs`. The last release in `history.json` now has `"date": null`.
2. **Write the entry** into `"deprecated"` of that release. It is the only part of the file that a person writes, and nobody can change it after the release closes:

   ```json
   "deprecated": { "star": { "use": "heart", "reason": "Two icons for one meaning." } }
   ```

3. **Generate** with the four commands above. A wrong id or a missing reason stops them with `HISTORY_DEPRECATED`. The React types now mark the name as deprecated, and `open-icons find` prints which icon to use.
4. **Tell people** in [CHANGELOG.md](CHANGELOG.md), then close the release.
5. **Remove it in a later release**, if it is newer than 0.1.0: delete the SVG files and everything that you added for it under "Change or add an icon", and generate again.

## Stories and direction studies

- Each icon has one story in `site/engine/`. Read [the animation skill](skills/open-icon-animation/SKILL.md) first. Stories find parts of a drawing by position, so keep the order of the elements.
- In `site/directions/<family>/`, keep `index.json` equal to the SVG files beside it. Every study is an original drawing. Never copy a path from a product.

## Before you open a pull request

```sh
npm run test:regression
node check.mjs --only static
node tools/aeo-audit.mjs
```

All three must exit with 0. [docs/TESTING.md](docs/TESTING.md) has the other commands, for example for a change of `motion.mjs`.

- Keep one topic in one pull request, with its generated files and its line in [CHANGELOG.md](CHANGELOG.md).
- Say in the description what you looked at and what you did not test.
- Do not add a brand logo, a private path or a runtime dependency. Do not add a site file or a script to `files` in `package.json`.

You license your work under the [MIT License](LICENSE). Lucide and Feather drawings keep the notices in [LICENSE-lucide.txt](LICENSE-lucide.txt).
