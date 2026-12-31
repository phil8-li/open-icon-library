# API reference

Every entry is an ES module. There is no root entry: import a subpath. `@phil8-li/open-icon-library` is shortened to `…` in the tables.
Error codes, limits and what to do about them are in [LIMITS.md](LIMITS.md).

| Entry | Public names | Needs React |
| --- | --- | --- |
| `…/react` | <!--fact:reactExports-->208<!--/fact--> named exports, types `IconProps`, `LucideIcon` | yes |
| `…/icons/<id>` | `default` and the React names of that icon | yes |
| `…/sprite` | `createSprite`, types `SpriteIcon`, `SpriteOptions` | no |
| `…/search` | `createIconSearch`, types `IconSemantics`, `IconRecord`, `IconMatch`, `IconSearch` | no |
| `…/search-packs` | `createPackSearch`, types `LanguagePack`, `PackSearch`, `PackResult`, `PackMatch`, `MatchReason`, `MatchStatus` | no |
| `…/packs/zh-CN` | `default`, a `LanguagePack` with Simplified Chinese words | no |
| `…/motion` | `createMotionController`, `MotionStoryRun`, `prefersReducedMotion`, and the types [below](#motion) | no |
| `…/stroke` | `resolveIconStroke`, `isPositive` | no |
| `…/svg/<id>.svg`, `…/svg/compact/<id>.svg` | the drawings as files | no |
| `…/sprite.svg` | all <!--fact:masterSvgs-->175<!--/fact--> primary drawings in one file | no |
| `…/icons.json`, `…/semantics.json`, `…/inventory.json`, `…/history.json`, `…/coverage.json`, `…/excluded.json`, `…/package.json` | [data](#data-files) | no |
| `open-icons` | the [command](#the-open-icons-command) | no |

One id gives all addresses of an icon: `…/icons/<id>`, `…/svg/<id>.svg`, `#icon-<id>`, and `#icon-<id>-16` for its 16 px master in a sprite. The React name does not always follow from the id: `find --json` prints it, and all names are in [ALIASES.md](ALIASES.md) and in `inventory.json`.

## React

```tsx
import Trash from "@phil8-li/open-icon-library/icons/trash-2"
import { ArrowRight, Search, type IconProps, type LucideIcon } from "@phil8-li/open-icon-library/react"

const small: IconProps = { size: 16 }

export function Row({ icon: Icon = Search }: { icon?: LucideIcon }) {
  return (
    <p>
      <Icon {...small} />
      <ArrowRight size={32} strokeWidth={2} absoluteStrokeWidth rtl />
      <Trash size={16} aria-label="Deleted" />
    </p>
  )
}
```

`…/react` and `…/icons/<id>` give the same component object. Without a bundler, `…/icons/<id>` loads one icon and `…/react` loads all <!--fact:masterSvgs-->175<!--/fact-->.

| Prop | Type | Default | Effect |
| --- | --- | --- | --- |
| `size` | `number \| string` | `24` | Sets `width` and `height`. From more than 0 to 16, an icon with a 16 px master draws that master. A CSS length such as `"1em"` keeps the primary drawing |
| `strokeWidth` | `number \| string` | the native width, 2 for most icons | In units of the drawing, not in pixels. A thicker line can close small holes |
| `absoluteStrokeWidth` | `boolean` | `false` | Keeps the line at `strokeWidth` pixels at any numeric `size` |
| `rtl` | `boolean` | `false` | Mirrors the drawing when the icon is one of the <!--fact:rtlMirrored-->27<!--/fact--> directional ones. No effect on the others |
| other SVG props, `ref` | `SVGProps<SVGSVGElement>` | | Go to the `<svg>`. `children` go after the drawing, for example a `<title>` |

An icon without a label, a role, a title or children gets `aria-hidden="true"`. With `aria-label` or `aria-labelledby` it gets `role="img"`. Every icon gets `focusable="false"`. See [Accessibility](ACCESSIBILITY.md).

## Sprite

`createSprite(icons, names, options?)` returns the text of an SVG file with one `<symbol>` for each name. It reads no file, so it also runs in a browser.

```js
import icons from "@phil8-li/open-icon-library/icons.json" with { type: "json" }
import { createSprite } from "@phil8-li/open-icon-library/sprite"

const svg = createSprite(icons, ["search", "gauge"], { compact: true, cssStroke: true })
console.log(svg.match(/id="[^"]+"/g).join(" ")) // id="icon-gauge" id="icon-gauge-16" id="icon-search"
```

- `icons`: `readonly SpriteIcon[]`, rows of `{ name, svg, compactSvg? }`. You can add rows of your own.
- `names`: any iterable of ids. With a literal catalog declared `as const` and an explicit size, TypeScript checks literal names against the catalog. Double names count once. The output follows the order of `icons`.
- `options.size`: `createSprite(icons, ["gauge"], { size: 16 })` emits only `icon-gauge-16`. Positive numeric sizes through 16 select a compact drawing when available. Omit size for primary symbols. Unknown ids fail the build.
- `spriteHref("gauge", 16, id => sprite.getElementById(id), true)` selects the fragment from mounted symbols. Pass a lookup for the actual subset. A missing name throws `SPRITE_UNKNOWN_ICON`. Pass `Boolean(icon.compactSvg)` as the fourth argument. Without it only the exact name is used.
- `options.compact`: wins over size and writes both the primary symbol and `#icon-<id>-16` for each icon that has a 16 px master.
- `options.cssStroke`: lets one use change its line width: `<svg style="--icon-stroke: 1.5"><use href="#icon-search"></use></svg>`. Lines inside a drawing that have a width of their own do not change.

`sprite.mjs` also exports `SPRITE_ROOT` and `spriteSymbol`. They are internal, and they can change without notice.

## Search

`createIconSearch(semantics)` returns `search(query, { limit, category })`. [SEARCH.md](SEARCH.md) has the types, the ranking and an example with your own words.

```js
import { createIconSearch } from "@phil8-li/open-icon-library/search"
import semantics from "@phil8-li/open-icon-library/semantics.json" with { type: "json" }

const search = createIconSearch(semantics)
console.log(search("throw this away", { limit: 1 })[0].id) // trash-2
```

### Search in other languages

`createPackSearch(semantics, { search, packs })` returns a `PackSearch`: `find(query, { limit, category })`. It takes the function from `createIconSearch`, so load a pack only when you need it. Each `LanguagePack` supplies word maps (`action`, `light`, `object`, `choice`, `missing`, optional single-character `root` morphemes, `alias`, `abbreviation`) and control lists (`skip`, `negate`, `resume`, `either`). The `PackResult` is an object and not an array: `{ status, matches, ambiguous, missing }`. `status` is a `MatchStatus`, and each `PackMatch` is an `IconMatch` with `direction` and a list of `MatchReason`. [Other languages](SEARCH.md#other-languages) explains the fields, the order and how to write a pack.

```js
import { createIconSearch } from "@phil8-li/open-icon-library/search"
import { createPackSearch } from "@phil8-li/open-icon-library/search-packs"
import zhCN from "@phil8-li/open-icon-library/packs/zh-CN"
import semantics from "@phil8-li/open-icon-library/semantics.json" with { type: "json" }

const find = createPackSearch(semantics, { search: createIconSearch(semantics), packs: [zhCN] })
console.log(find("返回上一页").matches[0].id) // arrow-left
```

## Motion

[MOTION.md](MOTION.md) explains which node belongs to whom, how a run ends, and shows a React example. This section lists the names.

`createMotionController(options?)` returns a `MotionController`. All options of `MotionControllerOptions` can be left out:

| Option | Default | Meaning |
| --- | --- | --- |
| `stories` | none | `Record` or `Map` from a name to a `MotionStory` |
| `loadStory` | none | `MotionStoryLoader`: `(name, signal) => story`, or a promise of it. `null` means that there is no story. A loaded story is kept |
| `playbackRate` | `1` | Speed, at least 0.05 |
| `intentMs` | `50` | How long the pointer must stay before a story starts |
| `clickHoldMs` | `500` | How long a story with `holds` stays when you play it with `releaseAfterHold` |
| `offscreenPolicy`, `hiddenPolicy` | `"pause"` | `MotionPolicy`: `"pause"` or `"stop"`, for an icon that is off screen or a tab that is hidden |
| `respectReducedMotion` | `true` | With reduced motion, `play()` gives `null`, and `play()` and `preload()` load no file |
| `observerOptions` | none | Options for the `IntersectionObserver` |
| `onError` | one `console.warn` for each code and name | Gets a `MotionError`: `{ code, story, slot, cause }`. `code` is a `MotionErrorCode` |

Methods of `MotionController`:

| Method | Result |
| --- | --- |
| `bind(host, slot, storyOrName, options?)` | A function that unbinds. `host` gets the pointer listeners and `slot` holds your `<svg>`. `MotionBindOptions`: `intentMs`, `clickHoldMs`, `hover: false` for no pointer listeners. A second `bind()` on one slot replaces the first |
| `play(slot, options?)` | A `MotionStoryRun`, a promise of one while the story loads, or `null` when nothing starts. The slot must be bound. `MotionPlayOptions`: `restart` (default `true`), `releaseAfterHold`, `seekMs`, `story` |
| `seek(slot, ms)` | Shows one moment and stops there, also with reduced motion. `"rest"` or `null` goes back to the resting icon |
| `stop(slot)`, `stopAll()` | Ends the run or all runs. The bindings stay |
| `pauseAll()`, `resumeAll()` | Stops and continues the clock of every run |
| `setPlaybackRate(rate)` | Also changes runs that play now |
| `registerStory(name, story)` | Adds or replaces a story |
| `preload(name)` | A promise of the story, or of `null` |
| `getStats()` | `MotionControllerStats`: `{ bindings, activeRuns, pendingLoads, observing }` |
| `dispose()`, `destroy()` | The same function twice. Unbinds everything. The controller cannot be used again |

A `MotionStory` is `{ duration?, holds?, animate(svg, run) }`. `duration` is 600 ms when you leave it out. With `holds: true` the story stays at its end until the pointer leaves, and then plays back 1.4 times as fast. `animate` gets the moving copy and a `MotionStoryRun`:

| Method of `MotionStoryRun` | Use |
| --- | --- |
| `track(el, tracks, duration?, options?)` | Moves an element. `MotionTracks`: functions of time in ms for `x`, `y`, `rotate`, `opacity` (`MotionTrackFn`). `MotionTrackOptions`: `delay`, `end` (`MotionTrackEnd`) |
| `waapi(el, keyframes, options?)` | Adds a Web Animation that follows the clock of the run. `MotionWaapiOptions`: `duration`, `delay`, `easing`, `fill` |
| `draw(el, options?)` | Draws a line along its path. `MotionDrawOptions`: `duration`, `delay`, `mode` (`"retract-draw"`, `"loop"`, `"appear"`), `ease` (`MotionEasing`: a `MotionEasingName` or a function) |
| `morph(options)` | Calls `onUpdate(progress, ms)` in each frame. `MotionMorphOptions`: `duration`, `delay`, `onUpdate`. Gives a `MotionMorphEntry` |
| `onTime(cb)`, `onHeld(cb)`, `onDone(cb)` | Adds a callback and gives a function that removes it. `onDone` gets a `MotionTerminalState`: `"finished"` or `"cancelled"` |
| `pause()`, `resume()`, `seek(ms)`, `cancel()` | Control the clock |
| `release(options?)`, `resumeForward()` | Plays a held story back, and forward again. `MotionReleaseOptions`: `force` |
| `setRate(rate)`, `renderAt(ms)`, `start()` | The controller calls these. You need them only for a run that you create yourself with `new MotionStoryRun(slot, svg, story, rate?, options?)` and `MotionStoryRunOptions` (`respectReducedMotion`, `leaveRate`) |

Useful fields to read: `state` (`MotionRunState`), `currentTime`, `duration`, `direction`, `stageSvg` and `originalSvg`. Add your own clean-up work to `cleanups`. The other fields in `motion.d.mts` are for the runtime.

`prefersReducedMotion()` gives the setting of the user, and `false` where there is no `window`.

## Stroke

`resolveIconStroke(size, strokeWidth = 2, absolute?, viewBoxWidth = 24)` gives the `stroke-width` for a line of `strokeWidth` pixels at that size. Use it when you draw icons without React.

```js
import { isPositive, resolveIconStroke } from "@phil8-li/open-icon-library/stroke"

console.log(resolveIconStroke(16, 2, true)) // 3
console.log(resolveIconStroke("1em", 2, true)) // 2, because a CSS length has no known size in pixels
console.log(isPositive("16"), isPositive("16px"), isPositive(0)) // true false false
```

`isPositive(value)` is the test for a usable size: a finite decimal number above zero, as a number or a string.

## Data files

```js
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import inventory from "@phil8-li/open-icon-library/inventory.json" with { type: "json" }

const file = fileURLToPath(import.meta.resolve("@phil8-li/open-icon-library/svg/search.svg"))
console.log(readFileSync(file, "utf8").startsWith("<svg"), inventory.aliases.SearchIcon.icon) // true search
```

| Entry | Content |
| --- | --- |
| `icons.json` | An array of <!--fact:masterSvgs-->175<!--/fact--> rows: `name`, `set`, `aliases`, `source` and `svg`. Some have `compactSvg`, `rtl` and `upstream`. `upstream.changes` says which drawings of a Lucide icon we adjusted |
| `semantics.json` | The words for search. Format in [SEARCH.md](SEARCH.md#data-format-semanticsjson) |
| `inventory.json` | One row for each icon with its files, React names, view box, paint, licence, mirror flag and [measured centre, ink and smallest readable size](OPTICS.md#what-ink-mass-is-and-what-it-is-not). Also `aliases`, `rtlMirrored`, `excluded` and `summary` |
| `history.json` | For each release: `version`, `date`, `commit`, and the drawings that were `added`, `redrawn` or `removed`. `deprecated` maps an id to `{ use, reason }`: take the icon in `use` instead. Each drawing has a digest: the first 16 hex digits of its SHA-256. `<id>@16` is a 16 px master. `date: null` is a release that is still open |
| `coverage.json` | 172 product concepts and the icon that stands for each |
| `excluded.json` | 10 concepts whose first drawing is left out, and the reason. 8 are marks of other services and have no icon. The other 2, `Grip` and `PaperPlaneFilled`, are old drawings that were replaced: use `grip` and `paper-plane-filled`. `coverage.json` and `inventory.json` have these ids as `replacement` |

## The `open-icons` command

```sh
npx --no open-icons find delete item --limit 3 --category actions --json
npx --no open-icons find 撤销编辑 --lang zh-CN
npx --no open-icons sprite --scan src --names bell --compact --css-stroke --out public/icons.svg
npx --no open-icons sprite --scan src --names bell --compact --css-stroke --out public/icons.svg --check
```

| `find` | |
| --- | --- |
| words | The request. All words together make one query |
| `--limit <n>` | 1 to 50, default 5 |
| `--category <id>` | One of `actions`, `communication`, `files`, `foundation`, `layout`, `navigation`, `status`, `tools` |
| `--json` | An array with `id`, `score`, `title`, `category`, `matched`, `react`, `module`, `svg`, `sprite`, and the hints of the record. `react` is the name to import from `…/react`. A deprecated icon has `deprecated` with the id to use |
| `--lang <id>` | Also reads the words of a language. The only id is `zh-CN`. With `--json` the output is the object `{ status, matches, ambiguous, missing }`, and each match also has `direction` and `reasons`. An open question or weak match is named on standard error in text mode, and missing concepts are named on standard error in both text and `--json` modes |

| `sprite` | |
| --- | --- |
| `--names <a,b>` | Ids. You can repeat the option |
| `--scan <path>...` | Files or folders. A path that you name is always read: any type, any size, also through a link. Inside a folder it reads `.html`, `.htm`, `.vue`, `.svelte`, `.astro`, `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.mts`, `.cts`, `.tsx`, `.mdx`, `.php`, `.erb`, `.twig` and `.hbs`. It leaves out `node_modules` and names that start with a dot. It also leaves out links, files over 2 MB and files of other types, and prints one line about them when an icon could be missing. It says nothing about a file that is over 2 MB and also of another type |
| `--out <file>` | Writes the file in one step, so a reader never sees half of it. The folder must exist. Without it the sprite goes to standard output |
| `--compact`, `--css-stroke` | The options of `createSprite` |
| `--check` | Writes nothing. Exits 1 when the file at `--out` is missing or different. Use it in CI with the same options as the build |

Exit code 0 means done. 1 means that the work failed, nothing matched, or `--check` found an old file. 2 means wrong options. Results go to standard output, and messages go to standard error.
