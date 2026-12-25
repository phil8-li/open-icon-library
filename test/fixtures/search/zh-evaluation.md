# Synthetic multilingual search evaluation / 合成评测，非人工标注

These are invented tasks and expected answers, not traffic, human judgments or an estimate of user satisfaction.

Run `node tools/eval-multilingual.mjs` from the repository root. It writes a deterministic JSON snapshot to stdout. The default is the original English search on `semantics.json`. To compare another implementation, import `evaluateMultilingual(makeSearch)` from the same module. Supply a factory that returns a fresh `(query, { limit }) => matches` function. Use the same fixtures and do not tune on this report. Each result should include `id`, `score`, `matched`, `record` and optionally `reasons`.

## lexicon_exclusion_note

- `zh-blind.tsv` is the frozen answerable set, grouped by task rather than drawing. Its fifth column lists the literal held-out lexical roots. The other columns are task, query, acceptable IDs (comma-separated), and primary input family. Use the **same five columns** in `zh-tuning.tsv` for development examples. Do not reuse roots, including a root inside a longer phrase, a spelling variant or an inflected form. Do not tune to blind misses or generate a lexicon from any evaluation file.
- `zh-probes.tsv` is a separate, disclosed reproduction panel, not a holdout. `zh-confusions.tsv` tests preferred vs competing actions and direction. `zh-unrelated.tsv` tests no-result behavior. Their results can overlap with one another, so never pool their counts. `-` means **no results**: a stop square is not a pause button, nor is an undo arrow a redo button. `BAR` is a stress case with an alternative chart interpretation; it counts toward false recall even though a user's intended meaning is unknown.
- The runner checks the holdout against the disclosed sets and, when present, the tuning set. It verifies annotated roots against their actual spelling. It also compares every adjacent Han pair (including across spaces), plus Latin words by case, width, abbreviation and English stem. A fixture-local equivalence table covers script variants and selected spelling families. This conservative check can flag incidental pairs; change the development example, **not** the holdout. Review any new spellings by hand too: this is not a general Chinese segmenter or a test of runtime dictionary independence. A `tuningRows` count of zero means there was no development set to check.
- Keep the four input files frozen. The digest covers normalized line endings in the order blind, probes, confusions, unrelated. Choose a new evaluation version for future revisions.

## Reading the snapshot

`sets` reports each set separately, broken down by task and input family. Rates are counts and percentages; `null` denotes an empty denominator. Coverage counts any nonempty list on answerable rows. Top 1 and Top 3 count an acceptable ID in that prefix, **including misses in the denominator**. Ambiguity is the fraction of answerable rows whose first two scores differ by at most 0.05; it is not a judgment of user intent. False recall counts any returned candidate on negative rows. Order requires the first acceptable ID to appear before any rival within 50 results. A rank of zero means absent. Direction is checked against the drawing manifest, not inferred from the query language.

The initial order is probes, blind, unrelated, confusions, English. `determinism.order` is a zero-based Fisher–Yates permutation from seed `0x20261225`; the second pass uses a fresh index. The runner compares IDs through rank 50 and the complete reported Top 3 evidence per row. English ordering is compared with the frozen digest of all 544 rows from `tuning.tsv`, `blind.tsv` and `confusions.tsv`, not a Top 5 average. The runner deliberately rejects an empty search mock and collisions after script conversion, stemming and abbreviation expansion.

## English-only baseline

At the freeze, 13/166 blind queries produced candidates, 9 ranked an acceptable ID first, 12 in the first three, and 2 had close first and second scores. Seven of 52 negatives produced candidates. None of the 28 answerable contrasts matched; all three missing/negated controls correctly returned nothing.

Minimal traces with `createIconSearch(semantics)` and `{ limit: 1 }`:

- `搜索`: expected `search` under the multilingual goal, observed `[]`. This is a capability gap, not a violation of the English API. `文件 search` has the same first three IDs as `search` but a lower score and only `search` in `matched`.
- `ＡＢＣ`: expected no candidate under the noise criterion, observed `corner-radius`. Width normalization produces `abc`. With no stronger match the existing typo fallback admits both `arc` and `ab` (in `ab test`), one edit away. The runner isolates each term and then removes both. A reproduced false positive is a defect relative to this synthetic criterion, not evidence that width normalization itself is wrong.

Classifications distinguish observed behavior (`现有约定`), missing capability (`能力缺口`), reproduced negative-set defects (`已复现缺陷`) and unverified intent (`未验证`). Legacy evidence is limited to matched query tokens, not a claim that the original API exposes internal scoring paths.
