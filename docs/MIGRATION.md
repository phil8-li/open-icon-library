# Migration Guide

## Upgrading from `0.1.0` to `0.2.0`

Code written for `0.1.0` (`7a5bd00`) compiles and runs without source changes. Every `0.1.0` icon id, React export (208 exports, 33 reference-equal aliases), `svg/` file, `#icon-<name>` sprite symbol, and package subpath remains valid.

### Visible changes to review

1. **`sprite.svg` root element:** The root `<svg>` now carries `width="0" height="0" display="none" style="display:none" aria-hidden="true"` so inlining it creates 0 px of layout shift. Symbol order now follows `icons.json`. If you wrapped `sprite.svg` in `<div hidden>`, keeping the wrapper is harmless.
2. **Subset sprites:** Replace full `sprite.svg` inlining with `npx --no open-icons sprite --scan src --out public/icons.svg` to ship only used symbols. Pass `--compact` for `#icon-<name>-16` symbols and `--css-stroke` to control stroke width with `--icon-stroke`.
3. **`drawings.mjs` removed:** `drawings.mjs` was never listed in `package.json#exports` and has been removed from the archive. Use `icons.json` or `./icons/<name>` instead.
4. **Optical center field:** In `inventory.json`, `opticalCenter` is now the center of the ink. The previous bounding-box center is in `boxCenter`. Tools that relied on the old bounding-box number can switch from `icon.opticalCenter` to `icon.boxCenter`.

## Downgrading to `0.1.0`

This library stores no user data or persistent state. To roll back an application to `0.1.0`, reinstall the `0.1.0` commit tarball:

```sh
npm install https://codeload.github.com/phil8-li/open-icon-library/tar.gz/7a5bd004d5d39de3ba06283eeafe904f64bfc40d
```

### Entries unavailable in `0.1.0`

Code that imports any `0.2.0` entry will fail under `0.1.0` with `ERR_PACKAGE_PATH_NOT_EXPORTED` (or missing CLI command):

- `@phil8-li/open-icon-library/sprite`
- `@phil8-li/open-icon-library/history.json`
- `@phil8-li/open-icon-library/excluded.json`
- `@phil8-li/open-icon-library/search` and `@phil8-li/open-icon-library/semantics.json`
- `open-icons` CLI (`npx --no open-icons ...`)

Remove those imports or switch back to `sprite.svg` before downgrading.

## Rollback inside this repository

To revert a single icon's 16 px compact master, delete `svg/compact/<name>.svg`. If the release of `package.json#version` is closed in `history.json`, raise `version` first, because a closed release cannot change. Then run:

```sh
node scripts/sync-assets.mjs
node scripts/build-inventory.mjs
node scripts/build-history.mjs
```

This keeps the icon name intact and records `<name>@16` under `removed` in the open release of `history.json`. If you instead modify a Lucide icon's primary or 16 px drawing (rather than deleting the 16 px override), pass `--modified <name>` to `scripts/sync-assets.mjs`.
