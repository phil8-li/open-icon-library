# Semantic Icon Search

Open Icon Library ships a machine-readable semantic catalog (`./semantics.json`) and a zero-dependency offline search engine (`./search`) so pickers, design tools, and coding agents can find icons from plain English words without a network call or language model.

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
open-icons find warn about a problem --limit 5
open-icons find delete item --category actions --json
```

Default output prints one match per line (`id`, `score`, `title`, and matched query words). `--json` prints a JSON array that includes deterministic package addresses for each match:

- `module`: `icons/<id>`
- `svg`: `svg/<id>.svg`
- `sprite`: `#icon-<id>`

Exit codes: `0` when one or more icons match (or `--help`), `1` when no icon matches or a category is unknown, and `2` for invalid arguments. With `--json`, a no-match run writes `[]` to stdout while still printing the hint to stderr and exiting `1`.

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
- **`sameAs`**: marks the four pairs of identical drawings on the secondary name (`source-visualization` -> `bar-chart-3`, `source-diff` -> `file-code-2`, `workspace-folder` -> `folder`, `source-link` -> `link-2`). On a score tie, records without `sameAs` sort ahead of records with `sameAs`.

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

### Limits and invariants

- Queries are truncated to the first **200 characters** and **16 non-stop words**.
- `options.limit` defaults to **10** and is clamped to **1..50** (`NaN` falls back to `10`).
- Empty, whitespace-only, stop-word-only, or non-string queries return `[]`.
- Results are ordered by `score` descending, then records without `sameAs` first, then `id` by UTF-16 code point (never `localeCompare`), so output is identical across Node versions and locales.
- `search.mjs` has zero imports and reads no network, clock, filesystem, or shared global state.

### Error codes

Every thrown `Error` sets `err.code` and starts `err.message` with `${code}:` followed by the cause and the fix:

| Code | Thrown by | Cause |
| --- | --- | --- |
| `ICON_SEMANTICS_VERSION` | `createIconSearch` | `semantics` is not an object or `schemaVersion` is not `1` |
| `ICON_SEMANTICS_INVALID` | `createIconSearch` | Missing `categories`/`icons`, empty `title`, unknown `category`, invalid field type, or dangling `avoid.use`, `variants`, or `sameAs` id |
| `ICON_CATEGORY_UNKNOWN` | `search` | `options.category` is not an own key of `semantics.categories` |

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

## Evaluation and known limitations

Run the evaluation and latency harness locally:

```sh
node scripts/search-eval.mjs
node --test test/search.test.mjs
```

`scripts/search-eval.mjs` measures Top 5 hit rate on `test/fixtures/search/tuning.tsv` (both coverage and BM25F control), disambiguation order on `test/fixtures/search/confusions.tsv`, blind-set Top 5 when `test/fixtures/search/blind.tsv` is present, index build latency (30 rounds), query latency at 175 icons and at 1,750 icons (1,000 queries after 100 warm-up), and minified+gzip asset sizes.

**Known limitations:**

- Vocabulary is English only (American and British spellings). Hosts that need other languages can merge localized terms into `semantics.json` at runtime.
- No neural embeddings or third-party brand names are included.
