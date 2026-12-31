#!/usr/bin/env node
/**
 * Zero-dependency SEO, AEO & metadata auditor for Open Icon Library.
 *
 * Audits index.html, compare/index.html, robots.txt, sitemap.xml, llms.txt,
 * index.md, compare/index.md, setup.md, README.md, and published text files.
 *
 * Usage:
 *   node tools/aeo-audit.mjs
 *   node tools/aeo-audit.mjs --base-url http://127.0.0.1:4190
 */

import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, "..")
const ENTITY = JSON.parse(fs.readFileSync(path.join(HERE, "entity.json"), "utf8"))
const SITE_ORIGIN = ENTITY.url.replace(/\/+$/, "") + "/"
const FABRICATED_JSONLD_KEYS = new Set([
  "aggregateRating",
  "review",
  "ratingValue",
  "reviewCount",
  "downloadCount",
])

// Use the same fingerprints for published pages and repository hygiene. Match
// words separately from fragments that can also appear inside a URL or address.
const PRIVATE_WORDS = new Set([
  "9918f0455cefecd7", "137e2a55f90ba98a", "095b029eb35a9758", "5609d8ee246803bf",
  "693b286515bd1dd0", "13d8e677e4660d13", "7287afc74731c5aa",
])
const PRIVATE_FRAGMENTS = [
  // delimiter, characters before it, total length, digest
  ["-", 5, 19, "e1e487c249d6054d"], ["-", 5, 18, "0facb269d0e1d402"], ["-", 3, 7, "b77e09445a1212b7"],
  ["@", 0, 11, "82fb828b05e21bb5"], ["@", 0, 13, "7c08ec016cc90fe2"],
  ["@", 0, 5, "f89aa0eb068e23c5"], ["@", 0, 8, "7154f328c6cfb327"],
]
const fingerprint = text => createHash("sha256").update(text).digest("hex").slice(0, 16)

export function findBannedTerms(text) {
  const lower = text.toLowerCase()
  const hits = new Set()
  const candidates = new Set(lower.match(/(?<![a-z0-9])[a-z0-9]{5,11}(?![a-z0-9])/g))
  for (const [pair] of lower.matchAll(/(?<![a-z0-9])[a-z0-9]{6}[^a-z0-9]+[a-z0-9]{5}(?![a-z0-9])/g)) {
    candidates.add(pair.replace(/[^a-z0-9]+/, " "))
  }
  for (const word of candidates) {
    const digest = fingerprint(word)
    if (PRIVATE_WORDS.has(digest)) hits.add(digest)
  }
  for (const [delimiter, offset, length, digest] of PRIVATE_FRAGMENTS) {
    for (let i = lower.indexOf(delimiter, offset); i !== -1; i = lower.indexOf(delimiter, i + 1)) {
      const part = lower.slice(i - offset, i - offset + length)
      if (part.length === length && fingerprint(part) === digest) hits.add(digest)
    }
  }
  return [...hits]
}

const FORBIDDEN_PATTERNS = [
  { label: "local-user-path", re: /(?:\/Users\/|\/home\/)[A-Za-z0-9_.-]+/ },
  { label: "internal-shortlink", re: /\bgo\/[a-z0-9][a-z0-9_-]{2,}\b/i },
]

