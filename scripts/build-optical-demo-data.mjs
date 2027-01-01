#!/usr/bin/env node
// Generate site/landing/optical-data.json for Chapter 1 ("Same box. Same size to the eye.").
//
// Reads real pre-correction SVGs from git history and current SVGs from catalog/,
// measures exact ink extent, ink share, and optical class via scripts/raster.mjs
// and scripts/lib/optical-classes.mjs (Invariant I7), and writes deterministic JSON.
//
//   node scripts/build-optical-demo-data.mjs [--check]
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { parseXml } from "./audit-icons.mjs"
import { classifyIcon, measureExtent } from "./lib/optical-classes.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const OUT_PATH = join(ROOT, "site/landing/optical-data.json")

export const BEFORE_COMMIT = "2d8955e"
export const KEYBOARD_BEFORE_COMMIT = "ef9c3e5"

export const DEMO_ROWS = Object.freeze({
  editing: Object.freeze([
    "type-scale",
    "microphone",
    "bold",
    "italic",
    "link-2",
    "rotate-ccw",
    "ellipsis",
    "keyboard-hide",
  ]),
  second: Object.freeze([
    "home",
    "search",
    "message-circle",
    "calendar",
    "bell",
    "image",
  ]),
})

function gitShowOrNull(refPath) {
  try {
    return execFileSync("git", ["show", refPath], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim()
  } catch {
    return null
  }
}

function readLocalOrNull(relPath) {
  const abs = join(ROOT, relPath)
  return existsSync(abs) ? readFileSync(abs, "utf8").trim() : null
}

function pathSignature(d = "") {
  const cmds = d.match(/[a-zA-Z]/g) || []
  const nums = d.match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || []
  return { cmds: cmds.join(""), upperCmds: cmds.map((c) => c.toUpperCase()).join(""), numCount: nums.length }
}

function analyzeMorphability(beforeSvg, afterSvg) {
  if (!beforeSvg || !afterSvg || beforeSvg === afterSvg) return false
  const a = parseXml(beforeSvg)
  const b = parseXml(afterSvg)
  if (!a || !b || a.children.length !== b.children.length) return false
  for (let i = 0; i < a.children.length; i++) {
    const ca = a.children[i]
    const cb = b.children[i]
    if (ca.tag !== cb.tag) return false
    if ((ca.attrs.fill ?? "") !== (cb.attrs.fill ?? "")) return false
    if ((ca.attrs.stroke ?? "") !== (cb.attrs.stroke ?? "")) return false
    if (ca.tag === "path") {
      const sa = pathSignature(ca.attrs.d)
      const sb = pathSignature(cb.attrs.d)
      if (sa.cmds !== sb.cmds || sa.numCount !== sb.numCount) return false
    }
  }
  return true
}

function measureSvgMetrics(svg) {
  const ext = measureExtent(svg)
  return {
    width: ext.width,
    height: ext.height,
    maxDim: ext.maxDim,
    minDim: ext.minDim,
    coverage: ext.coverage,
    coveragePct: Number((ext.coverage * 100).toFixed(1)),
  }
}

function measureVariant(svg, compactSvg = null) {
  return {
    svg,
    compactSvg,
    ...measureSvgMetrics(svg),
    compact: compactSvg ? { svg: compactSvg, ...measureSvgMetrics(compactSvg) } : null,
  }
}

export function buildOpticalDemoData() {
  const ids = [...new Set([...DEMO_ROWS.editing, ...DEMO_ROWS.second])]
  const icons = {}
  let changedCount = 0

  for (const id of ids) {
    const afterSvg = readLocalOrNull(`catalog/${id}/icon.svg`)
    if (!afterSvg) throw new Error(`build-optical-demo-data: missing catalog/${id}/icon.svg`)
    const afterCompact = readLocalOrNull(`catalog/${id}/icon-16.svg`)

    let beforeSvg
    let beforeCompact = null
    if (id === "keyboard-hide") {
      beforeSvg = gitShowOrNull(`${KEYBOARD_BEFORE_COMMIT}:catalog/${id}/icon.svg`)
      if (!beforeSvg) throw new Error(`build-optical-demo-data: missing ${KEYBOARD_BEFORE_COMMIT}:catalog/${id}/icon.svg`)
      beforeCompact = gitShowOrNull(`${KEYBOARD_BEFORE_COMMIT}:catalog/${id}/icon-16.svg`)
    } else if (id === "bold" || id === "italic") {
      beforeSvg = afterSvg
      beforeCompact = afterCompact
    } else {
      beforeSvg = gitShowOrNull(`${BEFORE_COMMIT}:catalog/${id}/icon.svg`)
      if (!beforeSvg) throw new Error(`build-optical-demo-data: missing ${BEFORE_COMMIT}:catalog/${id}/icon.svg`)
      beforeCompact = gitShowOrNull(`${BEFORE_COMMIT}:catalog/${id}/icon-16.svg`)
    }

    const before = measureVariant(beforeSvg, beforeCompact)
    const after = measureVariant(afterSvg, afterCompact)
    const cls = classifyIcon(afterSvg, id)
    const changed = beforeSvg !== afterSvg || beforeCompact !== afterCompact
    if (changed) changedCount++

    icons[id] = {
      id,
      opticalClass: cls.exempt ? cls.fallbackClass : cls.opticalClass,
      changed,
      morphable: analyzeMorphability(beforeSvg, afterSvg),
      compactMorphable: beforeCompact && afterCompact ? analyzeMorphability(beforeCompact, afterCompact) : false,
      before,
      after,
    }
  }

  const totalIcons = readdirSync(join(ROOT, "svg")).filter((f) => f.endsWith(".svg")).length
  const compactMasters = readdirSync(join(ROOT, "svg/compact")).filter((f) => f.endsWith(".svg")).length
  const exceptions = JSON.parse(readFileSync(join(ROOT, "scripts/optics-exceptions.json"), "utf8"))

  return {
    meta: {
      totalIcons,
      compactMasters,
      writtenExceptions: exceptions.length,
      changedCount,
      beforeCommit: BEFORE_COMMIT,
      keyboardBeforeCommit: KEYBOARD_BEFORE_COMMIT,
      units: {
        extent: "u (1/24 of viewBox, inclusive of stroke)",
        coverage: "fraction 0..1 (coveragePct is 0..100)",
      },
    },
    rows: {
      editing: [...DEMO_ROWS.editing],
      second: [...DEMO_ROWS.second],
    },
    icons,
  }
}

if (existsSync(process.argv[1] ?? "") && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check")
  const data = buildOpticalDemoData()
  const json = JSON.stringify(data, null, 2) + "\n"
  if (check) {
    const existing = existsSync(OUT_PATH) ? readFileSync(OUT_PATH, "utf8") : ""
    if (existing !== json) {
      console.error("build-optical-demo-data: site/landing/optical-data.json is out of date; run node scripts/build-optical-demo-data.mjs")
      process.exit(1)
    }
    console.log(`build-optical-demo-data: OK (${Object.keys(data.icons).length} demo icons, ${data.meta.changedCount} changed)`)
  } else {
    mkdirSync(dirname(OUT_PATH), { recursive: true })
    writeFileSync(OUT_PATH, json)
    console.log(`wrote ${OUT_PATH} (${Buffer.byteLength(json)} bytes, ${Object.keys(data.icons).length} icons, ${data.meta.changedCount} changed)`)
  }
}
