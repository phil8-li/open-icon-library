# Troubleshooting

The codes of the runtime and of the command, with the action for each, are in [LIMITS.md](LIMITS.md).

## Install and import

### `npm install @phil8-li/open-icon-library` gives 404

The package is not on the npm registry. Use the address in the [README](../README.md#install).

### `ERR_PACKAGE_PATH_NOT_EXPORTED`

The installed commit has no such entry. Run `npm ls @phil8-li/open-icon-library` to see its version. Commits before `193b07c` lack at least one of `./icons/*`, `./motion`, `./stroke` and `./inventory.json`. Version 0.1.0 has no `./sprite`, `./search`, `./semantics.json`, `./history.json` and `./excluded.json`. There is no root entry either: import `…/react`, not the bare name.

### The installed folder is larger than the package

The pinned address is the archive of a whole commit, and npm unpacks all of it: the site, the tests and the skills too, about 3 MB. `exports` still hides them, and your bundle does not grow. To install only the package files, make the archive yourself from a clone of the commit you want:

```sh
git clone https://github.com/phil8-li/open-icon-library.git
cd open-icon-library
npm pack
```

Then keep the `.tgz` file in your project and install it with `npm install ./phil8-li-open-icon-library-0.2.0.tgz`.

### TypeScript cannot find `…/react`

Set `"moduleResolution"` to `"bundler"`, `"node16"` or `"nodenext"`. The old value `"node"` does not read `exports`. If only the React types are missing, install `@types/react`.

### `npx open-icons` asks to install something

The library is not installed in this folder. Answer no, and use `npx --no open-icons …`: it stops instead of downloading a package that is not ours.

## An icon does not show

| You see | Cause | Fix |
| --- | --- | --- |
| An empty square from `<use>` | The id is not in the sprite, or the sprite is not in the page | Look for `id="icon-<id>"` in the file. Then write `/icons.svg#icon-<id>` for a file, or `#icon-<id>` for a sprite inside the page |
| It works in the page but not from a file | Another origin | Serve the sprite from the same origin, or paste it into the page |
| `--icon-stroke` does nothing | The sprite was built without it | Build with `--css-stroke` |
| Blurred or closed at 16 px in a sprite | The primary drawing is used | Build with `--compact` and use `#icon-<id>-16` |
| The arrow points the wrong way in Arabic or Hebrew | Mirroring is off until you ask | [Right-to-left](ACCESSIBILITY.md#right-to-left-rtl-mirroring) |
| A story never starts | Reduced motion is on, the slot has no `<svg>`, or `loadStory()` gave `null` | Look at `onError`, at `prefersReducedMotion()` and at the return value of `play()` |

## In this repository

### `sync-assets` stops at a Lucide drawing

It compares each drawing with `source: "lucide"` to the last closed release. If you drew the icon anew, run `node scripts/sync-assets.mjs --authored <id>`. If you only adjusted it, run it with `--modified <id>`: the credit to Lucide stays, and `upstream.changes` notes the change.

### `HISTORY_CLOSED`, `HISTORY_STALE`, `HISTORY_REMOVED`, `HISTORY_DEPRECATED`

| Code | Cause | Fix |
| --- | --- | --- |
| `HISTORY_CLOSED` | A drawing changed, and the release of `package.json#version` is closed | Raise `version`, then run `node scripts/build-history.mjs` |
| `HISTORY_STALE` | `history.json` is behind `svg/`, or an earlier release is still open | Run `node scripts/build-history.mjs`, or close the earlier release |
| `HISTORY_REMOVED` | An icon is gone, and no earlier release deprecated it | Restore the SVG. [Deprecate it](../CONTRIBUTING.md#retire-an-icon) in one release and remove it in a later one |
| `HISTORY_DEPRECATED` | An entry under `deprecated` in the open release has an unknown id, an unusable `use` or no reason | Correct the entry that the message names |

### A check says that a generated file is old

| Check | Run |
| --- | --- |
| `sync-assets.mjs --check` | `node scripts/sync-assets.mjs` |
| `build-inventory.mjs --check` | `node scripts/build-inventory.mjs` |
| `aeo-gen.mjs --check` | `node tools/aeo-gen.mjs` |

### Tests cannot find `react`, `esbuild` or `typescript`

Run `npm ci`.
