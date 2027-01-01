// Optical shape class model & adapter.
// Imports scripts/lib/optical-classes.mjs (PR A) when present so class limits have one owner (Invariant I7),
// and falls back to the matching 7-class interface when PR A is not yet merged into this branch.

import { existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { GRID, inkStats, rasterize } from "../raster.mjs"

const HERE = dirname(fileURLToPath(import.meta.url))
const SHARED_MODULE = join(HERE, "..", "lib", "optical-classes.mjs")

export const OPTICAL_CLASSES = Object.freeze([
  "round",
  "square",
  "tall",
  "wide",
  "diagonal",
  "letter",
  "sparse",
])

/**
 * Fallback per-class optical size & ink-share bands measured on the 24-unit grid (ink extent = centerline + 2u stroke).
 * Overridden automatically by scripts/lib/optical-classes.mjs when present.
 */
export const FALLBACK_CLASS_LIMITS = Object.freeze({
  round: Object.freeze({
    maxExtent: [20.0, 22.0],
    coverage: [0.16, 0.35],
    targetExtent: 21.0,
    targetCoverage: 0.25,
    keyline: "circle r 9.5 (ink extent 21u)",
  }),
  square: Object.freeze({
    maxExtent: [19.0, 21.0],
    coverage: [0.19, 0.35],
    targetExtent: 20.0,
    targetCoverage: 0.26,
    keyline: "square 18x18 (ink extent 20u)",
  }),
  tall: Object.freeze({
    maxExtent: [19.5, 22.0],
    widthRange: [11.0, 20.5],
    coverage: [0.16, 0.33],
    targetExtent: 21.0,
    targetCoverage: 0.24,
    keyline: "portrait 16x20 (ink extent 18x22u)",
  }),
  wide: Object.freeze({
    maxExtent: [19.5, 22.0],
    heightRange: [11.0, 20.5],
    coverage: [0.16, 0.34],
    targetExtent: 21.5,
    targetCoverage: 0.26,
    keyline: "landscape 20x16 (ink extent 22x18u)",
  }),
  diagonal: Object.freeze({
    maxExtent: [19.5, 22.0],
    coverage: [0.14, 0.31],
    targetExtent: 20.5,
    targetCoverage: 0.22,
    keyline: "diagonal 19.5-22u ink span",
  }),
  letter: Object.freeze({
    maxExtent: [16.5, 21.0],
    coverage: [0.11, 0.28],
    targetExtent: 19.0,
    targetCoverage: 0.20,
    keyline: "letter/symbol 16.5-21u ink span",
  }),
  sparse: Object.freeze({
    maxExtent: [17.0, 21.0],
    coverage: [0.05, 0.17],
    targetExtent: 19.0,
    targetCoverage: 0.10,
    keyline: "open stroke or dots 17-21u span",
  }),
})

/** Measure exact rasterized ink extent from a rasterize() bitmap (reuses scripts/raster.mjs). */
export function measureInkExtent(bitsOrSvg) {
  const bits = typeof bitsOrSvg === "string" ? rasterize(bitsOrSvg) : bitsOrSvg
  const u = GRID / 24
  let x0 = GRID
  let y0 = GRID
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < GRID; y++) {
    const row = y * GRID
    for (let x = 0; x < GRID; x++) {
      if (bits[row + x]) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  const { coverage, center } = inkStats(bits)
  if (x1 < 0) {
    return { x0: 0, y0: 0, x1: 0, y1: 0, width: 0, height: 0, maxDim: 0, minDim: 0, aspect: 1, inkBox: [0, 0, 0, 0], coverage, center }
  }
  const ux0 = x0 / u
  const uy0 = y0 / u
  const ux1 = (x1 + 1) / u
  const uy1 = (y1 + 1) / u
  const width = ux1 - ux0
  const height = uy1 - uy0
  return {
    x0: ux0,
    y0: uy0,
    x1: ux1,
    y1: uy1,
    width,
    height,
    maxDim: Math.max(width, height),
    minDim: Math.min(width, height),
    aspect: height > 0 ? width / height : 1,
    inkBox: [ux0, uy0, ux1, uy1],
    coverage,
    center,
  }
}

/** Infer a sensible default optical class from geometry if the program omitted `class`. */
export function inferClass(metrics) {
  if (metrics.coverage < 0.13) return "sparse"
  if (metrics.aspect > 1.15) return "wide"
  if (metrics.aspect < 0.87) return "tall"
  return "square"
}

let cachedShared = undefined

/** Load shared scripts/lib/optical-classes.mjs if available (PR A), else use the fallback table. */
export async function loadOpticalClasses() {
  if (cachedShared !== undefined) return cachedShared
  if (existsSync(SHARED_MODULE)) {
    try {
      const mod = await import(pathToFileURL(SHARED_MODULE).href)
      const classes = mod.OPTICAL_CLASSES ?? mod.CLASSES ?? OPTICAL_CLASSES
      const rawLimits = mod.CLASS_LIMITS ?? mod.LIMITS ?? null
      const limits = {}
      for (const cls of OPTICAL_CLASSES) {
        const shared = rawLimits?.[cls]
        const fb = FALLBACK_CLASS_LIMITS[cls]
        if (!shared) {
          limits[cls] = fb
          continue
        }
        // Normalize either { maxExtent: [min, max], coverage: [min, max] } or { extent: { min, max }, coverage: { min, max } }.
        const ext = Array.isArray(shared.maxExtent)
          ? shared.maxExtent
          : Array.isArray(shared.extent)
            ? shared.extent
            : shared.maxDim && Array.isArray(shared.maxDim)
              ? shared.maxDim
              : shared.extent?.min !== undefined
                ? [shared.extent.min, shared.extent.max]
                : fb.maxExtent
        const cov = Array.isArray(shared.coverage)
          ? shared.coverage
          : shared.coverage?.min !== undefined
            ? [shared.coverage.min, shared.coverage.max]
            : fb.coverage
        limits[cls] = {
          ...fb,
          ...shared,
          maxExtent: ext,
          coverage: cov,
          targetExtent: shared.targetExtent ?? (ext[0] + ext[1]) / 2,
          targetCoverage: shared.targetCoverage ?? (cov[0] + cov[1]) / 2,
        }
      }
      const rawMeasure = mod.measureExtent ?? mod.measureInkExtent ?? measureInkExtent
      cachedShared = {
        source: "scripts/lib/optical-classes.mjs",
        classes,
        limits,
        measureExtent: (bitsOrSvg) => {
          const m = rawMeasure(bitsOrSvg)
          return m.inkBox ? m : { ...m, inkBox: [m.x0, m.y0, m.x1, m.y1] }
        },
        classifyIcon: mod.classifyIcon ?? null,
      }
      return cachedShared
    } catch {
      // Fall through to built-in fallback if shared module fails to load.
    }
  }
  cachedShared = {
    source: "builtin-fallback",
    classes: OPTICAL_CLASSES,
    limits: FALLBACK_CLASS_LIMITS,
    measureExtent: measureInkExtent,
    classifyIcon: null,
  }
  return cachedShared
}

/** Synchronous accessor for callers that don't need async dynamic import (uses shared module once loaded). */
export function getClassLimitsSync(cls) {
  const table = cachedShared?.limits ?? FALLBACK_CLASS_LIMITS
  return table[cls] ?? null
}
