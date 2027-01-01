// Optical shape-class model and measurement helpers for the icon library.
//
// Reuses rasterize() and inkStats() from scripts/raster.mjs (Invariant I7).
// Numbers point to suspects; the eye decides on rendered toolbar sheets.
import { GRID, inkStats, rasterize } from "../raster.mjs"

const U = GRID / 24

/** The seven optical shape classes used to compare icons with like-shaped peers. */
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
 * Per-class limits on ink bounding-box max dimension (in 24-grid units, inclusive of stroke)
 * and ink coverage (fraction of the 24x24 canvas covered by ink).
 *
 * All limits reflect optical mass compensation on the 24u / 2u-stroke grid:
 *   - round (r 9.5 -> 21u ink) ~= square (18u -> 20u ink) ~= tall (16x20 -> 18x22u) ~= wide (20x16 -> 22x18u)
 */
export const CLASS_LIMITS = Object.freeze({
  round: Object.freeze({
    label: "Round / Organic",
    description: "Circular, curved, radial, or tapered silhouettes (circles, clocks, faces, stars, rotary arrows).",
    maxExtent: Object.freeze([20.0, 22.0]),
    targetExtent: 21.0,
    coverage: Object.freeze([0.16, 0.35]),
    targetCoverage: 0.25,
    rationale: "Curved and pointed forms lose corner mass relative to their bounding box, so they need +1u optical overshoot (r 9.5 -> 21u ink, up to r 10 -> 22u) to match a 20u square. Coverage above 0.35 closes up in dense circular interiors.",
  }),
  square: Object.freeze({
    label: "Square / Boxy",
    description: "Rectangular near-square containers, frames, tiles, and multi-panel grids.",
    maxExtent: Object.freeze([19.0, 21.0]),
    targetExtent: 20.0,
    coverage: Object.freeze([0.19, 0.35]),
    targetCoverage: 0.28,
    rationale: "Boxy forms fill all four corners, so an 18u centreline (20u ink) matches a 21u circle. Expanding a square to 22x22u adds ~21% apparent area and makes containers loom over neighbours in toolbars.",
  }),
  tall: Object.freeze({
    label: "Tall / Portrait",
    description: "Portrait-proportioned objects (documents, phones, bookmarks, microphones, shields).",
    maxExtent: Object.freeze([19.5, 22.0]),
    targetExtent: 21.0,
    coverage: Object.freeze([0.16, 0.33]),
    targetCoverage: 0.24,
    rationale: "Portrait keylines (16x20 centreline -> 18x22u ink) trade width for height; keeping height in 19.5-22.0u preserves apparent size alongside 20u squares and 21u circles.",
  }),
  wide: Object.freeze({
    label: "Wide / Landscape",
    description: "Landscape-proportioned objects (mail, folders, sliders, eye, wide containers).",
    maxExtent: Object.freeze([19.5, 22.0]),
    targetExtent: 22.0,
    coverage: Object.freeze([0.16, 0.34]),
    targetCoverage: 0.26,
    rationale: "Landscape keylines (20x16 centreline -> 22x18u ink) trade height for width; a 19.5-22.0u span keeps horizontal shapes from looking pinched next to taller peers.",
  }),
  diagonal: Object.freeze({
    label: "Diagonal",
    description: "Forms elongated along a 45-degree axis (pencil, link, phone, paperclip, wand, expand).",
    maxExtent: Object.freeze([19.5, 22.0]),
    targetExtent: 20.5,
    coverage: Object.freeze([0.14, 0.31]),
    targetCoverage: 0.21,
    rationale: "Diagonal silhouettes leave two opposite quadrants open, so they occupy much less area than a square of the same bounding box and need 19.5-22.0u span to hold visual size.",
  }),
  letter: Object.freeze({
    label: "Letter / Typographic",
    description: "Letterform glyphs governed by cap-height and x-height rhythm (type-scale, bold, italic).",
    maxExtent: Object.freeze([16.5, 21.0]),
    targetExtent: 18.5,
    coverage: Object.freeze([0.11, 0.28]),
    targetCoverage: 0.20,
    rationale: "Typographic glyphs align on a shared cap-height (~16-18u ink) and span wide variations in stroke count from a single-stem italic I (~0.117) to a bold B or paired Aa (~0.26).",
  }),
  sparse: Object.freeze({
    label: "Sparse / Open",
    description: "Single-stroke, directional, or dot-based marks (plus, minus, x, ellipsis, chevrons, arrows).",
    maxExtent: Object.freeze([17.0, 21.0]),
    targetExtent: 19.0,
    coverage: Object.freeze([0.05, 0.17]),
    targetCoverage: 0.12,
    rationale: "Open strokes and dots naturally carry 5-17% ink coverage; evaluating them in their own class avoids false-positive density warnings while still flagging shrunken or bloated spans.",
  }),
})

