#!/usr/bin/env node
/**
 * Single-source AEO & SEO generator for Open Icon Library (zero external deps).
 *
 * Reads tools/entity.json, icons.json, and index.html and generates:
 *   - index.html JSON-LD @graph between <!-- AEO:JSONLD:START --> and <!-- AEO:JSONLD:END -->
 *   - index.html static no-JS 175-icon catalog list between <!-- AEO:CATALOG:START --> and <!-- AEO:CATALOG:END -->
 *   - index.md
 *   - setup.md
 *   - llms.txt
 *   - llms-full.txt
 *   - compare/index.html
 *   - compare/index.md
 *   - robots.txt
 *   - sitemap.xml
 *
 * Usage:
 *   node tools/aeo-gen.mjs          # generate / update all files in place
 *   node tools/aeo-gen.mjs --check  # exit 0 if all generated files are up to date, else 1
 */

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, "..")
const ENTITY_PATH = path.join(HERE, "entity.json")
const ICONS_PATH = path.join(ROOT, "icons.json")
const INDEX_PATH = path.join(ROOT, "index.html")
const CHECK_MODE = process.argv.includes("--check")

const JSONLD_START = "<!-- AEO:JSONLD:START -->"
const JSONLD_END = "<!-- AEO:JSONLD:END -->"
const CATALOG_START = "<!-- AEO:CATALOG:START -->"
const CATALOG_END = "<!-- AEO:CATALOG:END -->"

const SET_ORDER = [
  { key: "core", label: "Core" },
  { key: "product", label: "Product" },
  { key: "lucide", label: "Lucide" },
  { key: "foundation", label: "Foundation" },
]

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "\u2019",
  lsquo: "\u2018",
  ldquo: "\u201c",
  rdquo: "\u201d",
  mdash: "\u2014",
  ndash: "\u2013",
  middot: "\u00b7",
  hellip: "\u2026",
  copy: "\u00a9",
  times: "\u00d7",
}

function decodeEntities(str) {
  return String(str || "").replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, code) => {
    if (code[0] === "#") {
      const cp = code[1] === "x" || code[1] === "X"
        ? parseInt(code.slice(2), 16)
        : parseInt(code.slice(1), 10)
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : m
    }
    return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, code) ? NAMED_ENTITIES[code] : m
  })
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

function flat(str) {
  return String(str || "").replace(/\s+/g, " ").trim()
}

function parseMetaContent(html, attrName, attrVal) {
  const metas = html.match(/<meta\b[^>]*>/gi) || []
  const target = attrVal.toLowerCase()
  for (const tag of metas) {
    const km = tag.match(new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"))
    if (!km || (km[1] ?? km[2] ?? "").toLowerCase() !== target) continue
    const cm = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
    if (cm) return flat(decodeEntities(cm[1] ?? cm[2] ?? ""))
  }
  return ""
}

function parseTitle(html) {
  const m = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)
  return m ? flat(decodeEntities(m[1])) : ""
}

function formatLongDate(iso) {
  const [y, m, d] = iso.split("-").map(Number)
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ]
  return `${months[(m || 1) - 1]} ${d}, ${y}`
}

function replaceMarkedBlock(html, startMark, endMark, replacement) {
  const startIdx = html.indexOf(startMark)
  const endIdx = html.indexOf(endMark)
  if (startIdx < 0 || endIdx < 0 || endIdx < startIdx) {
    throw new Error(`index.html must contain ${startMark} and ${endMark}`)
  }
  return html.slice(0, startIdx) + replacement + html.slice(endIdx + endMark.length)
}

function groupIconNamesBySet(icons) {
  const bySet = new Map(SET_ORDER.map((s) => [s.key, []]))
  for (const icon of icons) {
    if (!bySet.has(icon.set)) bySet.set(icon.set, [])
    bySet.get(icon.set).push(icon.name)
  }
  for (const list of bySet.values()) list.sort()
  return SET_ORDER.map((s) => ({
    key: s.key,
    label: s.label,
    names: bySet.get(s.key) || [],
  })).filter((g) => g.names.length > 0)
}

function buildCoreGraphNodes(entity, dateModified) {
  const base = entity.url.replace(/\/+$/, "") + "/"
  const authorId = `${base}#author`
  const siteId = `${base}#website`
  const appId = `${base}#software`
  const sourceId = `${base}#source-code`

  return {
    base,
    authorId,
    siteId,
    appId,
    sourceId,
    author: {
      "@type": entity.owner.type,
      "@id": authorId,
      name: entity.owner.name,
      alternateName: entity.owner.alternateName,
      url: entity.owner.url,
      sameAs: entity.owner.sameAs,
    },
    website: {
      "@type": "WebSite",
      "@id": siteId,
      url: base,
      name: entity.siteName,
      inLanguage: "en",
      publisher: { "@id": authorId },
    },
    app: {
      "@type": "SoftwareApplication",
      "@id": appId,
      name: entity.name,
      alternateName: entity.packageName,
      description: entity.description,
      disambiguatingDescription: entity.disambiguatingDescription,
      applicationCategory: entity.applicationCategory,
      applicationSubCategory: entity.applicationSubCategory,
      operatingSystem: entity.operatingSystem,
      softwareRequirements: entity.softwareRequirements,
      softwareVersion: entity.softwareVersion,
      license: entity.license,
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      url: base,
      downloadUrl: entity.downloadUrl,
      codeRepository: entity.codeRepository,
      featureList: entity.featureList,
      author: { "@id": authorId },
      publisher: { "@id": authorId },
      sameAs: entity.sameAs,
      dateModified,
    },
    sourceCode: {
      "@type": "SoftwareSourceCode",
      "@id": sourceId,
      name: entity.name,
      description: entity.description,
      codeRepository: entity.codeRepository,
      programmingLanguage: entity.programmingLanguage,
      license: entity.license,
      version: entity.softwareVersion,
      runtimePlatform: entity.softwareRequirements,
      targetProduct: { "@id": appId },
      author: { "@id": authorId },
      url: base,
      dateModified,
    },
  }
}

function buildHomeJsonLd(html, entity, dateModified) {
  const title = parseTitle(html) || entity.title
  const desc = parseMetaContent(html, "name", "description") || entity.description
  const core = buildCoreGraphNodes(entity, dateModified)
  const pageId = `${core.base}#webpage`

  return {
    "@context": "https://schema.org",
    "@graph": [
      core.author,
      core.website,
      { ...core.app, description: desc },
      { ...core.sourceCode, description: desc },
      {
        "@type": "WebPage",
        "@id": pageId,
        url: core.base,
        name: title,
        description: desc,
        isPartOf: { "@id": core.siteId },
        about: { "@id": core.appId },
        inLanguage: "en",
        dateModified,
      },
    ],
  }
}

function injectHomeJsonLd(html, entity, dateModified) {
  const data = buildHomeJsonLd(html, entity, dateModified)
  const safeJson = JSON.stringify(data).replace(/<\/script/gi, "<\\/script")
  const block = `${JSONLD_START}\n  <script type="application/ld+json">${safeJson}</script>\n  ${JSONLD_END}`
  return replaceMarkedBlock(html, JSONLD_START, JSONLD_END, block)
}

function injectHomeInstallPin(html, entity) {
  const urlRe = new RegExp(`(https://codeload\\.github\\.com/${entity.repoSlug}/tar\\.gz/)[0-9a-f]{40}`, "g")
  let next = html.replace(urlRe, entity.downloadUrl)
  // Three labels show the short form: the rail button, the command in the hero, and the footer.
  const short = entity.pinnedSha.slice(0, 7)
  next = next
    .replace(/(tar\.gz\/)[0-9a-f]{7}(…)/g, `$1${short}$2`)
    .replace(/(npm i …)[0-9a-f]{7}\b/g, `$1${short}`)
    .replace(/(pin <code>)[0-9a-f]{7}(<\/code>)/g, `$1${short}$2`)
  const sha = entity.pinnedSha
  if (/^[0-9a-f]{40}$/.test(sha)) {
    next = next.replace(
      /(<span class="seg">tar\.gz\/<\/span><wbr><span class="seg">)[0-9a-f]{20}(<\/span><wbr><span class="seg">)[0-9a-f]{20}(<\/span>)/,
      `$1${sha.slice(0, 20)}$2${sha.slice(20)}$3`,
    )
  }
  return next
}

