# Proposal: `list-collapse` and `route`

The [roadmap](../ROADMAP.md) lists two names that do not fit their picture. This page shows a new drawing for each. Nothing is released: `catalog/list-collapse/` and `catalog/route/` are unchanged, and the maintainer decides.

| Name | Now | Proposed |
| --- | --- | --- |
| `list-collapse` | Four corners that point inward. It reads as "leave full screen", and its record has that title | [list-collapse.svg](list-collapse.svg): two rows fold toward the row between them |
| `route` | A map pin on a map sheet. It reads as "place on a map" | [route.svg](route.svg): a winding path between two waypoints |

## Geometry

| | `list-collapse` now | `list-collapse` proposed | `route` now | `route` proposed |
| --- | --- | --- | --- | --- |
| Parts, in order | 4 paths, one for each corner | down chevron, up chevron, one path with three rows | pin, ring, map sheet | start ring, path, end ring |
| Centre-line span | 17u | 18u | 20u | 19u |
| Small details | 5.5u legs | chevrons 6u wide and 3u high, centred on the outer rows; rows at y 5, 12 and 19 as in `rows-3` | r2 ring in the pin | r2.5 rings, r3.5 turns |
| Points off the half-unit grid | 0% | 0% | 50% | 0% |
| 16 px master | none | not needed | yes | not needed |

Both proposals use 2u strokes, round ends and no fill.

## Measurements

From `checkOptics` and `audit-icons.mjs`, with each proposal added to the full library. `light` is best at 1 and `join` is best at 0; [OPTICS.md](../OPTICS.md#rules) has the limits.

| | `list-collapse` now | `list-collapse` proposed | `route` now | `route` proposed |
| --- | --- | --- | --- | --- |
| Ink coverage | 0.173 | 0.203 | 0.332 (16 px master 0.266) | 0.255 |
| Box centre, x and y | 0, 0 | 0, 0 | 0, 0 | 0, 0 |
| 12 px `light` / `join` | 1 / 0 | 1 / 0 | 1 / 0.393 (16 px master) | 0.94 / 0 |
| 16 px `light` / `join` | 1 / 0 | 1 / 0 | 1 / 0.095 (16 px master) | 1 / 0 |
| 20 px `light` / `join` | 1 / 0 | 1 / 0 | 0.759 / 0.31 | 1 / 0 |
| Optics findings | 0 | 0 | 0 | 0 |
| Audit flags | none | none | `off-grid`, `lucide` | none |

## At 16 px

- **`list-collapse`:** the two chevrons keep 3.5u of white to the full middle row. The short outer rows keep it clear of `list-checks`, which has two rows and check marks. At 12 px on a 1x screen the chevrons are small, but they do not touch the row.
- **`route`:** both rings stay open and the path has two clear turns. It no longer looks like `map-pin`. At 12 px on a 1x screen the middle of the path is softer than its sides, because it lies between two pixels.

## If the maintainer accepts

A new picture under a released name changes what an app shows after an update. The names, React exports and sprite ids stay in each case.

| Choice | Effect |
| --- | --- |
| Replace the drawings | The names fit. Apps that use `list-collapse` for "leave full screen", or `route` for a place, show a different idea after the update |
| Add the drawings under new names | No app changes. The two old names still do not fit, so their records should point to the new ones |
| Keep both as they are | No work, and the roadmap item stays open |

For apps, new names are the safer choice. To replace a drawing:

1. Raise the version if the current release is closed, and add a step to [MIGRATION.md](../MIGRATION.md).
2. Rewrite the `meaning` block. `list-collapse` has the title "Exit fullscreen" and its search words. If they move to another icon, "leave full screen" still needs an answer in search.
3. Rewrite both stories. The one for `list-collapse` needs four paths and does nothing with fewer. The one for `route` moves the pin and its ring.
4. For `route`, remove `icon-16.svg` and settle the source. A path that winds between two rings is a common picture for a route, so run the [similarity check](../../skills/open-icon-design/references/originality-and-provenance.md) before the record says `authored`.
5. Generate, then run the tests and review a sheet at 12, 16, 20 and 24 px.
