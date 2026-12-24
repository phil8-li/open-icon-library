# Limits and errors

What the library does at its borders, and what your code should do then. Each error has a `code`, and its message starts with that code and names the fix.

## Errors

| Code | From | When | What to do |
| --- | --- | --- | --- |
| `SPRITE_EMPTY` | `createSprite`, `open-icons sprite` | No name was given | Pass at least one id. In the command: the message says how many files were scanned. Check that they contain a literal `#icon-<id>` |
| `SPRITE_UNKNOWN_ICON` | the same | A name is not in `icons` | Read `error.names`; the message suggests near names. Use the id (`arrow-right`), not the React name. Do not ship without the sprite: fail your build |
| `ICON_SEMANTICS_VERSION` | `createIconSearch` | The data is not an object, or its `schemaVersion` is not 1 | Load `semantics.json` from the same version of the package as `search.mjs` |
| `ICON_SEMANTICS_INVALID` | the same | A record that you added has no title, an unknown category, a wrong type, or points at an id that does not exist. Or its `sameAs` names an icon that has a `sameAs` too | Fix the record that the message names. Build the index at start-up, so that this fails there and not at the first query |
| `ICON_CATEGORY_UNKNOWN` | the search function, `open-icons find` | `category` is not in the data | Use an id from the list in the message |
| `story-load-failed` | `onError` of a motion controller | `loadStory()` threw or rejected | Log it. The icon stays still and the page works. The next `play()` tries again |
| `story-invalid` | the same | The loaded value has no `animate()` | Return `module.default`, not the module |
| `story-threw` | the same | The story or one of its callbacks threw | Fix the story. The icon is already back at rest |
| `stage-failed` | the same | The moving copy has no place, or a DOM method is missing | Give the `<svg>` a parent element. In a test with your own fake DOM, see [Migration](MIGRATION.md#a-fake-dom-in-your-tests) |

`createSprite` and `createIconSearch` throw. A motion controller never throws into your page: `play()` gives `null`, and `onError` gets the cause. If you create a `MotionStoryRun` yourself, its constructor, `start()`, `seek()` and `pause()` throw to you.

Under 0.1.0, or with a wrong subpath, Node throws `ERR_PACKAGE_PATH_NOT_EXPORTED`. [Troubleshooting](TROUBLESHOOTING.md) has that one, and the codes that only a maintainer sees.

## The command

| It says | Exit | What to do |
| --- | --- | --- |
| `icon name built at run time` | 0 | The sprite was built without that name. Add it with `--names` |
| `not scanned: ... links; ... files over 2 MB` | 0 | A folder scan left these files out. If one of them names an icon, name that file after `--scan` |
| `No icons matched` | 1 | Try one plain object or action. With `--json`, standard output is `[]` |
| `scan path does not exist`, `failed to read`, `cannot scan` | 1 | Fix the path. Nothing was written |
| `failed to write` | 1 | Create the folder of `--out`, or free some space. The old file is unchanged |
| `scanned compact symbol missing from sprite` | 1 | Add `--compact`, or use `#icon-<id>` for an icon without a 16 px master |
| `stale` (with `--check`) | 1 | Run the same command without `--check` and commit the file |

## Limits

| Part | Limit |
| --- | --- |
| Search query | The first 200 characters and 16 words count. The rest is ignored. A query without a word gives `[]` |
| Search `limit` | 1 to 50, default 10. A larger number gives 50, and a value that is not a number gives 10. The command refuses other numbers with exit code 2 |
| Search for something that the catalog lacks | Gives the nearest icon, which is a wrong one. [How to see it](SEARCH.md#when-no-icon-fits) |
| Search language | English words, British and American. Words in other scripts work when you add them |
| Sprite scan | Inside a folder: files up to 2 MB of the [listed types](API.md#the-open-icons-command), and no links. The command prints what it left out. A file that you name has no such limit |
| Sprite in another file | Same origin, as browsers ask for `<use>`. `--icon-stroke` needs `--css-stroke` |
| Full `sprite.svg` | Primary drawings only: no 16 px masters and no `--icon-stroke` |
| React `size` | `0`, negative numbers and CSS lengths never choose the 16 px master |
| Small sizes | Checked at 12, 16, 20, 24, 32, 48 and 64 px on whole pixels. [What is not checked](OPTICS.md#what-is-not-checked) |
| Motion warnings | At most 50 from one controller without `onError` |
| Motion slot | One story at a time in a slot, and one more child while it plays. [All motion limits](MOTION.md#limits) |

## What is stored

Nothing. The runtime entries read no file, send no request, use no storage and send no usage data. The two exceptions are yours: `loadStory()` is your function, and the `open-icons` command reads and writes the files that you name.

- After a crash there is nothing to repair. `--out` replaces the file in one step, so you have the old file or the new one.
- A motion story lives until it ends, you unbind it, or you call `dispose()`. Two story requests for one name share one load.
- The library holds no account, no permission and no user text. Labels, controls, focus and theme belong to your app.