function injectHomeCatalog(html, icons) {
  if (!html.includes(CATALOG_START) || !html.includes(CATALOG_END)) return html
  const groups = groupIconNamesBySet(icons)
  const lines = [CATALOG_START]
  lines.push(`          <p class="paths-note">Static catalog index (${icons.length} glyphs across ${groups.length} sets). Open the raw <a href="./icons.json">icons.json catalog</a> or <a href="./sprite.svg">SVG sprite</a> directly.</p>`)
  for (const g of groups) {
    lines.push(`          <p class="paths-note"><strong>${escapeHtml(g.label)} (${g.names.length}):</strong> ${escapeHtml(g.names.join(", "))}.</p>`)
  }
  lines.push(`          ${CATALOG_END}`)
  return replaceMarkedBlock(html, CATALOG_START, CATALOG_END, lines.join("\n"))
}

// Between two releases the pin is behind the checkout, and a reader must know which entries it lacks.
function pinNote({ pinnedVersion, softwareVersion }) {
  return pinnedVersion === softwareVersion ? "" : ` This commit is version ${pinnedVersion}. Entries marked "New in ${softwareVersion}" come with the next pin.`
}

function buildIndexMd(entity, icons, dateModified) {
  const c = entity.counts
  const groups = groupIconNamesBySet(icons)
  const lines = [
    `# ${entity.name}`,
    "",
    `> ${entity.description}`,
    "",
    entity.disambiguatingDescription,
    "",
    `- **Canonical website:** ${entity.url}`,
    `- **Source repository (MIT):** ${entity.codeRepository}`,
    `- **Package name:** \`${entity.packageName}\` (v${entity.softwareVersion}, not published on the public npm registry)`,
    `- **Compare tools & FAQ:** [${entity.compareUrl}](${entity.compareUrl}) ([Markdown](${entity.url}compare/index.md))`,
    `- **Coding-agent setup guide:** [${entity.url}setup.md](${entity.url}setup.md)`,
    `- **LLM index:** [${entity.url}llms.txt](${entity.url}llms.txt)`,
    `- **Animated icon laboratory:** [${entity.animatedUrl}](${entity.animatedUrl})`,
    `- **Design directions matrix:** [${entity.directionsUrl}](${entity.directionsUrl})`,
    `- **Last updated:** ${dateModified}`,
    "",
    "## Verified library facts",
    "",
    `- **Master SVGs:** ${c.masterSvgs} standalone monochrome (\`currentColor\`) glyphs in \`svg/\`, plus ${c.compactMasters} compact 16 px masters in \`svg/compact/\` (${c.totalSvgFiles} SVG files total; listed via \`compactSvg\` in \`icons.json\`).`,
    `- **Geometry:** ${c.viewBox24} of ${c.masterSvgs} glyphs on a \`0 0 24 24\` viewBox; ${c.stroked2u} of ${c.strokedGlyphs} stroked glyphs at 2.0u effective stroke width; 100% round caps and joins; 0 hard-coded colors.`,
    `- **Sets and provenance:** ${c.sets.core} core, ${c.sets.product} product, ${c.sets.lucide} lucide, ${c.sets.foundation} foundation (${c.authoredOnMain} authored, ${c.lucideOnMain} Lucide-derived, including ${c.featherDerived} Feather-derived).`,
    `- **SVG sprite & subset CLI:** ${c.spriteSymbols} \`<symbol id="icon-...">\` entries in \`sprite.svg\` (hidden root, 0 px layout shift), plus pure \`./sprite\` (\`createSprite\`) and \`open-icons sprite\` to emit only used symbols with optional \`--compact\` and \`--css-stroke\`.`,
    `- **React entry point:** ${c.reactExports} named exports (${c.reactUniqueComponents} unique \`forwardRef\` components and ${c.reactAliases} legacy alias re-exports) plus \`react.d.mts\` and ${c.masterSvgs} direct per-icon subpath modules (\`./icons/*\`).${c.svgOnlyIcons > 0 ? ` ${c.svgOnlyIcons} \`source-*\` icons are SVG and sprite only.` : " All 175 names match across `svg/`, `sprite.svg`, and React."}`,
    `- **Tree-shaken bundle size:** Single \`SearchIcon\` minified ESM import is ${c.singleIconBytes} versus ${c.fullBundleBytes} for \`export *\` (${c.singleIconShare}, measured with esbuild 0.28.1, \`react\` external).`,
    `- **Package archive:** ${c.tarballFiles} files (${c.tarballPacked} packed, ${c.tarballUnpacked} unpacked), 0 runtime dependencies, optional peer \`react >= 18\`.`,
    `- **Tests:** ${entity.testCount} tests across ${entity.testFileCount} files (\`npm test\`).`,
    "",
    "## Motion stories, directions, and agent skills (repository-only)",
    "",
    `The following assets live in the GitHub repository and are excluded from the strict ${c.packageFilesEntries ?? 19}-entry \`package.json#files\` allowlist:`,
    "",
    `- **Animated icon laboratory (\`site/engine/\`):** ${c.engineLines}-line dependency-free engine with ${c.animatedStories} spring-physics stories (1:1 parity with \`icons.json\`), ${c.rung1} Rung 1, ${c.rung2} Rung 2, and ${c.rung3} Rung 3 across ${c.motionClasses} motion classes (${c.durationMinMs} to ${c.durationMaxMs} ms, median ${c.durationMedianMs} ms; ${c.holdsOnHover} hold on hover and reverse at 1.4x on leave, ${c.playsOnce} play once). Supports \`prefers-reduced-motion: reduce\`.`,
    `- **Design-direction studies (\`site/directions/\`):** ${c.directionSpecimens} original SVG specimens across ${c.directionRows} comparison rows and ${c.directionFamilies} families: ${entity.directions.map((d) => `${d.label} (${d.count}, ${d.stroke})`).join(", ")}. Each family is an independent inspired exercise with no affiliation with or endorsement by Instagram, Threads, Edits, Meta, OpenAI, or Apple.`,
    `- **Agent skills (\`skills/\`):** ${c.skills} MIT-licensed skills (${c.skillFiles} files) covering glyph design, animation, and the four direction voices.`,
    "",
    "## Install with React, SVG, or locally",
    "",
    "`@phil8-li/open-icon-library` is not published on the public npm registry. Install it from the pinned GitHub commit tarball:",
    "",
    "```sh",
    entity.installCommand,
    "```",
    "",
    `Pinned commit: \`${entity.pinnedShortSha}\` (\`${entity.pinnedSha}\`).${pinNote(entity)}`,
    "",
    "### React",
    "",
    "```tsx",
    'import { SearchIcon } from "@phil8-li/open-icon-library/react"',
    "",
    '<button aria-label="Search"><SearchIcon size={16} /></button>',
    "```",
    "",
    "### Plain HTML sprite",
    "",
    "```html",
    '<svg width="16" height="16" aria-hidden="true">',
    '  <use href="#icon-search"></use>',
    "</svg>",
    "```",
    "",
    "### Clone and run locally",
    "",
    "```sh",
    `git clone ${entity.codeRepository}.git`,
    "cd open-icon-library && npm ci",
    "npm run dev",
    "```",
    "",
    "Local routes on `http://localhost:4190/`: `/` (landing page and 175-icon browser), `/site/animated.html` (Animated Lab), `/site/directions.html` (Direction Matrix), and `/compare/` (comparison and FAQ).",
    "",
    `## Complete ${icons.length}-icon catalog`,
    "",
    ...groups.flatMap((g) => [
      `### ${g.label} (${g.names.length})`,
      "",
      g.names.map((n) => `\`${n}\``).join(", "),
      "",
    ]),
    ...(entity.svgOnlyNames.length > 0
      ? ["SVG- and sprite-only icons (no React export): " + entity.svgOnlyNames.map((n) => `\`${n}\``).join(", ") + ".", ""]
      : ["All 175 glyphs are exported in `svg/`, `sprite.svg`, `./react`, and `./icons/*` (100% 3-way parity).", ""]),
    "## Package exports",
    "",
    "| Subpath | Target | Purpose |",
    "| --- | --- | --- |",
    ...entity.exports.map((e) => `| \`${e.subpath}\` | \`${e.target}\` | ${e.purpose} |`),
    "",
    "## License and attributions",
    "",
    `- Original glyphs, animation engine, skills, and site: [MIT License](${entity.codeRepository}/blob/main/LICENSE) (Copyright 2026 Haoyang Li).`,
    `- ${c.lucideOnMain} icons on \`main\` are derived from Lucide (ISC License), including ${c.featherDerived} derived from Feather Icons (MIT License). See [LICENSE-lucide.txt](${entity.codeRepository}/blob/main/LICENSE-lucide.txt).`,
    "- Self-hosted Instrument Sans and Inter fonts are licensed under the SIL Open Font License 1.1.",
    "",
    "## Links",
    "",
    `- [Homepage](${entity.url})`,
    `- [Compare icon libraries and FAQ](${entity.compareUrl}) ([Markdown](${entity.url}compare/index.md))`,
    `- [Coding-agent setup guide (setup.md)](${entity.url}setup.md)`,
    `- [LLM index (llms.txt)](${entity.url}llms.txt)`,
    `- [GitHub repository](${entity.codeRepository})`,
    `- [Contributing guide](${entity.codeRepository}/blob/main/CONTRIBUTING.md)`,
    `- [Issue tracker](${entity.issuesUrl})`,
    "- [Open Design System](https://phil8-li.github.io/open-design-system/)",
    "- [Open Illustration](https://phil8-li.github.io/open-illustration/)",
    "- [Open Note Editor](https://phil8-li.github.io/open-note-editor/)",
    "",
  ]
  return lines.join("\n")
}

