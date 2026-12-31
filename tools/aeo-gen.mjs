#!/usr/bin/env node
/**
 * Single-source AEO & SEO generator for Open Icon Library.
 *
 * Renders package and catalog facts into marked docs and site metadata:
 *   - index.html JSON-LD @graph between <!-- AEO:JSONLD:START --> and <!-- AEO:JSONLD:END -->
 *   - index.html static no-JS icon catalog list between <!-- AEO:CATALOG:START --> and <!-- AEO:CATALOG:END -->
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

import ts from "typescript"
import { rasterize, legibility, isLegible } from "../scripts/raster.mjs"
import { ICON_STORIES } from "../site/engine/stories.mjs"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, "..")
const PACKAGE_PATH = path.join(ROOT, "package.json")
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
    throw new Error(`Expected ${startMark} and ${endMark}`)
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

function injectJsonLd(html, data) {
  const safeJson = JSON.stringify(data).replace(/<\/script/gi, "<\\/script")
  const block = `${JSONLD_START}\n  <script type="application/ld+json">${safeJson}</script>\n  ${JSONLD_END}`
  return replaceMarkedBlock(html, JSONLD_START, JSONLD_END, block)
}

function buildAnimatedJsonLd(html, entity) {
  const { animatedUrl: url, updatedDate: dateModified } = entity
  const { author, website, base, siteId, authorId } = buildCoreGraphNodes(entity, dateModified)
  return {
    "@context": "https://schema.org",
    "@graph": [
      author, website,
      {
        "@type": "WebPage", "@id": `${url}#webpage`, url,
        name: parseTitle(html), description: parseMetaContent(html, "name", "description"),
        isPartOf: { "@id": siteId }, author: { "@id": authorId }, inLanguage: "en", dateModified,
      },
      {
        "@type": "BreadcrumbList", "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: entity.name, item: base },
          { "@type": "ListItem", position: 2, name: "Animated Lab", item: url },
        ],
      },
    ],
  }
}

function injectHomeInstallPin(html, entity) {
  const urlRe = new RegExp(`(https://codeload\\.github\\.com/${entity.repoSlug}/tar\\.gz/)[0-9a-f]{40}`, "g")
  const pin = entity.pinnedVersion === entity.softwareVersion ? `Version ${entity.pinnedVersion}.` :
    `The pinned commit is version ${entity.pinnedVersion}. The current source is ${entity.softwareVersion}.`
  return html.replace(urlRe, entity.downloadUrl)
    .replace(/<span id="pin-version">[^<]*<\/span>/, `<span id="pin-version">${pin}</span>`)
}

function injectHomeCatalog(html, icons) {
  const names = icons.map(({ name }) => escapeHtml(name))
  const thumbs = names.map(name =>
    `            <button type="button" data-value="${name}" aria-label="${name}" title="${name}" aria-pressed="${name === "compass"}" disabled><svg aria-hidden="true"><use href="./sprite.svg#icon-${name}"></use></svg></button>`
  )
  return replaceMarkedBlock(html, CATALOG_START, CATALOG_END,
    [CATALOG_START, ...thumbs, `            ${CATALOG_END}`].join("\n"))
}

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
    `- **React entry point:** ${c.reactExports} named exports (${c.reactUniqueComponents} unique \`forwardRef\` components and ${c.reactAliases} legacy alias re-exports) plus \`react.d.mts\` and ${c.masterSvgs} direct per-icon subpath modules (\`./icons/*\`).${c.svgOnlyIcons > 0 ? ` ${c.svgOnlyIcons} \`source-*\` icons are SVG and sprite only.` : " All " + c.masterSvgs + " names match across `svg/`, `sprite.svg`, and React."}`,
    `- **Tree-shaken bundle size:** Single \`SearchIcon\` minified ESM import is ${c.singleIconBytes} versus ${c.fullBundleBytes} for \`export *\` (${c.singleIconShare}, measured with esbuild 0.28.1, \`react\` external).`,
    `- **Package archive:** ${c.tarballFiles} files (${c.tarballPacked} packed, ${c.tarballUnpacked} unpacked), 0 runtime dependencies, optional peer \`react >= 18\`.`,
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
    "Local routes on `http://localhost:4190/`: `/` (landing page and " + c.masterSvgs + "-icon browser), `/site/animated.html` (Animated Lab), `/site/directions.html` (Direction Matrix), and `/compare/` (comparison and FAQ).",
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
      : ["All " + c.masterSvgs + " glyphs are exported in `svg/`, `sprite.svg`, `./react`, and `./icons/*` (100% 3-way parity).", ""]),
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
    `- ${c.reactExports} named React exports cover ${c.reactUniqueComponents} unique components plus ${c.reactAliases} legacy aliases${c.svgOnlyIcons > 0 ? `. The ${c.svgOnlyIcons} \`source-*\` icons (${entity.svgOnlyNames.map((n) => `\`${n}\``).join(", ")}) are SVG and sprite only.` : " across all " + c.masterSvgs + " names, and every glyph is also importable directly via `@phil8-li/open-icon-library/icons/<name>`."}`,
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
    "- `http://localhost:4190/` (landing page and interactive " + c.masterSvgs + "-icon browser)",
    "- `http://localhost:4190/site/animated.html` (Animated Lab, all " + c.masterSvgs + " stories)",
    "- `http://localhost:4190/site/directions.html` (4-family Direction Matrix)",
    "- `http://localhost:4190/compare/` (comparison matrix and FAQ)",
    "",
    "## 4. Package exports and repository entry points",
    "",
    "| Entry point | Location | Notes |",
    "| --- | --- | --- |",
    ...entity.exports.map((e) => `| \`${entity.packageName}${e.subpath.slice(1)}\` | \`${e.target}\` | ${e.purpose} |`),
    "| `open-icons` | `bin/open-icons.mjs` | Package CLI (`open-icons find`, `open-icons sprite`). |",
    "| `site/engine/` | Repository only | " + c.masterSvgs + " spring-physics animation stories (excluded from tarball). |",
    "| `site/directions/` | Repository only | 137 original direction specimens across 4 inspired families. |",
    `| \`skills/*/SKILL.md\` | Repository only | ${entity.counts.skills} MIT-licensed skills (${entity.counts.skillFiles} files) for drawing and animating glyphs. |`,
    "| `scripts/sync-assets.mjs` | Repository only | Regenerates `svg/`, `icons.json`, `semantics.json`, `coverage.json`, `sprite.svg`, `react.mjs`, `react.d.mts`, `icons/*` and the stories from the records in `catalog/`. |",
    "| `scripts/build-history.mjs` | Repository only | Updates and verifies per-release drawing digests in `history.json`. |",
    "| `scripts/audit-icons.mjs` | Repository only | Dependency-free SVG geometry and stroke auditor. |",
    "",
    "## 5. If a step fails",
    "",
    "- Stop immediately and report the exact failing command and its error output verbatim.",
    "- Do **not** substitute `npm install @phil8-li/open-icon-library` (returns 404 on the npm registry).",
    "- Do **not** guess missing React export names; check `node_modules/@phil8-li/open-icon-library/react.d.mts` or `icons.json`.",
    "- If `npm test` fails with `ERR_MODULE_NOT_FOUND` for `react` or `esbuild`, run `npm ci` first (both are in `devDependencies`).",
    "- If `scripts/sync-assets.mjs --check` fails after editing `catalog/`, run `node scripts/sync-assets.mjs` (or pass `--authored <name>` when replacing a Lucide-sourced glyph with an original drawing).",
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
    `- **React exports:** ${c.reactExports} named exports (${c.reactUniqueComponents} unique \`forwardRef\` components + ${c.reactAliases} legacy aliases) with \`react.d.mts\` plus ${c.masterSvgs} per-icon subpaths (\`./icons/*\`).${c.svgOnlyIcons > 0 ? ` ${c.svgOnlyIcons} \`source-*\` icons are SVG/sprite-only.` : " All " + c.masterSvgs + " names match across SVG, sprite, and React."}`,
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

function buildCompareHtml(entity, dateModified, home) {
  const { title, desc, data } = buildCompareJsonLd(entity, dateModified)
  const safeJson = JSON.stringify(data, null, 2).replace(/<\/script/gi, "<\\/script")
  const longDate = formatLongDate(dateModified)
  const c = entity.counts

  const compCols = entity.comparison.columns
  const compHead = compCols
    .map((col) => col.highlight
      ? `            <th scope="col" class="col-featured">${escapeHtml(col.label)}</th>`
      : `            <th scope="col">${escapeHtml(col.label)}</th>`)
    .join("\n")

  const compRows = entity.comparison.rows
    .map((row) => {
      const cells = compCols
        .map((col) => col.highlight
          ? `            <td class="col-featured">${escapeHtml(row[col.key])}</td>`
          : `            <td>${escapeHtml(row[col.key])}</td>`)
        .join("\n")
      return `          <tr>\n            <th scope="row">${escapeHtml(row.label)}</th>\n${cells}\n          </tr>`
    })
    .join("\n")

  const formatRows = entity.formats
    .map((f) => [
      "          <tr>",
      `            <th scope="row">${escapeHtml(f.surface)}</th>`,
      `            <td>${escapeHtml(f.count)}</td>`,
      `            <td>${escapeHtml(f.inTarball)}</td>`,
      `            <td>${escapeHtml(f.compactSwap)}</td>`,
      `            <td>${escapeHtml(f.bestFor)}</td>`,
      "          </tr>",
    ].join("\n"))
    .join("\n")

  const runtimeRows = entity.runtimes
    .map((rt) => [
      "          <tr>",
      `            <th scope="row">${escapeHtml(rt.name)}</th>`,
      `            <td><code>${escapeHtml(rt.entry)}</code></td>`,
      `            <td>${escapeHtml(rt.requirements)}</td>`,
      `            <td>${escapeHtml(rt.notes)}</td>`,
      "          </tr>",
    ].join("\n"))
    .join("\n")

  const fitsHtml = entity.whenItFits
    .map(({ title, body }) => `    <h3>${escapeHtml(title)}</h3>\n    <p>${escapeHtml(body)}</p>`)
    .join("\n")
  const altHtml = entity.whenAnotherFits
    .map(({ name, body }) => `    <h3>${escapeHtml(name)}</h3>\n    <p>${escapeHtml(body)}</p>`)
    .join("\n")
  const faqHtml = entity.faq
    .map(({ q, a }) => `    <article class="qa-item">\n      <h3>${escapeHtml(q)}</h3>\n      <p class="qa-a">${escapeHtml(a)}</p>\n    </article>`)
    .join("\n")

  // Share the homepage notices and project links. Only Back to top stays local.
  const start = home.indexOf('  <div class="end">')
  const end = home.indexOf("</footer>")
  if (start < 0 || end <= start) throw new Error("Missing homepage footer end row")
  const utility = home.slice(start, end)
    .replace('<span aria-current="page">Icon Library</span>', '<a href="../">Icon Library</a>')
    .replace('<a href="./compare/">Compare</a>', '<span aria-current="page">Compare</span>')
    .replaceAll('href="./', 'href="../')
    .replaceAll(/href="#(?!top")/g, 'href="../#')

  return `<!doctype html>
