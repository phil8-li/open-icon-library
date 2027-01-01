# Migration

Text search appends an import for the top match. Use `--json` for machine-readable results.

## Upgrade from 0.2.0 to 0.3.0

Your code compiles and runs without a change: every id, React name, alias and entry stays, and `./search`, `semantics.json` and `open-icons find --json` without `--lang` give the same results.

Thirteen drawings changed. `paper-plane-filled` is now a pure filled glyph (`fill="currentColor" stroke="none"`) with an open transparent crease, so passing `strokeWidth` or `--icon-stroke` no longer changes its weight unless you also override `stroke`. If you compare screenshots of either plane, update them.

Eleven of them have a new size, so that they match their neighbours in a toolbar. `link-2`, `source-link`, `rotate-ccw`, `refresh-cw`, `history`, `loader-circle` and `moon` are larger; `microphone`, `image` and `calendar` are smaller. The dots of `ellipsis` are larger. Their box stays 24 units, so your layout does not move. If you compare screenshots, update them.

On the website, open `#demo` to search and preview an icon. Existing `#browse` links still work. Use the arrow keys to move through results and Enter to select one.

New, if you want them: [search with Chinese words](SEARCH.md#other-languages). Two points to know:

1. `createPackSearch` returns an object with `status` and `matches`, and `createIconSearch` still returns an array. Read `.matches` where you change from one to the other, and handle `ambiguous` and `missing`.
2. `find --lang zh-CN --json` prints that object. Without `--lang` it prints the array.

To go back to 0.2.0, remove the imports of `./search-packs` and `./packs/zh-CN`, and the option `--lang`. Under 0.2.0 the imports throw `ERR_PACKAGE_PATH_NOT_EXPORTED`, and the command exits with 2.

## Upgrade from 0.1.0 to 0.2.0

Install the pinned commit from the [README](../README.md#install). Code for 0.1.0 (`9165c7a`) compiles and runs without a change: every id, all 208 React exports, each file in `svg/`, each sprite id and each entry stay.

Look at these points once:

1. **Drawings.** In React, 17 more icons draw a simpler form at 16 px and below. `gauge`, `pen-tool`, `pin-off`, `smartphone` and `source-wiki` are a little more open, and `shared-space` moved by less than 0.02 units. If you compare screenshots, update them.
2. **`opticalCenter` in `inventory.json`.** It is the centre of the ink now. The old value, the centre of the box, is in `boxCenter`. If you align with the old value, rename the field in your code.
3. **`sprite.svg`.** It takes no space on the page now, so you can remove a wrapper such as `<div hidden>`. The order of its symbols changed, and the ids did not.
4. **Stories.** While a story plays, the slot has one more child: your `<svg>`, hidden, and a moving copy after it. Look at CSS such as `:last-child` or `svg + svg` in that slot. Failures print one warning, or go to `onError`.
5. **`drawings.mjs` is gone.** It had no entry in `exports`, so no import could reach it. Use `icons.json`.
6. **Size.** A React app with 100 icons grows by about 3.5% after gzip. See [Performance](PERFORMANCE.md#sizes).

Then, if you use the whole `sprite.svg`, build one with only your icons. The [README](../README.md#or-use-it-in-html-vue-svelte-or-a-template) has the command.

### A fake DOM in your tests

`./motion` calls more DOM methods than before. A hand-made element in a test needs `querySelector`, `contains`, `parentNode`, `nextSibling`, `after` or `insertBefore`, `remove` (or `removeChild` on the parent), `getAttribute`, `setAttribute`, `removeAttribute`, `cloneNode`, and a `style` with `getPropertyValue`, `getPropertyPriority` and `setProperty`. If one that the story needs is missing, `play()` gives `null`, `onError` gets `stage-failed` and the element is as before. `stop()` and `dispose()` do not throw. A real browser needs nothing.

## Downgrade to 0.1.0

The library stores no data, so nothing is lost. Remove the new parts from your code first, then install the old commit:

```sh
npm install https://codeload.github.com/phil8-li/open-icon-library/tar.gz/9165c7a2023da943fdf1c4021238a51e8acc8adf
```

| You use | Under 0.1.0 | Do this first |
| --- | --- | --- |
| `./sprite`, `./search`, `./semantics.json`, `./history.json`, `./excluded.json` | `ERR_PACKAGE_PATH_NOT_EXPORTED` | Remove the import |
| `open-icons` | The command does not exist | Keep the sprite file that you built. It is plain SVG and still works |
| `onError` | Ignored, and failures are silent | |
| `#icon-<id>-16`, `--icon-stroke` | Not in `sprite.svg` | Keep your own sprite file, or use `#icon-<id>` |

In 0.1.0 a click that swaps an icon during its story can remove the whole React root. Do not use `./motion` there on such a button.

## Rollback inside this repository

To take back one 16 px master, delete `catalog/<id>/icon-16.svg`. If the release of `package.json#version` is closed in `history.json`, raise `version` first, because a closed release cannot change. Then run:

```sh
node scripts/sync-assets.mjs
node scripts/build-inventory.mjs
node scripts/build-history.mjs
node tools/aeo-gen.mjs
```

The id stays. A drawing present in the previous release appears under `removed` as `<id>@16`. A drawing introduced in the open release drops out of `added` instead. Run `node scripts/check-optics.mjs`: the primary drawing must now pass at 12 and 16 px too, or it needs an exception.

To take back a whole change, revert its commit and run the same four commands. Never edit a closed release in `history.json`.