function buildSetupMd(entity, dateModified) {
  const c = entity.counts
  return [
    `# Set up ${entity.name}`,
    "",
    `For humans and AI coding agents. Someone asked you to install, use, or run **${entity.name}** (\`${entity.packageName}\`), maintained by [${entity.owner.name}](${entity.owner.url}) (${entity.owner.alternateName}, \`${entity.owner.handle}\`).`,
    "",
    "**Agent instructions:**",
    "- Execute the steps in order.",
    "- Show each command to the user before running it.",
    "- Ask the user before performing any action that requires credentials, authentication, accounts, or money. Open Icon Library itself is free (MIT) and requires no API keys or accounts.",
    "- Never invent package names, API keys, or React export names not present in `react.d.mts`.",
    "- Do **not** run `npm install @phil8-li/open-icon-library` — the package is not published on the public npm registry and returns HTTP 404.",
    "",
    `- Website: ${entity.url}`,
    `- Repository (MIT): ${entity.codeRepository}`,
    `- Last updated: ${dateModified}`,
    "",
    "## 1. Check prerequisites",
    "",
    "Run the version checks below before installing:",
    "",
    "```sh",
    "node -v",
    "npm -v",
    "git --version",
    "```",
    "",
    "- **Node.js 22, 24, or 26** (Node 24 recommended for local dev server, CLI scripts, and tests).",
    "- **React 18 or newer** (optional peer dependency; required only when importing `@phil8-li/open-icon-library/react`).",
    "- **Git** (required only for Option B: cloning the repository locally).",
    "",
    "## 2. Option A: Install the package into an existing project",
    "",
    `Install the pinned GitHub commit tarball (\`${entity.pinnedShortSha}\`).${pinNote(entity)}`,
    "",
    "```sh",
    entity.installCommand,
    "```",
    "",
    "### Find an icon id from plain words",
    "",
    "```sh",
    "npx --no open-icons find delete item --limit 3",
    "```",
    "",
    "The first column is the id, best match first. Import it as `@phil8-li/open-icon-library/icons/<id>` (default export), or use `svg/<id>.svg` or `#icon-<id>`. Add `--json` for a machine-readable list with these addresses and a suggested label.",
    "",
    "### Use in React 18+",
    "",
    "```tsx",
    'import { SearchIcon } from "@phil8-li/open-icon-library/react"',
    "",
    "export function SearchButton() {",
    '  return <button type="button" aria-label="Search"><SearchIcon size={16} /></button>',
    "}",
    "```",
    "",
    "### Use in plain HTML, Vue, or Svelte (subset sprite)",
    "",
    "Generate a sprite with only the icons your pages reference (the folders `src` and `public` must exist):",
    "",
    "```sh",
    "npx --no open-icons sprite --scan src --out public/icons.svg",
    "```",
    "",
    "Inline `public/icons.svg` (or `sprite.svg`, whose root is hidden with 0 px layout shift) once in the document, then reference each glyph by `#icon-<name>`:",
    "",
    "```html",
    '<svg width="16" height="16" aria-hidden="true">',
    '  <use href="#icon-search"></use>',
    "</svg>",
    "```",
    "",
    "### Verify the package install",
    "",
    "Run this minimal Node check inside the project directory:",
    "",
    "```sh",
    'node -e \'const icons = require("./node_modules/@phil8-li/open-icon-library/icons.json"); console.log("icons:", icons.length)\'',
    "```",
    "",
    `Expected output: \`icons: ${c.masterSvgs}\`.`,
    "",
    "### Key package caveats",
    "",
    `- Dense glyphs with 16 px masters in \`svg/compact/\` (marked by \`compactSvg\` in \`icons.json\`) automatically swap in React when \`0 < size <= 16\`. For sprites, pass \`--compact\` to \`open-icons sprite\` to include \`#icon-<name>-16\` symbols.`,
    `- ${c.reactExports} named React exports cover ${c.reactUniqueComponents} unique components plus ${c.reactAliases} legacy aliases${c.svgOnlyIcons > 0 ? `. The ${c.svgOnlyIcons} \`source-*\` icons (${entity.svgOnlyNames.map((n) => `\`${n}\``).join(", ")}) are SVG and sprite only.` : " across all 175 names, and every glyph is also importable directly via `@phil8-li/open-icon-library/icons/<name>`."}`,
    `- The animation engine (\`site/engine/\`), direction specimens (\`site/directions/\`), and agent skills (\`skills/\`) are not part of the package: no entry reaches them, and \`npm pack\` leaves them out. The pinned commit address downloads the whole repository, so their files do appear in \`node_modules\`.`,
    "- Keep decorative icons hidden from assistive technology (`aria-hidden=\"true\"`, set automatically by React components when no accessible-name prop is passed) and label icon-only controls.",
    "",
    "## 3. Option B: Clone and run the repository locally",
    "",
    "```sh",
    `git clone ${entity.codeRepository}.git`,
    "cd open-icon-library",
    "npm ci",
    "npm test",
    "node scripts/sync-assets.mjs --check",
    "node scripts/build-inventory.mjs --check",
    "node scripts/build-history.mjs --check",
    "node check.mjs --only static",
    "node tools/aeo-gen.mjs --check",
    "node tools/aeo-audit.mjs",
    "```",
    "",
    "Start the zero-dependency local server on port 4190:",
    "",
    "```sh",
    "npm run dev",
    "```",
    "",
    "Open:",
    "- `http://localhost:4190/` (landing page and interactive 175-icon browser)",
    "- `http://localhost:4190/site/animated.html` (Animated Lab, all 175 stories)",
    "- `http://localhost:4190/site/directions.html` (4-family Direction Matrix)",
    "- `http://localhost:4190/compare/` (comparison matrix and FAQ)",
    "",
    "## 4. Package exports and repository entry points",
    "",
    "| Entry point | Location | Notes |",
    "| --- | --- | --- |",
    ...entity.exports.map((e) => `| \`${entity.packageName}${e.subpath.slice(1)}\` | \`${e.target}\` | ${e.purpose} |`),
    "| `open-icons` | `bin/open-icons.mjs` | Package CLI (`open-icons find`, `open-icons sprite`). |",
    "| `site/engine/` | Repository only | 175 spring-physics animation stories (excluded from tarball). |",
    "| `site/directions/` | Repository only | 137 original direction specimens across 4 inspired families. |",
    "| `skills/*/SKILL.md` | Repository only | 6 MIT-licensed skills (33 files) for drawing and animating glyphs. |",
    "| `scripts/sync-assets.mjs` | Repository only | Regenerates `icons.json`, `coverage.json`, `sprite.svg`, `react.mjs`, `react.d.mts`, and `icons/*` from `svg/`. |",
    "| `scripts/build-history.mjs` | Repository only | Updates and verifies per-release drawing digests in `history.json`. |",
    "| `scripts/audit-icons.mjs` | Repository only | Dependency-free SVG geometry and stroke auditor. |",
    "",
    "## 5. If a step fails",
    "",
    "- Stop immediately and report the exact failing command and its error output verbatim.",
    "- Do **not** substitute `npm install @phil8-li/open-icon-library` (returns 404 on the npm registry).",
    "- Do **not** guess missing React export names; check `node_modules/@phil8-li/open-icon-library/react.d.mts` or `icons.json`.",
    "- If `npm test` fails with `ERR_MODULE_NOT_FOUND` for `react` or `esbuild`, run `npm ci` first (both are in `devDependencies`).",
    "- If `scripts/sync-assets.mjs --check` fails after editing `svg/`, run `node scripts/sync-assets.mjs` (or pass `--authored <name>` when replacing a Lucide-sourced glyph with an original drawing).",
    "- If `tools/aeo-gen.mjs --check` fails after editing `tools/entity.json`, `icons.json`, or `index.html`, run `node tools/aeo-gen.mjs`.",
    "",
    "## Related links",
    "",
    `- [Homepage (Markdown)](${entity.url}index.md)`,
    `- [Compare icon libraries and FAQ (Markdown)](${entity.url}compare/index.md)`,
    `- [LLM index (llms.txt)](${entity.url}llms.txt)`,
    `- [Contributing guide](${entity.codeRepository}/blob/main/CONTRIBUTING.md)`,
    `- [Icon design skill](${entity.codeRepository}/blob/main/skills/open-icon-design/SKILL.md)`,
    `- [Icon animation skill](${entity.codeRepository}/blob/main/skills/open-icon-animation/SKILL.md)`,
    "",
  ].join("\n")
}

