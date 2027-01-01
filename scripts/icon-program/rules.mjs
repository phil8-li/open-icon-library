// Built-in icon program rules (single source of truth, Invariant I7).
// Imports optics limits & raster checks directly from ../check-optics.mjs, ../raster.mjs, and ../audit-icons.mjs.
// Every violation produces a coded error naming the offending program part(s) and what to change.

import { measure } from "../audit-icons.mjs"
import { LIMITS, checkOptics } from "../check-optics.mjs"
import { inkStats, rasterize } from "../raster.mjs"
import { ERROR_CODES, issue } from "./errors.mjs"
import {
  CANVAS,
  LIVE_MAX,
  LIVE_MIN,
  fmt,
  isNormativeRadius,
  isOnHalfGrid,
  measurePairGap,
  nearestNormativeRadius,
  snapHalf,
} from "./geometry.mjs"

export const DEFAULT_MIN_GAP = 1.5
export const HARD_MIN_GAP = 1.0

/** Check whether two parts are explicitly declared as touching or cutting each other. */
function isDeclaredContact(compiled, nameA, nameB) {
  const relsA = compiled.relations.get(nameA) ?? []
  const relsB = compiled.relations.get(nameB) ?? []
  if (relsA.some((r) => r.kind === "touches" && r.target === nameB)) return true
  if (relsB.some((r) => r.kind === "touches" && r.target === nameA)) return true
  return false
}

