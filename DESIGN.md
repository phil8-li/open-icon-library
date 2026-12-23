---
colors:
  bg: "#ffffff"
  surface: "#faf9f9"
  surface-2: "#f2f0f0"
  text: "#0c0d0f"
  text-2: "#525866"
  text-3: "#5f6573"
  accent: "#1d4ed8"
  accent-text: "#1d4ed8"
  accent-fill: "#1d4ed8"
  accent-on: "#ffffff"
  accent-soft: "#e8eefc"
  btn-primary-bg: "#0c0d0f"
  btn-primary-on: "#ffffff"
  btn-primary-hover: "#23262d"
  add: "#0f766e"
colorsDark:
  bg: "#0f0f0f"
  surface: "#171717"
  surface-2: "#1f1f1f"
  text: "#f4f4f6"
  text-2: "#a1a6b0"
  text-3: "#8c919c"
  accent: "#63afff"
  accent-text: "#78b8ff"
  accent-fill: "#63afff"
  accent-on: "#091322"
  accent-soft: "#15253d"
  btn-primary-bg: "#f4f4f6"
  btn-primary-on: "#0c0d0f"
  btn-primary-hover: "#ffffff"
  add: "#5eead4"
rounded:
  radius-control: "10px"
  radius-shot: "14px"
  radius-frame: "20px"
  radius-tab-rail: "12px"
  radius-tab: "9px"
  radius-track: "8px"
  radius-thumb: "4px"
  radius-full: "999px"
spacing:
  wrap: "1120px"
  wrap-wide: "1240px"
  gutter: "clamp(16px, 4vw, 40px)"
  section: "clamp(72px, 9vw, 128px)"
  head-gap: "clamp(28px, 3.6vw, 44px)"
  tabs-gap: "clamp(18px, 2vw, 26px)"
  frame-inset: "6px"
typography:
  font: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
  display: '"Instrument Sans", var(--font)'
  mono: 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace'
---

# Open Icon Library — Design System

## Overview

Luminous gallery-white drafting table (`#ffffff` / `#faf9f9`) with cobalt registration ink (`#1d4ed8`), Instrument Sans display typography, and Inter UI text. Light mode is the default; an instant pre-paint `oil-theme` toggle switches to studio dark (`#0f0f0f` / `#63afff`) across `index.html`, `site/animated.html`, `site/directions.html`, and `compare/index.html`.

`site/styles/tokens.css` is the single token owner. The YAML frontmatter above mirrors its `:root` and `html[data-theme="dark"]` blocks 1:1 and is checked by `node check.mjs --only static`.

## Colors

- **Grounds:** Pure `#ffffff` page ground with `#faf9f9` tonal trays (light) and `#0f0f0f` page ground with `#171717` tonal trays (dark).
- **Ink:** `#0c0d0f` primary, `#525866` secondary, `#5f6573` tertiary on light; `#f4f4f6`, `#a1a6b0`, `#8c919c` on dark. All text pairs clear WCAG 2.2 AA (`>= 4.5:1`) against their declared grounds and tonal trays.
- **Accent:** Cobalt `#1d4ed8` (light) / `#63afff` (dark) with explicit semantic roles (`--accent`, `--accent-text`, `--accent-fill`, `--accent-on`, `--accent-soft`).
- **Status:** `--add` (`#0f766e` light, `#5eead4` dark) is reserved strictly for copy-confirmation checkmarks.
- **Preferences:** Separate `@media (prefers-contrast: more)` blocks deepen ink and hairlines for light and dark independently. `@media (prefers-reduced-transparency: reduce)` replaces frosted surfaces with opaque ground tokens.

## Typography

- Self-hosted SIL OFL 1.1 WOFF2 files live in `site/fonts/` (`InstrumentSans-latin.woff2` weights `400 700`, `InterVariable-latin.woff2` weights `100 900`) alongside their license texts. Zero external font requests.
- Display (`Instrument Sans`): `h1` `clamp(2.125rem, 5.2vw, 4.125rem)` weight `500`, tracking `-0.035em`; `h2` `clamp(1.8rem, 3.4vw, 3rem)` weight `500`, tracking `-0.03em`, uniform primary ink; `h3` `1.1875rem` weight `600`, tracking `-0.015em`.
- Body (`Inter`): `1rem` / `1.625`, `font-feature-settings: "cv11", "ss01"`.
- Numeric readouts (`.facts dt`, counts, slider values, timestamps): `font-variant-numeric: tabular-nums`.

## Layout

- Centered containers: `--wrap: 1120px` and `--wrap-wide: 1240px` with `--gutter: clamp(16px, 4vw, 40px)`.
- Always use `width: 100%` (never `100vw`) and `100svh` (never `100vh`) for heroes and full-height bands.
- `scroll-padding-block-start: 76px` on `html` clears the `64px` sticky nav without doubling `scroll-margin-block-start`.
- Hash-less reloads reset to `y = 0`; scroll handlers never mutate `location.hash`.

## Elevation & Depth