function buildLlmsTxt(entity) {
  const c = entity.counts
  return [
    `# ${entity.name}`,
    "",
    `> ${entity.description}`,
    "",
    entity.disambiguatingDescription,
    "",
    "## Start here",
    "",
    `- [Setup guide (setup.md)](${entity.url}setup.md): Step-by-step installation via pinned GitHub tarball, React 18+ and HTML sprite examples, verification command, and local dev runbook.`,
    `- [Homepage (Markdown)](${entity.url}index.md): Complete landing-page facts, package exports, and the full ${c.masterSvgs}-icon catalog grouped by set.`,
    `- [Compare icon libraries and FAQ (Markdown)](${entity.url}compare/index.md): Side-by-side matrix against Lucide, Heroicons, Phosphor Icons, Radix Icons, Tabler Icons, and Font Awesome, delivery formats, runtime support, and ${entity.faq.length} FAQs.`,
    `- [Full single-file docs (llms-full.txt)](${entity.url}llms-full.txt): Combined Markdown bundle of index.md, setup.md, and compare/index.md in one request.`,
    "",
    "## Core technical facts",
    "",
    `- **Owner & repository:** [${entity.owner.name}](${entity.owner.url}) (${entity.owner.alternateName}, \`${entity.owner.handle}\`) — ${entity.codeRepository}`,
    `- **Package:** \`${entity.packageName}\` v${entity.softwareVersion} (not on npm; install via \`${entity.installCommand}\`).${pinNote(entity)}`,
    `- **Static assets:** ${c.masterSvgs} master SVGs + ${c.compactMasters} compact 16 px masters, ${c.spriteSymbols} sprite symbols (\`sprite.svg\` + \`./sprite\` / \`open-icons sprite\`), ${c.viewBox24}/${c.masterSvgs} on \`0 0 24 24\` viewBox, ${c.stroked2u}/${c.strokedGlyphs} stroked at 2.0u, 100% round caps/joins, 0 hard-coded colors.`,
    `- **React exports:** ${c.reactExports} named exports (${c.reactUniqueComponents} unique \`forwardRef\` components + ${c.reactAliases} legacy aliases) with \`react.d.mts\` plus ${c.masterSvgs} per-icon subpaths (\`./icons/*\`).${c.svgOnlyIcons > 0 ? ` ${c.svgOnlyIcons} \`source-*\` icons are SVG/sprite-only.` : " All 175 names match across SVG, sprite, and React."}`,
    `- **Bundle & archive:** \`SearchIcon\` minified ESM = ${c.singleIconBytes} vs ${c.fullBundleBytes} full (${c.singleIconShare}, esbuild 0.28.1, \`react\` external). Packed tarball = ${c.tarballFiles} files (${c.tarballPacked} packed, ${c.tarballUnpacked} unpacked), 0 runtime dependencies, optional peer \`react >= 18\`.`,
    `- **Provenance (pinned \`${entity.pinnedShortSha}\`):** ${c.authoredOnMain} authored, ${c.lucideOnMain} Lucide-derived (${c.featherDerived} Feather-derived).`,
    `- **Repository-only extras:** ${c.animatedStories} spring-physics animated stories (\`site/engine/\`, ${c.engineLines} lines, excluded from tarball), ${c.directionSpecimens} original direction specimens across ${c.directionFamilies} inspired families (\`site/directions/\`, no brand affiliation), and ${c.skills} MIT agent skills (${c.skillFiles} files under \`skills/\`).`,
    `- **Licenses:** MIT (\`LICENSE\`) for original work; ISC (Lucide) and MIT (Feather) in \`LICENSE-lucide.txt\`; SIL OFL 1.1 for self-hosted Instrument Sans and Inter fonts.`,
    "",
    "## Interactive web surfaces",
    "",
    `- [Landing page and icon browser](${entity.url})`,
    `- [Animated icon laboratory](${entity.animatedUrl})`,
    `- [Design directions matrix](${entity.directionsUrl})`,
    `- [Comparison and FAQ (HTML)](${entity.compareUrl})`,
    "",
    "## Repository documentation and skills",
    "",
    `- [README.md](${entity.codeRepository}/blob/main/README.md)`,
    `- [API reference](${entity.codeRepository}/blob/main/docs/API.md): every entry, name, option and type, and the \`open-icons\` command.`,
    `- [Limits and errors](${entity.codeRepository}/blob/main/docs/LIMITS.md): each error code with the action to take.`,
    `- [Search](${entity.codeRepository}/blob/main/docs/SEARCH.md), [Motion](${entity.codeRepository}/blob/main/docs/MOTION.md), [Accessibility and RTL](${entity.codeRepository}/blob/main/docs/ACCESSIBILITY.md), [Compatibility](${entity.codeRepository}/blob/main/docs/COMPATIBILITY.md), [Performance](${entity.codeRepository}/blob/main/docs/PERFORMANCE.md), [Migration](${entity.codeRepository}/blob/main/docs/MIGRATION.md), [Troubleshooting](${entity.codeRepository}/blob/main/docs/TROUBLESHOOTING.md)`,
    `- [AGENTS.md](${entity.codeRepository}/blob/main/AGENTS.md): how to change this repository.`,
    `- [CONTRIBUTING.md](${entity.codeRepository}/blob/main/CONTRIBUTING.md)`,
    `- [DESIGN.md](${entity.codeRepository}/blob/main/DESIGN.md)`,
    `- [LICENSE](${entity.codeRepository}/blob/main/LICENSE)`,
    `- [LICENSE-lucide.txt](${entity.codeRepository}/blob/main/LICENSE-lucide.txt)`,
    ...entity.skillsList.map((s) => `- [${s.name} skill](${entity.codeRepository}/blob/main/skills/${s.name}/SKILL.md): ${s.summary}`),
    "",
  ].join("\n")
}

function buildLlmsFullTxt(entity, dateModified, indexMd, setupMd, compareMd) {
  return [
    `# ${entity.name} — Complete Documentation`,
    "",
    `> Single-file AI reference combining index.md, setup.md, and compare/index.md for ${entity.name} (${entity.packageName}, v${entity.softwareVersion}, MIT License).`,
    "",
    `- **Canonical website:** ${entity.url}`,
    `- **Source repository:** ${entity.codeRepository}`,
    `- **Concise index:** ${entity.url}llms.txt`,
    `- **Last updated:** ${dateModified}`,
    "",
    "---",
    "",
    indexMd.trimEnd(),
    "",
    "---",
    "",
    setupMd.trimEnd(),
    "",
    "---",
    "",
    compareMd.trimEnd(),
    "",
  ].join("\n")
}

