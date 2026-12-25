---
name: "Open Icon Library"
theme: light
hero_archetype: "H9"
footer_archetype: "F4"
closing_device: "1px architectural hairline blueprint broadsheet grid punctuated by + corner registration crosshairs and tabular icon telemetry"
ground_temp: "neutral"
colors:
  bg: "#ffffff"
  surface: "#f6f6f6"
  surface-2: "#ececec"
  text: "#0a0a0a"
  text-2: "#4a4a4a"
  text-3: "#595959"
  accent: "#1d4ed8"
  accent-text: "#1d4ed8"
  accent-fill: "#1d4ed8"
  accent-on: "#ffffff"
  accent-soft: "#eef3fe"
  btn-primary-bg: "#0a0a0a"
  btn-primary-on: "#ffffff"
  btn-primary-hover: "#242424"
  add: "#0f766e"
colorsDark:
  bg: "#0f0f0f"
  surface: "#171717"
  surface-2: "#212121"
  text: "#f4f4f6"
  text-2: "#a8abb3"
  text-3: "#8e929c"
  accent: "#63afff"
  accent-text: "#78b8ff"
  accent-fill: "#63afff"
  accent-on: "#091322"
  accent-soft: "#14243b"
  btn-primary-bg: "#f4f4f6"
  btn-primary-on: "#0a0a0a"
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
  section: "clamp(68px, 8.5vw, 116px)"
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

Crisp gallery-white Swiss architectural drafting table (`#ffffff` / `#f6f6f6`) with pure black ink (`#0a0a0a`), `1px` structural hairlines, cobalt optical registration guides (`#1d4ed8`), Instrument Sans display typography, Inter UI text, and tabular monospace specs. Light mode is the default; an instant pre-paint `oil-theme` toggle switches to studio dark (`#0f0f0f` / `#63afff`) across `index.html`, `site/animated.html`, `site/directions.html`, and `compare/index.html`.

Hero archetype is `H9` (Swiss directory, hairline index, and live `4x3` specimen drafting grid); footer archetype is `F4` (architectural hairline broadsheet and blueprint grid punctuated by `+` corner registration crosshairs and tabular telemetry). Zero WebGL shaders are used on the site.

`site/styles/tokens.css` is the single token owner. The YAML frontmatter above mirrors its `:root` and `html[data-theme="dark"]` blocks 1:1 and is checked by `node check.mjs --only static`.

## Colors

- **Grounds:** Pure `#ffffff` gallery ground with `#f6f6f6` tonal trays (light) and `#0f0f0f` studio ground with `#171717` tonal trays (dark).
- **Ink:** `#0a0a0a` primary, `#4a4a4a` secondary, `#595959` tertiary on light; `#f4f4f6`, `#a8abb3`, `#8e929c` on dark. All text pairs clear WCAG 2.2 AA (`>= 4.5:1`) against their declared grounds and tonal trays.
- **Accent:** Cobalt `#1d4ed8` (light) / `#63afff` (dark) reserved for `24x24` optical drafting keylines, focus rings, active links, and blueprint indices (`--accent`, `--accent-text`, `--accent-fill`, `--accent-on`, `--accent-soft`).
- **Status:** `--add` (`#0f766e` light, `#5eead4` dark) is reserved strictly for copy-confirmation checkmarks and live copy status.
- **Preferences:** Separate `@media (prefers-contrast: more)` blocks deepen ink and hairlines for light and dark independently. `@media (prefers-reduced-transparency: reduce)` replaces frosted surfaces with opaque ground tokens.

## Typography

- Self-hosted SIL OFL 1.1 WOFF2 files live in `site/fonts/` (`InstrumentSans-latin.woff2` weights `400 700`, `InterVariable-latin.woff2` weights `100 900`) alongside their license texts. Zero external font requests.
- Display (`Instrument Sans`): `h1` `clamp(2rem, 3.5vw, 3.125rem)` weight `500`, tracking `-0.035em`; `h2` `clamp(1.8rem, 3.4vw, 3rem)` weight `500`, tracking `-0.03em`, uniform primary ink; `h3` `1.1875rem` weight `600`, tracking `-0.015em`.
- Body (`Inter`): `1rem` / `1.625`, `font-feature-settings: "cv11", "ss01"`.
- Numeric readouts (directory rail specs, specimen indices, `.facts dt`, blueprint telemetry, counts): `font-variant-numeric: tabular-nums`, with a `13px` minimum floor across directory links, metadata, and footer controls.

## Layout

- Centered containers: `--wrap: 1120px` and `--wrap-wide: 1240px` with `--gutter: clamp(16px, 4vw, 40px)`. The top directory rail, H9 hero architectural frame, `#browse` catalog, and F4 blueprint broadsheet share the exact `.wrap-wide` outer axis.
- Always use `width: 100%` (never `100vw`) and `100svh` (never `100vh`).
- `scroll-padding-block-start: 72px` on `html` clears the sticky hairline directory rail without doubling `scroll-margin-block-start`.
- Hash-less reloads reset to `y = 0`; scroll handlers never mutate `location.hash`.

## Elevation & Depth

- Structure comes from `1px` Swiss hairlines (`--line` / `--line-strong`), `+` corner registration crosshairs, and tonal fill shifts (`--bg` / `--surface`), with zero WebGL shaders and zero decorative drop shadows on hero or footer frames.
- The sticky hairline directory rail (`.dir-rail`) uses `--nav-frost`, `backdrop-filter: var(--frost)`, and a crisp `1px` bottom hairline.
- Drop shadow is limited strictly to the floating docked icon inspector (`--shadow-float`).

## Shapes