const REQUIRED_BOTS = [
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

const args = process.argv.slice(2)
const baseUrlIdx = args.indexOf("--base-url")
const BASE_URL = baseUrlIdx >= 0 ? args[baseUrlIdx + 1]?.replace(/\/+$/, "") : null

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
  rarr: "\u2192",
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

const flat = (s) => String(s || "").replace(/\s+/g, " ").trim()
const stripTags = (html) => flat(
  decodeEntities(
    String(html || "")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<svg\b[\s\S]*?<\/svg>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  ),
)
const stripTagsInline = (html) => flat(
  decodeEntities(
    String(html || "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<svg\b[\s\S]*?<\/svg>/gi, "")
      .replace(/<[^>]+>/g, ""),
  ),
)
const existsFile = (p) => fs.statSync(p, { throwIfNoEntry: false })?.isFile() ?? false
const isExternal = (ref) => /^[a-z][a-z\d+.-]*:/i.test(ref) || ref.startsWith("//")

let passed = 0
let failed = 0
const failures = []

function check(label, ok, detail = "") {
  if (ok) {
    passed += 1
    console.log(`✓ ${label}${detail ? ` — ${detail}` : ""}`)
  } else {
    failed += 1
    failures.push(`${label}${detail ? ` (${detail})` : ""}`)
    console.log(`✗ ${label}${detail ? ` — ${detail}` : ""}`)
  }
}

function parseAttr(tag, name) {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i")
  const m = tag.match(re)
  return m ? decodeEntities(m[1] ?? m[2] ?? "") : null
}

function extractTags(html, name) {
  return html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) || []
}

function extractMetaValues(html, attrName, attrVal) {
  const target = attrVal.toLowerCase()
  const out = []
  for (const tag of extractTags(html, "meta")) {
    if ((parseAttr(tag, attrName) || "").toLowerCase() === target) {
      const content = parseAttr(tag, "content")
      if (content !== null) out.push(flat(content))
    }
  }
  return out
}

function extractMetaTags(html, attrName, attrVal) {
  const target = attrVal.toLowerCase()
  return extractTags(html, "meta").filter((tag) => (parseAttr(tag, attrName) || "").toLowerCase() === target)
}

function extractLinksByRel(html, relName) {
  const target = relName.toLowerCase()
  const out = []
  for (const tag of extractTags(html, "link")) {
    const rels = (parseAttr(tag, "rel") || "").toLowerCase().split(/\s+/).filter(Boolean)
    if (rels.includes(target)) {
      out.push({
        href: parseAttr(tag, "href") || "",
        type: parseAttr(tag, "type") || "",
        title: parseAttr(tag, "title") || "",
      })
    }
  }
  return out
}

function extractJsonLdBlocks(html) {
  const blocks = []
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    blocks.push(m[1].trim())
  }
  return blocks
}

function findFabricatedKeys(node, hits = []) {
  if (!node || typeof node !== "object") return hits
  if (Array.isArray(node)) {
    for (const item of node) findFabricatedKeys(item, hits)
    return hits
  }
  for (const [k, v] of Object.entries(node)) {
    if (FABRICATED_JSONLD_KEYS.has(k)) hits.push(k)
    findFabricatedKeys(v, hits)
  }
  return hits
}

function resolveLocalRef(ref, fromFile) {
  ref = ref.trim()
  if (!ref || isExternal(ref)) return null
  const hashIdx = ref.indexOf("#")
  const fragment = hashIdx >= 0 ? ref.slice(hashIdx + 1) : ""
  const pathPart = (hashIdx >= 0 ? ref.slice(0, hashIdx) : ref).split("?")[0]
  if (!pathPart) return { file: fromFile, fragment }
  let file = pathPart.startsWith("/") ? path.join(ROOT, pathPart) : path.resolve(path.dirname(fromFile), pathPart)
  if (fs.statSync(file, { throwIfNoEntry: false })?.isDirectory()) file = path.join(file, "index.html")
  return { file, fragment }
}

function collectIds(html) {
  const ids = new Set()
  for (const m of html.matchAll(/\bid\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)) {
    ids.add(decodeEntities(m[1] ?? m[2] ?? ""))
  }
  return ids
}