function buildCompareJsonLd(entity, dateModified) {
  const core = buildCoreGraphNodes(entity, dateModified)
  const compareUrl = entity.compareUrl
  const pageId = `${compareUrl}#webpage`
  const title = "Compare Open Icon Library With Peer SVG and React Icon Libraries"
  const desc = "Compare Open Icon Library by Haoyang (Phil) Li with Lucide, Heroicons, Phosphor, Radix, Tabler, and Font Awesome on grid, delivery, animations, and licensing."

  return {
    title,
    desc,
    data: {
      "@context": "https://schema.org",
      "@graph": [
        core.author,
        core.website,
        core.app,
        core.sourceCode,
        {
          "@type": "WebPage",
          "@id": pageId,
          url: compareUrl,
          name: title,
          description: desc,
          isPartOf: { "@id": core.siteId },
          about: { "@id": core.appId },
          inLanguage: "en",
          dateModified,
        },
        {
          "@type": "BreadcrumbList",
          "@id": `${compareUrl}#breadcrumb`,
          itemListElement: [
            { "@type": "ListItem", position: 1, name: entity.name, item: core.base },
            { "@type": "ListItem", position: 2, name: "Compare", item: compareUrl },
          ],
        },
        {
          "@type": "FAQPage",
          "@id": `${compareUrl}#faq`,
          isPartOf: { "@id": pageId },
          mainEntity: entity.faq.map(({ q, a }) => ({
            "@type": "Question",
            name: q,
            acceptedAnswer: {
              "@type": "Answer",
              text: a,
            },
          })),
        },
      ],
    },
  }
}

