#!/usr/bin/env node
// Report optical class assignments, per-class extent & ink-share distributions,
// and suspect outliers sorted by severity across all primary masters in svg/.
//
//   node scripts/optical-report.mjs [--json out.json] [--md out.md] [--svg-dir dir]
//
// Numbers only point to suspects; visual judgement always happens on rendered
// toolbar sheets (scripts/render-sheet.mjs --toolbar).
import { mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync, existsSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  CLASS_LIMITS,
  OPTICAL_CLASSES,
  evaluateIcon,
} from "./lib/optical-classes.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")

function parseArgs(argv) {
  const opt = { json: "", md: "", svgDir: join(ROOT, "svg") }
  const usage = (msg) => {
    console.error(`${msg ? `optical-report: ${msg}\n` : ""}usage: optical-report.mjs [--json out.json] [--md out.md] [--svg-dir dir]`)
    process.exit(msg ? 2 : 0)
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === "--json") opt.json = argv[++i] ?? usage("--json needs a path")
    else if (a === "--md") opt.md = argv[++i] ?? usage("--md needs a path")
    else if (a === "--svg-dir") opt.svgDir = resolve(argv[++i] ?? usage("--svg-dir needs a path"))
    else if (a === "-h" || a === "--help") usage()
    else usage(`unknown argument ${a}`)
  }
  return opt
}

const median = (nums) => {
  if (!nums.length) return null
  const s = [...nums].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : Number(((s[mid - 1] + s[mid]) / 2).toFixed(3))
}

export function buildReport(svgDir = join(ROOT, "svg"), exceptionsPath = join(ROOT, "scripts/optics-exceptions.json")) {
  const writtenExceptions = exceptionsPath && existsSync(exceptionsPath)
    ? JSON.parse(readFileSync(exceptionsPath, "utf8"))
    : []
  const files = readdirSync(svgDir).filter((f) => f.endsWith(".svg")).sort()
  const rows = files.map((file) => {
    const id = file.slice(0, -4)
    const svg = readFileSync(join(svgDir, file), "utf8")
    return evaluateIcon(svg, id, { exceptions: writtenExceptions })
  })

  const byClass = Object.fromEntries(OPTICAL_CLASSES.map((cls) => {
    const items = rows.filter((r) => r.opticalClass === cls)
    const extents = items.map((r) => r.maxDim)
    const covs = items.map((r) => r.coverage)
    const suspects = items.filter((r) => r.status === "suspect")
    const reviewed = items.filter((r) => r.status === "reviewed")
    return [cls, {
      count: items.length,
      suspectCount: suspects.length,
      reviewedCount: reviewed.length,
      limits: CLASS_LIMITS[cls],
      extent: {
        min: extents.length ? Math.min(...extents) : null,
        median: median(extents),
        max: extents.length ? Math.max(...extents) : null,
      },
      coverage: {
        min: covs.length ? Math.min(...covs) : null,
        median: median(covs),
        max: covs.length ? Math.max(...covs) : null,
      },
    }]
  }))

  const suspects = rows
    .filter((r) => r.status === "suspect")
    .sort((a, b) => b.severity - a.severity || a.id.localeCompare(b.id))

  const reviewed = rows
    .filter((r) => r.status === "reviewed")
    .sort((a, b) => a.opticalClass.localeCompare(b.opticalClass) || a.id.localeCompare(b.id))

  const exceptions = rows
    .filter((r) => r.status === "exempt")
    .sort((a, b) => a.exemptKind.localeCompare(b.exemptKind) || a.id.localeCompare(b.id))

  return {
    totalIcons: rows.length,
    classifiedIcons: rows.length - exceptions.length,
    exceptionCount: exceptions.length,
    reviewedCount: reviewed.length,
    suspectCount: suspects.length,
    classes: byClass,
    suspects,
    reviewed,
    exceptions,
    rows,
  }
}