/**
 * Deliberate exceptions outside standard 24u stroked optical-class comparison.
 * Each entry has a kind and a human-readable reason.
 */
export const DELIBERATE_EXCEPTIONS = Object.freeze({
  "paper-plane": Object.freeze({ kind: "supplied-artwork", reason: "Supplied artwork (left wing reaches x 0.39); excused in optics-exceptions.json." }),
  "paper-plane-filled": Object.freeze({ kind: "filled-state", reason: "Filled active state of supplied paper-plane artwork." }),
  "pin-filled": Object.freeze({ kind: "filled-state", reason: "Filled active state paired with outline pin." }),
  "star-filled": Object.freeze({ kind: "filled-state", reason: "Filled active state paired with outline star." }),
  "assistant-monogram-cc": Object.freeze({ kind: "letter-mark", reason: "Filled typographic monogram mark." }),
  "assistant-monogram-g": Object.freeze({ kind: "letter-mark", reason: "Filled typographic monogram mark." }),
  "assistant-monogram-m": Object.freeze({ kind: "letter-mark", reason: "Filled typographic monogram mark." }),
  "disclosure-caret": Object.freeze({ kind: "pinned-compact", reason: "8x8 viewBox compact disclosure caret pinned by tests." }),
  "download-chevron": Object.freeze({ kind: "pinned-compact", reason: "16x16 viewBox compact chevron pinned by tests." }),
  "shared-space": Object.freeze({ kind: "supplied-artwork", reason: "Supplied filled artwork on a 910x910 viewBox." }),
  "system-appearance": Object.freeze({ kind: "pinned-compact", reason: "20x20 viewBox compact glyph pinned by tests." }),
  "task-inline-check": Object.freeze({ kind: "pinned-compact", reason: "12x12 viewBox inline check pinned by tests." }),
  "task-selection-check": Object.freeze({ kind: "pinned-compact", reason: "Compact inline selection check pinned by tests." }),
})

/**
 * Explicit semantic/visual overrides where pure bounding-box geometry does not
 * capture the perceived shape class (e.g. letterforms, portrait document silhouettes
 * near 0.95 aspect, triangles that taper like round shapes, or diagonally accented tools).
 */
export const CLASS_OVERRIDES = Object.freeze({
  // Letterforms
  "type-scale": "letter",
  "bold": "letter",
  "italic": "letter",

  // Diagonals whose extra accents lower raw 45-degree aspect ratio
  "hammer": "diagonal",
  "wand-2": "diagonal",
  "arrow-up-right": "diagonal",

  // Open sparse marks
  "x": "sparse",
  "code-2": "sparse",
  "list-checks": "sparse",

  // Portrait documents & vertical objects with aspect 0.89..0.99
  "file": "tall",
  "file-text": "tall",
  "file-code-2": "tall",
  "file-pen": "tall",
  "file-x-2": "tall",
  "source-app-doc": "tall",
  "source-app-artifact": "tall",
  "source-diff": "tall",
  "clipboard-check": "tall",
  "trash-2": "tall",
  "shield-alert": "tall",
  "waveform": "tall",
  "share": "tall",
  "git-fork": "tall",
  "git-branch": "tall",
  "mac-app-download": "tall",

  // Landscape containers near 1.10 aspect
  "archive": "wide",
  "book-open": "wide",
  "keyboard-hide": "wide",
  "pin-off": "wide",

  // Organic / radial / tapered shapes that need round optical overshoot
  "heart": "round",
  "loader-circle": "round",
  "triangle-alert": "round",
  "thumbs-up": "round",
  "thumbs-down": "round",
  "invite-person": "round",
  "users": "round",
  "move": "round",
  "wifi-off": "round",

  // Boxy / frame-like icons whose interior cutouts lower cornerRatio
  "layers-3": "square",
  "list-collapse": "square",
  "music-2": "square",
  "git-pull-request": "square",
})

