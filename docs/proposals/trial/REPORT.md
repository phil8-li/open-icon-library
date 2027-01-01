# Step 1 Trial Report: Three Fresh Agents Design New Icons

**Checked on:** 2027-01-01  
**Method:** Three fresh isolated agents ran in parallel with no prior conversation context, each given a single one-sentence prompt and only this repository (`skills/open-icon-design/SKILL.md`, `docs/ICON-PROGRAM.md`, `skills/open-icon-animation/SKILL.md`, and `scripts/icon-program/`). None of the three meanings existed in the catalog search (`key`, `scissors`, `hourglass`). All three outputs are kept here as proposals rather than released into `catalog/`.

## Summary

| Concept | Class | Time | Rounds | Misses | Optics & fit checks | Stranger test (`opus-5.6-high`) | Meaning test (`gpt-6.3-astra-high`) | Verdict |
| --- | --- | ---: | ---: | ---: | --- | --- | --- | --- |
| [`key`](key/icon.svg) | `diagonal` | 188.1 s | 1 | 1 | Pass (0 findings, no 16 px master needed) | Not picked ("None") | "Key" | **Pass** |
| [`scissors`](scissors/icon.svg) | `diagonal` | 237.9 s | 4 | 3 | Pass (0 findings, no 16 px master needed) | Not picked (judge picked existing `pen-tool`) | "Scissors" | **Pass** |
| [`hourglass`](hourglass/icon.svg) | `tall` | 196.1 s | 1 | 1 | Pass (0 findings, no 16 px master needed) | Not picked ("None") | "Hourglass" | **Pass** |

**Result:** **3 / 3 passed** (acceptance bar: at least 2 of 3).

## Exact Prompts, Ideas, and Misses

### 1. `key`
- **Prompt:** *"Read skills/open-icon-design/SKILL.md in this repository. Design a key icon that belongs to this set. Show me three ideas in a row with its neighbours before you finish one."*
- **Three ideas:**
  1. **Chosen (`idea-1.svg`):** 45-degree diagonal key (`diagonal` class) with circular bow at bottom-left, straight blade to top-right, and two stepped perpendicular bitting teeth. Matches `link-2` diagonal rhythm and `lock`/`shield-check` optical presence (`20 × 20 u`, 16.9% ink, `light = 1`, `join = 0` from 12 to 64 px).
  2. `idea-2.svg`: Horizontal modern key (`wide` class) with rounded-rect bow and downward teeth — visually flatter next to vertical peers.
  3. `idea-3.svg`: Vertical skeleton key (`tall` class) — narrower and less instantly key-like at 16 px on dark.
- **Misses (1):** The scaffolded `story.mjs` imported `timeline` (not exported by `story-builders.mjs`) and used a `catalog/<id>/` relative path (`../../site/engine/story-builders.mjs`); agent switched to `keys` and the proposal-relative path before verifying 6 runs of `playStory`.
- **Files:** `key/idea-1.svg`, `key/idea-2.svg`, `key/idea-3.svg`, `key/ideas-row.png`, `key/program.mjs`, `key/icon.svg`, `key/story.mjs`, `key/final-row.png`.

### 2. `scissors`
- **Prompt:** *"Read skills/open-icon-design/SKILL.md in this repository. Design a scissors icon (cut) that belongs to this set. Show me three ideas in a row with its neighbours before you finish one."*
- **Three ideas:**
  1. **Chosen (`idea-1.svg`):** Horizontal-right open shears with two `r = 3` finger rings and crossed blades opening right (`19.5 × 20 u`, 23.3% ink, `12 px light = 0.92`, `16 px light = 1.00`, `join = 0`).
  2. `idea-2.svg`: 45-degree diagonal craft shears with `r = 2.5` rings — tighter rings on dark at 16 px.
  3. `idea-3.svg`: Upright symmetric snip shears — less conventional for a UI cut toolbar action.
- **Misses (3):**
  1. Round 1 `icon:fit` refused `19 × 19 u` as `ICON_TOO_SMALL` for `diagonal` (`19.5–22 u`); expanded rings to `cy = 6 / 18` and tips to `x = 21` (`19.5 × 20 u`).
  2. Rounds 1–3: `clearOf` on circle bounds caused `ICON_OFF_GRID` on `bottomRing.cy`; switched to declarative `offsetFrom` `topRing.center` (`dy: 12`) to stay on the 0.5u grid.
  3. Same `story-scaffold.mjs` `timeline` import miss as above; fixed to `keys`.
- **Files:** `scissors/idea-1.svg`, `scissors/idea-2.svg`, `scissors/idea-3.svg`, `scissors/ideas-row.png`, `scissors/program.mjs`, `scissors/icon.svg`, `scissors/story.mjs`, `scissors/final-row.png`.

### 3. `hourglass`
- **Prompt:** *"Read skills/open-icon-design/SKILL.md in this repository. Design an hourglass icon (waiting/timer) that belongs to this set. Show me three ideas in a row with its neighbours before you finish one."*
- **Three ideas:**
  1. **Chosen (`idea-1.svg`):** Framed curved-bulb hourglass with horizontal caps at `y = 2.5 / 21.5` and smooth S-curved glass chambers (`15 × 21 u`, 24.3% ink, `light = 1`, `join = 0` from 12 to 64 px).
  2. `idea-2.svg`: Frameless vessel with falling sand dot — tighter at 16 px dark and closer to a figure-8.
  3. `idea-3.svg`: Geometric funnel with solid sand mound — lower chamber felt heavier on dark at 16 px.
- **Misses (1):** Same `story-scaffold.mjs` `timeline` import miss; fixed to `keys` before verifying 6 runs of `playStory`.
- **Files:** `hourglass/idea-1.svg`, `hourglass/idea-2.svg`, `hourglass/idea-3.svg`, `hourglass/ideas-row.png`, `hourglass/program.mjs`, `hourglass/icon.svg`, `hourglass/story.mjs`, `hourglass/final-row.png`.

## Blind Judge Transcripts (Verbatim)

### Stranger check (`opus-5.6-high`, shown only anonymous 5-icon rows at 16/20/24 px light & dark, no labels)
> - Group 1 (lock, sign-in, key, shield, link): None. Stroke weight, round caps and corners all match.
> - Group 2 (copy, scissors, pencil, trash, pen nib): Position 5, the pen nib. It is narrower and smaller than its neighbours, and its collar, ring and slit are packed into a small body, so at 20 and 24 px it looks darker and heavier. Its corners also look tighter and more faceted. At 16 px it becomes a simpler drawing (loose bar on top, no ring), so it doesn't quite look like the same icon across sizes. The other four are open and airy.
> - Group 3 (clock, history, calendar, hourglass, spinner): None. The closest to standing out is position 3, the calendar: its six dots make it the busiest, most visibly at 16 px. Its stroke and corners still match, so I read that as density, not a different set.

### Meaning check (`gpt-6.3-astra-high`, shown only isolated icons 1–3 at 16/20/24 px light & dark, no labels)
> Icon 1: Key. Icon 2: Scissors. Icon 3: Hourglass.

## Tooling Fix Triggered by the Trial

All three agents hit the same defect in `scripts/icon-program/story-scaffold.mjs` (importing `timeline` instead of `keys` from `site/engine/story-builders.mjs`). That import was fixed immediately so future scaffolded stories import real `story-builders.mjs` exports directly.