<html lang="en" data-family>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(desc)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <meta name="color-scheme" content="light">
  <meta name="theme-color" content="#ffffff">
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
  <link rel="preload" href="../site/fonts/InstrumentSans-wdth-wght-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="../site/fonts/FragmentMono-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../site/styles/tokens.css">
  <link rel="stylesheet" href="../site/landing/styles.css">
  <script type="application/ld+json">
${safeJson}
  </script>
</head>
<body id="top">
<a class="skip-link" href="#main">Skip to content</a>

<header class="nav" data-nav data-on="white">
  <div class="nav-id">
    <a class="nav-home" href="${escapeHtml(entity.owner.url)}">${escapeHtml(entity.owner.name)}</a>
    <a class="nav-name" href="../">${escapeHtml(entity.name)}</a>
  </div>
  <nav class="nav-links" aria-label="Comparison sections">
    <a href="#comparison">Libraries</a>
    <a href="#formats" data-wide>Formats</a>
    <a href="#fit" data-wide>Fit</a>
    <a href="#runtimes" data-wide>Runtimes</a>
    <a href="#faq">FAQ</a>
    <a href="../#demo" data-wide>Browse icons</a>
  </nav>
</header>

<main id="main" tabindex="-1">
  <article class="wrap doc">
    <nav class="meta doc-crumb" aria-label="Breadcrumb">
      <a href="../">${escapeHtml(entity.name)}</a>
      <span aria-hidden="true">/</span>
      <span aria-current="page">Compare</span>
    </nav>
    <h1 class="section-title" id="page-title">Compare ${escapeHtml(entity.name)} with peer icon libraries</h1>
    <p class="lead">${escapeHtml(entity.name)} is an open-source monochrome SVG and React icon library by ${escapeHtml(entity.owner.name)} (${escapeHtml(entity.owner.alternateName)}), released under the MIT License. It ships ${c.masterSvgs} master glyphs, ${c.compactMasters} compact 16 px masters, a combined SVG sprite, and ${c.reactExports} tree-shakable React exports, alongside repository-only animated stories and authoring skills.</p>
    <div class="links">
      <a class="link" href="../#demo">Browse ${c.masterSvgs} icons</a>
      <a class="link" href="../site/animated.html">Animated lab</a>
      <a class="link" href="../site/directions.html">Direction matrix</a>
      <a class="link" href="../setup.md">Setup guide</a>
      <a class="link" href="${escapeHtml(entity.codeRepository)}" target="_blank" rel="noopener">GitHub</a>
    </div>
    <div class="meta-line">
      <span>Updated <time datetime="${escapeHtml(dateModified)}">${escapeHtml(longDate)}</time></span>
      <span>MIT License · ${c.singleIconBytes} single React import · 0 runtime deps</span>
      <a href="index.md">Read as Markdown</a>
      <a href="../llms.txt">llms.txt</a>
    </div>

    <h2 id="comparison"><span id="h-comparison">How ${escapeHtml(entity.name)} compares with peer icon libraries</span></h2>
    <p>Side-by-side overview of grid geometry, catalog scale, compact 16 px masters, package distribution, framework wrappers, animation support, and licensing.</p>
    <p class="meta" aria-hidden="true">Scroll horizontally to view all columns →</p>
    <div class="table" tabindex="0" role="region" aria-label="Icon libraries comparison table">
      <table class="compare-table">
        <caption class="sr-only">Comparison of Open Icon Library, Lucide, Heroicons, Phosphor Icons, Radix Icons, Tabler Icons, and Font Awesome</caption>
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
    <p class="meta">${escapeHtml(entity.comparison.note)}</p>

    <h2 id="formats"><span id="h-formats">Which delivery format fits your project</span></h2>
    <p>The packed archive keeps a strict ${c.packageFilesEntries ?? 19}-entry allowlist (${c.tarballFiles} files, ${c.tarballPacked} packed). Animated stories, direction specimens, and agent skills stay inside the GitHub repository.</p>
    <p class="meta narrow-hint" aria-hidden="true">Scroll horizontally to view all columns →</p>
    <div class="table" tabindex="0" role="region" aria-label="Delivery formats comparison table">
      <table>
        <caption class="sr-only">Delivery formats and repository surfaces in Open Icon Library</caption>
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

    <h2 id="fit"><span id="h-fit">When ${escapeHtml(entity.name)} fits best</span></h2>
    <p>Designed for teams and builders who want a focused monochrome glyph set, predictable React tree-shaking, and documented drawing rules.</p>