const round = (v, digits = 2) => Number(v.toFixed(digits))

/**
 * Measure exact rasterized ink extent, aspect ratios, corner fullness, and ink coverage.
 * Accepts either a Uint8Array bitmap from rasterize() or an SVG markup string.
 */
export function measureExtent(bitsOrSvg) {
  const bits = typeof bitsOrSvg === "string" ? rasterize(bitsOrSvg) : bitsOrSvg
  if (!(bits instanceof Uint8Array) || bits.length !== GRID * GRID) {
    throw new RangeError(`optical-classes: expected SVG string or Uint8Array(${GRID * GRID})`)
  }
  const { coverage, center } = inkStats(bits)

  let x0 = GRID
  let y0 = GRID
  let x1 = -1
  let y1 = -1
  let u0 = Infinity
  let u1 = -Infinity
  let v0 = Infinity
  let v1 = -Infinity
  let area = 0

  for (let y = 0; y < GRID; y++) {
    const row = y * GRID
    const yu = (y + 0.5) / U - 12
    for (let x = 0; x < GRID; x++) {
      if (!bits[row + x]) continue
      area++
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
      const xu = (x + 0.5) / U - 12
      const u = (xu + yu) * Math.SQRT1_2
      const v = (xu - yu) * Math.SQRT1_2
      if (u < u0) u0 = u
      if (u > u1) u1 = u
      if (v < v0) v0 = v
      if (v > v1) v1 = v
    }
  }

  if (area === 0) {
    return {
      x0: 0, y0: 0, x1: 0, y1: 0,
      width: 0, height: 0, maxDim: 0, minDim: 0,
      aspect: 1, diagAspect: 1, cornerRatio: 0,
      coverage: 0, center: [0, 0],
    }
  }

  const width = (x1 - x0 + 1) / U
  const height = (y1 - y0 + 1) / U
  const cx = (x0 + x1 + 1) / 2
  const cy = (y0 + y1 + 1) / 2
  const rx = (x1 - x0 + 1) / 2
  const ry = (y1 - y0 + 1) / 2

  let outsideEllipse = 0
  for (let y = y0; y <= y1; y++) {
    const row = y * GRID
    const dy = (y + 0.5 - cy) / (ry || 1)
    for (let x = x0; x <= x1; x++) {
      if (!bits[row + x]) continue
      const dx = (x + 0.5 - cx) / (rx || 1)
      if (dx * dx + dy * dy > 1.04) outsideEllipse++
    }
  }

  const d1 = u1 - u0
  const d2 = v1 - v0
  const diagAspect = Math.max(d1, d2) / (Math.min(d1, d2) || 1)

  return {
    x0: round(x0 / U, 2),
    y0: round(y0 / U, 2),
    x1: round((x1 + 1) / U, 2),
    y1: round((y1 + 1) / U, 2),
    width: round(width, 2),
    height: round(height, 2),
    maxDim: round(Math.max(width, height), 2),
    minDim: round(Math.min(width, height), 2),
    aspect: round(width / height, 2),
    diagAspect: round(diagAspect, 2),
    cornerRatio: round(outsideEllipse / area, 3),
    coverage: round(coverage, 3),
    center: [round(center[0], 2), round(center[1], 2)],
  }
}

