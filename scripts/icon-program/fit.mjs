// Family Fit Analyzer (`icon:fit`).
// Compares a compiled icon draft against its optical shape class (round, square, tall, wide, diagonal, letter, sparse)
// in ink extent and ink share, runs built-in gap & optics rules, refuses bad drafts (too big, too heavy, 0.5u gap),
// and proposes concrete changes to NAMED PROGRAM PARTS — never scales the finished drawing!

import { inferClass, loadOpticalClasses, measureInkExtent } from "./classes.mjs"
import { compileProgram } from "./compiler.mjs"
import { ERROR_CODES, IconProgramError, issue } from "./errors.mjs"
import { fmt, snapHalf } from "./geometry.mjs"
import { checkCompiledProgram } from "./rules.mjs"

/** Identify outer parts that define the icon's ink bounding box. */
function findOuterParts(compiled, extent) {
  const [bx0, by0, bx1, by1] = extent.inkBox
  const tol = 0.6
  const outer = compiled.parts.filter((part) => {
    const { ink } = part.bounds
    return (
      Math.abs(ink.x0 - bx0) <= tol ||
      Math.abs(ink.x1 - bx1) <= tol ||
      Math.abs(ink.y0 - by0) <= tol ||
      Math.abs(ink.y1 - by1) <= tol
    )
  })
  return outer.length ? outer : [compiled.parts[0]]
}

/** Identify inner / secondary parts that contribute extra ink mass (candidates to simplify when too heavy). */
function findInnerParts(compiled, outerParts) {
  const outerSet = new Set(outerParts.map((p) => p.name))
  return compiled.parts.filter((p) => !outerSet.has(p.name))
}

/** Propose concrete edits to named program parts to change ink extent by `deltaExtent` (signed). */
function proposeExtentEdits(parts, deltaExtent, direction) {
  const proposals = []
  const verb = deltaExtent > 0 ? "increase" : "reduce"
  const sign = deltaExtent > 0 ? "+" : ""

  for (const part of parts) {
    const sp = part.spec
    if (sp.type === "circle" || sp.type === "arc") {
      const r = sp.r ?? sp.rx
      if (r > 0) {
        const dr = snapHalf(deltaExtent / 2) || (deltaExtent > 0 ? 0.5 : -0.5)
        const nextR = Math.max(1, r + dr)
        proposals.push({
          part: part.name,
          property: "r",
          from: r,
          to: nextR,
          delta: nextR - r,
          text: `${part.name}: ${verb} r from ${fmt(r)} to ${fmt(nextR)} (${sign}${fmt(nextR - r)}u)`,
        })
        continue
      }
    }
    if (sp.type === "rect") {
      const d = snapHalf(deltaExtent) || (deltaExtent > 0 ? 1 : -1)
      const changeW = direction !== "y"
      const changeH = direction !== "x"
      if (changeW && changeH && Math.abs(sp.width - sp.height) < 0.5) {
        const nextW = Math.max(4, sp.width + d)
        const nextH = Math.max(4, sp.height + d)
        proposals.push({
          part: part.name,
          property: "width/height",
          from: [sp.width, sp.height],
          to: [nextW, nextH],
          delta: nextW - sp.width,
          text: `${part.name}: ${verb} width and height from ${fmt(sp.width)}x${fmt(sp.height)} to ${fmt(nextW)}x${fmt(nextH)} (${sign}${fmt(nextW - sp.width)}u)`,
        })
      } else if (changeW && sp.width >= sp.height) {
        const nextW = Math.max(4, sp.width + d)
        proposals.push({
          part: part.name,
          property: "width",
          from: sp.width,
          to: nextW,
          delta: nextW - sp.width,
          text: `${part.name}: ${verb} width from ${fmt(sp.width)} to ${fmt(nextW)} (${sign}${fmt(nextW - sp.width)}u)`,
        })
      } else {
        const nextH = Math.max(4, sp.height + d)
        proposals.push({
          part: part.name,
          property: "height",
          from: sp.height,
          to: nextH,
          delta: nextH - sp.height,
          text: `${part.name}: ${verb} height from ${fmt(sp.height)} to ${fmt(nextH)} (${sign}${fmt(nextH - sp.height)}u)`,
        })
      }
      continue
    }
    if (sp.type === "barrel") {
      const d = snapHalf(deltaExtent * Math.SQRT2) || (deltaExtent > 0 ? 1 : -1)
      const nextLen = Math.max(6, sp.length + d)
      proposals.push({
        part: part.name,
        property: "length",
        from: sp.length,
        to: nextLen,
        delta: nextLen - sp.length,
        text: `${part.name}: ${verb} length from ${fmt(sp.length)} to ${fmt(nextLen)} (${sign}${fmt(nextLen - sp.length)}u)`,
      })
      continue
    }
    const d = snapHalf(deltaExtent) || (deltaExtent > 0 ? 1 : -1)
    proposals.push({
      part: part.name,
      property: "span",
      from: Number(Math.max(part.bounds.ink.width, part.bounds.ink.height).toFixed(2)),
      to: Number((Math.max(part.bounds.ink.width, part.bounds.ink.height) + d).toFixed(2)),
      delta: d,
      text: `${part.name}: ${verb} outer span by ${sign}${fmt(d)}u (edit part coordinates directly; never scale the finished SVG)`,
    })
  }
  return proposals
}