function auditHtmlPage({ relPath, expectedCanonical, expectFaqPage, expectedGraphTypes, minTables = 0, minFooterLinks = 6, checkInlineCssHygiene = false }) {
  console.log(`\n[${relPath}]`)
  const absPath = path.join(ROOT, relPath)
  if (!existsFile(absPath)) {
    check(`${relPath} exists`, false, "file missing")
    return
  }
  const html = fs.readFileSync(absPath, "utf8")
  const ids = collectIds(html)

  const titles = [...html.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)].map((m) => flat(decodeEntities(m[1])))
  const descs = extractMetaValues(html, "name", "description")
  check(
    "single <title> (30-80 chars, distinct from description)",
    titles.length === 1 && titles[0].length >= 30 && titles[0].length <= 80 && titles[0] !== descs[0],
    titles[0] ? `${titles[0].length} chars: "${titles[0]}"` : "missing",
  )

  check(
    "single <meta name=description> (70-180 chars)",
    descs.length === 1 && descs[0].length >= 70 && descs[0].length <= 180,
    descs[0] ? `${descs[0].length} chars` : "missing",
  )

  const robots = extractMetaValues(html, "name", "robots")
  check(
    "single <meta name=robots> allowing index, follow",
    robots.length === 1 && /\bindex\b/i.test(robots[0]) && /\bfollow\b/i.test(robots[0]) && !/\bnoindex\b/i.test(robots[0]),
    robots[0] || "missing",
  )

  const colorSchemes = extractMetaValues(html, "name", "color-scheme")
  const themeTags = extractMetaTags(html, "name", "theme-color")
  const themeColors = themeTags.map((t) => parseAttr(t, "content")).filter(Boolean)
  const themeMedias = themeTags.map((t) => (parseAttr(t, "media") || "").toLowerCase())
  const hasDual = colorSchemes[0] && /\blight\b/i.test(colorSchemes[0]) && /\bdark\b/i.test(colorSchemes[0])
  const themeOk = hasDual
    ? themeMedias.some((m) => m.includes("light")) && themeMedias.some((m) => m.includes("dark")) && themeColors.length === themeTags.length
    : themeColors.length === 1
  check(
    "color-scheme and theme-color present",
    colorSchemes.length === 1 && themeOk,
    `color-scheme=${colorSchemes[0] || "none"}, theme-color=[${themeColors.join(", ")}]`,
  )

  const canonicals = extractLinksByRel(html, "canonical")
  check(
    "single canonical matching expected HTTPS URL",
    canonicals.length === 1 && canonicals[0].href === expectedCanonical,
    canonicals[0]?.href || "missing",
  )

  const ogUrls = extractMetaValues(html, "property", "og:url")
  check("og:url matches canonical", ogUrls.length === 1 && ogUrls[0] === expectedCanonical, ogUrls[0] || "missing")

  const ogImages = extractMetaValues(html, "property", "og:image")
  const twImages = extractMetaValues(html, "name", "twitter:image")
  const ogImgLocal = ogImages[0]?.startsWith(SITE_ORIGIN) ? path.join(ROOT, ogImages[0].slice(SITE_ORIGIN.length)) : null
  check(
    "absolute HTTPS og:image & twitter:image exist locally",
    ogImages.length === 1 && twImages.length === 1 && /^https:\/\//.test(ogImages[0]) && ogImages[0] === twImages[0] && Boolean(ogImgLocal && existsFile(ogImgLocal)),
    ogImages[0] || "missing",
  )

  const ogTitle = extractMetaValues(html, "property", "og:title")
  const ogDesc = extractMetaValues(html, "property", "og:description")
  const ogType = extractMetaValues(html, "property", "og:type")
  const ogSite = extractMetaValues(html, "property", "og:site_name")
  const twCard = extractMetaValues(html, "name", "twitter:card")
  const twTitle = extractMetaValues(html, "name", "twitter:title")
  const twDesc = extractMetaValues(html, "name", "twitter:description")
  const twAlt = extractMetaValues(html, "name", "twitter:image:alt")
  check(
    "complete OG + Twitter card tags",
    ogType.length === 1 && ogSite.length === 1 && ogTitle.length === 1 && ogDesc.length === 1 &&
      twCard[0] === "summary_large_image" && twTitle.length === 1 && twDesc.length === 1 && twAlt.length === 1,
  )

  const alternates = extractLinksByRel(html, "alternate")
  const mdAlt = alternates.find((a) => a.type === "text/markdown")
  const txtAlt = alternates.find((a) => a.type === "text/plain")
  const altBroken = alternates
    .map((a) => ({ a, res: resolveLocalRef(a.href, absPath) }))
    .filter(({ res }) => res && !existsFile(res.file))
  check(
    "alternate Markdown and llms.txt links exist and resolve",
    Boolean(mdAlt && txtAlt && altBroken.length === 0),
    alternates.map((a) => `${a.type}:${a.href}`).join(", "),
  )

  const blocks = extractJsonLdBlocks(html)
  let parsed = null
  let parseErr = ""
  if (blocks.length === 1) {
    try {
      parsed = JSON.parse(blocks[0])
    } catch (err) {
      parseErr = err.message
    }
  }
  check(
    "single valid JSON-LD @graph block",
    blocks.length === 1 && parsed && parsed["@context"] === "https://schema.org" && Array.isArray(parsed["@graph"]),
    parseErr || `${parsed?.["@graph"]?.length ?? 0} nodes`,
  )

  if (parsed?.["@graph"]) {
    const types = new Set(parsed["@graph"].map((n) => n["@type"]))
    const missingTypes = expectedGraphTypes.filter((t) => !types.has(t))
    check(
      "expected JSON-LD @graph types present",
      missingTypes.length === 0,
      missingTypes.length ? `missing: ${missingTypes.join(", ")}` : [...types].join(", "),
    )

    if (!expectFaqPage) {
      check("no hidden FAQPage JSON-LD on homepage", !types.has("FAQPage"), types.has("FAQPage") ? "unexpected FAQPage" : "compliant")
    } else {
      const faqNode = parsed["@graph"].find((n) => n["@type"] === "FAQPage")
      const domPairs = []
      for (const m of html.matchAll(/<article\b[^>]*class="[^"]*\bqa-item\b[^"]*"[^>]*>([\s\S]*?)<\/article>/gi)) {
        const qm = m[1].match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)
        const am = m[1].match(/<p\b[^>]*class="[^"]*\bqa-a\b[^"]*"[^>]*>([\s\S]*?)<\/p>/i)
        if (qm && am) domPairs.push({ q: stripTagsInline(qm[1]), a: stripTagsInline(am[1]) })
      }
      const schemaPairs = (faqNode?.mainEntity || []).map((item) => ({
        q: flat(item.name),
        a: flat(item.acceptedAnswer?.text),
      }))
      const exactMatch = domPairs.length >= 10 &&
        domPairs.length === schemaPairs.length &&
        domPairs.every((p, i) => p.q === schemaPairs[i].q && p.a === schemaPairs[i].a)
      check(
        "FAQPage JSON-LD matches visible DOM Q&As 1:1 (>= 10)",
        exactMatch,
        `DOM=${domPairs.length}, JSON-LD=${schemaPairs.length}`,
      )
    }

    const fabricated = findFabricatedKeys(parsed)
    check("no fabricated ratings/reviews/counts in JSON-LD", fabricated.length === 0, fabricated.join(", "))

    const personNode = parsed["@graph"].find((n) => n["@type"] === "Person")
    check(
      "Person author metadata complete",
      Boolean(
        personNode &&
          personNode.name === "Phil Li" &&
          personNode.alternateName === "Haoyang Li" &&
          personNode.url === "https://www.haoyangli.com" &&
          Array.isArray(personNode.sameAs) &&
          personNode.sameAs.includes("https://github.com/phil8-li") &&
          personNode.sameAs.includes("https://www.linkedin.com/in/haoyang-li/"),
      ),
    )

    const sourceNode = parsed["@graph"].find((n) => n["@type"] === "SoftwareSourceCode")
    check(
      "SoftwareSourceCode metadata complete",
      Boolean(
        sourceNode &&
          sourceNode.codeRepository === ENTITY.codeRepository &&
          sourceNode.license === ENTITY.license &&
          sourceNode.version === ENTITY.softwareVersion &&
          !("softwareVersion" in sourceNode) &&
          Array.isArray(sourceNode.programmingLanguage) &&
          sourceNode.programmingLanguage.length >= 2,
      ),
    )

    const appNode = parsed["@graph"].find((n) => n["@type"] === "SoftwareApplication")
    check(
      "software entity metadata complete",
      Boolean(
        appNode &&
          appNode.name === ENTITY.name &&
          appNode.softwareVersion === ENTITY.softwareVersion &&
          appNode.license === ENTITY.license &&
          appNode.codeRepository === ENTITY.codeRepository &&
          appNode.disambiguatingDescription &&
          Array.isArray(appNode.sameAs) && appNode.sameAs.length >= 2 &&
          Array.isArray(appNode.featureList) && appNode.featureList.length >= 6 &&
          appNode.dateModified,
      ),
    )
  }

  if (minTables > 0) {
    const tables = [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)].map((m) => m[1])
    const allSemantic = tables.every(
      (t) => /<caption\b[^>]*>[\s\S]+?<\/caption>/i.test(t) &&
        /<thead\b/i.test(t) &&
        /<th\b[^>]*scope="col"/i.test(t) &&
        /<th\b[^>]*scope="row"/i.test(t),
    )
    check(
      `semantic <table> elements with <caption> and col/row <th> headers (>= ${minTables})`,
      tables.length >= minTables && allSemantic,
      `${tables.length} table(s)`,
    )
  }

  const scopeHtml = relPath === "compare/index.html"
    ? (html.match(/<p\b[^>]*class="[^"]*\blead\b[^"]*"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || ""
    : (html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [])[1] || ""
  const first60 = stripTags(scopeHtml).split(/\s+/).slice(0, 60).join(" ")
  const hasEntity = /\bOpen Icon Library\b/.test(first60) &&
    /\bHaoyang\b/.test(first60) &&
    /\bopen-source\b/i.test(first60) &&
    /\bicon library\b/i.test(first60)
  check(
    "first-60-words entity definition (name + owner + open-source + category)",
    hasEntity,
    `${first60.split(/\s+/).filter(Boolean).length} words scanned`,
  )

  const footerMatch = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i)
  const footerLinks = footerMatch ? extractTags(footerMatch[1], "a").map((t) => parseAttr(t, "href")).filter(Boolean) : []
  const uniqueFooterHrefs = new Set(footerLinks)
  check(`footer exposes >= ${minFooterLinks} real crawlable links`, uniqueFooterHrefs.size >= minFooterLinks, `${uniqueFooterHrefs.size} unique href(s)`)
  if (relPath === "index.html") {
    const reqFooter = ["./compare/", "./setup.md", "./llms.txt", "./index.md"]
    const missingFooter = reqFooter.filter((h) => !uniqueFooterHrefs.has(h))
    check("homepage footer links to compare/, setup.md, llms.txt, index.md", missingFooter.length === 0, missingFooter.join(", "))
  }

  if (checkInlineCssHygiene) {
    const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n")
    const cleanCss = styles.replace(/\/\*[\s\S]*?\*\//g, "").replace(/:root\s*\{[\s\S]*?\}/g, "")
    const hexes = [...cleanCss.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0])
    const has100vw = /\b100vw\b/.test(cleanCss)
    const has100vh = /\b100vh\b/.test(cleanCss)
    const hasTransAll = /transition\s*:\s*all\b/i.test(cleanCss)
    check(
      "inline CSS has zero raw hex outside :root, zero 100vw/100vh, zero transition: all",
      hexes.length === 0 && !has100vw && !has100vh && !hasTransAll,
      hexes.length ? `hex: ${[...new Set(hexes)].join(", ")}` : "clean",
    )
  }

  const noScripts = html.replace(/<script\b[\s\S]*?<\/script>/gi, "")
  const brokenLinks = []
  for (const tag of [...extractTags(noScripts, "a"), ...extractTags(noScripts, "link"), ...extractTags(noScripts, "img")]) {
    const attr = parseAttr(tag, "href") ?? parseAttr(tag, "src")
    if (!attr) continue
    if (attr.startsWith("/")) {
      brokenLinks.push(`root-relative ${attr}`)
      continue
    }
    const res = resolveLocalRef(attr, absPath)
    if (!res) continue
    if (!existsFile(res.file)) brokenLinks.push(`${attr} -> missing ${path.relative(ROOT, res.file)}`)
    else if (res.fragment && res.file.endsWith(".html")) {
      const targetIds = res.file === absPath ? ids : collectIds(fs.readFileSync(res.file, "utf8"))
      if (!targetIds.has(res.fragment)) brokenLinks.push(`${attr} -> missing #${res.fragment}`)
    }
  }
  check("all local links and assets resolve (relative paths only)", brokenLinks.length === 0, brokenLinks.slice(0, 5).join("; "))
}