/** Check whether an icon id (or non-24 viewBox SVG) is a deliberate optical-class exception. */
export function getDeliberateException(id = "", svgText = "") {
  if (id && Object.hasOwn(DELIBERATE_EXCEPTIONS, id)) {
    return { exempt: true, ...DELIBERATE_EXCEPTIONS[id] }
  }
  if (id && id.endsWith("-filled")) {
    return { exempt: true, kind: "filled-state", reason: "Filled active state paired with an outline glyph." }
  }
  if (id && id.startsWith("assistant-monogram-")) {
    return { exempt: true, kind: "letter-mark", reason: "Filled typographic monogram mark." }
  }
  if (typeof svgText === "string" && svgText) {
    const vbMatch = svgText.match(/viewBox="([^"]+)"/)
    if (vbMatch && vbMatch[1].trim() !== "0 0 24 24") {
      return { exempt: true, kind: "pinned-compact", reason: `Non-24 viewBox (${vbMatch[1].trim()}) compact drawing.` }
    }
  }
  return { exempt: false, kind: null, reason: null }
}

/**
 * Deterministically classify an icon into one of the 7 optical classes (or flag a deliberate exception).
 * Accepts either an SVG string, a Uint8Array bitmap, or a precomputed measureExtent() object.
 */
export function classifyIcon(svgOrMeasurement, id = "") {
  const svgText = typeof svgOrMeasurement === "string" ? svgOrMeasurement : ""
  const metrics = typeof svgOrMeasurement === "string" || svgOrMeasurement instanceof Uint8Array
    ? measureExtent(svgOrMeasurement)
    : svgOrMeasurement

  const ex = getDeliberateException(id, svgText)
  const geometricClass = classifyFromGeometry(metrics)

  if (ex.exempt) {
    return {
      id,
      opticalClass: null,
      fallbackClass: Object.hasOwn(CLASS_OVERRIDES, id) ? CLASS_OVERRIDES[id] : geometricClass,
      exempt: true,
      exemptKind: ex.kind,
      exemptReason: ex.reason,
      source: "exception",
    }
  }

  if (id && Object.hasOwn(CLASS_OVERRIDES, id)) {
    return {
      id,
      opticalClass: CLASS_OVERRIDES[id],
      exempt: false,
      exemptKind: null,
      exemptReason: null,
      source: "override",
    }
  }

  return {
    id,
    opticalClass: geometricClass,
    exempt: false,
    exemptKind: null,
    exemptReason: null,
    source: "geometry",
  }
}

function classifyFromGeometry(m) {
  if (m.coverage < 0.15 && m.diagAspect < 2.0) return "sparse"
  if (m.diagAspect >= 1.65 && m.aspect >= 0.85 && m.aspect <= 1.18) return "diagonal"
  if (m.aspect <= 0.88) return "tall"
  if (m.aspect >= 1.14) return "wide"
  if (m.cornerRatio < 0.145) return "round"
  return "square"
}

/**
 * Compare a measured icon against a class's extent and coverage limits.
 * Returns { opticalClass, limits, status: "ok" | "suspect", deviations, severity }.
 */