${fitsHtml}

    <h2 id="alternatives"><span id="h-alternatives">When another icon library fits better</span></h2>
    <p>Pick one of these libraries when catalog breadth, public npm installation, or multi-weight coverage matters more than a focused set.</p>
${altHtml}

    <h2 id="runtimes"><span id="h-runtimes">Supported runtimes, frameworks, and coding agents</span></h2>
    <p>Consume React components directly, use raw SVGs or the inline sprite in any framework, or follow the Markdown runbooks with a coding agent.</p>
    <p class="meta narrow-hint" aria-hidden="true">Scroll horizontally to view all columns →</p>
    <div class="table" tabindex="0" role="region" aria-label="Supported runtimes and frameworks table">
      <table>
        <caption class="sr-only">Runtimes, frameworks, and coding agents supported by Open Icon Library</caption>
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

    <h2 id="faq"><span id="h-faq">Frequently asked questions about ${escapeHtml(entity.name)}</span></h2>
    <p>Direct answers covering installation, tarball pinning, React exports, tree-shaking, compact masters, animations, direction studies, skills, and licensing.</p>
${faqHtml}
  </article>
</main>

<footer class="footer" id="footer" data-scheme="black" data-compact>
${utility}</footer>
<script type="module">
  import { initFamily } from "../site/landing/family-motion.js";
  initFamily();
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