function auditGeneratedTextArtifacts() {
  console.log("\n[robots.txt, sitemap.xml, llms.txt, Markdown mirrors, consistency]")
  const robotsPath = path.join(ROOT, "robots.txt")
  const robots = existsFile(robotsPath) ? fs.readFileSync(robotsPath, "utf8") : ""
  const missingBots = REQUIRED_BOTS.filter((b) => !robots.includes(`User-agent: ${b}`))
  const robotsOk = /User-agent:\s*\*/.test(robots) &&
    /Allow:\s*\//.test(robots) &&
    missingBots.length === 0 &&
    robots.includes(`Sitemap: ${SITE_ORIGIN}sitemap.xml`)
  check(
    "robots.txt allows * and all 13 named AI/search bots with Sitemap",
    robotsOk,
    missingBots.length ? `missing: ${missingBots.join(", ")}` : `${REQUIRED_BOTS.length} bots + *`,
  )

  const sitemapPath = path.join(ROOT, "sitemap.xml")
  const sitemap = existsFile(sitemapPath) ? fs.readFileSync(sitemapPath, "utf8") : ""
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim())
  const lastmods = [...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1].trim())
  const expectedLocs = [
    SITE_ORIGIN,
    `${SITE_ORIGIN}compare/`,
    `${SITE_ORIGIN}site/animated.html`,
    `${SITE_ORIGIN}site/directions.html`,
    `${SITE_ORIGIN}index.md`,
    `${SITE_ORIGIN}compare/index.md`,
    `${SITE_ORIGIN}setup.md`,
    `${SITE_ORIGIN}llms.txt`,
    `${SITE_ORIGIN}llms-full.txt`,
  ]
  const missingLocs = expectedLocs.filter((u) => !locs.includes(u))
  const badDates = lastmods.filter((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d))
  const missingFiles = locs.filter((u) => {
    if (!u.startsWith(SITE_ORIGIN)) return true
    const rel = u.slice(SITE_ORIGIN.length)
    const target = rel === "" || rel.endsWith("/") ? path.join(ROOT, rel, "index.html") : path.join(ROOT, rel)
    return !existsFile(target)
  })
  check(
    "sitemap.xml covers all canonical URLs with valid ISO <lastmod> and existing files",
    missingLocs.length === 0 && badDates.length === 0 && missingFiles.length === 0 && locs.length === lastmods.length,
    `${locs.length} URL(s)`,
  )

  for (const rel of ["llms.txt", "llms-full.txt", "index.md", "compare/index.md", "setup.md"]) {
    const abs = path.join(ROOT, rel)
    const text = existsFile(abs) ? fs.readFileSync(abs, "utf8") : ""
    const ok = text.length > 600 && text.includes(ENTITY.name)
    check(`${rel} exists and is substantive`, ok, `${Buffer.byteLength(text, "utf8")} bytes`)
  }

  const llmsTxt = fs.readFileSync(path.join(ROOT, "llms.txt"), "utf8")
  check(
    "llms.txt links setup.md, index.md, compare/index.md, llms-full.txt, and names owner",
    llmsTxt.includes(`${SITE_ORIGIN}setup.md`) &&
      llmsTxt.includes(`${SITE_ORIGIN}index.md`) &&
      llmsTxt.includes(`${SITE_ORIGIN}compare/index.md`) &&
      llmsTxt.includes(`${SITE_ORIGIN}llms-full.txt`) &&
      llmsTxt.includes(ENTITY.owner.name),
  )

  const setupMd = fs.readFileSync(path.join(ROOT, "setup.md"), "utf8")
  check(
    "setup.md includes safe agent instructions, prerequisites, verify step, and fallback",
    /in order/i.test(setupMd) &&
      /show each command/i.test(setupMd) &&
      /credentials|money/i.test(setupMd) &&
      /node -v/.test(setupMd) &&
      /If a step fails/i.test(setupMd) &&
      /404/.test(setupMd),
  )

  const consistencyFiles = ["README.md", "index.html", "setup.md", "index.md", "llms.txt"]
  const missingInstall = consistencyFiles.filter((rel) => !fs.readFileSync(path.join(ROOT, rel), "utf8").includes(ENTITY.installCommand))
  check(
    "install command matches across README.md, index.html, setup.md, index.md, and llms.txt",
    missingInstall.length === 0,
    missingInstall.length ? `missing in: ${missingInstall.join(", ")}` : ENTITY.pinnedShortSha,
  )

  const icons = JSON.parse(fs.readFileSync(path.join(ROOT, "icons.json"), "utf8"))
  const indexMd = fs.readFileSync(path.join(ROOT, "index.md"), "utf8")
  const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8")
  const missingInMd = icons.filter((i) => !indexMd.includes(`\`${i.name}\``)).map((i) => i.name)
  const missingInHtml = icons.filter((i) => !indexHtml.includes(i.name)).map((i) => i.name)
  check(
    `all ${ENTITY.counts.masterSvgs} icon names present in static index.html and index.md`,
    missingInMd.length === 0 && missingInHtml.length === 0 && icons.length === ENTITY.counts.masterSvgs,
    `${icons.length} icons`,
  )
}