function checkPartRules(compiled, program, { minGap = DEFAULT_MIN_GAP, strictGrid = true, strictRadii = true } = {}) {
  const issues = []
  const gridMode = program.grid ?? (strictGrid ? "half" : "relaxed")
  const allowOffGrid = gridMode === "relaxed" || program.allowOffGrid === true
  const edgeLimit = program.rules?.edge ?? LIMITS.edge // 0.9u from check-optics.mjs (normal live area 2..22 => 1.0u ink edge)

  // 1. Explicit clearOf gap violations (e.g. clearOf: { gap: 0.5 }).
  for (const [partName, rels] of compiled.relations) {
    for (const rel of rels) {
      if (rel.kind === "clearOf" && Number(rel.gap) < minGap - 1e-6) {
        const delta = minGap - Number(rel.gap)
        issues.push(issue(
          ERROR_CODES.TIGHT_GAP,
          `parts "${partName}" and "${rel.target}" declare clearOf gap ${fmt(rel.gap)}u (minimum ${fmt(minGap)}u).`,
          {
            parts: [partName, rel.target],
            measured: Number(rel.gap),
            limit: minGap,
            suggestion: `Increase clearOf.gap on "${partName}" from ${fmt(rel.gap)} to ${fmt(minGap)} (+${fmt(delta)}u).`,
          },
        ))
      }
    }
  }
  for (const cut of compiled.cuts) {
    if (Number(cut.gap) < HARD_MIN_GAP - 1e-6) {
      issues.push(issue(
        ERROR_CODES.TIGHT_GAP,
        `cutOutOf by "${cut.cutter}" on "${cut.target}" uses gap ${fmt(cut.gap)}u (minimum ${fmt(HARD_MIN_GAP)}u, preferred ${fmt(minGap)}u).`,
        {
          parts: [cut.cutter, cut.target],
          measured: Number(cut.gap),
          limit: minGap,
          suggestion: `Increase cutOutOf.gap on "${cut.cutter}" from ${fmt(cut.gap)} to ${fmt(minGap)}.`,
        },
      ))
    }
  }

  // 2. Per-part live area, normative corner radii, and 0.5u grid checks.
  for (const part of compiled.parts) {
    const { ink } = part.bounds
    const padLeft = ink.x0
    const padTop = ink.y0
    const padRight = CANVAS - ink.x1
    const padBottom = CANVAS - ink.y1
    const minPad = Math.min(padLeft, padTop, padRight, padBottom)
    if (minPad < edgeLimit - 1e-3) {
      const sides = []
      if (padLeft < edgeLimit - 1e-3) sides.push(`left by ${fmt(1 - padLeft)}u (ink x=${fmt(ink.x0)})`)
      if (padRight < edgeLimit - 1e-3) sides.push(`right by ${fmt(1 - padRight)}u (ink x=${fmt(ink.x1)})`)
      if (padTop < edgeLimit - 1e-3) sides.push(`top by ${fmt(1 - padTop)}u (ink y=${fmt(ink.y0)})`)
      if (padBottom < edgeLimit - 1e-3) sides.push(`bottom by ${fmt(1 - padBottom)}u (ink y=${fmt(ink.y1)})`)
      issues.push(issue(
        ERROR_CODES.OUT_OF_LIVE_AREA,
        `part "${part.name}" overflows the live area (${LIVE_MIN}..${LIVE_MAX}, ink edge >= 1u) on ${sides.join(", ")}.`,
        {
          part: part.name,
          measured: Number(minPad.toFixed(2)),
          limit: edgeLimit,
          suggestion: `Move or shrink "${part.name}" inside [${LIVE_MIN}, ${LIVE_MAX}] so ink stays >= 1u from the 24u edge.`,
        },
      ))
    }

    if (strictRadii) {
      for (const { radius, maxHalfDim } of part.declaredRadii) {
        if (!isNormativeRadius(radius, { maxHalfDim })) {
          const target = nearestNormativeRadius(radius)
          issues.push(issue(
            ERROR_CODES.NON_NORMATIVE_RADIUS,
            `part "${part.name}" uses corner radius ${fmt(radius)}u (not in normative table 1, 1.5, 2, 2.5, 3, 4).`,
            {
              part: part.name,
              measured: radius,
              limit: target,
              suggestion: `Change "${part.name}" corner radius from ${fmt(radius)} to ${fmt(target)}.`,
            },
          ))
        }
      }
    }

    if (!allowOffGrid && !part.spec.allowOffGrid) {
      const checkCoord = (label, value) => {
        if (value !== undefined && Number.isFinite(value) && !isOnHalfGrid(value)) {
          issues.push(issue(
            ERROR_CODES.OFF_GRID,
            `part "${part.name}" ${label}=${fmt(value)} is off the 0.5u grid.`,
            {
              part: part.name,
              measured: value,
              limit: 0.5,
              suggestion: `Snap "${part.name}".${label} from ${fmt(value)} to ${fmt(snapHalf(value))}.`,
            },
          ))
        }
      }
      const sp = part.spec
      if (sp.type === "circle") {
        checkCoord("cx", sp.cx ?? 12)
        checkCoord("cy", sp.cy ?? 12)
      } else if (sp.type === "rect") {
        checkCoord("x", sp.x ?? 0)
        checkCoord("y", sp.y ?? 0)
        checkCoord("width", sp.width)
        checkCoord("height", sp.height)
      } else if (sp.type === "line") {
        if (sp.from) { checkCoord("from[0]", sp.from[0]); checkCoord("from[1]", sp.from[1]) }
        if (sp.to) { checkCoord("to[0]", sp.to[0]); checkCoord("to[1]", sp.to[1]) }
        if (sp.x1 !== undefined) { checkCoord("x1", sp.x1); checkCoord("y1", sp.y1); checkCoord("x2", sp.x2); checkCoord("y2", sp.y2) }
      } else if (sp.type === "polyline" || sp.type === "polygon") {
        sp.points.forEach(([px, py], idx) => {
          checkCoord(`points[${idx}][0]`, px)
          checkCoord(`points[${idx}][1]`, py)
        })
      }
    }
  }

  // 3. Pairwise measured gap check across all named parts (strictly refuses 0.5u and any gap < minGap!).
  const reportedPairs = new Set(issues.filter((i) => i.code === ERROR_CODES.TIGHT_GAP).map((i) => i.parts.slice().sort().join("|")))
  for (let i = 0; i < compiled.parts.length; i++) {
    for (let j = i + 1; j < compiled.parts.length; j++) {
      const A = compiled.parts[i]
      const B = compiled.parts[j]
      const pairKey = [A.name, B.name].sort().join("|")
      if (reportedPairs.has(pairKey)) continue
      if (isDeclaredContact(compiled, A.name, B.name)) continue
      const pair = measurePairGap(A.el, B.el, { ignoreTouching: true })
      if (!pair.touches && pair.gap < minGap - 0.02) {
        const needed = minGap - pair.gap
        const dx = pair.pB && pair.pA ? pair.pB[0] - pair.pA[0] : 0
        const dy = pair.pB && pair.pA ? pair.pB[1] - pair.pA[1] : 0
        const dirHint = Math.abs(dy) >= Math.abs(dx)
          ? (dy >= 0 ? `Move "${B.name}" down by +${fmt(needed)}u (or "${A.name}" up by -${fmt(needed)}u)` : `Move "${B.name}" up by -${fmt(needed)}u (or "${A.name}" down by +${fmt(needed)}u)`)
          : (dx >= 0 ? `Move "${B.name}" right by +${fmt(needed)}u (or "${A.name}" left by -${fmt(needed)}u)` : `Move "${B.name}" left by -${fmt(needed)}u (or "${A.name}" right by +${fmt(needed)}u)`)
        issues.push(issue(
          ERROR_CODES.TIGHT_GAP,
          `parts "${A.name}" and "${B.name}" have a ${fmt(pair.gap)}u gap (minimum ${fmt(minGap)}u).`,
          {
            parts: [A.name, B.name],
            measured: Number(pair.gap.toFixed(2)),
            limit: minGap,
            suggestion: `${dirHint} so the gap reaches at least ${fmt(minGap)}u.`,
          },
        ))
      }
    }
  }

  return issues
}