export function checkOpticalClass(metrics, opticalClass) {
  const limits = CLASS_LIMITS[opticalClass]
  if (!limits) {
    throw new RangeError(`optical-classes: unknown class "${opticalClass}" (expected one of ${OPTICAL_CLASSES.join(", ")})`)
  }
  const deviations = []
  const [minExt, maxExt] = limits.maxExtent
  const [minCov, maxCov] = limits.coverage
  const extSpan = Math.max(1, maxExt - minExt)
  const covSpan = Math.max(0.05, maxCov - minCov)

  if (metrics.maxDim < minExt) {
    const delta = round(metrics.maxDim - minExt, 2)
    deviations.push({
      metric: "extent",
      direction: "small",
      actual: metrics.maxDim,
      limit: limits.maxExtent,
      delta,
      severity: round(Math.abs(delta) / extSpan, 3),
      note: `max extent ${metrics.maxDim.toFixed(2)}u < ${minExt.toFixed(1)}u (${delta.toFixed(2)}u)`,
    })
  } else if (metrics.maxDim > maxExt) {
    const delta = round(metrics.maxDim - maxExt, 2)
    deviations.push({
      metric: "extent",
      direction: "large",
      actual: metrics.maxDim,
      limit: limits.maxExtent,
      delta,
      severity: round(Math.abs(delta) / extSpan, 3),
      note: `max extent ${metrics.maxDim.toFixed(2)}u > ${maxExt.toFixed(1)}u (+${delta.toFixed(2)}u)`,
    })
  }

  if (metrics.coverage < minCov) {
    const delta = round(metrics.coverage - minCov, 3)
    deviations.push({
      metric: "coverage",
      direction: "light",
      actual: metrics.coverage,
      limit: limits.coverage,
      delta,
      severity: round(Math.abs(delta) / covSpan, 3),
      note: `ink share ${metrics.coverage.toFixed(3)} < ${minCov.toFixed(2)} (${delta.toFixed(3)})`,
    })
  } else if (metrics.coverage > maxCov) {
    const delta = round(metrics.coverage - maxCov, 3)
    deviations.push({
      metric: "coverage",
      direction: "heavy",
      actual: metrics.coverage,
      limit: limits.coverage,
      delta,
      severity: round(Math.abs(delta) / covSpan, 3),
      note: `ink share ${metrics.coverage.toFixed(3)} > ${maxCov.toFixed(2)} (+${delta.toFixed(3)})`,
    })
  }

  const severity = round(deviations.reduce((sum, d) => sum + d.severity, 0), 3)
  return {
    opticalClass,
    limits,
    status: deviations.length ? "suspect" : "ok",
    deviations,
    severity,
  }
}

const EXCEPTION_TOLERANCE = 0.05

function matchClassException(id, deviation, exceptions) {
  if (!id || !Array.isArray(exceptions) || !exceptions.length) return null
  const rule = deviation.metric === "extent" ? "class-size" : "class-weight"
  return exceptions.find((row) =>
    row.glyph === id &&
    row.rule === rule &&
    typeof row.value === "number" &&
    typeof row.reason === "string" &&
    row.reason.trim() !== "" &&
    Math.abs(row.value - deviation.actual) <= EXCEPTION_TOLERANCE + 1e-9,
  ) ?? null
}

/**
 * Full evaluation of one SVG drawing (metrics + class + limit check).
 * Pass `forcedClass` to evaluate a draft against a declared class explicitly.
 * Pass `exceptions` (from scripts/optics-exceptions.json) so eye-reviewed
 * keeps are reported separately without widening class limits (Invariant I7).
 */
export function evaluateIcon(svgText, id = "", { forcedClass = null, exceptions = [] } = {}) {
  const metrics = measureExtent(svgText)
  const classification = forcedClass
    ? { id, opticalClass: forcedClass, exempt: false, exemptKind: null, exemptReason: null, source: "declared" }
    : classifyIcon(svgText, id)

  if (classification.exempt) {
    return {
      id,
      ...metrics,
      ...classification,
      status: "exempt",
      deviations: [],
      severity: 0,
      reviewReason: null,
    }
  }

  const check = checkOpticalClass(metrics, classification.opticalClass)
  if (check.status === "suspect" && exceptions.length) {
    const matched = check.deviations.map((d) => matchClassException(id, d, exceptions))
    if (matched.every(Boolean)) {
      const reasons = [...new Set(matched.map((m) => m.reason))]
      return {
        id,
        ...metrics,
        ...classification,
        status: "reviewed",
        deviations: check.deviations,
        severity: 0,
        reviewReason: reasons.join(" "),
      }
    }
  }

  return {
    id,
    ...metrics,
    ...classification,
    status: check.status,
    deviations: check.deviations,
    severity: check.severity,
    reviewReason: null,
  }
}