/** Propose named-part edits to reduce ink coverage when a draft is too heavy. */
function proposeWeightEdits(compiled, outerParts, coverage, maxCoverage) {
  const innerParts = findInnerParts(compiled, outerParts)
  const proposals = []
  const excessPct = Math.round((coverage - maxCoverage) * 100)

  if (innerParts.length > 0) {
    const names = innerParts.map((p) => `"${p.name}"`).join(", ")
    proposals.push({
      part: innerParts[0].name,
      property: "omit-or-simplify",
      text: `${innerParts[0].name}: remove or shorten inner part(s) (${names}) to cut ink share by ~${Math.max(2, excessPct)}% (and open counters)`,
    })
  }
  for (const part of compiled.parts) {
    if (part.spec.fill === "currentColor" && part.spec.type !== "circle") {
      proposals.push({
        part: part.name,
        property: "fill",
        from: "currentColor",
        to: "none",
        text: `${part.name}: switch fill from "currentColor" to "none" (outlined 2u stroke) to cut solid ink mass`,
      })
    }
  }
  if (!proposals.length) {
    proposals.push({
      part: outerParts[0].name,
      property: "detail",
      text: `${outerParts[0].name}: simplify strokes or open interior counter space to bring ink share below ${Math.round(maxCoverage * 100)}%`,
    })
  }
  return proposals
}

/**
 * Evaluate how well a program (or already-compiled result) fits its optical shape class and built-in rules.
 * Refuses drafts that are too big, too heavy, or violate gap/optics rules with concrete part-edit proposals.
 */