- Default containers use `1px` hairlines (`--line` / `--line-strong`) and tonal fill shifts (`--surface` / `--surface-2`).
- The post-hero sticky nav is shadowless and borderless, relying on `--nav-frost` and `backdrop-filter: var(--frost)`.
- Shadows are limited to the hero drafting stage (`--shadow-stage`), the docked icon inspector (`--shadow-float`), and the floating `264px` footer inspector (`--shadow-tweak`).
- Original MIT WebGL shaders (`site/landing/shaders.js`, hosted by `site/landing/family-shader.js`) appear in hero and footer bands only, blended into `--bg` with a 9-stop smoothstep CSS `mask-image` and paired with CSS `background-image` fallbacks.

## Shapes

Nested radii obey `inner = outer - inset`:

- Framed container (`20px`) -> inner media/stage (`14px`) at `6px` inset.
- Segmented rail (`12px`) -> active tab (`9px`) at `3px` padding.
- Slider track (`8px`) -> slider thumb (`4px`) at `4px` inset.
- Standard buttons, inputs, and selects share `--radius-control: 10px`.

## Components

- **Sticky navigation (`.nav`):** Fixed `64px`, hidden and `inert` over the hero and footer, sliding in strictly between them.
- **Icon grid (`.icon-grid`):** Single tonal tray containing borderless `.icon-tile` buttons with `aria-pressed`, automatic 16 px compact-master swapping (`thumbs-up`, `thumbs-down`), and a docked inspector with `Escape` dismissal and focus return.
- **Footer inspector (`.tweak`):** Floating frosted `264px` panel controlling the monumental `24px` footer glyph (glyph switcher, stroke, scale, keylines switch, and Play story button).

## Do's and Don'ts

- **Even Inter glyph spacing.** Rule: Set `text-rendering: geometricPrecision` on the landing and sub-page `body` (`site/landing/styles.css`, `site/styles/sheet.css`) and `text-rendering: inherit` on `button, input, select, textarea`. Why: Linux Chromium hints Inter Variable advances to whole pixels, producing uneven tracking. Scope: Site chrome typography on all public pages. Escape: Icon SVG specimens and embedded product surfaces keep their own rendering if they set it explicitly.
- **Single token owner.** Rule: Keep all hex literals inside token blocks of `site/styles/tokens.css` and mirror them in `DESIGN.md` frontmatter. Why: Prevents theme drift and unverified contrast pairs. Scope: All stylesheets under `site/`. Escape: Inline SVG `favicon.svg` and JS-only GLSL uniform palettes synced to token hexes.
- **Relative subpath URLs.** Rule: Use relative `./` and `../` URLs in all HTML, CSS, and browser JS modules (never root-relative `/...`). Why: The site is hosted under `/open-icon-library/` on GitHub Pages. Scope: `index.html`, `site/`, `compare/`. Escape: Local dev server route map inside `site/server.mjs`.
- **Manifest-only direction fetches.** Rule: `site/directions.mjs` must fetch only SVGs listed in each family's `index.json` and skip directory-listing probes when `index.json` loads. Why: Avoids 135 avoidable 404/500 network requests on static hosting. Scope: `site/directions.mjs`. Escape: None.
- **Fail-open reveals and reduced motion.** Rule: Gate `.reveal` and `[data-act]` hiding strictly inside `@media (prefers-reduced-motion: no-preference)` behind `html.js-ready` with a JS fail-open timeout, and keep `0` running animations under `prefers-reduced-motion: reduce`. Why: Ensures JS-off, fast-scroll, and reduced-motion users never see blank content. Scope: `site/landing/styles.css`, `site/landing/app.js`. Escape: None.
- **Sanitized motion metadata.** Rule: Strip `(L-\d+[^)]*)` rubric codes before rendering story `whyRung` notes, and keep internal comments out of visible UI. Why: Keeps public UI prose focused on icon behavior rather than internal rubric IDs. Scope: `site/animated.mjs`, `site/landing/app.js`. Escape: None.
- **Package tarball allowlist.** Rule: Leave `package.json#files` to the published library files (19 entries, including `sprite.mjs`, `sprite.d.mts`, `history.json`, and `bin`) and keep landing assets out of the npm tarball. Why: Preserves a lean library archive with zero unreachable files (548 files, 107.3 kB packed). Scope: `package.json`. Escape: Explicit library API release only.
- **Honest install and attribution copy.** Rule: Never recommend `npm install @phil8-li/open-icon-library` (not published on npm), never imply `site/engine/` ships in the tarball, and always label the 4 direction families as original inspired exercises with no affiliation. Why: Matches verified repository state and trademark boundaries. Scope: All public pages and Markdown files. Escape: Update install guidance only after publishing to npm.

## Settled trade-offs

- **No-JS catalog hydration:** The full 175-icon grid hydrates client-side from `./icons.json` to keep `index.html` lean and avoid duplicating 98 kB of SVG markup in HTML; a `<noscript>` fallback links directly to `./icons.json` and `./sprite.svg`, and the hero displays 8 real inline glyphs on frame 1.
- **Animation engine lazy load:** `site/engine/` (9,273 lines) loads dynamically on first hover/click of the hero stage, animation samples, footer inspector, or the `Animate on hover` switch so initial page load stays fast.
