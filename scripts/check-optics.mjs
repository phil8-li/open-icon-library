#!/usr/bin/env node
// Check every master in svg/ and svg/compact/ against the written drawing rules, without a browser.
//
//   node scripts/check-optics.mjs [--json out.json] [--glyph name] [--timing]
//
// Prints one line per finding and exits 1 when there is one. A deliberate departure needs a row in
// scripts/optics-exceptions.json with the measured value and a reason. A row that no longer matches a finding is itself
// a finding, so the file cannot hide a later change. docs/OPTICS.md explains the rules and how to add a row.
import { existsSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { measure } from "./audit-icons.mjs"
import { checkOpticalClass, classifyIcon, getDeliberateException, measureExtent } from "./lib/optical-classes.mjs"
import { SIZES, downsample, holes, inkStats, legibility, legibilityLimits, rasterize } from "./raster.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")

export const LIMITS = Object.freeze({
  stroke: 2, strokeTolerance: 0.05, centre: 0.8, small: 14, edge: 0.9,
  pinholeFrom: 0.01, pinholeTo: 1, weightFrom: 0.05, weightTo: 0.42,
  // Two pictures are one icon when no pixel at 48 px differs by more than this share of ink. A tiny nudge does not make a new icon.
  duplicateAt: 48, duplicateDifference: 0.25,
})
/** How far a measured value may move before its exception stops to apply. */
export const EXCEPTION_TOLERANCE = 0.05
export const RULES = Object.freeze([
  "drawable", "stroke", "cap-join", "colour", "centre", "small", "edge", "pinhole", "weight",
  "class-size", "class-weight",
  ...SIZES.map((size) => `closed@${size}`), ...SIZES.map((size) => `merged@${size}`), "duplicate",
])

/** Glyph id of a master: the name, or name@16 for the 16 px master. history.json uses the same form. */
export const masterId = ({ name, compact }) => compact ? `${name}@16` : name
export const masterFile = ({ name, compact }) => `svg/${compact ? "compact/" : ""}${name}.svg`

export function readMasters(root = ROOT) {
  return ["svg", "svg/compact"].flatMap((dir) => readdirSync(join(root, dir)).filter((file) => file.endsWith(".svg")).sort()
    .map((file) => ({ name: file.slice(0, -4), compact: dir !== "svg", svg: readFileSync(join(root, dir, file), "utf8") })))
}

const two = (value) => value.toFixed(2)