function auditHygieneAndFreshness() {
  console.log("\n[published hygiene, workflow wiring & generator freshness]")
  const publishedRoots = [
    "index.html", "index.md", "setup.md", "llms.txt", "llms-full.txt", "robots.txt", "sitemap.xml",
    "README.md", "DESIGN.md", "CONTRIBUTING.md", "package.json",
    "catalog", "compare", "site", "tools/entity.json", "tools/aeo-gen.mjs", "tools/aeo-audit.mjs",
  ]
  const TEXT_EXT = new Set([".html", ".css", ".js", ".mjs", ".json", ".md", ".txt", ".svg", ".xml", ".yml", ".yaml"])
  const hits = []
  let scanned = 0
  const scanFile = (full) => {
    if (!TEXT_EXT.has(path.extname(full).toLowerCase())) return
    scanned += 1
    const rel = path.relative(ROOT, full)
    const text = fs.readFileSync(full, "utf8")
    for (const digest of findBannedTerms(text)) hits.push(`${rel}: private term (${digest})`)
    const lines = text.split("\n")
    lines.forEach((line, idx) => {
      for (const { label, re } of FORBIDDEN_PATTERNS) {
        const m = re.exec(line)
        if (m) hits.push(`${rel}:${idx + 1} [${label}] "${m[0]}"`)
      }
    })
  }
  const walk = (target) => {
    const stat = fs.statSync(target, { throwIfNoEntry: false })
    if (!stat) return
    if (stat.isFile()) {
      scanFile(target)
      return
    }
    for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue
      walk(path.join(target, entry.name))
    }
  }
  for (const rel of publishedRoots) walk(path.join(ROOT, rel))
  check(
    "zero forbidden strings, private repos, or local user paths",
    hits.length === 0,
    hits.length ? hits.slice(0, 5).join("; ") : `${scanned} file(s) clean`,
  )

  const workflow = fs.readFileSync(path.join(ROOT, ".github", "workflows", "pages.yml"), "utf8")
  const stagesAll = ["favicon.ico", "index.md", "setup.md", "llms.txt", "llms-full.txt", "robots.txt", "sitemap.xml", "compare"].every((f) => workflow.includes(f))
  const excludesTools = !/\bcp\b[^\n]*\b(?:tools|docs)\b/.test(workflow)
  const wiresChecks = workflow.includes("tools/aeo-gen.mjs --check") && workflow.includes("tools/aeo-audit.mjs")
  check(
    "pages.yml wires aeo-gen --check and aeo-audit, stages AEO outputs & favicon, and excludes tools/ & docs/",
    stagesAll && excludesTools && wiresChecks,
  )

  let genOk = false
  let genDetail = ""
  try {
    genDetail = execFileSync(process.execPath, [path.join(HERE, "aeo-gen.mjs"), "--check"], { encoding: "utf8" }).trim()
    genOk = true
  } catch (err) {
    genDetail = (err.stderr || err.message || "").trim().split("\n")[0]
  }
  check("aeo-gen.mjs --check passes (generated outputs match source)", genOk, genDetail)
}