// Update only catalog facts in the hand-written text. Keep unrelated numbers (versions, dates, sizes) intact.
function catalogFacts(icons) {
  const packageSource = fs.readFileSync(PACKAGE_PATH, "utf8")
  const pkg = JSON.parse(packageSource)
  const scripts = fs.readdirSync(path.join(ROOT, "scripts"), { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith(".mjs")).length
  const compact = icons.filter(icon => icon.compactSvg).map(icon => icon.name)
  const exports = icons.flatMap(icon => icon.aliases).length
  const n = icons.length
  const inventory = JSON.parse(fs.readFileSync(path.join(ROOT, "inventory.json"), "utf8"))
  const { bySet, bySource, rtlMirroredCount, svgOnlyIcons, lucideMissingUpstream } = inventory.summary
  const viewBox24 = inventory.icons.filter(icon => icon.viewBox === "0 0 24 24").length
  const strokedGlyphs = inventory.icons.filter(icon => icon.strokeWidth).length
  const stroked2u = inventory.icons.filter(icon => icon.strokeWidth === 2).length
  const stories = Object.values(ICON_STORIES)
  const times = stories.map(story => story.duration).sort((a, b) => a - b)
  const held = stories.filter(story => story.holds).length
  const counts = {
    packageFilesEntries: pkg.files.length, scripts, svgOnlyIcons, lucideMissingUpstream,
    lucidePinnedUpstream: bySource.lucide - lucideMissingUpstream,
    masterSvgs: n, compactMasters: compact.length, totalSvgFiles: n + compact.length, spriteSymbols: n,
    reactExports: exports, reactUniqueComponents: n, reactAliases: exports - n,
    authoredOnMain: bySource.authored, lucideOnMain: bySource.lucide, rtlMirrored: rtlMirroredCount,
    viewBox24, viewBoxNon24: n - viewBox24, strokedGlyphs, stroked2u, ...bySet,
    animatedStories: stories.length, holdsOnHover: held, playsOnce: stories.length - held,
    durationMinMs: times[0], durationMedianMs: times[Math.floor(times.length / 2)], durationMaxMs: times.at(-1),
  }
  for (const rung of [1, 2, 3]) counts["rung" + rung] = stories.filter(story => story.rung === rung).length
  const needsCompact = new Map()
  for (const { svg, compactSvg } of icons) {
    if (compactSvg && !needsCompact.has(svg)) needsCompact.set(svg, !isLegible(legibility(rasterize(svg), 16), 16))
  }
  const unreadable = icons.filter(icon => icon.compactSvg && needsCompact.get(icon.svg)).length
  const templates = JSON.parse(fs.readFileSync(path.join(HERE, "catalog-text.json"), "utf8"))
  const facts = { ...counts, unreadable, softwareVersion: pkg.version }
  const render = template => template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(facts, key)) throw new Error(`Unknown catalog fact ${key}`)
    return facts[key]
  })
  // A comment at the start of a Markdown paragraph needs a newline before the visible text.
  const prose = text => text.replace(/(<!--fact:(\w+)-->)[\s\S]*?(<!--\/fact-->)/g,
    (_, start, key, end, at) => {
      const separator = at === 0 || text[at - 1] === "\n" ? "\n" : ""
      return start + separator + render(templates.html[key] ?? `{{${key}}}`) + end
    })

  const fields = Object.entries(templates.entity).map(([field, template]) => [field, render(template)])
  for (const [key, value] of Object.entries(counts)) {
    fields.push([Object.hasOwn(bySet, key) ? "counts.sets." + key : "counts." + key, value])
  }
  fields.push(["softwareVersion", pkg.version], ["compactMasterNames", compact])
  const entityText = updateJson(ENTITY_PATH, fs.readFileSync(ENTITY_PATH, "utf8"), fields)
  const packageText = updateJson(PACKAGE_PATH, packageSource, [["description", render(templates.package.description)]])
  return { entityText, packageText, prose, inventory }
}