- Architectural drafting frames (`.swiss-frame`, `.bp-sheet`) use square `0px` vertices with `1px` ruled cell grids and `+` registration marks.
- Interactive catalog cards and controls obey nested concentric radii (`inner = outer - inset`): framed tray (`20px`) -> inner tile (`14px`) at `6px` inset; segmented rail (`12px`) -> active tab (`9px`) at `3px` padding; standard controls share `--radius-control: 10px`.

## Components

- **Hairline directory rail (`.dir-rail`):** Sticky `52px` top metadata bar combining Brand mark, live tabular specs (`175 GLYPHS · 208 EXPORTS · 24x24 · 2.0u`), concise primary links (`Catalog`, `Animated`, `Directions`, `GitHub`), copyable install pill, and `#theme-toggle`.
- **H9 Swiss architectural hero (`.swiss-frame`):** Two-column `1px` ruled frame pairing the left orientation/search/install directory cell with a live `4x3` monochrome specimen drafting grid (`2` columns on mobile) where hovering or clicking toggles `24x24` keylines and copies the exact `<IconName />` React import with `aria-live="polite"` confirmation.
- **Icon grid (`.icon-grid`):** Single tonal tray containing borderless `.icon-tile` buttons with `aria-pressed`, automatic 16 px compact-master swapping (the 19 icons in `svg/compact/`), ranked `Best matches` while a query is active, fail-open catalog error UI with retry, and a docked inspector with `Escape` dismissal and focus return.
- **F4 blueprint broadsheet footer (`.bp-sheet`):** Four equal-height `1px` hairline-ruled columns (`CDN & Tarball`, `React Package`, `Drafting Spec`, `Open Craft & MIT`), `+` registration crosshairs, tabular telemetry, expandable license notices, and `Back to top`, collapsing cleanly to `2x2` on tablet and stacked full-width rows on mobile with `>= 44px` tap targets.

## Do's and Don'ts

- **Even Inter glyph spacing.** Rule: Set `text-rendering: geometricPrecision` on the landing and sub-page `body` (`site/landing/styles.css`, `site/styles/sheet.css`) and `text-rendering: inherit` on `button, input, select, textarea`. Why: Linux Chromium hints Inter Variable advances to whole pixels, producing uneven tracking. Scope: Site chrome typography on all public pages. Escape: Icon SVG specimens and embedded product surfaces keep their own rendering if they set it explicitly.
- **Single token owner.** Rule: Keep all hex literals inside token blocks of `site/styles/tokens.css` and mirror them in `DESIGN.md` frontmatter. Why: Prevents theme drift and unverified contrast pairs. Scope: All stylesheets under `site/`. Escape: Inline SVG `favicon.svg`.
- **Relative subpath URLs.** Rule: Use relative `./` and `../` URLs in all HTML, CSS, and browser JS modules (never root-relative `/...`). Why: The site is hosted under `/open-icon-library/` on GitHub Pages. Scope: `index.html`, `site/`, `compare/`. Escape: Local dev server route map inside `site/server.mjs`.
- **Manifest-only direction fetches.** Rule: `site/directions.mjs` must fetch only SVGs listed in each family's `index.json` and skip directory-listing probes when `index.json` loads. Why: Avoids 135 avoidable 404/500 network requests on static hosting. Scope: `site/directions.mjs`. Escape: None.
- **Fail-open reveals and reduced motion.** Rule: Gate `.reveal` and `[data-act]` hiding strictly inside `@media (prefers-reduced-motion: no-preference)` behind `html.js-ready` with a JS fail-open timeout, keep `0` running animations under `prefers-reduced-motion: reduce`, and preserve instant keyline toggles. Why: Ensures JS-off, fast-scroll, and reduced-motion users never see blank content. Scope: `site/landing/styles.css`, `site/landing/app.js`. Escape: None.
- **Sanitized motion metadata.** Rule: Strip `(L-\d+[^)]*)` rubric codes before rendering story `whyRung` notes, and keep internal comments out of visible UI. Why: Keeps public UI prose focused on icon behavior rather than internal rubric IDs. Scope: `site/animated.mjs`, `site/landing/app.js`. Escape: None.
- **Package tarball allowlist.** Rule: Leave `package.json#files` to the published library files (26 entries, including `search.mjs`, `packs`, `semantics.json`, `sprite.mjs`, `history.json`, and `bin`) and keep landing assets out of the npm tarball. Why: Keeps the archive lean, with no file that an entry cannot reach (574 files, 158.8 kB packed). Scope: `package.json`. Escape: Explicit library API release only.
- **Honest install and attribution copy.** Rule: Never recommend `npm install @phil8-li/open-icon-library` (not published on npm), never imply `site/engine/` ships in the tarball, and always label the 4 direction families as original inspired exercises with no affiliation. Why: Matches verified repository state and trademark boundaries. Scope: All public pages and Markdown files. The pinned commit has one owner: move it with `node tools/set-install-pin.mjs <sha>`, never by hand. Escape: Update install guidance only after publishing to npm.

## Settled trade-offs

- **No-JS catalog hydration:** The full 175-icon grid hydrates client-side from `./icons.json` to keep `index.html` lean and avoid duplicating 98 kB of SVG markup in HTML; a `<noscript>` fallback lists all 175 glyph names by set and links directly to `./icons.json` and `./sprite.svg`, while the H9 hero renders 12 real inline monochrome glyphs on frame 1.
- **Animation engine lazy load:** `site/engine/` (9,280 lines) loads dynamically on first interaction with `#explore` samples, the docked inspector, or the `Animate on hover` switch so initial page load stays fast and shader-free.