export async function fitProgram(input, options = {}) {
  const compiled = input?.primary && input?.svg ? input : compileProgram(input)
  const { primary, program } = compiled
  const optical = await loadOpticalClasses()

  const extent = optical.measureExtent(primary.svg)
  const chosenClass = options.class ?? program.class ?? inferClass(extent)
  const limits = optical.limits[chosenClass]
  if (!limits) {
    throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Unknown optical class "${chosenClass}". Use one of: ${optical.classes.join(", ")}.`)
  }

  const ruleResult = checkCompiledProgram(compiled, options)
  const issues = [...ruleResult.issues]
  const proposals = []

  // Collect proposals from any rule issues first.
  for (const entry of ruleResult.issues) {
    if (entry.suggestion) {
      proposals.push({ part: entry.parts[0] ?? null, code: entry.code, text: entry.suggestion })
    }
  }

  const [minExt, maxExt] = limits.maxExtent
  const [minCov, maxCov] = limits.coverage
  const outerParts = findOuterParts(primary, extent)
  const axisHint = chosenClass === "tall" ? "y" : chosenClass === "wide" ? "x" : "both"

  // Extent too big?
  if (extent.maxDim > maxExt + 0.05) {
    const delta = limits.targetExtent - extent.maxDim
    const edits = proposeExtentEdits(outerParts, delta, axisHint)
    proposals.push(...edits.map((e) => ({ ...e, code: ERROR_CODES.TOO_BIG })))
    issues.push(issue(
      ERROR_CODES.TOO_BIG,
      `ink extent ${fmt(extent.maxDim)}u (${fmt(extent.width)}x${fmt(extent.height)}u) exceeds "${chosenClass}" class limit ${fmt(minExt)}–${fmt(maxExt)}u.`,
      {
        parts: outerParts.map((p) => p.name),
        measured: Number(extent.maxDim.toFixed(2)),
        limit: maxExt,
        suggestion: edits.map((e) => e.text).join("; "),
      },
    ))
  } else if (extent.maxDim < minExt - 0.05) {
    const delta = limits.targetExtent - extent.maxDim
    const edits = proposeExtentEdits(outerParts, delta, axisHint)
    proposals.push(...edits.map((e) => ({ ...e, code: ERROR_CODES.TOO_SMALL })))
    issues.push(issue(
      ERROR_CODES.TOO_SMALL,
      `ink extent ${fmt(extent.maxDim)}u (${fmt(extent.width)}x${fmt(extent.height)}u) is below "${chosenClass}" class limit ${fmt(minExt)}–${fmt(maxExt)}u.`,
      {
        parts: outerParts.map((p) => p.name),
        measured: Number(extent.maxDim.toFixed(2)),
        limit: minExt,
        suggestion: edits.map((e) => e.text).join("; "),
      },
    ))
  }

  // Ink share too heavy?
  if (extent.coverage > maxCov + 0.005) {
    const edits = proposeWeightEdits(primary, outerParts, extent.coverage, maxCov)
    proposals.push(...edits.map((e) => ({ ...e, code: ERROR_CODES.TOO_HEAVY })))
    if (!issues.some((i) => i.code === ERROR_CODES.TOO_HEAVY)) {
      issues.push(issue(
        ERROR_CODES.TOO_HEAVY,
        `ink share ${(extent.coverage * 100).toFixed(1)}% exceeds "${chosenClass}" class limit ${(minCov * 100).toFixed(0)}–${(maxCov * 100).toFixed(0)}%.`,
        {
          parts: edits.map((e) => e.part).filter(Boolean),
          measured: Number(extent.coverage.toFixed(3)),
          limit: maxCov,
          suggestion: edits.map((e) => e.text).join("; "),
        },
      ))
    }
  } else if (extent.coverage < minCov - 0.005) {
    const edits = proposeExtentEdits(outerParts, Math.max(1, limits.targetExtent - extent.maxDim), axisHint)
    proposals.push(...edits.map((e) => ({ ...e, code: ERROR_CODES.TOO_LIGHT })))
    if (!issues.some((i) => i.code === ERROR_CODES.TOO_LIGHT)) {
      issues.push(issue(
        ERROR_CODES.TOO_LIGHT,
        `ink share ${(extent.coverage * 100).toFixed(1)}% is below "${chosenClass}" class limit ${(minCov * 100).toFixed(0)}–${(maxCov * 100).toFixed(0)}%.`,
        {
          parts: outerParts.map((p) => p.name),
          measured: Number(extent.coverage.toFixed(3)),
          limit: minCov,
          suggestion: edits.map((e) => e.text).join("; "),
        },
      ))
    }
  }

  // Deduplicate proposals by text.
  const seen = new Set()
  const uniqueProposals = proposals.filter((p) => {
    if (seen.has(p.text)) return false
    seen.add(p.text)
    return true
  })

  return {
    ok: issues.length === 0,
    id: program.id,
    class: chosenClass,
    classSource: optical.source,
    limits: {
      maxExtent: limits.maxExtent,
      coverage: limits.coverage,
      targetExtent: limits.targetExtent,
      targetCoverage: limits.targetCoverage,
      keyline: limits.keyline,
    },
    measured: {
      width: Number(extent.width.toFixed(2)),
      height: Number(extent.height.toFixed(2)),
      maxDim: Number(extent.maxDim.toFixed(2)),
      coverage: Number(extent.coverage.toFixed(3)),
      opticalCenter: extent.center.map((v) => Number(v.toFixed(2))),
      minGap: ruleResult.metrics.minGap,
    },
    issues,
    proposals: uniqueProposals,
    compiled,
  }
}

export function formatFitReport(report) {
  const lines = [
    `fit ${report.id} (class: ${report.class}, source: ${report.classSource})`,
    `  ink extent: ${report.measured.width}x${report.measured.height}u (max ${report.measured.maxDim}u; class ${report.limits.maxExtent[0]}–${report.limits.maxExtent[1]}u)`,
    `  ink share:  ${(report.measured.coverage * 100).toFixed(1)}% (class ${(report.limits.coverage[0] * 100).toFixed(0)}–${(report.limits.coverage[1] * 100).toFixed(0)}%)`,
    `  center:     (${report.measured.opticalCenter.join(", ")})u`,
  ]
  if (report.ok) {
    lines.push("  status:     PASS")
  } else {
    lines.push(`  status:     REFUSED (${report.issues.length} issue${report.issues.length === 1 ? "" : "s"})`)
    for (const entry of report.issues) lines.push(`  - ${entry.message}`)
    if (report.proposals.length) {
      lines.push("  proposed part edits:")
      for (const p of report.proposals) lines.push(`    * ${p.text}`)
    }
  }
  return lines.join("\n")
}