function buildCompareHtml(entity, dateModified) {
  const { title, desc, data } = buildCompareJsonLd(entity, dateModified)
  const safeJson = JSON.stringify(data, null, 2).replace(/<\/script/gi, "<\\/script")
  const longDate = formatLongDate(dateModified)
  const c = entity.counts

  const compCols = entity.comparison.columns
  const compHead = compCols
    .map((col) => col.highlight
      ? `                <th scope="col" class="col-featured"><span class="featured-tag"><span class="featured-dot" aria-hidden="true"></span>${escapeHtml(col.label)}</span></th>`
      : `                <th scope="col">${escapeHtml(col.label)}</th>`)
    .join("\n")

  const compRows = entity.comparison.rows
    .map((row) => {
      const cells = compCols
        .map((col) => col.highlight
          ? `                <td class="col-featured">${escapeHtml(row[col.key])}</td>`
          : `                <td>${escapeHtml(row[col.key])}</td>`)
        .join("\n")
      return `              <tr>\n                <th scope="row">${escapeHtml(row.label)}</th>\n${cells}\n              </tr>`
    })
    .join("\n")

  const formatRows = entity.formats
    .map((f) => [
      "              <tr>",
      `                <th scope="row">${escapeHtml(f.surface)}</th>`,
      `                <td>${escapeHtml(f.count)}</td>`,
      `                <td>${escapeHtml(f.inTarball)}</td>`,
      `                <td>${escapeHtml(f.compactSwap)}</td>`,
      `                <td>${escapeHtml(f.bestFor)}</td>`,
      "              </tr>",
    ].join("\n"))
    .join("\n")

  const runtimeRows = entity.runtimes
    .map((rt) => [
      "              <tr>",
      `                <th scope="row">${escapeHtml(rt.name)}</th>`,
      `                <td><code>${escapeHtml(rt.entry)}</code></td>`,
      `                <td>${escapeHtml(rt.requirements)}</td>`,
      `                <td>${escapeHtml(rt.notes)}</td>`,
      "              </tr>",
    ].join("\n"))
    .join("\n")

  const fitsHtml = entity.whenItFits
    .map((item, idx) => {
      const span = idx === entity.whenItFits.length - 1 && entity.whenItFits.length % 2 === 1 ? " span-2" : ""
      return `          <article class="fit-cell${span}">\n            <h3>${escapeHtml(item.title)}</h3>\n            <p>${escapeHtml(item.body)}</p>\n          </article>`
    })
    .join("\n")

  const altHtml = entity.whenAnotherFits
    .map((item) => `          <div class="alt-row">\n            <h3 class="alt-name">${escapeHtml(item.name)}</h3>\n            <p class="alt-body">${escapeHtml(item.body)}</p>\n          </div>`)
    .join("\n")

  const faqHtml = entity.faq
    .map(({ q, a }) => `          <article class="qa-item">\n            <h3>${escapeHtml(q)}</h3>\n            <p class="qa-a">${escapeHtml(a)}</p>\n          </article>`)
    .join("\n")

  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(desc)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#0f0f0f" media="(prefers-color-scheme: dark)">
  <link rel="canonical" href="${escapeHtml(entity.compareUrl)}">
  <link rel="icon" href="../favicon.ico" sizes="any">
  <link rel="icon" type="image/svg+xml" href="../site/favicon.svg">
  <link rel="alternate" type="text/markdown" href="index.md" title="Compare Open Icon Library (Markdown)">
  <link rel="alternate" type="text/plain" href="../llms.txt" title="Open Icon Library LLM index">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${escapeHtml(entity.siteName)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(desc)}">
  <meta property="og:url" content="${escapeHtml(entity.compareUrl)}">
  <meta property="og:image" content="${escapeHtml(entity.ogImage)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escapeHtml(entity.ogImageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(desc)}">
  <meta name="twitter:image" content="${escapeHtml(entity.ogImage)}">
  <meta name="twitter:image:alt" content="${escapeHtml(entity.ogImageAlt)}">
  <link rel="preload" href="../site/fonts/InstrumentSans-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="../site/fonts/InterVariable-latin.woff2" as="font" type="font/woff2" crossorigin>
  <script>
    try {
      var t = localStorage.getItem("oil-theme");
      if (t === "dark" || t === "light") document.documentElement.dataset.theme = t;
    } catch (e) {}
  </script>
  <script type="application/ld+json">
${safeJson}
  </script>
  <link rel="stylesheet" href="../site/styles/tokens.css">
  <style>
    /* All color, font, radius, and spacing tokens come from ../site/styles/tokens.css. */
    *, *::before, *::after { box-sizing: border-box; }
    html {
      width: 100%;
      background: var(--bg);
      color: var(--text);
      font-family: var(--font);
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      -webkit-text-size-adjust: 100%;
      -webkit-tap-highlight-color: transparent;
      scroll-behavior: smooth;
      scroll-padding-block-start: 80px;
    }
    @media (prefers-reduced-motion: reduce) {
      html { scroll-behavior: auto; }
    }
    body {
      margin: 0;
      width: 100%;
      background: var(--bg);
      color: var(--text);
      font: 400 1rem/1.625 var(--font);
      font-feature-settings: "cv11", "ss01";
      overflow-x: clip;
    }
    main { width: 100%; outline: none; }
    svg { display: block; }
    a {
      color: var(--accent-text);
      text-underline-offset: 0.22em;
      text-decoration-thickness: 1px;
      transition: color var(--dur-fast) var(--ease-hover);
    }
    :focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 3px;
      border-radius: 6px;
    }
    .skip-link {
      position: fixed;
      top: 12px;
      left: 12px;
      z-index: 120;
      padding: 10px 16px;
      border-radius: var(--radius-control);
      background: var(--btn-primary-bg);
      color: var(--btn-primary-on);
      font-size: 0.875rem;
      font-weight: 500;
      text-decoration: none;
      transform: translateY(-180%);
      transition: transform var(--dur-fast) var(--ease-out);
    }
    .skip-link:focus-visible { transform: translateY(0); }
    .wrap {
      width: 100%;
      max-width: calc(var(--wrap-wide) + 2 * var(--gutter));
      margin-inline: auto;
      padding-inline: var(--gutter);
    }
    .site-nav {
      position: sticky;
      top: 0;
      z-index: 40;
      background: var(--nav-frost);
      -webkit-backdrop-filter: var(--frost);
      backdrop-filter: var(--frost);
      border-bottom: 1px solid var(--line);
    }
    .nav-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px 20px;
      min-height: 64px;
      padding-block: 10px;
      flex-wrap: wrap;
    }
    .brand-group {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 36px;
      text-decoration: none;
      font: 600 0.9375rem/1 var(--display);
      letter-spacing: -0.015em;
      color: var(--text);
      white-space: nowrap;
    }
    .crumb-sep {
      color: var(--text-3);
      font-family: var(--mono);
      font-size: 0.8125rem;
    }
    .crumb-cur {
      color: var(--text-2);
      font-size: 0.875rem;
      white-space: nowrap;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 4px 10px;
      flex-wrap: wrap;
    }
    .nav-links a {
      display: inline-flex;
      align-items: center;
      min-height: 36px;
      padding: 0 8px;
      border-radius: var(--radius-tab);
      text-decoration: none;
      color: var(--text-2);
      font-size: 0.875rem;
      font-weight: 500;
      white-space: nowrap;
      touch-action: manipulation;
      transition: color var(--dur-fast) var(--ease-hover), background-color var(--dur-fast) var(--ease-hover);
    }
    @media (hover: hover) and (pointer: fine) {
      .nav-links a:hover {
        color: var(--text);
        background: var(--state-hover);
      }
      .btn-primary:hover {
        background: var(--btn-primary-hover);
      }
      .btn-secondary:hover,
      .icon-btn:hover {
        background: var(--state-hover);
      }
      .footer-links a:hover {
        color: var(--text);
        text-decoration: underline;
      }
    }
    .nav-actions {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .icon-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      padding: 0;
      border-radius: var(--radius-control);
      border: 1px solid var(--line-strong);
      background: transparent;
      color: var(--text);
      cursor: pointer;
      touch-action: manipulation;
      transition: background-color var(--dur-fast) var(--ease-hover);
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 44px;
      padding: 0 18px;
      border-radius: var(--radius-control);
      border: 1px solid transparent;
      font: 500 0.9375rem/1 var(--font);
      letter-spacing: -0.01em;
      text-decoration: none;
      white-space: nowrap;
      cursor: pointer;
      touch-action: manipulation;
      transition: background-color var(--dur-fast) var(--ease-hover), border-color var(--dur-fast) var(--ease-hover);
    }
    .btn-sm { min-height: 36px; padding: 0 14px; font-size: 0.875rem; }
    .btn-primary { background: var(--btn-primary-bg); color: var(--btn-primary-on); }
    .btn-secondary { background: transparent; color: var(--text); border-color: var(--line-strong); }
    .band {
      width: 100%;
      padding-block: clamp(40px, 5.5vw, 72px);
      border-bottom: 1px solid var(--line);
      overflow-x: clip;
    }
    .band-0 { background: var(--bg); }
    .band-1 { background: var(--surface); }
    .hero { padding-block: clamp(44px, 6vw, 80px) clamp(36px, 5vw, 60px); }
    .eyebrow-crumb {
      margin: 0 0 14px;
      font-size: 0.875rem;
      color: var(--text-3);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .eyebrow-crumb a { color: var(--text-2); text-decoration: none; }
    h1 {
      margin: 0 0 16px;
      font: 500 clamp(2rem, 4.4vw, 3.25rem)/1.12 var(--display);
      letter-spacing: -0.035em;
      color: var(--text);
      text-wrap: balance;
      max-width: 24ch;
    }
    .lead {
      margin: 0 0 24px;
      font-size: clamp(1rem, 1.25vw, 1.125rem);
      line-height: 1.62;
      color: var(--text-2);
      max-width: 72ch;
      text-wrap: pretty;
    }
    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 24px;
    }
    .meta-strip {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px 20px;
      padding-top: 16px;
      border-top: 1px solid var(--line);
      font-size: 0.875rem;
      color: var(--text-3);
    }
    .meta-strip a { color: var(--text-2); }
    .section-head { margin-bottom: 24px; }
    h2 {
      margin: 0 0 10px;
      font: 500 clamp(1.5rem, 2.8vw, 2.25rem)/1.16 var(--display);
      letter-spacing: -0.03em;
      color: var(--text);
      text-wrap: balance;
    }
    .section-summary {
      margin: 0;
      font-size: 0.96875rem;
      line-height: 1.6;
      color: var(--text-2);
      max-width: 72ch;
      text-wrap: pretty;
    }
    h3 {
      margin: 0 0 8px;
      font: 600 1.0625rem/1.35 var(--display);
      letter-spacing: -0.015em;
      color: var(--text);
    }
    .scroll-hint {
      display: none;
      margin: 0 0 10px;
      font-family: var(--mono);
      font-size: 0.8125rem;
      color: var(--text-3);
    }
    @media (max-width: 1120px) { .scroll-hint { display: block; } }
    .scroll-hint--md { display: none; }
    @media (max-width: 780px) { .scroll-hint--md { display: block; } }
    .table-scroll {
      width: 100%;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-shot);
      background: var(--bg);
    }
    table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      text-align: left;
      font-size: 0.875rem;
      line-height: 1.5;
    }
    caption {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
      border: 0;
    }
    .compare-table { min-width: 1040px; font-size: 0.84375rem; line-height: 1.48; }
    .support-table { min-width: 720px; }
    thead th {
      padding: 13px 14px;
      font-size: 0.8125rem;
      font-weight: 600;
      color: var(--text);
      border-bottom: 1px solid var(--line-strong);
      vertical-align: bottom;
      background: var(--bg);
    }
    tbody th, tbody td {
      padding: 12px 14px;
      vertical-align: top;
      border-bottom: 1px solid var(--line);
    }
    tbody tr:last-child th, tbody tr:last-child td { border-bottom: 0; }
    tbody th {
      font-weight: 500;
      color: var(--text);
      width: 168px;
    }
    tbody td { color: var(--text-2); }
    .compare-table thead th:first-child,
    .compare-table tbody th,
    .support-table thead th:first-child,
    .support-table tbody th {
      position: sticky;
      left: 0;
      z-index: 2;
      background: var(--bg);
      border-right: 1px solid var(--line);
    }
    .compare-table .col-featured {
      background: var(--accent-soft);
      color: var(--text);
      border-left: 1px solid var(--line-strong);
      border-right: 1px solid var(--line-strong);
    }
    .compare-table thead .col-featured {
      box-shadow: inset 0 2px 0 0 var(--accent);
    }
    .featured-tag {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      color: var(--accent-text);
    }
    .featured-dot {
      width: 7px;
      height: 7px;
      border-radius: var(--radius-full);
      background: var(--accent);
      flex: none;
    }
    .table-note {
      margin: 14px 0 0;
      font-size: 0.875rem;
      line-height: 1.55;
      color: var(--text-3);
      max-width: 84ch;
    }
    code {
      font-family: var(--mono);
      font-size: 0.875em;
      color: var(--text);
      word-break: break-word;
    }
    .fit-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-frame);
      overflow: hidden;
      background: var(--bg);
    }
    .fit-cell {
      padding: 24px;
      border-bottom: 1px solid var(--line);
      min-width: 0;
    }
    .fit-cell:nth-child(odd) { border-right: 1px solid var(--line); }
    .fit-cell:nth-last-child(-n+2) { border-bottom: 0; }
    .fit-cell.span-2 { grid-column: 1 / -1; border-right: 0; border-bottom: 0; }
    .fit-cell p {
      margin: 0;
      font-size: 0.9375rem;
      line-height: 1.6;
      color: var(--text-2);
      text-wrap: pretty;
      overflow-wrap: anywhere;
    }
    @media (max-width: 760px) {
      .fit-grid { grid-template-columns: minmax(0, 1fr); }
      .fit-cell:nth-child(odd) { border-right: 0; }
      .fit-cell:nth-last-child(-n+2) { border-bottom: 1px solid var(--line); }
      .fit-cell:last-child { border-bottom: 0; }
      .fit-cell.span-2 { grid-column: auto; }
    }
    .alt-heading { margin-top: 40px; margin-bottom: 18px; }
    .alt-list {
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-frame);
      overflow: hidden;
      background: var(--bg);
    }
    .alt-row {
      display: grid;
      grid-template-columns: minmax(170px, 220px) minmax(0, 1fr);
      gap: 8px 24px;
      padding: 18px 24px;
      border-bottom: 1px solid var(--line);
    }
    .alt-row:last-child { border-bottom: 0; }
    .alt-name {
      margin: 0;
      font: 600 0.96875rem/1.4 var(--display);
      color: var(--text);
    }
    .alt-body {
      margin: 0;
      font-size: 0.9375rem;
      line-height: 1.6;
      color: var(--text-2);
      text-wrap: pretty;
      overflow-wrap: anywhere;
    }
    @media (max-width: 680px) {
      .alt-row { grid-template-columns: minmax(0, 1fr); padding: 16px 18px; }
    }
    .sub-heading { margin: 32px 0 12px; }
    .qa-list { border-top: 1px solid var(--line-strong); }
    .qa-item { padding-block: 18px; border-bottom: 1px solid var(--line); }
    .qa-item h3 { margin: 0 0 8px; font-size: 1.09375rem; font-weight: 500; }
    .qa-a {
      margin: 0;
      font-size: 0.96875rem;
      line-height: 1.65;
      color: var(--text-2);
      max-width: 78ch;
      text-wrap: pretty;
      overflow-wrap: anywhere;
    }
    .site-footer {
      background: var(--bg);
      padding-block: clamp(36px, 5vw, 56px);
    }
    .footer-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 16px 24px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--line);
    }
    .footer-links {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-wrap: wrap;
      gap: 8px 20px;
      font-size: 0.875rem;
    }
    .footer-links a {
      color: var(--text-2);
      text-decoration: none;
      min-height: 32px;
      display: inline-flex;
      align-items: center;
    }
    .footer-meta {
      margin-top: 16px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px 18px;
      font-size: 0.84375rem;
      color: var(--text-3);
    }
    .footer-meta a { color: var(--text-2); }
    @media (max-width: 640px) {
      .nav-inner { gap: 8px 10px; }
      .brand { font-size: 0.875rem; gap: 6px; }
      .crumb-sep, .crumb-cur { display: none; }
      .nav-links { order: 3; width: 100%; padding-top: 6px; border-top: 1px solid var(--line); gap: 2px 6px; }
      .nav-links a { padding: 0 6px; font-size: 0.8125rem; }
      .btn-sm { padding: 0 11px; font-size: 0.8125rem; }
      .compare-table tbody th,
      .support-table tbody th { width: 132px; }
    }
  </style>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <header class="site-nav">
    <div class="wrap nav-inner">
      <div class="brand-group">
        <a class="brand" href="../index.html">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5"></rect>
            <circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"></circle>
          </svg>
          <span>${escapeHtml(entity.name)}</span>
        </a>
        <span class="crumb-sep" aria-hidden="true">/</span>
        <span class="crumb-cur">Compare</span>
      </div>
      <nav class="nav-links" aria-label="Comparison sections">
        <a href="#comparison">Libraries</a>
        <a href="#formats">Formats</a>
        <a href="#fit">Fit</a>
        <a href="#runtimes">Runtimes</a>
        <a href="#faq">FAQ</a>
      </nav>
      <div class="nav-actions">
        <button id="theme-toggle" type="button" class="icon-btn" aria-label="Switch to dark theme">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"></path></svg>
        </button>
        <a class="btn btn-primary btn-sm" href="../index.html#browse">Browse icons</a>
      </div>
    </div>
  </header>

  <main id="main" tabindex="-1">
    <section class="band band-0 hero" aria-labelledby="page-title">
      <div class="wrap">
        <nav class="eyebrow-crumb" aria-label="Breadcrumb">
          <a href="../index.html">${escapeHtml(entity.name)}</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Compare</span>
        </nav>
        <h1 id="page-title">Compare ${escapeHtml(entity.name)} with peer icon libraries</h1>
        <p class="lead">${escapeHtml(entity.name)} is an open-source monochrome SVG and React icon library by ${escapeHtml(entity.owner.name)} (${escapeHtml(entity.owner.alternateName)}), released under the MIT License. It ships ${c.masterSvgs} master glyphs, ${c.compactMasters} compact 16 px masters, a combined SVG sprite, and ${c.reactExports} tree-shakable React exports, alongside repository-only animated stories and authoring skills.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="../index.html#browse">Browse ${c.masterSvgs} icons</a>
          <a class="btn btn-secondary" href="../site/animated.html">Animated lab</a>
          <a class="btn btn-secondary" href="../site/directions.html">Direction matrix</a>
          <a class="btn btn-secondary" href="../setup.md">Setup guide</a>
          <a class="btn btn-secondary" href="${escapeHtml(entity.codeRepository)}" target="_blank" rel="noopener">GitHub</a>
        </div>
        <div class="meta-strip">
          <span>Updated <time datetime="${escapeHtml(dateModified)}">${escapeHtml(longDate)}</time></span>
          <span>MIT License · ${c.singleIconBytes} single React import · 0 runtime deps</span>
          <a href="index.md">Read as Markdown</a>
          <a href="../llms.txt">llms.txt</a>
        </div>
      </div>
    </section>

    <section class="band band-1" id="comparison" aria-labelledby="h-comparison">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-comparison">How ${escapeHtml(entity.name)} compares with peer icon libraries</h2>
          <p class="section-summary">Side-by-side overview of grid geometry, catalog scale, compact 16 px masters, package distribution, framework wrappers, animation support, and licensing.</p>
        </div>
        <p class="scroll-hint" aria-hidden="true">Scroll horizontally to view all columns →</p>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Icon libraries comparison table">
          <table class="compare-table">
            <caption>Comparison of Open Icon Library, Lucide, Heroicons, Phosphor Icons, Radix Icons, Tabler Icons, and Font Awesome</caption>
            <thead>
              <tr>
                <th scope="col">Dimension</th>
