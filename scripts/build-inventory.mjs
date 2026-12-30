#!/usr/bin/env node
// Cross-checks all 3 icon distribution surfaces (svg/, sprite.svg, react.mjs)
// plus svg/compact/, icons.json, coverage.json, excluded.json, react.d.mts,
// and audit-icons.mjs geometry, then deterministically emits inventory.json.
//
// Usage:
//   node scripts/build-inventory.mjs           # generate inventory.json
//   node scripts/build-inventory.mjs --check   # exit 1 if stale or inconsistent

import { existsSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs"
import { availableParallelism } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"
import { measure, parseXml } from "./audit-icons.mjs"
import { SIZES, inkStats, isLegible, legibility, rasterize } from "./raster.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const relPath = (...parts) => join(ROOT, ...parts)
const read = (file) => readFileSync(relPath(file), "utf8")
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const round = (v, p = 2) => (v === null || v === undefined || !Number.isFinite(v) ? v : Math.round(v * 10 ** p) / 10 ** p)

function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "")
}

export function parseReactModuleExports(src) {
  const clean = stripComments(src)
  const names = []
  for (const m of clean.matchAll(/^\s*export\s+(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)\b/gm)) {
    names.push(m[1])
  }
  for (const m of clean.matchAll(/^\s*export\s*\{([^}]*)\}(?:\s*from\s*["'][^"']+["'])?/gm)) {
    for (const part of m[1].split(",")) {
      const trimmed = part.trim()
      if (!trimmed) continue
      const asMatch = trimmed.match(/^(?:type\s+)?([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/)
      if (asMatch) names.push(asMatch[2])
      else if (/^[A-Za-z_$][\w$]*$/.test(trimmed)) names.push(trimmed)
    }
  }
  return names
}

export function parseReactDeclarationExports(src) {
  const clean = stripComments(src)
  const names = []
  for (const m of clean.matchAll(/^\s*export\s+declare\s+const\s+([A-Za-z_$][\w$]*)\s*:/gm)) {
    names.push(m[1])
  }
  return names
}

function findDuplicates(list) {
  const seen = new Set()
  const dupes = new Set()
  for (const item of list) {
    if (seen.has(item)) dupes.add(item)
    else seen.add(item)
  }
  return [...dupes].sort(cmp)
}

function parseFeatherList(licenseText) {
  const match = licenseText.match(/derived from the Feather project:\s*\n\s*\n([^\n]+)/)
  if (!match) return new Set()
  return new Set(match[1].split(",").map((s) => s.trim()).filter(Boolean))
}

function parseDimension(raw) {
  if (raw === undefined || raw === null || raw === "") return null
  const num = Number(raw)
  return Number.isFinite(num) && num > 0 ? num : null
}

function slugifyConcept(concept) {
  return String(concept)
    .replace(/\//g, "-")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

function countBy(items, keyFn) {
  const counts = {}
  for (const item of items) {
    const k = keyFn(item)
    counts[k] = (counts[k] || 0) + 1
  }
  return Object.fromEntries(Object.keys(counts).sort(cmp).map((k) => [k, counts[k]]))
}

/**
 * Takes bitmaps from rasterize(). Ink of the primary drawing, and the smallest checked size from which the icon is legible
 * at 1x at that and every larger size, with the 16 px master where there is one. null when no checked size is legible.
 */
export function pictureOf(primary, small = primary) {
  let readableFrom = null
  for (const size of [...SIZES].reverse()) {
    if (!isLegible(legibility(size <= 16 ? small : primary, size), size)) break
    readableFrom = size
  }
  return { ink: inkStats(primary), readableFrom }
}

/** One icon as text: its geometry, its ink and the first readable size, or why a drawing has none. */
function inspect({ name, primary, compact }) {
  const out = {}
  const attempt = (errorKey, step) => {
    try {
      return step()
    } catch (error) {
      out[errorKey] = error.message
    }
  }
  const small = compact === undefined ? undefined : attempt("compactError", () => rasterize(compact))
  if (primary !== undefined) {
    out.metrics = attempt("measureError", () => measure(primary, name))
    out.picture = attempt("pictureError", () => pictureOf(rasterize(primary), small))
  }
  return out
}

const WORKERS_FROM = 256
/**
 * Inspects every icon, which is the slow part. A large catalog goes to workers. The answer has the order of the icons,
 * however many workers there are.
 */
export async function inspectAll(icons, workers = icons.length > WORKERS_FROM ? Math.min(8, availableParallelism()) : 1) {
  // Aliases with their own records may share artwork. Measure each exact pair once per build.
  // A failed inspection must still report the individual name of each offending file.
  const drawings = new Map()
  const unique = []
  const indices = icons.map(icon => {
    const key = JSON.stringify([icon.primary, icon.compact])
    if (!drawings.has(key)) {
      drawings.set(key, unique.length)
      unique.push(icon)
    }
    return drawings.get(key)
  })
  const results = await inspectDrawings(unique, workers)
  return icons.map((icon, i) => {
    const result = results[indices[i]]
    if (icon === unique[indices[i]]) return result
    if (!result.metrics || result.measureError || result.pictureError || result.compactError) return inspect(icon)
    return { ...result, metrics: { ...result.metrics, name: icon.name } }
  })
}

async function inspectDrawings(icons, workers) {
  if (workers < 2) return icons.map(inspect)
  const parts = await Promise.all(Array.from({ length: workers }, (_, start) => new Promise((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { inspect: icons.filter((icon, index) => index % workers === start) } })
    worker.once("message", done).once("error", fail).once("exit", (code) => fail(new Error(`a worker stopped (${code})`)))
  })))
  return icons.map((icon, index) => parts[index % workers][Math.floor(index / workers)])
}

if (!isMainThread && workerData?.inspect) parentPort.postMessage(workerData.inspect.map(inspect))

export async function buildInventory(rootDir = ROOT) {
  const p = (...parts) => join(rootDir, ...parts)
  const r = (file) => readFileSync(p(file), "utf8")
  const errors = []

  const icons = JSON.parse(r("icons.json"))
  const coverage = JSON.parse(r("coverage.json"))
  const excluded = JSON.parse(r("excluded.json"))
  const sprite = r("sprite.svg")
  const reactSrc = r("react.mjs")
  const reactDts = r("react.d.mts")
  const featherSet = existsSync(p("LICENSE-lucide.txt")) ? parseFeatherList(r("LICENSE-lucide.txt")) : new Set()

  // 1. Validate icon names and files
  const iconNames = icons.map((i) => i.name)
  for (const d of findDuplicates(iconNames)) errors.push(`icons.json: duplicate icon name "${d}"`)
  const iconNameSet = new Set(iconNames)
  const iconByName = new Map(icons.map((i) => [i.name, i]))

  const svgFiles = readdirSync(p("svg")).filter((f) => f.endsWith(".svg")).sort(cmp)
  const svgNames = svgFiles.map((f) => f.slice(0, -4))
  const svgNameSet = new Set(svgNames)
  for (const name of iconNames) if (!svgNameSet.has(name)) errors.push(`svg/: missing svg/${name}.svg`)
  for (const name of svgNames) if (!iconNameSet.has(name)) errors.push(`svg/: orphan svg/${name}.svg not in icons.json`)

  const compactDir = p("svg/compact")
  const compactFiles = existsSync(compactDir) ? readdirSync(compactDir).filter((f) => f.endsWith(".svg")).sort(cmp) : []
  const compactNames = compactFiles.map((f) => f.slice(0, -4))
  const compactNameSet = new Set(compactNames)

  const drawn = [...new Set([...svgNames, ...compactNames])]
  const answers = await inspectAll(drawn.map((name) => ({
    name,
    primary: svgNameSet.has(name) ? r(`svg/${name}.svg`) : undefined,
    compact: compactNameSet.has(name) ? r(`svg/compact/${name}.svg`) : undefined,
  })))
  const inspected = new Map(answers.map((answer, index) => [drawn[index], answer]))

  for (const name of compactNames) {
    if (!iconNameSet.has(name)) errors.push(`svg/compact/: orphan svg/compact/${name}.svg not in icons.json`)
    const compactXml = r(`svg/compact/${name}.svg`)
    try {
      const { attrs } = parseXml(compactXml) ?? { attrs: {} }
      if (parseDimension(attrs.width) === null || parseDimension(attrs.height) === null) {
        errors.push(`svg/compact/${name}.svg: missing numeric width/height`)
      }
      const { padding } = measure(compactXml, name, { gaps: false })
      if (padding < 0) errors.push(`svg/compact/${name}.svg: clips viewBox (padding ${padding}u)`)
      const { compactError } = inspected.get(name)
      if (compactError) throw new Error(compactError)
    } catch (error) {
      errors.push(`svg/compact/${name}.svg: cannot measure the drawing (${error.message})`)
    }
  }

  // 2. Validate sprite.svg
  const spriteIds = [...sprite.matchAll(/<symbol\b[^>]*\bid="([^"]+)"/g)].map((m) => m[1])
  for (const d of findDuplicates(spriteIds)) errors.push(`sprite.svg: duplicate symbol id "${d}"`)
  const spriteIdSet = new Set(spriteIds)
  for (const name of iconNames) {
    if (!spriteIdSet.has(`icon-${name}`)) errors.push(`sprite.svg: missing symbol #icon-${name}`)
  }
  for (const id of spriteIds) {
    if (!id.startsWith("icon-") || !iconNameSet.has(id.slice(5))) {
      errors.push(`sprite.svg: unexpected symbol id "${id}"`)
    }
  }

  // 3. Validate React exports (static + dynamic) and react.d.mts parity
  const staticReactExports = parseReactModuleExports(reactSrc)
  for (const d of findDuplicates(staticReactExports)) errors.push(`react.mjs: duplicate export "${d}"`)

  const dtsExports = parseReactDeclarationExports(reactDts)
  for (const d of findDuplicates(dtsExports)) errors.push(`react.d.mts: duplicate declaration "${d}"`)

  const reactModUrl = `${pathToFileURL(p("react.mjs")).href}?v=${Date.now()}`
  const reactMod = await import(reactModUrl)
  const runtimeReactExports = Object.keys(reactMod).sort(cmp)
  const staticReactSet = new Set(staticReactExports)
  const runtimeReactSet = new Set(runtimeReactExports)
  const dtsSet = new Set(dtsExports)

  for (const name of runtimeReactExports) {
    if (!staticReactSet.has(name)) errors.push(`react.mjs: runtime export "${name}" missed by static parser`)
    if (!dtsSet.has(name)) errors.push(`react.d.mts: missing declaration for react.mjs export "${name}"`)
  }
  for (const name of staticReactExports) {
    if (!runtimeReactSet.has(name)) errors.push(`react.mjs: static export "${name}" missing at runtime`)
  }
  for (const name of dtsExports) {
    if (!runtimeReactSet.has(name)) errors.push(`react.d.mts: extra declaration "${name}" not exported by react.mjs`)
  }

  const catalogAliases = icons.flatMap((i) => i.aliases)
  for (const d of findDuplicates(catalogAliases)) errors.push(`icons.json: duplicate React alias "${d}"`)
  const catalogAliasSet = new Set(catalogAliases)
  for (const name of catalogAliases) {
    if (!runtimeReactSet.has(name)) errors.push(`react.mjs: missing export "${name}" declared in icons.json`)
  }
  for (const name of runtimeReactExports) {
    if (!catalogAliasSet.has(name)) errors.push(`icons.json: missing alias for react.mjs export "${name}"`)
  }

  // 4. Validate coverage.json and excluded.json
  const coverageConcepts = coverage.map((c) => c.concept)
  for (const d of findDuplicates(coverageConcepts)) errors.push(`coverage.json: duplicate concept "${d}"`)
  const coverageByConcept = new Map(coverage.map((c) => [c.concept, c]))
  for (const row of coverage) {
    if (row.exclusion) continue
    const target = row.asset ?? row.replacement
    if (!target || !iconByName.has(target)) {
      errors.push(`coverage.json: concept "${row.concept}" points to missing icon "${target}"`)
    } else if (row.replacement && iconByName.get(target).source !== "lucide") {
      errors.push(`coverage.json: replacement "${target}" for "${row.concept}" must be sourced from lucide`)
    }
  }

  const excludedConcepts = excluded.map((e) => e.concept)
  for (const d of findDuplicates(excludedConcepts)) errors.push(`excluded.json: duplicate concept "${d}"`)
  for (const entry of excluded) {
    const slug = slugifyConcept(entry.concept)
    const cov = coverageByConcept.get(entry.concept)
    if (cov?.replacement) {
      const rep = iconByName.get(cov.replacement)
      if (!rep || rep.source !== "lucide" || !rep.upstream?.icon || !rep.upstream?.version) {
        errors.push(`excluded.json: replaced concept "${entry.concept}" lacks a verified Lucide replacement`)
      }
      if (svgNameSet.has(entry.concept) || iconNameSet.has(entry.concept) || spriteIdSet.has(`icon-${entry.concept}`)) {
        errors.push(`excluded.json: raw excluded concept "${entry.concept}" leaked into published assets`)
      }
    } else {
      const candidates = new Set([entry.concept, entry.concept.toLowerCase(), slug])
      for (const cand of candidates) {
        if (svgNameSet.has(cand) || iconNameSet.has(cand) || spriteIdSet.has(`icon-${cand}`)) {
          errors.push(`excluded.json: excluded concept "${entry.concept}" leaked as "${cand}"`)
        }
      }
    }
  }

  // 5. SVG geometry from audit-icons.mjs
  const broken = svgNames.map((name) => inspected.get(name).measureError).find(Boolean)
  if (broken) {
    errors.push(`svg/: cannot measure a drawing (${broken})`)
    return { ok: false, errors, inventory: null }
  }

  const aliasEntries = []
  const iconRecords = []

  for (const icon of [...icons].sort((a, b) => cmp(a.name, b.name))) {
    const { metrics, picture, pictureError } = inspected.get(icon.name) ?? {}
    if (!metrics) {
      errors.push(`audit: missing measurement for "${icon.name}"`)
      continue
    }
    const rawSvg = r(`svg/${icon.name}.svg`)
    const rootSvg = parseXml(rawSvg)
    const width = parseDimension(rootSvg?.attrs.width)
    const height = parseDimension(rootSvg?.attrs.height)

    if (icon.source === "lucide") {
      if (!icon.upstream || typeof icon.upstream.icon !== "string" || !icon.upstream.icon || typeof icon.upstream.version !== "string" || !icon.upstream.version) {
        errors.push(`icons.json: lucide icon "${icon.name}" missing upstream.icon or upstream.version`)
      }
    } else if (icon.upstream !== undefined) {
      errors.push(`icons.json: authored icon "${icon.name}" must not carry upstream metadata`)
    }

    const isFeather = icon.source === "lucide" && (featherSet.has(icon.upstream?.icon) || featherSet.has(icon.name))
    const license = icon.source === "authored" ? "MIT" : isFeather ? "ISC AND MIT" : "ISC"

    const hasCompact = compactNameSet.has(icon.name)
    const reactExports = [...icon.aliases]
    const primaryExport = reactExports[0] ?? null
    for (let idx = 0; idx < reactExports.length; idx += 1) {
      const exportName = reactExports[idx]
      const modExport = reactMod[exportName]
      if (modExport && modExport.displayName !== icon.name) {
        errors.push(`react.mjs: export "${exportName}" has displayName "${modExport.displayName}", expected "${icon.name}"`)
      }
      if (primaryExport && modExport && modExport !== reactMod[primaryExport]) {
        errors.push(`react.mjs: alias "${exportName}" is not identical to primary export "${primaryExport}"`)
      }
      aliasEntries.push([exportName, { icon: icon.name, canonical: primaryExport, legacy: idx > 0 }])
    }

    const minStroke24 = metrics.strokeWidths.length ? Math.min(...metrics.strokeWidths) : null
    const hairlineRiskAt12px1x = minStroke24 !== null ? minStroke24 * 0.5 < 0.99 : false
    const clipsViewBox = metrics.padding < 0
    const rtl = icon.rtl === true
    if (pictureError) {
      errors.push(`svg/${icon.name}.svg: cannot measure the ink (${pictureError})`)
      continue
    }
    const { ink, readableFrom } = picture

    const record = {
      name: icon.name,
      set: icon.set,
      source: icon.source,
      license,
      ...(icon.upstream ? { upstream: icon.upstream } : {}),
      svgPath: `svg/${icon.name}.svg`,
      compactSvgPath: hasCompact ? `svg/compact/${icon.name}.svg` : null,
      spriteId: `icon-${icon.name}`,
      reactExports,
      viewBox: metrics.viewBox,
      width,
      height,
      paintMode: metrics.paint,
      strokeWidth: metrics.paint === "fill" ? null : metrics.rootPaint.strokeWidth,
      strokeLinecap: metrics.paint === "fill" ? null : (metrics.caps[0] ?? null),
      strokeLinejoin: metrics.paint === "fill" ? null : (metrics.joins[0] ?? null),
      // Centre of the ink mass, and centre of the ink box, both in u from 12,12. See docs/OPTICS.md.
      opticalCenter: { dx: round(ink.center[0]), dy: round(ink.center[1]) },
      boxCenter: {
        dx: round(metrics.centre[0] - 12),
        dy: round(metrics.centre[1] - 12),
      },
      inkCoverage: round(ink.coverage, 3),
      readableFrom,
      minGap: metrics.minGap,
      clipsViewBox,
      hairlineRiskAt12px1x,
      rtl,
    }
    iconRecords.push(record)
  }

  if (errors.length > 0) {
    return { ok: false, errors, inventory: null }
  }

  aliasEntries.sort(([a], [b]) => cmp(a, b))
  const aliases = Object.fromEntries(aliasEntries)
  const rtlMirrored = iconRecords.filter((i) => i.rtl).map((i) => i.name).sort(cmp)
  const excludedRecords = excluded.map((entry) => {
    const cov = coverageByConcept.get(entry.concept)
    return {
      concept: entry.concept,
      reason: entry.reason,
      ...(cov?.replacement ? { replacement: cov.replacement } : {}),
    }
  })

  const reactIcons = iconRecords.filter((i) => i.reactExports.length > 0).length
  const totalReactExports = aliasEntries.length
  const threeWayParity = iconRecords.filter((i) => i.svgPath && i.spriteId && i.reactExports.length > 0).length

  const inventory = {
    schemaVersion: 1,
    summary: {
      totalIcons: iconRecords.length,
      svgFiles: svgNames.length,
      compactSvgFiles: compactNames.length,
      spriteSymbols: spriteIds.length,
      reactIcons,
      reactExports: totalReactExports,
      reactAliases: totalReactExports - reactIcons,
      reactDeclarations: dtsExports.length,
      svgOnlyIcons: iconRecords.length - reactIcons,
      threeWayParity,
      threeWayParityPct: round((threeWayParity / iconRecords.length) * 100, 1),
      coverageEntries: coverage.length,
      excludedCount: excludedRecords.length,
      rtlMirroredCount: rtlMirrored.length,
      bySet: countBy(iconRecords, (i) => i.set),
      bySource: countBy(iconRecords, (i) => i.source),
      byPaintMode: countBy(iconRecords, (i) => i.paintMode),
      byLicense: countBy(iconRecords, (i) => i.license),
      missingDimensions: iconRecords.filter((i) => i.width === null || i.height === null).length,
      clippingIcons: iconRecords.filter((i) => i.clipsViewBox).length,
      tightGapIcons: iconRecords.filter((i) => i.minGap !== null && i.minGap < 1).length,
      hairlineRiskAt12px1xCount: iconRecords.filter((i) => i.hairlineRiskAt12px1x).length,
      lucideMissingUpstream: iconRecords.filter((i) => i.source === "lucide" && (!i.upstream?.icon || !i.upstream?.version)).length,
    },
    rtlMirrored,
    excluded: excludedRecords,
    aliases,
    icons: iconRecords,
  }

  return { ok: true, errors: [], inventory }
}

// The address of a module is its real path, so a checkout that is reached through a link needs the real path here too. A worker shares argv.
if (isMainThread && existsSync(process.argv[1] ?? "") && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check")
  const result = await buildInventory(ROOT)
  if (!result.ok) {
    for (const err of result.errors) console.error(`build-inventory: ${err}`)
    process.exit(1)
  }
  const outPath = relPath("inventory.json")
  // One icon on one line: the same data, a readable diff, and about 590 B less in the archive (Node.js 24).
  const { icons: rows, ...rest } = result.inventory
  const serialized = JSON.stringify({ ...rest, icons: [] }, null, 2)
    .replace(/"icons": \[\]/, () => `"icons": [\n${rows.map((row) => `    ${JSON.stringify(row)}`).join(",\n")}\n  ]`) + "\n"
  const current = existsSync(outPath) ? readFileSync(outPath, "utf8") : null
  if (check) {
    if (current !== serialized) {
      console.error("build-inventory: inventory.json is stale (run node scripts/build-inventory.mjs)")
      process.exit(1)
    }
    const s = result.inventory.summary
    console.log(`build-inventory: OK (${s.totalIcons} icons, ${s.reactExports} React exports, ${s.threeWayParity}/${s.totalIcons} 3-way parity, ${s.rtlMirroredCount} RTL)`)
  } else {
    if (current !== serialized) writeFileSync(outPath, serialized)
    const s = result.inventory.summary
    console.log(`build-inventory: ${current === serialized ? "no changes" : "wrote inventory.json"} (${s.totalIcons} icons, ${s.reactExports} React exports, ${s.threeWayParity}/${s.totalIcons} 3-way parity, ${s.rtlMirroredCount} RTL)`)
  }
}