async function auditHttp(baseUrl) {
  console.log(`\n[HTTP 200 & MIME checks @ ${baseUrl}]`)
  const endpoints = [
    ["/", "text/html"],
    ["/compare/", "text/html"],
    ["/site/animated.html", "text/html"],
    ["/site/directions.html", "text/html"],
    ["/robots.txt", "text/plain"],
    ["/sitemap.xml", "application/xml"],
    ["/llms.txt", "text/plain"],
    ["/llms-full.txt", "text/plain"],
    ["/favicon.ico", "image/x-icon"],
    ["/site/landing/track.js", "text/javascript"],
    ["/index.md", "text/markdown"],
    ["/compare/index.md", "text/markdown"],
    ["/setup.md", "text/markdown"],
    ["/site/assets/og.jpg", "image/jpeg"],
  ]
  for (const [ep, expectedMime] of endpoints) {
    try {
      const res = await fetch(`${baseUrl}${ep}`)
      const ct = res.headers.get("content-type") || ""
      check(
        `GET ${ep} -> 200 ${expectedMime}`,
        res.status === 200 && ct.toLowerCase().includes(expectedMime),
        `status=${res.status}, content-type=${ct}`,
      )
    } catch (err) {
      check(`GET ${ep} -> 200 ${expectedMime}`, false, err.message)
    }
  }
}

