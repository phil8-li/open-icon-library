# Troubleshooting

## `npm install @phil8-li/open-icon-library` returns HTTP 404

The package is not published on the public npm registry. Install from the pinned GitHub commit tarball listed in [README.md](../README.md).

## `ERR_PACKAGE_PATH_NOT_EXPORTED`

- Verify you installed a current pinned commit tarball (older pins before `7a5bd00` lacked `./icons/*`, `./motion`, `./stroke`, and `./inventory.json`; `0.1.0` lacks `./sprite`, `./history.json`, and `./excluded.json`).
- Check [docs/API.md](API.md) for the exact exported subpath names.

## TypeScript cannot resolve `@phil8-li/open-icon-library/react`

Set `"moduleResolution"` in `tsconfig.json` to `"bundler"`, `"node16"`, or `"nodenext"`. Classic `"node"` (`node10`) resolution ignores `package.json#exports`. If React types are missing, install `@types/react`.

## `open-icons sprite` warns about a dynamic icon name

When `--scan` sees `#icon-${...}` or `"#icon-" + ...`, static analysis cannot know which icons are rendered at run time. Pass those icon names explicitly alongside `--scan`:

```sh
npx --no open-icons sprite --scan src --names bell,check,triangle-alert --out public/icons.svg
```

## `SPRITE_UNKNOWN_ICON` or `SPRITE_EMPTY`

- `SPRITE_UNKNOWN_ICON`: Check the typo suggestions in the error message or search `icons.json`. Remember sprite symbols use kebab-case icon ids (`arrow-right`, not `ArrowRight`).
- `SPRITE_EMPTY`: Pass at least one name via `--names` or ensure `--scan` points to files containing `#icon-<name>` references.

## `open-icons sprite --check` exits `1`

The file at `--out` is missing or differs from the scanned/requested icon set. Re-run the exact same command without `--check` and commit the updated sprite.

## `sync-assets` rejects a changed Lucide drawing

`scripts/sync-assets.mjs` compares every `source: "lucide"` drawing against the last closed release in `history.json`.

- If you redrew the icon as original work: run `node scripts/sync-assets.mjs --authored <name>`.
- If you adjusted a Lucide drawing while keeping upstream attribution: run `node scripts/sync-assets.mjs --modified <name>` (records `upstream.changes`).

## `build-history` fails with `HISTORY_CLOSED`, `HISTORY_STALE`, or `HISTORY_REMOVED`

- `HISTORY_CLOSED`: Drawings changed while `package.json#version` still matches a closed release. Bump `"version"` in `package.json`, then run `node scripts/build-history.mjs`.
- `HISTORY_STALE`: Run `node scripts/build-history.mjs` after editing `svg/` files.
- `HISTORY_REMOVED`: An icon was deleted without being deprecated in an earlier closed release. Restore the SVG, or add an entry under `deprecated` in an earlier release before removing it in a later release.