/** Map a check-optics.mjs finding onto a coded Icon Program issue referencing named parts. */
function mapOpticsFinding(finding, compiled) {
  const partNames = compiled.parts.map((p) => p.name)
  const rule = finding.rule
  if (rule === "edge") {
    // Already caught per-part when possible; keep if optics caught an extra case.
    return issue(ERROR_CODES.OUT_OF_LIVE_AREA, `${finding.rule}: ink padding ${finding.shown}u (limit ${finding.limit}).`, {
      parts: partNames,
      measured: finding.value,
      limit: LIMITS.edge,
      suggestion: finding.advice,
    })
  }
  if (rule === "centre") {
    return issue(ERROR_CODES.OFF_CENTER, `ink box is off-centre by (${finding.shown})u (limit ${finding.limit}).`, {
      parts: partNames,
      measured: finding.value,
      limit: LIMITS.centre,
      suggestion: `Shift parts (${partNames.join(", ")}) toward canvas center (12, 12).`,
    })
  }
  if (rule === "small") {
    return issue(ERROR_CODES.TOO_SMALL, `centerlines span only ${finding.shown}u (limit ${finding.limit}).`, {
      parts: partNames,
      measured: finding.value,
      limit: LIMITS.small,
      suggestion: `Expand outer part(s) (${partNames.join(", ")}) to span 18u–20u.`,
    })
  }
  if (rule === "pinhole") {
    return issue(ERROR_CODES.PINHOLE, `enclosed pinhole of ${finding.shown}u² (limit ${finding.limit}).`, {
      parts: partNames,
      measured: finding.value,
      limit: LIMITS.pinholeTo,
      suggestion: `Close the pinhole or open the counter to >= 1u² in ${partNames.join(", ")}.`,
    })
  }
  if (rule === "weight") {
    const heavy = finding.value > LIMITS.weightTo
    return issue(
      heavy ? ERROR_CODES.TOO_HEAVY : ERROR_CODES.TOO_LIGHT,
      `ink coverage ${finding.shown} is ${heavy ? "above" : "below"} library limit (${finding.limit}).`,
      {
        parts: partNames,
        measured: finding.value,
        limit: heavy ? LIMITS.weightTo : LIMITS.weightFrom,
        suggestion: heavy
          ? `Remove or simplify inner detail among (${partNames.join(", ")}) to reduce ink weight.`
          : `Add mass or enlarge primary part (${partNames[0]}) so it does not fade next to neighbours.`,
      },
    )
  }
  if (rule.startsWith("closed@")) {
    return issue(ERROR_CODES.CLOSED_COUNTER, `${rule}: counter paper visibility ${finding.shown} (limit ${finding.limit}).`, {
      parts: partNames,
      measured: finding.value,
      limit: finding.limit,
      suggestion: `${finding.advice} (parts: ${partNames.join(", ")}).`,
    })
  }
  if (rule.startsWith("merged@")) {
    return issue(ERROR_CODES.TIGHT_GAP, `${rule}: parts merge at ${rule.split("@")[1]} px (join ${finding.shown}, limit ${finding.limit}).`, {
      parts: partNames,
      measured: finding.value,
      limit: finding.limit,
      suggestion: `${finding.advice} (parts: ${partNames.join(", ")}).`,
    })
  }
  return issue(ERROR_CODES.OPTICS_VIOLATION, `${rule}: ${finding.shown} (limit ${finding.limit}). ${finding.advice}`, {
    parts: partNames,
    measured: finding.value,
    limit: finding.limit,
  })
}

