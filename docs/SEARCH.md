# Search

`./search` finds an icon from plain English words, and `./semantics.json` holds the words. Pickers, design tools and coding agents can use it without a network call.

## Quick start

### JavaScript and TypeScript

```js
import { createIconSearch } from "@phil8-li/open-icon-library/search"
import semantics from "@phil8-li/open-icon-library/semantics.json" with { type: "json" }

const search = createIconSearch(semantics)
const matches = search("warn about a problem", { limit: 5 })
// [{ id: "triangle-alert", score: 0.789718, matched: ["warn", "about", "problem"], record: { ... } }, ...]
```

`createIconSearch` takes the data as an argument rather than bundling it. Apps that only import `./react`, `./icons/*`, or `./motion` never load `search.mjs` or `semantics.json`, and hosts can merge their own icons or terminology into the catalog before building an index.

### Command line

```sh
npx --no open-icons find warn about a problem
```

It prints one icon on each line: id, score, title and the words that matched. [The command](API.md#the-open-icons-command) has the options.

## Data format (`semantics.json`)

`semantics.json` is a two-space indented JSON file with `schemaVersion: 1`, `categories` (8 category ids matching `site/catalog-meta.mjs`), and `icons` keyed by canonical icon id in code-point order:

```ts
export interface IconRecord {
  title: string
  category: string
  actions?: string[]
  objects?: string[]
  states?: string[]
  intents?: string[]
  label?: string
  direction?: "mirror"
  avoid?: { when: string; use: string }[]
  variants?: Record<string, string>
  sameAs?: string
}
```

Field conventions:

- **`actions`, `objects`, `states`, `intents`**: plain English descriptions of what the drawing depicts and what products use it for, including British and American spellings where common. Words already in the icon id are not repeated unnecessarily.
- **`label`**: suggested accessible name when the icon is used inside an icon-only control. The host remains responsible for labeling controls in context.
- **`direction: "mirror"`**: present on the exact 27 directional icons that carry `rtl: true` in `icons.json`.
- **`avoid`**: near-neighbour disambiguation hints (`{ when, use }`). The engine indexes each `avoid.when` phrase as an intent of the icon named in `use`, never on the icon that holds the `avoid` entry.
- **`variants`**: links explicit state drawings (`star`/`star-filled`, `pin`/`pin-filled`/`pin-off`, `paper-plane`/`paper-plane-filled`, `folder`/`folder-open`, `panel-left`/`panel-left-open`, `panel-right`/`panel-right-open`). `wifi-off` has no `variants` map because no base `wifi` glyph exists. **Disabled states are shown by the host with color or opacity, not with a separate drawing.**
- **`sameAs`**: marks the four pairs of identical drawings on the secondary name (`source-visualization` -> `bar-chart-3`, `source-diff` -> `file-code-2`, `workspace-folder` -> `folder`, `source-link` -> `link-2`). On a score tie, records without `sameAs` sort ahead of records with `sameAs`. It names the preferred id, so that record must not have a `sameAs` of its own.

## API reference

```ts
export interface IconSemantics {
  schemaVersion: 1
  categories: Record<string, string>
  icons: Record<string, IconRecord>
}

export interface IconMatch {
  id: string
  score: number
  matched: string[]
  record: IconRecord
}

export type IconSearch = (
  query: string,
  options?: { limit?: number; category?: string }
) => IconMatch[]

export declare function createIconSearch(semantics: IconSemantics): IconSearch
```

### Order

Results come by `score`, highest first. With equal scores, an icon without `sameAs` comes first, then the ids in code point order. The order is the same on every Node.js version and in every locale. `score` is from 0 to 1 and is good for the order within one query. It is not a probability, and two queries with the same score are not equally sure.

An empty query, a query of only small words such as "the", and a value that is not text give `[]`. [LIMITS.md](LIMITS.md) has the limits and the error codes.

The index is a snapshot. If you change the data later, call `createIconSearch` again.

### When no icon fits

Search gives the nearest icons. It does not say that the catalog lacks an icon. Call the first result **weak** when its `score` is under 0.5, or when a word of your request is missing from `matched`:

| Request | First result | Score | Weak | Why it is wrong |
| --- | --- | --- | --- | --- |
| `solar panel` | `sun` | 0.41 | yes | The record of the sun has no word "panel" |
| `rain` | `panel-left` | 0.25 | yes | "rain" is one letter away from "rail", a word for a side panel |
| `key` | `project-command` | 0.85 | no | It is the command key of a keyboard |

Of 84 things that the catalog lacks, 40 give no result, and 35 of the other 44 give a weak one. So 9 wrong results look good. The rule also doubts 51 of 443 right first results. `node scripts/search-eval.mjs` prints these counts.

So use the rule as a reason to look, not as a filter. Before you take an icon, read `title` and `objects` of its record, or look at the drawing. If no icon fits, use one of your own ([how to add it](#extending-with-host-data)) or a text label. Do not take the nearest one.

## Ranking model

1. **Normalization and stemming.** Text is NFKD-normalized with combining marks stripped, lowercased, and split on characters other than Unicode letters, numbers, and marks. Short grammatical stop words (`a`, `an`, `the`, `to`, `of`, `for`, `my`, `this`, `that`, `please`, `icon`, etc.) are dropped while meaningful short words (`on`, `off`, `up`, `down`, `in`, `out`, `back`, `no`, `not`, `at`) are kept. Both index and query tokens pass through the same lightweight English stemmer (`ies`/`ied` -> `y`, plural `s`/`es`, `-ing`/`-ed`, and silent `-e` on words of 5+ letters).
2. **Field weights.** `id` and `title` (`3.4`), `actions` (`3.0`), `objects` (`2.5`), `states` (`2.5`), `label` (`2.0`), incoming `avoid.when` (`2.0`), `intents` (`1.5`), and `category` (`0.5`). Multi-word entries in `actions`, `objects`, and `states` discount individual words (`0.8x`) so a standalone primary action outranks an incidental compound word until the full phrase matches.
3. **Match kinds.** Exact token (`1.0`), stem (`0.9`), 3+ letter prefix (`0.6`), and Damerau-Levenshtein edit-distance fallback (`0.4`, 1 edit up to 7 letters and 2 edits from 8 letters). The edit-distance check runs only when a query word has no exact, stem, or prefix match, and only against tokens sharing the same first character within length ±2.
4. **Score.** Each query word contributes its best field match multiplied by `log(1 + N / df)`, divided by the sum of query word rarities, scaled into `[0, 0.85]`. Matching the full normalized `id`/`title` or a multi-word field phrase adds up to `+0.2`, and the final score is clamped to `[0, 1]`.

A field-weighted BM25F scorer lives in `scripts/search-eval.mjs` as a control. Coverage ranking was chosen over BM25F because scores are naturally bounded in `[0, 1]`, multi-word phrase matches resolve near-neighbour confusions cleanly, and prefix/typo fallback handles incomplete or misspelled queries without an extra index.

## Extending with host data

Merge custom icons or product-specific vocabulary into a shallow copy before calling `createIconSearch`:

```js
import { createIconSearch } from "@phil8-li/open-icon-library/search"
import base from "@phil8-li/open-icon-library/semantics.json" with { type: "json" }

const search = createIconSearch({
  schemaVersion: 1,
  categories: { ...base.categories, billing: "Billing" },
  icons: {
    ...base.icons,
    bell: {
      ...base.icons.bell,
      objects: [...(base.icons.bell.objects ?? []), "pager"],
    },
    "custom-receipt": {
      title: "Receipt",
      category: "billing",
      actions: ["bill", "invoice"],
      objects: ["receipt", "payment"],
    },
  },
})
```

## Measure it

```sh
node scripts/search-eval.mjs
node --test test/search.test.mjs
```

The first command scores the sets in `test/fixtures/search/` and times the engine. The second one fails when a set falls below its limit: 95% in the first five for `tuning.tsv` and `blind.tsv`, 90% in the right order for `confusions.tsv`. The results are in [PERFORMANCE.md](PERFORMANCE.md#search-quality).

After you change words in `semantics.json`, add the request that made you do it to `tuning.tsv`, not to `blind.tsv`.

There are no brand names in the data, and the engine uses no language model.