// JSON has no comments. Only the listed fields are generated. Keep all other bytes intact.
function updateJson(file, raw, fields) {
  const tree = ts.parseJsonText(file, raw)
  const edits = []
  const rowKeys = { exports: "subpath", faq: "id", formats: "surface", "comparison.rows": "label", whenItFits: "title", whenAnotherFits: "name", runtimes: "name" }
  const property = (node, key) => node?.properties?.find(p => p.name.text === key)?.initializer
  for (const [field, value] of fields) {
    const [, group, key, leaf] = field.match(/^([^[]+)(?:\[([^\]]+)\](?:\.(\w+))?)?$/)
    let node = group.split(".").reduce(property, tree.statements[0].expression)
    if (key) {
      const rows = node.elements.filter(row => group === "featureList"
        ? row.text.includes(key)
        : property(row, rowKeys[group])?.text === key)
      if (rows.length !== 1) throw new Error(`Expected one catalog row for ${field}`)
      node = leaf ? property(rows[0], leaf) : rows[0]
    }
    if (!node) throw new Error(`Missing catalog field ${field}`)
    edits.push([node.getStart(tree), node.end, JSON.stringify(value, null, 2).replaceAll("\n", "\n  ")])
  }
  for (const [start, end, value] of edits.sort(([a], [b]) => b - a)) {
    raw = raw.slice(0, start) + value + raw.slice(end)
  }
  return raw
}

