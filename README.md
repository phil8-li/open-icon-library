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

Add a reviewed SVG, record its source and license in the catalog, and update the corresponding sprite and React geometry when the glyph has React aliases. Compare the glyph alongside its peers at 16 px. Run `npm test` to check coverage and parity.

The [coverage map](coverage.json) accounts for each registered facade and product concept plus the authored marks used outside the registry. Grip and the filled paper plane have licensed alternatives. The [excluded inventory](excluded.json) records the original versions with unresolved provenance and eight third-party service identities. The Command Space brand mark lives in [Open Design System](https://github.com/phil8-li/open-design-system). Artwork lives in [Open Illustration](https://github.com/phil8-li/open-illustration).

[MIT license](LICENSE) for original work. Lucide and Feather drawings retain their [ISC and MIT notices](LICENSE-lucide.txt).

## Animation skill & specimen sheets

The [icon animation skill](skills/open-icon-animation/SKILL.md) defines the visual clarity invariants (16–32 px legibility, flat `currentColor` ink, constant stroke weight, geometric `<mask>` occlusion) and organic real-life physics rules for all 175 animated glyphs under `site/engine/`.

Run `python3 -m http.server 8094 --bind 127.0.0.1` from the repository root and open the [icon specimen sheet](http://localhost:8094/) or the [animated icon laboratory](http://localhost:8094/site/animated.html).
