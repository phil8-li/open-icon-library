# Compatibility matrix

"Tested" means that somebody ran it for 0.2.0 on macOS 27.2 with an Apple M5 Pro. "Expected" means that it uses only standard features, and nobody ran it.

| Environment | State | What ran |
| --- | --- | --- |
| Node.js 22.24, 24.24, 26.8 | Tested | The whole test suite, all generators and checks, and the installed archive with every entry |
| Other Node.js versions | Expected from 22 | JSON imports with `with { type: "json" }` and the test runner decide the lower limit |
| React 19.2.4 | Tested | Server rendering and hydration of all 208 exports, all props, and buttons that swap icons during a story, in Chromium and WebKit |
| React 18.3.1 | Tested | The same hydration and the same buttons, in Chromium |
| React 17 and older, Preact | Not supported | |
| TypeScript 5.9.3 with `moduleResolution` `bundler`, `node16` or `nodenext` | Tested | A strict project that uses every entry |
| TypeScript with `node` (`node10`) | Does not work | It ignores `exports`. See [Troubleshooting](TROUBLESHOOTING.md) |
| esbuild 0.28.1 | Tested | Tree shaking for one icon, for many icons and for each optional entry |
| Vite, webpack, Rollup, Parcel | Expected | |
| Chromium 153, headless | Tested | Sprites inline and from a file, `--icon-stroke`, forced colours, mirroring, stories, a background tab |
| WebKit in a `WKWebView` | Tested in part | Stories and icon swaps only. This is the engine of Safari, not Safari |
| Safari, Firefox, iOS and Android browsers | Not tested | |
| Screen readers | Not tested | The accessibility tree of Chrome was read; nobody listened to a screen reader |
| Vue, Svelte, Solid, Angular, Astro | Expected | `<svg><use>` is plain HTML. `--scan` reads `.vue`, `.svelte` and `.astro` files. No app was built |
| Windows, Linux | Expected | CI runs on Linux. Windows and its high-contrast themes never ran |

## Browser features

React components and sprites need inline SVG. `sprite.mjs` and `search.mjs` need ES modules, and `search.mjs` also needs Unicode classes in regular expressions. `motion.mjs` uses Web Animations and `requestAnimationFrame`. It uses `IntersectionObserver`, `MutationObserver` and `matchMedia` when they exist. Without a `MutationObserver`, a change to your icon during a story shows when the story ends.

## Native platforms

There is no package for SwiftUI, UIKit, Compose or Flutter. The files in `svg/` are plain SVG with lines, so an Xcode asset catalog or a vector import tool may take them. We did not test that. SF Symbols need filled outlines, and this repository has no tool that converts lines to outlines.