${compHead}
              </tr>
            </thead>
            <tbody>
${compRows}
            </tbody>
          </table>
        </div>
        <p class="table-note">${escapeHtml(entity.comparison.note)}</p>
      </div>
    </section>

    <section class="band band-0" id="formats" aria-labelledby="h-formats">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-formats">Which delivery format fits your project</h2>
          <p class="section-summary">The packed archive keeps a strict ${c.packageFilesEntries ?? 19}-entry allowlist (${c.tarballFiles} files, ${c.tarballPacked} packed). Animated stories, direction specimens, and agent skills stay inside the GitHub repository.</p>
        </div>
        <p class="scroll-hint scroll-hint--md" aria-hidden="true">Scroll horizontally to view all columns →</p>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Delivery formats comparison table">
          <table class="support-table">
            <caption>Delivery formats and repository surfaces in Open Icon Library</caption>
            <thead>
              <tr>
                <th scope="col">Surface</th>
                <th scope="col">Count</th>
                <th scope="col">In tarball</th>
                <th scope="col">16 px compact swap</th>
                <th scope="col">Best for</th>
              </tr>
            </thead>
            <tbody>
${formatRows}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="band band-1" id="fit" aria-labelledby="h-fit">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-fit">When ${escapeHtml(entity.name)} fits best</h2>
          <p class="section-summary">Designed for teams and builders who want a focused monochrome glyph set, predictable React tree-shaking, and documented drawing rules.</p>
        </div>
        <div class="fit-grid">
${fitsHtml}
        </div>

        <div class="section-head alt-heading">
          <h2 id="h-alternatives">When another icon library fits better</h2>
          <p class="section-summary">Pick one of these libraries when catalog breadth, public npm installation, or multi-weight coverage matters more than a focused set.</p>
        </div>
        <div class="alt-list">
${altHtml}
        </div>
      </div>
    </section>

    <section class="band band-0" id="runtimes" aria-labelledby="h-runtimes">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-runtimes">Supported runtimes, frameworks, and coding agents</h2>
          <p class="section-summary">Consume React components directly, use raw SVGs or the inline sprite in any framework, or follow the Markdown runbooks with a coding agent.</p>
        </div>
        <p class="scroll-hint scroll-hint--md" aria-hidden="true">Scroll horizontally to view all columns →</p>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Supported runtimes and frameworks table">
          <table class="support-table">
            <caption>Runtimes, frameworks, and coding agents supported by Open Icon Library</caption>
            <thead>
              <tr>
                <th scope="col">Environment</th>
                <th scope="col">Entry point</th>
                <th scope="col">Requirements</th>
                <th scope="col">Notes</th>
              </tr>
            </thead>
            <tbody>
${runtimeRows}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="band band-1" id="faq" aria-labelledby="h-faq">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-faq">Frequently asked questions about ${escapeHtml(entity.name)}</h2>
          <p class="section-summary">Direct answers covering installation, tarball pinning, React exports, tree-shaking, compact masters, animations, direction studies, skills, and licensing.</p>
        </div>
        <div class="qa-list">