function subpage(relPath, expectedCanonical) {
  console.log(`\n[subpage: ${relPath}]`)
  const absPath = path.join(ROOT, relPath)
  if (!existsFile(absPath)) {
    check(`${relPath} exists`, false, `missing: ${absPath}`)
    return
  }
  const html = fs.readFileSync(absPath, "utf8")
  const canonicals = extractLinksByRel(html, "canonical").map((l) => l.href)
  check(`${relPath}: single exact canonical`, canonicals.length === 1 && canonicals[0] === expectedCanonical, canonicals.join(", "))
  const ogUrl = extractMetaValues(html, "property", "og:url")
  const ogTitle = extractMetaValues(html, "property", "og:title")
  const ogDesc = extractMetaValues(html, "property", "og:description")
  const ogImg = extractMetaValues(html, "property", "og:image")
  const ogAlt = extractMetaValues(html, "property", "og:image:alt")
  const twCard = extractMetaValues(html, "name", "twitter:card")
  const twTitle = extractMetaValues(html, "name", "twitter:title")
  const twDesc = extractMetaValues(html, "name", "twitter:description")
  const twImg = extractMetaValues(html, "name", "twitter:image")
  const twAlt = extractMetaValues(html, "name", "twitter:image:alt")
  check(`${relPath}: complete OG + Twitter tags`, Boolean(
    ogUrl[0] === expectedCanonical &&
    ogTitle.length === 1 && ogDesc.length === 1 && ogImg.length === 1 && ogAlt.length === 1 &&
    twCard[0] === "summary_large_image" && twTitle.length === 1 && twDesc.length === 1 && twImg.length === 1 && twAlt.length === 1,
  ))
  const blocks = extractJsonLdBlocks(html)
  let parsed = null
  if (blocks.length === 1) {
    try { parsed = JSON.parse(blocks[0]) } catch {}
  }
  const graph = Array.isArray(parsed?.["@graph"]) ? parsed["@graph"] : null
  check(`${relPath}: single valid JSON-LD @graph`, Boolean(blocks.length === 1 && parsed?.["@context"] === "https://schema.org" && graph))
  if (graph) {
    const byType = (t) => graph.find((n) => n["@type"] === t)
    const person = byType("Person")
    const website = byType("WebSite")
    const webpage = byType("WebPage")
    const crumb = byType("BreadcrumbList")
    check(`${relPath}: Person, WebSite, WebPage, BreadcrumbList complete`, Boolean(
      person &&
      person.name === ENTITY.owner.name &&
      person.alternateName === ENTITY.owner.alternateName &&
      person.url === ENTITY.owner.url &&
      Array.isArray(person.sameAs) &&
      ENTITY.owner.sameAs.every((u) => person.sameAs.includes(u)) &&
      website && website["@id"] === `${SITE_ORIGIN}#website` && website.url === SITE_ORIGIN &&
      webpage && webpage.url === expectedCanonical && webpage.isPartOf?.["@id"] === `${SITE_ORIGIN}#website` &&
      crumb && Array.isArray(crumb.itemListElement) && crumb.itemListElement.length >= 2,
    ))
  }
}