// Everything one drawing says about itself: findings, and the numbers behind them.
function inspect(master, sizes) {
  const findings = []
  const add = (rule, value, limit, advice, shown = typeof value === "number" ? two(value) : value) =>
    findings.push({ glyph: masterId(master), file: masterFile(master), rule, value, shown, limit, advice })
  const drawable = (error) => add("drawable", error.message, "a plain stroked or filled drawing", "Use only shapes, groups, fills and round strokes.")
  let m
  try {
    m = measure(master.svg, master.name, { gaps: false })
  } catch (error) {
    drawable(error)
    return { findings, row: { id: masterId(master), file: masterFile(master) }, picture: null }
  }

  // One finding per width, so that an exception for one of them cannot hide another.
  for (const width of m.strokeWidths) if (!(Math.abs(width - LIMITS.stroke) <= LIMITS.strokeTolerance)) add("stroke", width, `${LIMITS.stroke}u ± ${LIMITS.strokeTolerance}`, "Set one stroke width of 2u on the 24 grid.")
  const ends = [...new Set([...m.caps, ...m.joins])].filter((end) => end !== "round")
  if (ends.length) add("cap-join", ends.join(" "), "round", "Use round caps and round joins.")
  if (m.colours.length) add("colour", m.colours.join(" "), "currentColor or none", "Paint with currentColor, so that the icon follows the text.")
  const [dx, dy] = m.centre.map((v) => v - 12)
  const off = Math.max(Math.abs(dx), Math.abs(dy))
  if (off > LIMITS.centre) add("centre", off, `${LIMITS.centre}u on each axis`, "Move the drawing so that its ink box is centred.", `${two(dx)}, ${two(dy)}`)
  const span = Math.max(...m.geometrySize)
  if (!(span >= LIMITS.small)) add("small", span, `>= ${LIMITS.small}u`, "Draw it larger; the centre lines of a normal icon span 18u to 20u.")
  if (!(m.padding >= LIMITS.edge)) add("edge", m.padding, `>= ${LIMITS.edge}u`, "Keep the ink inside the canvas.")

  const row = { id: masterId(master), file: masterFile(master), box: [Number(two(dx)), Number(two(dy))], span, padding: m.padding, strokeWidths: m.strokeWidths, offGrid: Number((1 - m.grid.half).toFixed(3)), cornerRadii: [...new Set([...m.cornerRadii, ...m.rectRadii])].sort((a, b) => a - b) }
  let bits
  try {
    bits = rasterize(master.svg)
  } catch (error) {
    // Without a picture no optical rule can pass, so say it even when another rule already failed.
    drawable(error)
    return { findings, row, picture: null }
  }
  const ink = inkStats(bits)
  for (const area of holes(bits)) if (area >= LIMITS.pinholeFrom && area < LIMITS.pinholeTo) add("pinhole", area, `none from ${LIMITS.pinholeFrom} to ${LIMITS.pinholeTo}u²`, "Close the hole or open it to 1u² or more.")
  if (!(ink.coverage >= LIMITS.weightFrom && ink.coverage <= LIMITS.weightTo)) add("weight", ink.coverage, `${LIMITS.weightFrom} to ${LIMITS.weightTo} of the canvas`, ink.coverage > LIMITS.weightTo ? "Remove detail; it reads as a blot." : "Add ink; it fades next to its neighbours.", ink.coverage.toFixed(3))
  row.coverage = Number(ink.coverage.toFixed(3))
  row.center = ink.center.map((v) => Number(two(v)))
  if (!master.compact) {
    const extent = measureExtent(bits)
    const viewBoxEx = getDeliberateException(master.name, master.svg)
    const fullClass = viewBoxEx.exempt
      ? { id: master.name, opticalClass: null, exempt: true, exemptKind: viewBoxEx.kind, exemptReason: viewBoxEx.reason, source: "exception" }
      : classifyIcon(extent, master.name)
    row.opticalClass = fullClass.exempt ? `exempt:${fullClass.exemptKind}` : fullClass.opticalClass
    row.inkExtent = [extent.width, extent.height]
    if (!fullClass.exempt) {
      const check = checkOpticalClass(extent, fullClass.opticalClass)
      for (const dev of check.deviations) {
        if (dev.metric === "extent") {
          add(
            "class-size",
            dev.actual,
            `${dev.limit[0].toFixed(1)} to ${dev.limit[1].toFixed(1)}u (${fullClass.opticalClass})`,
            dev.direction === "large"
              ? `Draw it smaller for a ${fullClass.opticalClass} shape, or verify in a toolbar row.`
              : `Draw it larger for a ${fullClass.opticalClass} shape, or verify in a toolbar row.`,
            two(dev.actual),
          )
        } else if (dev.metric === "coverage") {
          add(
            "class-weight",
            dev.actual,
            `${dev.limit[0].toFixed(2)} to ${dev.limit[1].toFixed(2)} (${fullClass.opticalClass})`,
            dev.direction === "heavy"
              ? `Open up the interior for a ${fullClass.opticalClass} shape, or verify in a toolbar row.`
              : `Add visual mass for a ${fullClass.opticalClass} shape, or verify in a toolbar row.`,
            dev.actual.toFixed(3),
          )
        }
      }
    }
  }
  row.legibility = {}
  for (const size of sizes) {
    const limit = legibilityLimits(size)
    const { light, join } = legibility(bits, size)
    row.legibility[size] = { light: Number(light.toFixed(3)), join: Number(join.toFixed(3)) }
    const fix = master.compact || size > 16 ? "" : ", or add a 16 px master"
    if (light < limit.light) add(`closed@${size}`, light, `>= ${limit.light}`, `A counter fills up at ${size} px. Make it larger${fix}.`)
    if (join >= limit.join) add(`merged@${size}`, join, `< ${limit.join}`, `Two parts touch at ${size} px. Open the gap to 2u${fix}.`, join.toFixed(3))
  }
  row.solidPixels = Object.fromEntries([16, 24].map((size) => {
    const share = downsample(bits, size)
    return [size, Number((share.filter((v) => v >= 0.9).length / share.filter((v) => v > 0.1).length || 0).toFixed(3))]
  }))
  return { findings, row, picture: master.compact ? null : downsample(bits, LIMITS.duplicateAt) }
}

const samePicture = (a, b) => {
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > LIMITS.duplicateDifference) return false
  return true
}

const hasReason = (row) => typeof row.reason === "string" && row.reason.trim() !== ""
const fits = (row, finding) => row.glyph === finding.glyph && row.rule === finding.rule && hasReason(row) && typeof row.value === typeof finding.value &&
  (typeof finding.value === "number" ? Math.abs(row.value - finding.value) <= EXCEPTION_TOLERANCE + 1e-9 : row.value === finding.value)