function docBlock(text, name, lines) {
  const start = `<!-- AEO:${name}:START -->`
  const end = `<!-- AEO:${name}:END -->`
  return replaceMarkedBlock(text, start, end, [start, ...lines, end].join("\n"))
}

function aliasGuide({ summary, schemaVersion, icons }) {
  const { totalIcons, reactIcons, reactExports, reactAliases, svgOnlyIcons, threeWayParityPct } = summary
  const legacy = icons.filter(icon => icon.reactExports.length > 1)
  const code = name => `\`${name}\``
  return [
    `Current manifest summary (\`inventory.json\`, schema v${schemaVersion}): **${totalIcons}** canonical glyphs, **${reactIcons}** with React exports (**${threeWayParityPct}%** 3-way parity across SVG, sprite, and React), **${reactExports}** total React exports (**${reactAliases}** legacy aliases), and **${svgOnlyIcons}** SVG/sprite-only glyphs. Direct per-icon subpath imports (\`@phil8-li/open-icon-library/icons/<name>\`) are available for all ${reactIcons} glyphs alongside the \`@phil8-li/open-icon-library/react\` barrel.`,
    "",
    `## Legacy aliases (${legacy.length} glyphs, ${reactAliases} aliases)`,
    "",
    "| Canonical glyph | Primary export | Legacy alias | Suggested migration |",
    "| --- | --- | --- | --- |",
    ...legacy.flatMap(({ name, reactExports: [primary, ...aliases] }) => aliases.map(alias => {
      const verb = alias === "FolderTreeIcon" ? "Renamed concept: replace" : "Replace"
      return `| ${code(name)} | ${code(primary)} | ${code(alias)} | ${verb} ${code(alias)} with ${code(primary)} |`
    })),
    "",
    `## Complete glyph-to-export table (${totalIcons} glyphs)`,
    "",
    "| Canonical glyph | Set | Source | Sprite ID | Primary export | Legacy aliases | RTL |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...icons.map(({ name, set, source, spriteId, reactExports: [primary, ...aliases], rtl }) =>
      `| ${code(name)} | ${set} | ${source} | ${code("#" + spriteId)} | ${primary ? code(primary) : "—"} | ${aliases.map(code).join(", ") || "—"} | ${rtl ? "yes" : "no"} |`),
  ]
}

