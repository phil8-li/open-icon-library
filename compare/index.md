# Compare Open Icon Library with peer icon libraries

> Open Icon Library is an open-source monochrome SVG and React icon library by Phil Li (Haoyang Li), released under the MIT License. It ships 182 master glyphs, 23 compact 16 px masters, a combined SVG sprite, and 215 tree-shakable React exports, alongside repository-only animated stories and authoring skills.

- **Canonical comparison page:** https://phil8-li.github.io/open-icon-library/compare/
- **Homepage:** https://phil8-li.github.io/open-icon-library/
- **Coding-agent setup:** https://phil8-li.github.io/open-icon-library/setup.md
- **LLM index:** https://phil8-li.github.io/open-icon-library/llms.txt
- **GitHub (MIT):** https://github.com/phil8-li/open-icon-library
- **Last updated:** 2027-01-01

## How Open Icon Library compares with peer icon libraries

| Dimension | Open Icon Library | Lucide | Heroicons | Phosphor Icons | Radix Icons | Tabler Icons | Font Awesome |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Primary focus | Focused 182-glyph monochrome UI set plus subset sprites, motion engine, and skills | Broad general-purpose open-source stroke icon set | Tailwind-aligned outline and solid UI icons | Flexible multi-weight family for UI and diagrams | Compact crisp icons for dense product interfaces | Large outline and filled set for web dashboards | Massive multi-style icon platform (Free and Pro) |
| Grid and weights | 24×24 (177/182), 2.0u stroke, 100% round caps/joins | 24×24, configurable 2 px stroke, round caps/joins | 24×24 outline/solid, 20×20 mini, 16×16 micro | Single grid, 6 weights (thin to bold, fill, duotone) | 15×15 grid, single optical weight | 24×24 grid, outline and filled variants | 16×16 / 24×24 base, multiple styles (solid, regular, light) |
| Catalog scale | 182 exact glyphs (153 authored, 29 Lucide) | Very large catalog (2,228 SVG files in the repository on 2027-01-01) | 324 icons at 24 px, outline and solid (2027-01-01) | Large catalog (over 1,000 concepts × 6 weights) | Compact catalog (around 300 UI glyphs) | Very large catalog (thousands of glyphs) | Very large catalog (Free subset + larger Pro) |
| Compact 16 px masters | 23 dedicated 16 px masters (auto-swap in React at size <= 16; --compact in subset sprites) | No separate compact masters | Yes, solid only: all 324 at 20 px and 316 at 16 px | No (uses 6 weights instead) | Native 15×15 design | No separate compact masters | No separate compact redraws |
| Matching size and weight | Written rule and automatic check, 55 written exceptions | Design rule for consistent visual weight | Not checked | Not checked | Not checked | Not checked | Not checked |
| Package distribution | Pinned GitHub commit tarball (not on npm registry) | Public npm registry (lucide-react, lucide, etc.) | Public npm registry (@heroicons/react, /vue) | Public npm registry (@phosphor-icons/react, etc.) | Public npm registry (@radix-ui/react-icons) | Public npm registry (@tabler/icons-react, etc.) | Public npm registry (Free), private registry/CDN (Pro) |
| Framework wrappers | React 18+, raw SVG, subset sprite CLI, JSON catalog | React, React Native, Vue, Svelte, Solid, Preact, Angular, Astro, SVG | React, Vue, raw SVG | React, Vue, Svelte, Elm, Flutter, Web, SVG | React, raw SVG | React, Vue, Svelte, Solid, Preact, Angular, SVG | React, Vue, Angular, Ember, SVG/JS, CSS webfont |
| Built-in icon animations | 182 spring-physics stories in repo (not in tarball) | None built in. The separate lucide-animated project has 469 for React | None built in (static glyphs) | None built in (static glyphs) | None built in (static glyphs) | None built in (static glyphs) | CSS utility animations (spin, pulse, bounce, beat) |
| Authoring skills and audits | 6 MIT agent skills, 4 direction studies, geometry audit & history CLI | Contribution docs and repo validators | None (fixed official catalog) | None (official release set) | None (fixed official catalog) | Contribution docs | Icon upload/kit tooling (Pro) |
| License and pricing | MIT original; ISC (Lucide) and MIT (Feather) notices; free | ISC (MIT portions from Feather); free | MIT; free | MIT; free | MIT; free | MIT for icons; free (separate paid templates) | Free: CC BY 4.0 icons, OFL fonts, MIT code; Pro: paid commercial plans |

