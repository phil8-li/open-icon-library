# Accessibility and RTL Guide

`@phil8-li/open-icon-library` renders plain monochrome `<svg>` elements. The **host application** owns interactive controls, accessible labels, tooltips, product aliases, and theme styling.

## Decorative icons (`aria-hidden`)

When an icon sits beside visible text or inside an already-labeled control, hide the `<svg>` from assistive technology so screen readers do not announce redundant or unlabeled graphics.

In React, components treat `aria-label`, `aria-labelledby`, `role`, and `title` values of `undefined`, `null`, or `""` (as well as falsy `children` like `null`, `undefined`, `false`, or `""`) as absent, and automatically apply `aria-hidden="true"` and `focusable="false"`.

```tsx
import { Search } from "@phil8-li/open-icon-library/react"

<a href="/search">
  <Search size={16} />
  <span>Search</span>
</a>
```

With plain inline SVG:

```html
<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <!-- paths -->
</svg>
```

## Small sizes

The <!--fact:compactMasters-->22<!--/fact--> dense icons have a simpler drawing for 16 px and below. The files are in [`svg/compact/`](../svg/compact), and `inventory.json` names them in `compactSvgPath`. React components switch by themselves. With plain SVG, use the compact file at 16 px or less. In a sprite, build with `--compact` and use `#icon-<id>-16`. `readableFrom` in `inventory.json` gives the smallest size at which each icon keeps its counters and gaps on a 1x screen; [the optics rules](OPTICS.md) say how it is measured.

## Icon-only controls (host-owned `<button aria-label>`)

Never attach click handlers or `aria-label` only to an `<svg>` when rendering an interactive action. Put the accessible name on the native `<button>` (or `<a>`) and keep the icon decorative.

```tsx
import { Settings } from "@phil8-li/open-icon-library/react"

<button type="button" aria-label="Open settings">
  <Settings size={16} />
</button>
```

Do not put `aria-label` on a generic `<div>` or `<span>` without a semantic `role` and full keyboard support.

## Keyboard focus and `focusable="false"`

Icons are not interactive focus stops. Set `focusable="false"` on `<svg>` elements (emitted automatically by the React helpers) and never add `tabIndex={0}` to a decorative icon. Keyboard focus belongs on the enclosing `<button>`, `<a>`, or form control, paired with a visible `:focus-visible` ring owned by the host stylesheet.

## Standalone informative icons (`role="img"`)

When a non-interactive icon conveys meaning that is not repeated in nearby text (such as a status badge in a table cell), supply `aria-label` or `aria-labelledby` (or a `<title>` child). React components automatically set `role="img"` and `focusable="false"` and omit `aria-hidden` whenever `aria-label` or `aria-labelledby` is non-empty and no explicit `role` is passed.

```tsx
import { CircleCheck } from "@phil8-li/open-icon-library/react"

<CircleCheck size={16} aria-label="Verified" />
```

## SVG sprite `<use>` accessibility

The sprite itself is hidden from assistive technology and takes no space. Reference a symbol with `aria-hidden="true"` and `focusable="false"` when decorative:

```html
<button type="button" aria-label="Close dialog">
  <svg width="16" height="16" aria-hidden="true" focusable="false">
    <use href="#icon-x"></use>
  </svg>
</button>
```

For a standalone informative sprite icon, put `role="img"` and `aria-label` on the outer `<svg>`:

```html
<svg width="16" height="16" role="img" aria-label="Warning" focusable="false">
  <use href="#icon-triangle-alert"></use>
</svg>
```

## Right-to-left (RTL) mirroring

Only **directional** icons flip in RTL layouts (<!--fact:rtlMirrored-->27<!--/fact--> of <!--fact:masterSvgs-->175<!--/fact--> glyphs). The canonical list is published in `inventory.json` under `rtlMirrored` and as a per-icon `rtl: true` boolean.

<!-- AEO:RTL:START -->
### Canonical 27 RTL-mirrorable icons

`arrow-left`, `arrow-right`, `arrow-up-right`, `chat-collapse`, `chat-expand`, `chevron-left`, `chevron-right`, `columns-2`, `content-quote`, `corner-down-left`, `corner-up-left`, `disclosure-caret`, `download-chevron`, `external-link`, `file-text`, `layout-template`, `panel-left`, `panel-left-open`, `panel-right`, `panel-right-open`, `paper-plane`, `paper-plane-filled`, `sign-in-door`, `source-app-doc`, `source-dashboard`, `table-2`, `ui-text-scale`.
<!-- AEO:RTL:END -->

### Icons that must NOT be mirrored

Do **not** blindly apply `transform: scaleX(-1)` to every icon in `[dir="rtl"]`. Keep these unchanged:

- **Universal symbols and checkmarks:** `check`, `circle-check`, `x`, `plus`
- **Clocks and circular time/playback:** `clock`, `play`, `rotate-ccw`, `loader-circle`
- **Physical objects, media, and gestures:** `search`, `music-2`, `thumbs-up`, `thumbs-down`, `paperclip`
- **Question marks and localized punctuation:** `circle-help`
- **Brand marks, monograms, and letters:** `assistant-monogram-m`, `assistant-monogram-g`, `assistant-monogram-cc`

### How to mirror safely

- **React `rtl` prop (opt-in):** Pass `rtl={isRtl}` on icon components. When `rtl` is `true` and the glyph is in the canonical <!--fact:rtlMirrored-->27<!--/fact-->-icon set, the runtime wraps its child nodes in a `viewBox`-aware `<g transform="translate(2*minX + width 0) scale(-1 1)">` (preserving non-zero origins and custom `viewBox` widths, without clobbering consumer `style` or `className` transforms) and sets `data-rtl="mirrored"`. Non-directional glyphs ignore `rtl={true}` completely, and omitting `rtl` emits zero wrapper `<g>` and no `data-rtl` attribute.
- **Plain SVG / sprite `<use>`:** Mark only directional icons using `inventory.json#rtlMirrored` (for example with a `data-rtl-mirror` attribute or CSS class) and mirror via CSS or the same `viewBox`-aware `<g>` transform:

```css
[dir="rtl"] [data-rtl-mirror="true"] {
  transform: scaleX(-1);
}
```

### Visual verification

`scripts/render-sheet.mjs --rtl` draws both directions from 12 to 32 px on light and dark. It needs `google-chrome` or `chromium` on your `PATH`:

```sh
node scripts/render-sheet.mjs --out rtl.png --sizes 12,16,20,24,32 --zoom 0 --dpr 2 --rtl \
  svg/arrow-right.svg svg/disclosure-caret.svg svg/panel-left-open.svg svg/paper-plane.svg
```

## Not tested

No screen reader and no phone ran these icons. The rules above are checked in the markup, in the accessibility tree of Chrome, and in forced colours of headless Chromium.
