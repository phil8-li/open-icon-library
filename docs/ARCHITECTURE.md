# Architecture

How the parts fit, who owns what, and which rules hold the library together. To change something, start with [AGENTS.md](../AGENTS.md).

## Data flow

```text
EDITED BY HAND                               GENERATED

catalog/<id>/                                svg/<id>.svg, svg/compact/<id>.svg
  icon.json ──────────┐                      icons.json, semantics.json
  icon.svg ───────────┤                      site/engine/stories/<group>.mjs
  icon-16.svg ────────┼─ sync-assets.mjs ──> categories in site/catalog-meta.mjs
  story.mjs ──────────┤                      sprite.svg, coverage.json (source)
catalog/_stories/ ────┤                      icons/<id>.mjs, icons/<id>.d.mts
history.json ─────────┘                      react.mjs, react.d.mts
        │                                          │
        │                                          v
        │              audit-icons.mjs + raster.mjs ── build-inventory.mjs ──> inventory.json
        └── build-history.mjs adds the digests of an open release to history.json

semantics.json ──(the caller passes it in)──> search.mjs ──(the caller passes it in)──> search-packs.mjs
packs/<language>.mjs ──(the caller passes it in)────────────────────────────────────────────^
icons.json ──────(the caller passes it in)──> sprite.mjs ──> a sprite with your icons
package.json + tools/{entity,catalog-text}.json + inventory.json + icons.json + stories + scripts/
    └── aeo-gen.mjs ──> site metadata, package description, catalog counts, marked documentation and tables
```

`sync-assets.mjs` gets the records from `build-from-records.mjs`, which checks them and renders each file in memory. `sync-assets.mjs` compares the result with the disk, and writes only what differs. It reads `history.json` for two reasons: a Lucide drawing that differs from the last closed release needs a decision about its credit, and the React types mark a deprecated icon.

## Runtime parts

| Part | Depends on | Job |
| --- | --- | --- |
| `icons/<id>.mjs` | `create-icon.mjs`, `stroke.mjs`, React | One component. The generator picks `createSimpleIcon` for a flat drawing with one master, and `createIcon` for a 16 px master, a mirror, groups or its own paint |
| `react.mjs` | all icon modules | Names only. A bundler drops what you do not import |
| `sprite.mjs`, `search.mjs`, `search-packs.mjs`, `packs/*.mjs`, `stroke.mjs`, `motion.mjs` | nothing | Each one stands alone |
| `bin/open-icons.mjs` | `sprite.mjs`, `search.mjs`, the JSON files | Reads and writes files, so that the runtime parts never do. Loads only the command that you run |

## Who owns what

| Owner | Owns |
| --- | --- |
| The library | Drawings, ids, React names, line scaling, the default ARIA attributes, the moving copy of a story |
| Your app | Labels, controls, focus, colour, text direction, where a sprite is served, story files, and every DOM node that you made |
| The repository only | The <!--fact:animatedStories-->179<!--/fact--> stories in `site/engine/`, the site, the 137 study drawings in `site/directions/`, the skills |

## Invariants

[AGENTS.md](../AGENTS.md#invariants) states each rule. This table says why it exists and what fails when it breaks.

| Rule | Reason | Guard |
| --- | --- | --- |
| I1 pure entries | An icon must work in Node, in a browser and under a strict content policy | `test/search.test.mjs`, `test/sprite.test.mjs`, `test/motion.test.mjs` import them without browser globals |
| I2 isolation | One icon must not carry the search data or the motion code | `test/tree-shaking.test.mjs` lists the modules in each bundle |
| I3 host nodes stay | React removes a node that it thinks is still there. In 0.1.0 a story moved that node, and one click could remove the whole React root | `test/motion-host.test.mjs`: 2,000 random sessions against a model of the slot |
| I4 old names stay | Products pin ids for years | `test/compat.test.mjs` with `test/fixtures/contract-0.1.0.json` |
| I5 checked drawings | A closed hole at 12 px is easy to miss by eye | `scripts/check-optics.mjs`, `test/optics.test.mjs` |
| I6 sources only | A build from a fresh clone must give the same bytes | `test/single-source.test.mjs` builds from the records alone and compares every file. `test/history.test.mjs` builds twice without git and without old output |
| I7 one owner for a rule | Two copies of a rule differ after some time | `test/integration.test.mjs` compares the parts |

## One icon, one record

| Part of the record | What it becomes |
| --- | --- |
| The name of the folder | The id everywhere |
| `icon.svg`, `icon-16.svg` | `svg/`, `svg/compact/`, the sprite, both drawings of the React component |
| `set`, `aliases`, `source`, `upstream`, `rtl` | A row of `icons.json`, the React names, the mirror list in `inventory.json` |
| `meaning` | An entry of `semantics.json` and the category on the site. `rtl` adds `direction` |
| `story.mjs`, `story.group` | An entry of `site/engine/stories/<group>.mjs`, with the imports that it needs |

- **`story.mjs` is one entry of a bigger file.** Helpers of the group stand in `catalog/_stories/<group>.head.mjs`. A helper from `story-builders.mjs` that the group does not import comes from an `import` line in `story.mjs`. A call of a helper that nobody imports stops the build.
- **`story.order` keeps the first icons where they were**, preserving the published drawings and modules. The original migration omitted four personal attribution comments in repository-only stories. The hover snapshot already includes that cleanup. A new story omits it and lands by id.
- **What is not in a record:** Chinese words (`packs/zh-CN.mjs`), licence notices, optics exceptions, the concepts of `coverage.json`, and `history.json`, which keeps the past and cannot be made from the present.

[CONTRIBUTING.md](../CONTRIBUTING.md#example-a-new-icon) has a complete record and the list of files that nobody edits any more. `node tools/bench-records.mjs` measures a catalog of 1,750 icons.

## Decisions

- **A record is a folder, not one big file.** Drawing tools open the SVG, `node --check` reads the story, and two people can add icons without a conflict. The cost is about 550 small files. They stay out of the package, and `.gitattributes` keeps them out of the archive of a commit.
- **Search takes its data as an argument.** The cost is visible in your bundle, and you can add your own icons. An entry with the data inside would hide 88 kB.
- **Search ranks by the share of the request that a record covers.** BM25F, the usual formula, stays in `scripts/search-eval.mjs` as a control. It found 99.67% on the tuning set, against 100%.
- **A language is a pack beside the English search, not a part of it.** Nobody pays for a language that they do not load, and the English results cannot change. The cost is a second function with an object as its answer.
- **A Chinese request without an icon gives no icon.** Pause names stop and play as related, and does not return them. A wrong icon that looks sure is worse than none.
- **A story plays on a copy beside your icon.** To move the icon itself would change nodes that React owns. The cost is one more child in the slot.
- **The geometry check has its own small rasteriser.** A browser in CI is a large download, and its pixels change with each version. The rasteriser was compared with Chromium on the 194 drawings of 0.2.0.
- **A closed release cannot change its drawings.** Before 0.2.0, one version number stood for several different sets of drawings.
- **No web component and no framework wrapper.** A sprite with `<use>` covers those cases.

[Open Design System](https://github.com/phil8-li/open-design-system) is a related project for size roles and tokens. Neither needs the other.