*Note:* Peer catalog sizes and traits summarize general architectural characteristics without quoting unverified commercial pricing. Check each project's official repository or site for exact current counts and Font Awesome Pro plan rates. Open Icon Library counts are verified directly against this repository.

## Which delivery format fits your project

| Surface | Count | In tarball | 16 px compact swap | Best for |
| --- | --- | --- | --- | --- |
| Standalone SVGs (svg/) | 182 + 23 compact | Yes | Manual via svg/compact/ | Static sites, Figma imports, and non-React stacks |
| Subset sprite (./sprite & open-icons) | Only used icons | Yes | Opt-in via --compact (#icon-<name>-16) | Smallest wire payload in HTML, Vue, Svelte, or React apps |
| Combined sprite (sprite.svg) | 182 symbols | Yes | No (master only) | Quick zero-JS prototypes using inline <use href> |
| React entry (./react & ./icons/*) | 215 exports (182 icons) | Yes (1,063 B single ESM) | Automatic at 0 < size <= 16 | Tree-shaken & per-icon React 18+ and TypeScript apps |
| Search (./search & open-icons find) | 182 records | Yes (3.1 kB min gzip, data 21 kB) | N/A | Pickers, design tools and coding agents that need an icon for a purpose |
| On-demand motion (./motion) | Zero-dep runtime | Yes (7.6 kB min gzip) | N/A (static by default) | Opt-in reduced-motion and offscreen-safe micro-interactions |
| JSON catalog (icons.json) | 182 entries | Yes | Includes compactSvg field | Custom pickers, docs generators, and tooling |
| Animation engine (site/engine/) | 182 stories | No (repo only) | Via specimen sheets | Inspecting or adopting spring-physics hover stories |
| Direction studies (site/directions/) | 137 specimens (4 families) | No (repo only) | No (study reference) | Comparing stroke weight and corner voice |
| Agent skills (skills/) | 6 skills (34 files) | No (repo only) | Documents 16 px rules | Authoring, auditing, and animating new glyphs |

## When Open Icon Library fits best

- **You want a compact, consistent 24-unit monochrome set:** 182 glyphs with zero hard-coded colors, 100% round caps and joins, and softer squircle-style cubic corners on authored icons (0.667 median corner handle ratio versus 0.55 for Lucide).
- **You consume icons in React 18+ or subset HTML sprites:** Import one React component via ./react or ./icons/<name> (1,063 B minified ESM / 693 B gzip for SearchIcon versus 45,246 B for all 215 exports) or build a page-sized sprite with open-icons sprite --scan src --out public/icons.svg.
- **You want reusable glyph craft rules and agent skills:** The repository ships 6 MIT-licensed Markdown skills (34 files), a dependency-free SVG geometry auditor, per-release digest tracking in history.json, and deterministic sync-assets generation so humans and coding agents can extend the set cleanly.
- **You want to study or adopt spring-physics icon motion:** All 182 icons have a matching story in the 9,672-line dependency-free engine under site/engine/, complete with 50 ms hover intent, 1.4x leave reversal on held stories, and prefers-reduced-motion handling.

## When another icon library fits better

- **Lucide:** Choose Lucide when you need more than 2,000 icons, a public npm install (lucide-react), or official packages for React Native, Vue, Svelte, Solid, Preact, Angular, or Astro. Open Icon Library already retains 29 Lucide-derived glyphs with upstream attribution.
- **lucide-animated:** Choose lucide-animated when you use React and want motion ready to add. It has 469 animated icons based on Lucide. Each one is copied into your project and needs the motion package.
- **Heroicons:** Choose Heroicons when you want solid icons drawn for small sizes: all 324 at 20 px and 316 at 16 px. It also has outline and solid icons at 24 px, and packages for React and Vue on npm.
- **Phosphor Icons:** Choose Phosphor Icons when your interface needs 6 coordinated stroke weights (thin, light, regular, bold, fill, and duotone) across a broad library.
- **Radix Icons:** Choose Radix Icons when your UI renders mostly at 15×15 px in dense toolbars, inspectors, or Radix Primitives layouts and you prefer a public npm package.
- **Tabler Icons:** Choose Tabler Icons when you need thousands of MIT-licensed outline and filled dashboard glyphs installed straight from npm.
- **Font Awesome:** Choose Font Awesome when you require brand logos, webfont kits, CSS animation utilities out of the box, or a very large commercial catalog with Pro licensing. Open Icon Library explicitly excludes third-party service logos.

## Supported runtimes, frameworks, and coding agents

| Environment | Entry point | Requirements | Notes |
| --- | --- | --- | --- |
| React 18+ (Next.js, Vite, Remix) | `@phil8-li/open-icon-library/react or /icons/*` | Optional peer react >= 18 | 215 tree-shakable named exports (182 unique forwardRef components + 33 legacy aliases) plus 182 direct per-icon subpath modules, opt-in directional RTL mirroring, and automatic compact 16 px swap for 0 < size <= 16. |
| Plain HTML and static sites | `open-icons sprite, ./sprite, or svg/*.svg` | Zero JS, zero runtime deps | Build a subset sprite with npx --no open-icons sprite --scan src --out public/icons.svg, or inline sprite.svg once (hidden root takes 0 px of layout) and reference <svg aria-hidden="true"><use href="#icon-search"></use></svg>. |
| Vue, Svelte, Solid, Angular | `open-icons sprite, ./sprite, or svg/*.svg` | Zero runtime deps | Use a subset sprite with <use href="#icon-..."> (supports --compact and --css-stroke) or import raw SVGs from svg/ and icons.json. Plain SVG markup, not tested inside an app of these frameworks. |
| Node.js 22, 24, 26 (CLI and local dev) | `open-icons, npm run dev, npm test, scripts/*.mjs` | Node.js 22, 24, or 26; devDeps esbuild 0.28.1, react 19.2.4 and typescript 5.9.3 for full tests | Local server runs on http://localhost:4190/. scripts/sync-assets.mjs, scripts/build-history.mjs, and scripts/audit-icons.mjs need zero extra packages; render-sheet.mjs and render-frames.mjs require headless Chrome. |
| AI coding agents | `setup.md, llms.txt, AGENTS.md, skills/*/SKILL.md` | Any agent able to read Markdown and run shell commands | Use setup.md for deterministic installation and verification, and follow skills/open-icon-design/ or skills/open-icon-animation/ when authoring or animating glyphs. |

## Frequently asked questions about Open Icon Library

### What is Open Icon Library?

Open Icon Library (@phil8-li/open-icon-library) is an MIT-licensed, open-source monochrome icon library by Haoyang (Phil) Li (phil8-li). It ships 182 master SVG glyphs, 23 compact 16 px masters, a pure subset sprite builder (./sprite and open-icons CLI), a combined 182-symbol SVG sprite, a JSON catalog, consistency inventory, release history, 215 tree-shakable React 18+ exports (plus 182 per-icon subpath modules), and an optional standalone on-demand motion runtime with zero runtime dependencies. The repository also contains 182 spring-physics animated stories, 137 inspired design-direction specimens across 4 families, and 6 agent skills.

### Who maintains Open Icon Library and what is its license?

Open Icon Library is maintained by Haoyang (Phil) Li (GitHub handle phil8-li). Original glyphs, the animation engine, the 6 agent skills, and the static site are released under the MIT License (LICENSE). 29 icons are derived from Lucide under the ISC License (including 7 originally from Feather Icons under the MIT License), documented in LICENSE-lucide.txt. Self-hosted Instrument Sans and Inter fonts use the SIL Open Font License 1.1.

### How do I install Open Icon Library if it is not on npm?

Open Icon Library is not published to the public npm registry, so running npm install @phil8-li/open-icon-library returns HTTP 404. Install it from the pinned GitHub commit tarball URL: npm install https://codeload.github.com/phil8-li/open-icon-library/tar.gz/f529ba077135fc20f97622003ecd928c8048aa24. This installs the scoped package @phil8-li/open-icon-library with zero runtime dependencies.

### How do I ship only the icons my page uses in a sprite?

Run npx --no open-icons sprite --scan src --out public/icons.svg (or pass --names search,x,menu) to emit a subset sprite containing only the symbols your pages reference. Pass --compact to include #icon-<name>-16 symbols and --css-stroke to vary stroke width per <use> with --icon-stroke. You can also call createSprite(icons, names, options) from @phil8-li/open-icon-library/sprite in Node or a browser.

### How do I find the right icon by meaning?

Run npx --no open-icons find delete item in a project that has the package, or call createIconSearch(semantics) from @phil8-li/open-icon-library/search with ./semantics.json. Both work offline and return icon ids, best first; the id gives the React module icons/<id>, the file svg/<id>.svg and the sprite symbol #icon-<id>. On 229 short English requests that were written before the search existed, a right icon was in the first five results for 228. The data is English only, and an app can add its own words.

### Which frameworks and runtimes does Open Icon Library support?

The package exports tree-shakable components and per-icon subpaths for React 18 or newer (optional peer dependency) with TypeScript declarations in react.d.mts and icons/*.d.mts, plus framework-agnostic standalone SVGs (svg/*), a subset sprite builder (./sprite and open-icons CLI), combined sprite (sprite.svg), JSON catalog (icons.json), consistency manifest (inventory.json), release history (history.json), stroke helper (./stroke), and on-demand motion controller (./motion) for plain HTML, Vue, Svelte, Solid, or Angular. CLI scripts and the test suite run on Node.js 22, 24, and 26.

### Are all 182 icons exported from the React entry point?

Yes. Both the barrel (@phil8-li/open-icon-library/react) and per-icon subpaths (@phil8-li/open-icon-library/icons/<name>) cover all 182 canonical glyphs (215 named React exports = 182 unique forwardRef components plus 33 reference-equal legacy aliases), matching all 182 names in svg/ and sprite.svg.

### How small is a single React icon import after tree-shaking?

Measured with esbuild 0.28.1 (minified ESM, React external), importing SearchIcon alone produces 1,063 B (693 B gzip) via ./react or 1,071 B (695 B gzip) via ./icons/search, versus 45,246 B (13,537 B gzip) for export * across all 215 exports (2.35% of the full bundle). Package metadata declares sideEffects: false, every icon factory call is marked /* @__PURE__ */, and test/tree-shaking.test.mjs guards single-icon size regressions.

### How do the 16 px compact icon masters work?

23 dense glyphs include simplified 16 px masters in svg/compact/ (listed in icons.json by compactSvg). In React, components automatically swap to their compact master for positive numeric sizes <= 16 (ignoring 0, negative, or non-numeric values). For sprites, pass --compact to open-icons sprite (or compact: true to createSprite) to emit #icon-<name>-16 symbols. Standalone sprite.svg holds the 182 primary masters only.

### Are the 182 animated icon stories included in the npm package?

They are not part of the package: the 182 spring-physics stories live under site/engine/, outside the 26-entry package.json#files allowlist, and no package entry reaches them, so they never enter an app bundle. The pinned commit address downloads the whole repository, so their files do land in node_modules; an archive made with npm pack leaves them out. An optional standalone zero-dependency ./motion runtime (7.6 kB min gzip) is included separately for consumers who want lazy on-demand story loading with reduced-motion and offscreen pausing.

### What are the four design-direction studies, and are they affiliated with those brands?

The repository includes 137 original SVG specimens across 67 comparison rows exploring four visual voices: Instagram-inspired (47 specimens, primary default at 2.0u), ChatGPT-inspired (32 specimens, 1.6u), Edits-inspired (31 specimens, 2.5u), and Threads-inspired (27 specimens, 2.0u). Every specimen is an original drawing studying geometric principles with no copied paths or third-party logos, and there is no affiliation with or endorsement by Instagram, Threads, Edits, Meta, OpenAI, or Apple.

### What are the six agent skills and how do I use them?

Under skills/, the repository ships 6 MIT-licensed skill directories (34 files total): open-icon-design, open-icon-animation, and four direction skills (instagram, threads, edits, chatgpt). Each contains a SKILL.md and reference Markdown guides covering the 24-unit keyline grid, squircle corners, flat-ink animation invariants, and review loops. Point a coding agent at the relevant SKILL.md when drawing or animating a glyph.

### How do I contribute a new icon or verify the repository locally?

Clone the repository, run npm ci, add or edit one folder under catalog/ (icon.json, icon.svg, story.mjs and an optional icon-16.svg), run node scripts/sync-assets.mjs (pass --authored <name> to re-attribute or --modified <name> to record upstream.changes on a Lucide glyph), node scripts/build-inventory.mjs, node scripts/build-history.mjs, node tools/aeo-gen.mjs, and node scripts/check-optics.mjs. Then run npm run test:regression, node check.mjs --only static, and node tools/aeo-audit.mjs.