export function formatMarkdown(report) {
  const lines = []
  lines.push("# Optical Size Class Report")
  lines.push("")
  lines.push(`Measured **${report.totalIcons}** primary masters (${report.classifiedIcons} classified across 7 shape classes, ${report.exceptionCount} deliberate exceptions, ${report.reviewedCount} reviewed-by-eye keeps, **${report.suspectCount}** open suspect outliers).`)
  lines.push("")
  lines.push("> Numbers only point to suspects — always verify on rendered toolbar sheets (`node scripts/render-sheet.mjs --toolbar`) before changing geometry.")
  lines.push("")

  lines.push("## Class Summary & Limits")
  lines.push("")
  lines.push("| Class | Count | Suspects | Reviewed | Extent Limit (u) | Measured Extent (min / med / max) | Ink Share Limit | Measured Share (min / med / max) |")
  lines.push("| --- | ---: | ---: | ---: | --- | --- | --- | --- |")
  for (const cls of OPTICAL_CLASSES) {
    const c = report.classes[cls]
    const [e0, e1] = c.limits.maxExtent
    const [c0, c1] = c.limits.coverage
    const extStr = c.count ? `${c.extent.min.toFixed(2)} / ${c.extent.median.toFixed(2)} / ${c.extent.max.toFixed(2)}` : "—"
    const covStr = c.count ? `${c.coverage.min.toFixed(3)} / ${c.coverage.median.toFixed(3)} / ${c.coverage.max.toFixed(3)}` : "—"
    lines.push(`| \`${cls}\` | ${c.count} | ${c.suspectCount} | ${c.reviewedCount} | ${e0.toFixed(1)}–${e1.toFixed(1)} | ${extStr} | ${c0.toFixed(2)}–${c1.toFixed(2)} | ${covStr} |`)
  }
  lines.push("")

  lines.push("## Limit Rationale")
  lines.push("")
  for (const cls of OPTICAL_CLASSES) {
    const lim = CLASS_LIMITS[cls]
    lines.push(`- **\`${cls}\` (${lim.label})** — extent \`${lim.maxExtent[0].toFixed(1)}–${lim.maxExtent[1].toFixed(1)}u\` (target \`${lim.targetExtent.toFixed(1)}u\`), ink share \`${lim.coverage[0].toFixed(2)}–${lim.coverage[1].toFixed(2)}\`: ${lim.rationale}`)
  }
  lines.push("")

  lines.push(`## Suspect Outliers (${report.suspectCount}, sorted by severity)`)
  lines.push("")
  if (!report.suspects.length) {
    lines.push("None — every classified primary master sits within its class band.")
  } else {
    lines.push("| # | Icon | Class | Ink Box (W × H u) | Max (u) | Ink Share | Severity | Deviation |")
    lines.push("| ---: | --- | --- | --- | ---: | ---: | ---: | --- |")
    report.suspects.forEach((s, i) => {
      const notes = s.deviations.map((d) => d.note).join("; ")
      lines.push(`| ${i + 1} | \`${s.id}\` | \`${s.opticalClass}\` | ${s.width.toFixed(2)} × ${s.height.toFixed(2)} | ${s.maxDim.toFixed(2)} | ${s.coverage.toFixed(3)} | ${s.severity.toFixed(2)} | ${notes} |`)
    })
  }
  lines.push("")

  if (report.reviewed.length) {
    lines.push(`## Reviewed by Eye — Deliberate Keeps (${report.reviewedCount})`)
    lines.push("")
    lines.push("| Icon | Class | Ink Box (W × H u) | Ink Share | Deviation | Visual Review Note |")
    lines.push("| --- | --- | --- | ---: | --- | --- |")
    for (const r of report.reviewed) {
      const notes = r.deviations.map((d) => d.note).join("; ")
      lines.push(`| \`${r.id}\` | \`${r.opticalClass}\` | ${r.width.toFixed(2)} × ${r.height.toFixed(2)} | ${r.coverage.toFixed(3)} | ${notes} | ${r.reviewReason} |`)
    }
    lines.push("")
  }

  lines.push(`## Deliberate Exceptions (${report.exceptionCount})`)
  lines.push("")
  lines.push("| Icon | Kind | Ink Box (W × H u) | Ink Share | Reason |")
  lines.push("| --- | --- | --- | ---: | --- |")
  for (const ex of report.exceptions) {
    lines.push(`| \`${ex.id}\` | \`${ex.exemptKind}\` | ${ex.width.toFixed(2)} × ${ex.height.toFixed(2)} | ${ex.coverage.toFixed(3)} | ${ex.exemptReason} |`)
  }
  lines.push("")
  return lines.join("\n")
}

if (existsSync(process.argv[1] ?? "") && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opt = parseArgs(process.argv.slice(2))
  const report = buildReport(opt.svgDir)
  const md = formatMarkdown(report)
  if (opt.json) {
    const out = resolve(opt.json)
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, JSON.stringify(report, null, 2) + "\n")
  }
  if (opt.md) {
    const out = resolve(opt.md)
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, md)
  }
  if (!opt.json && !opt.md) {
    process.stdout.write(md)
  } else {
    console.log(`optical-report: ${report.totalIcons} icons (${report.classifiedIcons} classified, ${report.exceptionCount} exceptions, ${report.reviewedCount} reviewed, ${report.suspectCount} suspects)`)
    if (opt.json) console.log(`  json: ${resolve(opt.json)}`)
    if (opt.md) console.log(`  md:   ${resolve(opt.md)}`)
  }
}