/**
 * masters: [{ name, compact, svg }]. exceptions: [{ glyph, rule, value, reason }]. One row excuses one finding.
 * A 16 px master is judged at 12 and 16 px and takes those sizes over from its primary; every other rule applies to both.
 * Returns { findings, excused, rows }. The check passed when findings is empty.
 */
export function checkOptics({ masters, exceptions = [] }) {
  const small = new Set(masters.filter((m) => m.compact).map((m) => m.name))
  const found = []
  const rows = []
  const seen = []
  for (const master of masters) {
    const sizes = SIZES.filter((size) => master.compact ? size <= 16 : size > 16 || !small.has(master.name))
    const { findings, row, picture } = inspect(master, sizes)
    found.push(...findings)
    rows.push(row)
    if (!picture) continue
    const twin = seen.find((other) => samePicture(other.picture, picture))
    if (twin) found.push({ glyph: master.name, file: masterFile(master), rule: "duplicate", value: twin.name, shown: `same picture as ${twin.name}`, limit: "one name per picture", advice: "Draw a different icon, or record why both names stay." })
    else seen.push({ name: master.name, picture })
  }

  const used = new Set()
  const excused = []
  const findings = []
  for (const finding of found) {
    // A drawing reports the values of one rule from low to high, so the lowest row that fits leaves the others for the next finding.
    const row = exceptions.filter((e) => !used.has(e) && fits(e, finding)).sort((a, b) => a.value - b.value)[0]
    if (row) used.add(row)
    ;(row ? excused : findings).push(row ? { ...finding, reason: row.reason } : finding)
  }
  const ids = new Set(masters.map(masterId))
  for (const row of exceptions) {
    if (used.has(row)) continue
    const why = !ids.has(row.glyph) ? "there is no such master" : !RULES.includes(row.rule) ? "there is no such rule" : !hasReason(row) ? "it has no reason" : !["number", "string"].includes(typeof row.value) ? "it has no value" : "no finding is left with this value"
    findings.push({ glyph: row.glyph, file: "scripts/optics-exceptions.json", rule: "stale-exception", value: row.value, shown: `${row.glyph} ${row.rule} ${row.value}`, limit: `within ${EXCEPTION_TOLERANCE} of a real finding`, advice: `Remove or correct the row: ${why}.` })
  }
  return { findings, excused, rows }
}

export const describe = ({ file, rule, shown, limit, advice }) => `${file}: ${rule}: ${shown} (limit ${limit}). ${advice}`

// The address of a module is its real path, so a checkout that is reached through a link needs the real path here too.
if (existsSync(process.argv[1] ?? "") && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const option = { json: "", glyph: "", timing: false }
  const usage = (message) => {
    console.error(`${message ? `check-optics: ${message}\n` : ""}usage: check-optics.mjs [--json out.json] [--glyph name] [--timing]`)
    process.exit(message ? 2 : 0)
  }
  const argv = process.argv.slice(2)
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--timing") option.timing = true
    else if (argv[i] === "--json" || argv[i] === "--glyph") option[argv[i].slice(2)] = argv[++i] ?? usage(`${argv[i - 1]} needs a value`)
    else if (argv[i] === "-h" || argv[i] === "--help") usage()
    else usage(`unknown argument ${argv[i]}`)
  }
  const started = performance.now()
  const masters = readMasters()
  if (!masters.length) usage("no masters found in svg/")
  if (option.glyph && !masters.some((m) => m.name === option.glyph)) usage(`unknown glyph ${option.glyph}`)
  const exceptions = JSON.parse(readFileSync(join(ROOT, "scripts/optics-exceptions.json"), "utf8"))
  let { findings, excused, rows } = checkOptics({ masters, exceptions })
  const elapsed = performance.now() - started
  if (option.glyph) {
    // The whole library is measured anyway, because a copy is only visible next to the others.
    const mine = ({ glyph, id }) => (glyph ?? id).replace(/@16$/, "") === option.glyph
    findings = findings.filter(mine)
    excused = excused.filter(mine)
    rows = rows.filter(mine)
    for (const row of rows) console.log(JSON.stringify(row))
  }
  if (option.json) writeFileSync(option.json, JSON.stringify({ findings, excused, rows }, null, 2) + "\n")
  for (const finding of findings) console.error(describe(finding))
  if (option.timing) console.log(`check-optics: ${elapsed.toFixed(0)} ms for ${masters.length} masters, ${(elapsed / masters.length).toFixed(1)} ms each`)
  console.log(`check-optics: ${findings.length ? `${findings.length} finding${findings.length === 1 ? "" : "s"}` : "OK"} (${rows.length} masters, ${RULES.length} rules, ${excused.length} written exceptions)`)
  process.exitCode = findings.length ? 1 : 0
}