async function main() {
  console.log(`${ENTITY.name} AEO & SEO Audit — ${ROOT}`)
  auditHtmlPage({
    relPath: "index.html",
    expectedCanonical: SITE_ORIGIN,
    expectFaqPage: false,
    expectedGraphTypes: ["Person", "WebSite", "SoftwareApplication", "SoftwareSourceCode", "WebPage"],
    minTables: 1,
    minFooterLinks: 6,
  })
  auditHtmlPage({
    relPath: "compare/index.html",
    expectedCanonical: `${SITE_ORIGIN}compare/`,
    expectFaqPage: true,
    expectedGraphTypes: ["Person", "WebSite", "SoftwareApplication", "SoftwareSourceCode", "WebPage", "BreadcrumbList", "FAQPage"],
    minTables: 3,
    minFooterLinks: 6,
    checkInlineCssHygiene: true,
  })
  subpage("site/animated.html", `${SITE_ORIGIN}site/animated.html`)
  subpage("site/directions.html", `${SITE_ORIGIN}site/directions.html`)
  auditGeneratedTextArtifacts()
  auditHygieneAndFreshness()
  if (BASE_URL) await auditHttp(BASE_URL)

  console.log(`\nSummary: ${passed} passed, ${failed} failed`)
  if (failed > 0) {
    for (const f of failures) console.error(`  FAIL: ${f}`)
    process.exit(1)
  }
}

if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