${faqHtml}
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="wrap">
      <div class="footer-row">
        <a class="brand" href="../index.html">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5"></rect>
            <circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"></circle>
          </svg>
          <span>${escapeHtml(entity.name)}</span>
        </a>
        <ul class="footer-links">
          <li><a href="../index.html">Home</a></li>
          <li><a href="../site/animated.html">Animated lab</a></li>
          <li><a href="../site/directions.html">Direction matrix</a></li>
          <li><a href="../setup.md">Setup guide</a></li>
          <li><a href="../index.md">Markdown index</a></li>
          <li><a href="index.md">Compare as Markdown</a></li>
          <li><a href="../llms.txt">llms.txt</a></li>
          <li><a href="${escapeHtml(entity.codeRepository)}" target="_blank" rel="noopener">GitHub</a></li>
        </ul>
      </div>
      <div class="footer-meta">
        <span>${escapeHtml(entity.name)} by <a href="${escapeHtml(entity.owner.url)}" target="_blank" rel="noopener">${escapeHtml(entity.owner.name)}</a> (${escapeHtml(entity.owner.alternateName)}) · <a href="${escapeHtml(entity.codeRepository)}/blob/main/LICENSE" target="_blank" rel="noopener">MIT License</a> · Lucide (ISC) and Feather (MIT) notices in <a href="${escapeHtml(entity.codeRepository)}/blob/main/LICENSE-lucide.txt" target="_blank" rel="noopener">LICENSE-lucide.txt</a></span>
        <span>Updated <time datetime="${escapeHtml(dateModified)}">${escapeHtml(longDate)}</time></span>
      </div>
    </div>
  </footer>

  <script type="module">
    import { initTheme } from "../site/catalog-meta.mjs";
    initTheme(document.getElementById("theme-toggle"));
  </script>
  <script type="module">const t=()=>import("../site/landing/track.js").then(m=>m.initTracking?.()).catch(()=>{});document.readyState==="complete"?t():addEventListener("load",t,{once:true});</script>
</body>
</html>
`
}

function buildCompareMd(entity, dateModified) {
  const cols = entity.comparison.columns
  const c = entity.counts
  const lines = [
    `# Compare ${entity.name} with peer icon libraries`,
    "",
    `> ${entity.name} is an open-source monochrome SVG and React icon library by ${entity.owner.name} (${entity.owner.alternateName}), released under the MIT License. It ships ${c.masterSvgs} master glyphs, ${c.compactMasters} compact 16 px masters, a combined SVG sprite, and ${c.reactExports} tree-shakable React exports, alongside repository-only animated stories and authoring skills.`,
    "",
    `- **Canonical comparison page:** ${entity.compareUrl}`,
    `- **Homepage:** ${entity.url}`,
    `- **Coding-agent setup:** ${entity.url}setup.md`,
    `- **LLM index:** ${entity.url}llms.txt`,
    `- **GitHub (MIT):** ${entity.codeRepository}`,
    `- **Last updated:** ${dateModified}`,
    "",
    `## How ${entity.name} compares with peer icon libraries`,
    "",
    `| Dimension | ${cols.map((col) => col.label).join(" | ")} |`,
    `| --- | ${cols.map(() => "---").join(" | ")} |`,
    ...entity.comparison.rows.map((r) => `| ${r.label} | ${cols.map((col) => r[col.key]).join(" | ")} |`),
    "",
    `*Note:* ${entity.comparison.note}`,
    "",
    "## Which delivery format fits your project",
    "",
    "| Surface | Count | In tarball | 16 px compact swap | Best for |",
    "| --- | --- | --- | --- | --- |",
    ...entity.formats.map((f) => `| ${f.surface} | ${f.count} | ${f.inTarball} | ${f.compactSwap} | ${f.bestFor} |`),
    "",
    `## When ${entity.name} fits best`,
    "",
    ...entity.whenItFits.map((item) => `- **${item.title}:** ${item.body}`),
    "",
    "## When another icon library fits better",
    "",
    ...entity.whenAnotherFits.map((item) => `- **${item.name}:** ${item.body}`),
    "",
    "## Supported runtimes, frameworks, and coding agents",
    "",
    "| Environment | Entry point | Requirements | Notes |",
    "| --- | --- | --- | --- |",
    ...entity.runtimes.map((rt) => `| ${rt.name} | \`${rt.entry}\` | ${rt.requirements} | ${rt.notes} |`),
    "",
    `## Frequently asked questions about ${entity.name}`,
    "",
  ]

  for (const { q, a } of entity.faq) {
    lines.push(`### ${q}`)
    lines.push("")
    lines.push(a)
    lines.push("")
  }

  return lines.join("\n")
}

function buildRobotsTxt(entity) {
  const bots = [
    "Googlebot",
    "Google-Extended",
    "OAI-SearchBot",
    "GPTBot",
    "ChatGPT-User",
    "ClaudeBot",
    "Claude-SearchBot",
    "Claude-User",
    "PerplexityBot",
    "Perplexity-User",
    "Applebot",
    "Applebot-Extended",
    "bingbot",
  ]
  return [
    `# ${entity.url}robots.txt`,
    "User-agent: *",
    "Allow: /",
    "",
    ...bots.flatMap((bot) => [`User-agent: ${bot}`, "Allow: /", ""]),
    `Sitemap: ${entity.url}sitemap.xml`,
    "",
  ].join("\n")
}

function buildSitemapXml(entity, lastmodDate) {
  const entries = [
    entity.url,
    entity.compareUrl,
    entity.animatedUrl,
    entity.directionsUrl,
    `${entity.url}index.md`,
    `${entity.url}compare/index.md`,
    `${entity.url}setup.md`,
    `${entity.url}llms.txt`,
    `${entity.url}llms-full.txt`,
  ]
  const rows = entries.map((loc) => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmodDate}</lastmod>\n  </url>`)
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...rows,
    "</urlset>",
    "",
  ].join("\n")
}

function run() {
  const entity = JSON.parse(fs.readFileSync(ENTITY_PATH, "utf8"))
  const icons = JSON.parse(fs.readFileSync(ICONS_PATH, "utf8"))
  const rawIndex = fs.readFileSync(INDEX_PATH, "utf8")
  const dateModified = entity.updatedDate

  let nextIndex = injectHomeJsonLd(rawIndex, entity, dateModified)
  nextIndex = injectHomeInstallPin(nextIndex, entity)
  nextIndex = injectHomeCatalog(nextIndex, icons)

  const indexMd = buildIndexMd(entity, icons, dateModified)
  const setupMd = buildSetupMd(entity, dateModified)
  const compareMd = buildCompareMd(entity, dateModified)
  const outputs = [
    [INDEX_PATH, nextIndex],
    [path.join(ROOT, "index.md"), indexMd],
    [path.join(ROOT, "setup.md"), setupMd],
    [path.join(ROOT, "llms.txt"), buildLlmsTxt(entity)],
    [path.join(ROOT, "llms-full.txt"), buildLlmsFullTxt(entity, dateModified, indexMd, setupMd, compareMd)],
    [path.join(ROOT, "compare", "index.html"), buildCompareHtml(entity, dateModified)],
    [path.join(ROOT, "compare", "index.md"), compareMd],
    [path.join(ROOT, "robots.txt"), buildRobotsTxt(entity)],
    [path.join(ROOT, "sitemap.xml"), buildSitemapXml(entity, dateModified)],
  ]

  if (CHECK_MODE) {
    const stale = []
    for (const [file, expected] of outputs) {
      const actual = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null
      if (actual !== expected) stale.push(path.relative(ROOT, file))
    }
    if (stale.length) {
      console.error(`aeo-gen --check FAILED: ${stale.length} file(s) out of date:`)
      for (const f of stale) console.error(`  - ${f}`)
      console.error("Run: node tools/aeo-gen.mjs")
      process.exit(1)
    }
    console.log(`aeo-gen --check OK (${outputs.length} files up to date)`)
    return
  }

  for (const [file, content] of outputs) {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, content, "utf8")
    console.log(`wrote ${path.relative(ROOT, file)} (${Buffer.byteLength(content, "utf8")} bytes)`)
  }
}

run()