/**
 * Run all built-in icon program rules + single-source-of-truth `check-optics.mjs` / `audit-icons.mjs` / `raster.mjs`.
 * Returns `{ ok, issues, metrics, optics }`.
 */
export function checkCompiledProgram(compiledResult, options = {}) {
  const { program, primary, compact } = compiledResult
  const minGap = options.minGap ?? program.rules?.minGap ?? DEFAULT_MIN_GAP
  const strictGrid = options.strictGrid ?? (program.grid !== "relaxed")
  const strictRadii = options.strictRadii ?? true

  const issues = checkPartRules(primary, program, { minGap, strictGrid, strictRadii })
  if (compact) {
    issues.push(...checkPartRules(compact, program, { minGap: options.compactMinGap ?? HARD_MIN_GAP, strictGrid: false, strictRadii: false }))
  }

  // Single-source-of-truth optics gate from scripts/check-optics.mjs (Invariant I7).
  const masters = [{ name: program.id, compact: false, svg: primary.svg }]
  if (compact) masters.push({ name: program.id, compact: true, svg: compact.svg })
  const optics = checkOptics({ masters, exceptions: options.exceptions ?? [] })

  const hasEdgeIssue = issues.some((i) => i.code === ERROR_CODES.OUT_OF_LIVE_AREA)
  const hasTightGapIssue = issues.some((i) => i.code === ERROR_CODES.TIGHT_GAP)
  for (const finding of optics.findings) {
    if (finding.rule === "edge" && hasEdgeIssue) continue
    if (finding.rule.startsWith("merged@") && hasTightGapIssue) continue
    const targetCompiled = finding.glyph.endsWith("@16") && compact ? compact : primary
    issues.push(mapOpticsFinding(finding, targetCompiled))
  }

  // Also check intra-part tight gaps via audit-icons.mjs measure() when no pair gap was already flagged.
  const auditMetrics = measure(primary.svg, program.id, { gaps: true })
  if (auditMetrics.minGap !== null && auditMetrics.minGap < HARD_MIN_GAP && !hasTightGapIssue) {
    issues.push(issue(
      ERROR_CODES.TIGHT_GAP,
      `measured minimum internal stroke gap is ${fmt(auditMetrics.minGap)}u at [${auditMetrics.minGapAt?.map((n) => fmt(n)).join(", ") ?? "?"}] (minimum ${fmt(minGap)}u).`,
      {
        parts: primary.parts.map((p) => p.name),
        measured: auditMetrics.minGap,
        limit: minGap,
        suggestion: `Open the narrow channel by at least +${fmt(minGap - auditMetrics.minGap)}u.`,
      },
    ))
  }

  const bits = rasterize(primary.svg)
  const ink = inkStats(bits)
  return {
    ok: issues.length === 0,
    issues,
    metrics: {
      ...auditMetrics,
      coverage: Number(ink.coverage.toFixed(4)),
      opticalCenter: ink.center.map((v) => Number(v.toFixed(2))),
    },
    optics,
  }
}
