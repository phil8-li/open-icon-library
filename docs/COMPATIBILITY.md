# Compatibility Matrix

## Runtimes and tooling

| Environment | Support | Verified on | Notes |
| --- | --- | --- | --- |
| Node.js 22, 24, 26 | Supported | macOS arm64 (Node 22, 24, 26) | Pure ESM (`"type": "module"`). Zero runtime dependencies. |
| React 18+, React 19 | Optional peer (`react >= 18`) | React 19.2.4 (tests), React 18.3.1 (hydration check) | Required only for `./react` and `./icons/*`. |
| TypeScript `bundler`, `node16`, `nodenext` | Supported | `tsc` 5.9.3, `strict` (`bundler` and `nodenext`) | Uses package `exports` map with `.d.mts` declarations. |
| TypeScript `node` (`node10`) | Not supported | Known limit | Classic `node10` resolution ignores `package.json#exports`. |
| Plain HTML | Supported via SVG & subset sprite | Chromium headless | Run `open-icons sprite --scan <dir> --out <file>` or import `./svg/*`. |
| Vue, Svelte, Solid, Angular, Astro | Supported via SVG & subset sprite | Not verified (only plain HTML and React ran) | Uses standard `<svg><use>`; `--scan` reads `.vue`, `.svelte`, `.astro` templates. |

## Native platforms (evaluation)

No SwiftUI, UIKit, Jetpack Compose, or Flutter wrapper package is shipped.

- **Apple platforms (iOS / macOS / SwiftUI):** Standalone files in `svg/` can be added directly to an Xcode Asset Catalog (`.xcassets`) as template images (`Preserve Vector Data` enabled) and tinted via `.foregroundStyle()`. Stroke-to-path conversion for SF Symbols custom templates requires an external stroke-outlining tool and Xcode to verify; neither is part of this zero-dependency repository, so native Apple rendering is **not verified**.
- **Android / Compose / Flutter:** Convert `svg/*.svg` through Vector Asset Studio or `flutter_svg` in the host build; not verified here.

## Browser verification and known limits

- **Verified:** Headless Chromium with plain HTML and React (layout shift, external `<use>`, `--icon-stroke` CSS variables, forced-colors emulation, React mount/hydration).
- **Not verified:** Vue, Svelte, Solid, Angular, and Astro runtime apps, real mobile devices, Safari, Firefox, screen readers (VoiceOver, NVDA, JAWS), webpack, Rollup, and Windows high-contrast themes outside Chromium emulation.
- **External `<use href="/icons.svg#icon-search">`:** Must be served from the same origin (or with CORS headers matching browser SVG `<use>` rules).
- **CSS `--icon-stroke` on `<use>`:** Requires `cssStroke: true` / `--css-stroke` when generating the subset sprite. The prebuilt `sprite.svg` keeps literal `stroke-width` values.
- **No multi-color or layered icons:** All 175 glyphs are monochrome (`currentColor`).
- **No third-party brand logos:** Service identities are intentionally excluded (see `excluded.json`).
- **TypeScript types for React:** `.d.mts` files reference `react` types; install `@types/react` in TypeScript projects that import `./react` or `./icons/*`.
