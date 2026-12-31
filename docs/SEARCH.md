# Search

`./search` finds an icon from plain English words, and `./semantics.json` holds the words. Pickers, design tools and coding agents can use it without a network call.

## Quick start

### JavaScript and TypeScript

```js
import { createIconSearch } from "@phil8-li/open-icon-library/search"
import semantics from "@phil8-li/open-icon-library/semantics.json" with { type: "json" }

const search = createIconSearch(semantics)
const matches = search("warn about a problem", { limit: 5 })
// [{ id: "triangle-alert", score: 0.789719, matched: ["warn", "about", "problem"], record: { ... } }, ...]
```

`createIconSearch` takes the data as an argument rather than bundling it. Apps that only import `./react`, `./icons/*`, or `./motion` never load `search.mjs` or `semantics.json`, and hosts can merge their own icons or terminology into the catalog before building an index.

### Command line

```sh
npx --no open-icons find warn about a problem
```

Each result line shows the id, score, title and matching words. The last line is a React import for the top match. Use `--json` for structured results. [The command](API.md#the-open-icons-command) has the options.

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
- **`direction: "mirror"`**: present on the exact <!--fact:rtlMirrored-->27<!--/fact--> directional icons that carry `rtl: true` in `icons.json`.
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

Of 84 things that the catalog lacks, 40 give no result, and 35 of the other 44 give a weak one. So 9 wrong results look good. The rule also doubts 54 of 455 right first results. `node scripts/search-eval.mjs` prints these counts.

So use the rule as a reason to look, not as a filter. Before you take an icon, read `title` and `objects` of its record, or look at the drawing. If no icon fits, use one of your own ([how to add it](#extending-with-host-data)) or a text label. Do not take the nearest one.

## Ranking model

1. **Normalization and stemming.** Text is NFKD-normalized with combining marks stripped, lowercased, and split on characters other than Unicode letters, numbers, and marks. Short grammatical stop words (`a`, `an`, `the`, `to`, `of`, `for`, `my`, `this`, `that`, `please`, `icon`, etc.) are dropped while meaningful short words (`on`, `off`, `up`, `down`, `in`, `out`, `back`, `no`, `not`, `at`) are kept. Both index and query tokens pass through the same lightweight English stemmer (`ies`/`ied` -> `y`, plural `s`/`es`, `-ing`/`-ed`, and silent `-e` on words of 5+ letters).
2. **Field weights.** `id` and `title` (`3.4`), `actions` (`3.0`), `objects` (`2.5`), `states` (`2.5`), `label` (`2.0`), incoming `avoid.when` (`2.0`), `intents` (`1.5`), and `category` (`0.5`). Multi-word entries in `actions`, `objects`, and `states` discount individual words (`0.8x`) so a standalone primary action outranks an incidental compound word until the full phrase matches.
3. **Match kinds.** Exact token (`1.0`), stem (`0.9`), 3+ letter prefix (`0.6`), and Damerau-Levenshtein edit-distance fallback (`0.4`, 1 edit up to 7 letters and 2 edits from 8 letters). The edit-distance check runs only when a query word has no exact, stem, or prefix match, and only against tokens sharing the same first character within length ±2.
4. **Score.** Each query word contributes its best field match multiplied by `log(1 + N / df)`, divided by the sum of query word rarities, scaled into `[0, 0.85]`. Matching the full normalized `id`/`title` or a multi-word field phrase adds up to `+0.2`, and the final score is clamped to `[0, 1]`.

A field-weighted BM25F scorer lives in `scripts/search-eval.mjs` as a control. Coverage ranking was chosen over BM25F because scores are naturally bounded in `[0, 1]`, multi-word phrase matches resolve near-neighbour confusions cleanly, and prefix/typo fallback handles incomplete or misspelled queries without an extra index.

## Other languages

`./search` knows English words. `./search-packs` adds the words of other languages from **packs**, and `./packs/zh-CN` is the first pack: Simplified Chinese, with traditional characters and common regional words. Both are new in 0.3.0. An app that does not import them does not load them.

```js
import { createIconSearch } from "@phil8-li/open-icon-library/search"
import { createPackSearch } from "@phil8-li/open-icon-library/search-packs"
import semantics from "@phil8-li/open-icon-library/semantics.json" with { type: "json" }

const search = createIconSearch(semantics)
const { default: zhCN } = await import("@phil8-li/open-icon-library/packs/zh-CN")
const find = createPackSearch(semantics, { search, packs: [zhCN] })

const { status, matches } = find("撤销编辑")
console.log(status, matches[0].id, matches[0].reasons) // match rotate-ccw [ { kind: 'action', term: '撤销' } ]
console.log(find("删除还是移除").ambiguous) // [ 'minus-circle', 'trash-2' ]
console.log(find("打印").missing) // [ { term: '打印', nearest: [] } ]
```

In a terminal: `npx --no open-icons find 撤销编辑 --lang zh-CN`.

To unload a pack, build the function again without it, or call the old `search`. There is no global state. With `packs: []` the rows, scores and order are those of `search`.

### The answer

| Field | Content |
| --- | --- |
| `status` | `match`: the words fit. `ambiguous`: several icons fit equally, so ask the user. `weak`: look before you use it, because the first score is under 0.5 or a part of the request has no icon. `no-match`: `matches` is empty |
| `matches` | The rows of `./search`, each with `direction` and `reasons` |
| `ambiguous` | The ids that fit equally, also those after `limit`. Empty with any other status |
| `missing` | Concepts that no icon shows, such as print and mute. `nearest` has related ids for a person to read. **Do not draw them as the answer:** a stop icon is never the answer for pause, and a nearby icon is not a missing concept |

`direction` is `mirror` for the <!--fact:rtlMirrored-->27<!--/fact--> icons that flip in a layout from right to left, and `keep` for all others. Undo, redo, pause, stop, refresh, the clock, the magnifying glass and the check mark never flip.

Each reason has the `kind` of the word (`action`, `light`, `object`, `choice`, `root`, `related` or `english`) and its `term`. When the user typed something else, `from` has it, and `via` says how it led to the term: `alias`, `abbreviation` or `english`.

A score is good for the order in one answer. It is not a probability, and you cannot compare it with a score of `./search`.

### How a request is read

1. The first 200 characters go through NFKC, small letters and the `fold` table. Runs of whitespace collapse to one space and are trimmed before spaces between Chinese characters are dropped.
2. Without a Chinese character, abbreviations are written out and the English search answers. A row stays out when its only matched words have three letters or fewer and start no known word, so `ＡＢＣ` gives nothing. Missing concepts such as `print` or `mute` mark the status `weak` (keeping the English rows), and tied top scores on a `choice` alias such as `cancel` mark the status `ambiguous`. English-only queries do not parse `not` or `or` clauses.
3. In Chinese text the longest known term is taken first, from left to right. `取消固定` is one term and not `取消`. English words go to the English search; an unknown Chinese prefix with only a non-action English noun (`地铁 ticket`, `火星飞船 file`) drops to `no-match`. Unmatched Han characters fall back to optional single-character `root` morphemes only when guarded by a directional prefix (`往`/`朝`/`向`), another Chinese pack span, two agreeing roots (`查寻`, `标星`, `改写`), or a trailing resultative complement with zero unknown characters (`删去`, `存好`, `锁住`, `停掉`), scored at `0.75` so they never outrank explicit full words.
4. After a word such as `不要`, negated terms are excluded up to a `resume` word (`而是`, `要`, `只`) or punctuation. When a negated clause has a verb, only the verb is excluded so a resumed clause can still affirm a repeated object (`不是上传附件而是添加附件` gives `paperclip`). Without a verb, the negated object itself is excluded (`不要附件` gives `no-match`).
5. `还是`, `或` and `/` split the request into alternatives, and each keeps its primary icon (a single verb governing two coordinated objects, such as `上传图片或视频`, stays one request; `附件还是搜索` stays `ambiguous`). Under a `category` filter, a demoted secondary icon far below the top score does not create false ambiguity.
6. The first verb leads. Things after it add up to 0.30 for an icon that they also name, so a helper never ties or overtakes the primary icon. With a light verb such as `添加`, or without a verb, the last thing leads: `添加附件` is the paperclip, and `图片文件夹` is a folder. When a clause has both a verb and an object (such as `删除这个文件`, `编辑当前文档`, or `新建一个文件夹`), a compound bridge lookup on the English index surfaces dedicated compound icons (`file-x-2`, `file-pen`, `folder-plus`) alongside the lead without breaking primary-action priority.
7. A direct term counts 1, an alias or an English word 0.95, an abbreviation 0.9, and a single-character `root` 0.75. The second and later icons of a term count 0.65. Unknown characters lower the score (capped gently on action leads for conversational sentences, and kept strict after a standalone object so `手机壳` gives `no-match`). Rows under 0.5 stay out, or under 0.4 when a verb leads.
8. Broad single-term lookups with `status: "match"` and fewer than 3 hits backfill up to 3 related neighbors from icon variants, curated `avoid` neighbors, and the English index, scored at most `0.62×` the top score and tagged `{ kind: "related", term, via: "english" }`. Multi-span qualified phrases (such as `撤销编辑`) do not backfill.
9. The order is by score, then icons without `sameAs`, then ids by code point.

There is no guess for a Chinese typing mistake, because one other character often makes another real word. Known mistakes such as `撤消` are aliases.

### Write a pack

A pack is a plain object, so it can live in your app. `search-packs.d.mts` has the type `LanguagePack`.

| Field | Content |
| --- | --- |
| `schemaVersion`, `locale` | `1`, and a tag such as `zh-CN` |
| `action`, `light`, `object` | A word and its icon ids in one string, best first: `{ 保存: "save" }`. `light` is a verb that says little without its thing: add, open, view |
| `choice` | A word with several equal meanings. The status is `ambiguous` |
| `missing` | A concept without an icon, with related ids or an empty string |
| `root` | Single Han-character morphemes or directions (`{ 删: "trash-2", 左: "arrow-left chevron-left" }`), activated only under strict guards when full terms do not match |
| `alias` | Another way to write a term: `{ 撤消: "撤销" }` |
| `abbreviation` | A short Latin form and its English word: `{ del: "delete" }` |
| `fold` | Pairs of characters in one string: one to replace, then its replacement. Write all other fields with the replacement |
| `skip`, `negate`, `resume`, `either` | Lists of words: without meaning, "not", "but", "or" |

`createPackSearch` checks each pack and copies it. A mistake throws [`ICON_PACK_INVALID`](LIMITS.md#errors) and names the word. With two packs, the first one wins for a word that both have. The engine reads text with Chinese characters; a pack for another script needs a change of the engine.

The zh-CN pack was written with invented requests in `zh-probes.tsv`, `zh-confusions.tsv` and `zh-tuning.tsv`. **Nobody who speaks the language has judged it.** Its author did not read `zh-blind.tsv` or `zh-blind-v2.tsv`. Aggregate family scores from the first run on `zh-blind.tsv` informed subsequent hardening, so `zh-blind-v2.tsv` (and `zh-unrelated-v2.tsv`) serve as the independent post-hardening blind panel. If you add words because of a miss in either blind file, it is no longer blind. [The evaluation](../test/fixtures/search/zh-evaluation.md) explains the sets.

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
node --test test/search-packs.test.mjs
```

The first command scores the sets in `test/fixtures/search/` and times the engine. The second one fails when a set falls below its limit: 95% in the first five for `tuning.tsv` and `blind.tsv`, 90% in the right order for `confusions.tsv`. The results are in [PERFORMANCE.md](PERFORMANCE.md#search-quality).

After you change the words of an icon in `catalog/<id>/icon.json`, add the request that made you do it to `tuning.tsv`, not to `blind.tsv`.

There are no brand names in the data, and the engine uses no language model.