async function run() {
  const icons = JSON.parse(fs.readFileSync(ICONS_PATH, "utf8"))
  const { entityText, packageText, prose, inventory } = catalogFacts(icons)
  const entity = JSON.parse(entityText)
  const rawIndex = prose(fs.readFileSync(INDEX_PATH, "utf8"))
  const dateModified = entity.updatedDate

  let nextIndex = injectJsonLd(rawIndex, buildHomeJsonLd(rawIndex, entity, dateModified))
  nextIndex = injectHomeInstallPin(nextIndex, entity)
  nextIndex = injectHomeCatalog(nextIndex, icons)

  const indexMd = buildIndexMd(entity, icons, dateModified)
  const setupMd = buildSetupMd(entity, dateModified)
  const compareMd = buildCompareMd(entity, dateModified)
  const outputs = [
    [ENTITY_PATH, entityText],
    [PACKAGE_PATH, packageText],
    [INDEX_PATH, nextIndex],
    [path.join(ROOT, "index.md"), indexMd],
    [path.join(ROOT, "setup.md"), setupMd],
    [path.join(ROOT, "llms.txt"), buildLlmsTxt(entity)],
    [path.join(ROOT, "llms-full.txt"), buildLlmsFullTxt(entity, dateModified, indexMd, setupMd, compareMd)],
    [path.join(ROOT, "compare", "index.html"), buildCompareHtml(entity, dateModified, nextIndex)],
    [path.join(ROOT, "compare", "index.md"), compareMd],
    [path.join(ROOT, "robots.txt"), buildRobotsTxt(entity)],
    [path.join(ROOT, "sitemap.xml"), buildSitemapXml(entity, dateModified)],
  ]

  // Rarity weights depend on the size of the whole catalog.
  const guide = path.join(ROOT, "docs/SEARCH.md")
  if (fs.existsSync(guide)) {
    const { createIconSearch } = await import("../search.mjs")
    const search = createIconSearch(JSON.parse(fs.readFileSync(path.join(ROOT, "semantics.json"), "utf8")))
    const current = fs.readFileSync(guide, "utf8")
    let next = prose(current).replace(/(\bsearch\("([^"]+)"[^\n]*\)\s*\/\/ \[\{ id: "([^"]+)", score: )[\d.]+/g,
      (example, prefix, query, id) => {
        const [match] = search(query)
        return match?.id === id ? prefix + match.score : example
      }).replace(/^(\| `([^`]+)` \| `([^`]+)` \| )[\d.]+(?= \| (?:yes|no) \|)/gm,
        (row, prefix, query, id) => {
          const [match] = search(query)
          return match?.id === id ? prefix + match.score.toFixed(2) : row
        })
    const fixture = name => path.join(ROOT, "test/fixtures/search", name)
    if (fs.existsSync(fixture("absent.txt"))) {
      const { evalWeak, parseLines, parseQueryTsv } = await import("../scripts/search-eval.mjs")
      const rows = ["tuning.tsv", "blind.tsv"].flatMap(name => parseQueryTsv(fixture(name)))
      const stats = evalWeak(search, parseLines(fixture("absent.txt")), rows)
      next = next.replace(/Of \d+ things that the catalog lacks, .*? right first results\./,
        `Of ${stats.absent} things that the catalog lacks, ${stats.empty} give no result, and ${stats.wrongWeak} of the other ${stats.wrong} give a weak one. So ${stats.wrong - stats.wrongWeak} wrong results look good. The rule also doubts ${stats.rightWeak} of ${stats.right} right first results.`)
    }
    if (current !== next) outputs.push([guide, next])
  }

  for (const name of [
    "README.md", "DESIGN.md", "AGENTS.md", "CONTRIBUTING.md", "docs/API.md", "docs/ACCESSIBILITY.md",
    "docs/ALIASES.md", "docs/LIMITS.md", "docs/ARCHITECTURE.md", "site/animated.html", "site/sticker-sheet.html",
    "skills/open-icon-animation/SKILL.md",
  ]) {
    const file = path.join(ROOT, name)
    if (!fs.existsSync(file)) continue
    const current = fs.readFileSync(file, "utf8")
    let next = prose(current)
    if (name === "docs/ACCESSIBILITY.md") {
      const ids = inventory.rtlMirrored.toSorted()
      next = docBlock(next, "RTL", [`### Canonical ${ids.length} RTL-mirrorable icons`, "", ids.map(id => `\`${id}\``).join(", ") + "."])
    }
    if (name === "docs/ALIASES.md") next = docBlock(next, "ALIASES", aliasGuide(inventory))
    if (name === "site/animated.html") next = injectJsonLd(next, buildAnimatedJsonLd(next, entity))
    if (current !== next) outputs.push([file, next])
  }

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

await run()
