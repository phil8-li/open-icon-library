# Open Icon Library

The reusable interface glyphs extracted from Command Space. Browse the [SVG files](svg/), use the [sprite](sprite.svg), or look up a legacy component name in the [catalog](icons.json).

```sh
npm install https://codeload.github.com/phil8-li/open-icon-library/tar.gz/81779ac93a0605e38f51489b5f2ec0d268cf8c4f
```

```tsx
import { SearchIcon } from "@phil8-li/open-icon-library/react"

<button aria-label="Search"><SearchIcon size={16} /></button>
```

With plain HTML, inline the sprite once and use a symbol by name.

```html
<svg width="16" height="16" aria-hidden="true"><use href="#icon-search"></use></svg>
```

Action glyphs use a 24-unit grid, typically shown at 16 px. The file viewBox, paint and related states are recorded in the assets. Keep decorative icons hidden from assistive technology and give icon-only actions an accessible name. Open Design System owns interface icon sizing, layout and motion.

## Contributing

Add a reviewed SVG under `svg/`, run `node scripts/sync-assets.mjs` (pass `--authored <name>` when replacing a Lucide glyph with an original drawing) to regenerate `icons.json`, `sprite.svg` and `drawings.mjs`, and check with `node scripts/sync-assets.mjs --check`. Compare the glyph alongside its peers at 16 px. Run `npm test` to check coverage, sync and parity.

The [coverage map](coverage.json) accounts for each registered facade and product concept plus the authored marks used outside the registry. Grip and the filled paper plane have licensed alternatives. The [excluded inventory](excluded.json) records the original versions with unresolved provenance and eight third-party service identities. The Command Space brand mark lives in [Open Design System](https://github.com/phil8-li/open-design-system). Artwork lives in [Open Illustration](https://github.com/phil8-li/open-illustration).

[MIT license](LICENSE) for original work. Lucide and Feather drawings retain their [ISC and MIT notices](LICENSE-lucide.txt).

## Design skills

The [icon design skill](skills/open-icon-design/SKILL.md) is the starting point for drawing or refining a glyph. It covers the glyph brief, the 24-unit grid and keylines, the 2-unit stroke, signature squircle corners, terminals, 16 px pixel fitting, and the render → critique → fix → re-verify review loop. It is grounded in a measured [audit of this library](skills/open-icon-design/references/library-audit.md). Regenerate the audit with `node scripts/audit-icons.mjs --md audit.md --json audit.json`. Render review sheets with `node scripts/render-sheet.mjs --out sheet.png --grid svg/<name>.svg …`.

Four design-direction skills give the library distinct, original voices, each learned from a reference family's principles and never copied from its paths or logos:

- [Instagram-inspired](skills/icon-direction-instagram/SKILL.md): **primary**, the library's default voice
- [Threads-inspired](skills/icon-direction-threads/SKILL.md)
- [Edits-inspired](skills/icon-direction-edits/SKILL.md)
- [ChatGPT-inspired](skills/icon-direction-chatgpt/SKILL.md)

The [direction router](skills/open-icon-design/references/direction-router.md) explains which direction to use and how to keep the families apart. The [design directions page](http://localhost:8094/site/directions.html) compares every family's specimens (`site/directions/<family>/`) with the current library glyph at 16, 24 and 32 px on light and dark.

## Animation skill & specimen sheets

The [icon animation skill](skills/open-icon-animation/SKILL.md) defines the visual clarity invariants (16–32 px legibility, flat `currentColor` ink, constant stroke weight, geometric `<mask>` occlusion), storytelling framework, and organic real-life physics rules for all 175 animated glyphs under `site/engine/`. Render frame strips and run motion metrics with `node scripts/render-frames.mjs --analyze-only --all` or `node scripts/render-frames.mjs --out-dir /tmp/strips <names>`.

Run `python3 -m http.server 8094 --bind 127.0.0.1` from the repository root and open the [icon specimen sheet](http://localhost:8094/) or the [animated icon laboratory](http://localhost:8094/site/animated.html).

## Maintainer handoff

The /stroke entry computes a stroke for the actual view box without React. The React renderer shares that computation. Non-numeric CSS sizes keep their original stroke.

Read the [handoff](docs/HANDOFF.md), [requirements](docs/REQUIREMENTS.md) and [test guide](docs/TESTING.md).
