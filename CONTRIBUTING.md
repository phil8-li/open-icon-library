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

One folder, `catalog/<id>/`, is the whole source of an icon. The scripts write everything else.

| File | What it holds |
| --- | --- |
| `icon.json` | `set`, React names, `source`, `rtl`, the words for search, and the group of the story |
| `icon.svg` | The drawing: a grid of 24 units, lines of 2 units, round ends, `currentColor`. No scripts, comments, `<defs>` or fixed colours |
| `icon-16.svg` | Only if the drawing needs [its own form at 16 px](docs/OPTICS.md#draw-a-16-px-master) |
| `story.mjs` | The [animation story](skills/open-icon-animation/SKILL.md) |

1. **Look for it first.** `node bin/open-icons.mjs find <what you need>` may show that the icon exists.
2. **Raise the version** in `package.json` if the current release is closed in `history.json`. Otherwise `build-history.mjs` stops with `HISTORY_CLOSED`.
3. **Edit the folder**, or make a new one. The example below is complete.
4. **Generate** the other files:

   ```sh
   node scripts/sync-assets.mjs
   node scripts/build-inventory.mjs
   node scripts/build-history.mjs
   node tools/aeo-gen.mjs
   ```

5. **Check the drawing.** If the check names a closed hole or merged parts at 12 or 16 px, add `icon-16.svg`:

   ```sh
   node scripts/check-optics.mjs
   ```

6. **Look at it** beside its neighbours at 12, 16, 20 and 24 px. The check cannot see whether a drawing is good.

If you change one of the 29 Lucide drawings, `sync-assets.mjs` stops and asks who should get the credit. [Troubleshooting](docs/TROUBLESHOOTING.md#sync-assets-stops-at-a-lucide-drawing) has both answers.

### Example: a new icon

These three files add `align-left`. A test copies them from this page and builds the library with them.

`catalog/align-left/icon.json`

```json
{
  "set": "core",
  "aliases": ["AlignLeft"],
  "source": "authored",
  "rtl": true,
  "meaning": {
    "title": "Align left",
    "category": "actions",
    "actions": ["align", "justify"],
    "objects": ["paragraph", "text lines", "alignment"],
    "intents": ["align text to the left"],
    "label": "Align left"
  },
  "story": { "group": "drawing" }
}
```

`catalog/align-left/icon.svg`

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M3 12h10"/><path d="M3 18h14"/></svg>
```

`catalog/align-left/story.mjs`

```js
import { settle, wrapPart } from "../../site/engine/story-builders.mjs"

export default {
  // The short line slides to the left edge while the others stay.
  "align-left": {
    rung: 1,
    motionClass: "drawing",
    means: "text lines that share a left edge: the short line slides to that edge",
    says: "The outer lines hold still while the middle line slides left and settles in line with them.",
    holds: false,
    duration: 520,
    animate(svg, ctx) {
      const line = wrapPart(svg.querySelectorAll("path")[1], [12, 12]);
      ctx.track(line, { x: settle(0, { from: 4, within: 480 }) }, 520);
    },
  },
}
```

- `rtl` is for an icon that points in the reading direction. Omit it for all others.
- `states`, `avoid`, `variants` and `sameAs` in `meaning` are optional. Look at `catalog/star-filled/` and `catalog/source-link/`.
- `story.group` is a file in `catalog/_stories/`. The story lands there by id. Omit `story.order`: it only keeps the old position of the first icons.

### What you no longer edit

| Before | Now |
| --- | --- |
| `svg/<id>.svg` and `svg/compact/<id>.svg` | `icon.svg` and `icon-16.svg` in the folder |
| A row in `icons.json` | `icon.json` |
| A record in `semantics.json`, with `direction` for a mirrored icon | `meaning` in `icon.json`; `rtl` sets the direction |
| The category in `site/catalog-meta.mjs` | `meaning.category` |
| A story, its imports and its count in `site/engine/stories/<group>.mjs` | `story.mjs` |
| The list of mirrored icons in `scripts/build-inventory.mjs` | `rtl` |

`sync-assets.mjs --check` fails when one of these files differs from its record, and names the file to edit. `sync-assets.mjs` does not overwrite a drawing in `svg/` that you edited by hand: it stops and says where the edit belongs.

### Numbers that a new icon changes

Two things stay with a person, on purpose:

- **The counts**, such as 175 and 208, in `tools/entity.json`, `index.html`, `README.md`, `DESIGN.md` and in some tests: an icon must not appear or disappear by accident. Run `npm test`, and update each place that it names.
- **A few requests** for the new icon in `test/fixtures/search/tuning.tsv`. They test the words in `meaning`.

## Retire an icon

Deprecate it first. The ids of 0.1.0 stay for good ([I4](AGENTS.md#invariants)), so for them this is also the last step.

1. **Raise the version** in `package.json` if the current release is closed, and run `node scripts/build-history.mjs`. The last release in `history.json` now has `"date": null`.
2. **Write the entry** into `"deprecated"` of that release. It is the only part of the file that a person writes, and nobody can change it after the release closes:

   ```json
   "deprecated": { "star": { "use": "heart", "reason": "Two icons for one meaning." } }
   ```

3. **Generate** with the four commands above. A wrong id or a missing reason stops them with `HISTORY_DEPRECATED`. The React types now mark the name as deprecated, and `open-icons find` prints which icon to use.
4. **Tell people** in [CHANGELOG.md](CHANGELOG.md), then close the release.
5. **Remove it in a later release**, if it is newer than 0.1.0: delete `catalog/<id>/` and generate again. The scripts delete its other files.

## Stories and direction studies

- Each icon has one story, `catalog/<id>/story.mjs`. The shared helpers are in `site/engine/` and at the top of each group in `catalog/_stories/`. Read [the animation skill](skills/open-icon-animation/SKILL.md) first. Stories find parts of a drawing by position, so keep the order of the elements.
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
