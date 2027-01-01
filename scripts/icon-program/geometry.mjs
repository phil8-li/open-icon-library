// Pure geometry helpers for compiling icon program parts into clean 24-unit SVG.
// Reuses parsePath and sampleSub from ../audit-icons.mjs (Invariant I7: single path parser/sampler).

import { parsePath, sampleSub } from "../audit-icons.mjs"

export const CANVAS = 24
export const STROKE = 2
export const LIVE_MIN = 2
export const LIVE_MAX = 22
export const SIGNATURE_HANDLE = 2 / 3
export const NORMATIVE_RADII = Object.freeze([1, 1.5, 2, 2.5, 3, 4])

const DEG = Math.PI / 180

/** Format a number cleanly without trailing zeroes or -0. */
export function fmt(value, precision = 2) {
  if (!Number.isFinite(value)) return "0"
  const scaled = Math.round(value * 10 ** precision) / 10 ** precision
  const clean = Math.abs(scaled) < 1e-9 ? 0 : scaled
  if (Number.isInteger(clean)) return String(clean)
  return clean.toFixed(precision).replace(/\.?0+$/, "")
}

export const snapHalf = (value) => Math.round(value * 2) / 2
export const isOnHalfGrid = (value) => Math.abs(value * 2 - Math.round(value * 2)) < 1e-3
export const round2 = (value) => Math.round(value * 100) / 100

/** Pick the closest normative corner radius from the craft foundations table. */
export function nearestNormativeRadius(radius) {
  let best = NORMATIVE_RADII[0]
  let bestDist = Infinity
  for (const candidate of NORMATIVE_RADII) {
    const dist = Math.abs(candidate - radius)
    if (dist < bestDist) {
      bestDist = dist
      best = candidate
    }
  }
  return best
}

export function isNormativeRadius(radius, { maxHalfDim = Infinity } = {}) {
  if (radius === 0) return true
  if (NORMATIVE_RADII.some((r) => Math.abs(r - radius) < 1e-3)) return true
  // Full pills/capsules (rx = min(w, h) / 2) are valid (e.g. microphone capsule w=6, rx=3 or badge w=5, rx=2.5).
  if (Number.isFinite(maxHalfDim) && Math.abs(radius - maxHalfDim) < 1e-3) return true
  return false
}

/**
 * Compute cubic fillet endpoints and handles for a corner pPrev -> corner -> pNext.
 * handleRatio ≈ 0.667 gives the house soft-corner signature curve (softer than 0.552 circular arc).
 */
export function softCornerCubic(pPrev, corner, pNext, radius, handleRatio = SIGNATURE_HANDLE) {
  const v1x = pPrev[0] - corner[0]
  const v1y = pPrev[1] - corner[1]
  const v2x = pNext[0] - corner[0]
  const v2y = pNext[1] - corner[1]
  const l1 = Math.hypot(v1x, v1y)
  const l2 = Math.hypot(v2x, v2y)
  if (l1 < 1e-6 || l2 < 1e-6 || radius <= 0) return null
  const u1x = v1x / l1
  const u1y = v1y / l1
  const u2x = v2x / l2
  const u2y = v2y / l2
  const dot = Math.max(-1, Math.min(1, u1x * u2x + u1y * u2y))
  const angle = Math.acos(dot)
  if (angle < 1e-3 || Math.abs(Math.PI - angle) < 1e-3) return null
  const tangent = Math.min(radius / Math.tan(angle / 2), l1 * 0.49, l2 * 0.49)
  const start = [corner[0] + u1x * tangent, corner[1] + u1y * tangent]
  const end = [corner[0] + u2x * tangent, corner[1] + u2y * tangent]
  const c1 = [start[0] + (corner[0] - start[0]) * handleRatio, start[1] + (corner[1] - start[1]) * handleRatio]
  const c2 = [end[0] + (corner[0] - end[0]) * handleRatio, end[1] + (corner[1] - end[1]) * handleRatio]
  return { start, end, c1, c2, tangent, angle }
}

/** Build an SVG path `d` for a polyline/polygon with optional circular or signature soft corners. */
export function buildPolylinePath(points, { closed = false, radius = 0, cornerRadii = null, softCorners = false } = {}) {
  if (!Array.isArray(points) || points.length < 2) return ""
  const handle = typeof softCorners === "number" ? softCorners : softCorners ? SIGNATURE_HANDLE : 0
  const n = points.length
  const radiusAt = (index) => {
    if (Array.isArray(cornerRadii)) return cornerRadii[index] ?? 0
    if (cornerRadii && typeof cornerRadii === "object") return cornerRadii[index] ?? radius
    return radius
  }
  const hasRadius = points.some((_, i) => (closed || (i > 0 && i < n - 1)) && radiusAt(i) > 0)
  if (!hasRadius) {
    const cmds = [`M${fmt(points[0][0])} ${fmt(points[0][1])}`]
    for (let i = 1; i < n; i++) cmds.push(lineSegment(points[i - 1], points[i]))
    if (closed) cmds.push("Z")
    return cmds.join("")
  }

  const fillets = points.map((pt, i) => {
    if (!closed && (i === 0 || i === n - 1)) return null
    const r = radiusAt(i)
    if (!(r > 0)) return null
    const prev = points[(i - 1 + n) % n]
    const next = points[(i + 1) % n]
    const info = softCornerCubic(prev, pt, next, r, handle || 0.55228475)
    if (!info) return null
    // Determine sweep direction via cross product of incoming (pt - prev) and outgoing (next - pt).
    const cross = (pt[0] - prev[0]) * (next[1] - pt[1]) - (pt[1] - prev[1]) * (next[0] - pt[0])
    return { ...info, r, sweep: cross > 0 ? 1 : 0, soft: Boolean(handle) }
  })

  const cmds = []
  const firstStart = closed && fillets[0] ? fillets[0].start : points[0]
  cmds.push(`M${fmt(firstStart[0])} ${fmt(firstStart[1])}`)
  let cur = firstStart
  const limit = closed ? n : n - 1
  for (let i = 0; i < limit; i++) {
    const f = fillets[i]
    if (f) {
      if (Math.hypot(f.start[0] - cur[0], f.start[1] - cur[1]) > 1e-4) {
        cmds.push(lineSegment(cur, f.start))
      }
      if (f.soft) {
        const dx1 = f.c1[0] - f.start[0]
        const dy1 = f.c1[1] - f.start[1]
        const dx2 = f.c2[0] - f.start[0]
        const dy2 = f.c2[1] - f.start[1]
        const dx = f.end[0] - f.start[0]
        const dy = f.end[1] - f.start[1]
        cmds.push(`c${fmt(dx1)} ${fmt(dy1)} ${fmt(dx2)} ${fmt(dy2)} ${fmt(dx)} ${fmt(dy)}`)
      } else {
        cmds.push(`A${fmt(f.r)} ${fmt(f.r)} 0 0 ${f.sweep} ${fmt(f.end[0])} ${fmt(f.end[1])}`)
      }
      cur = f.end
    } else if (i > 0) {
      cmds.push(lineSegment(cur, points[i]))
      cur = points[i]
    }
    const nextIndex = (i + 1) % n
    const nextTarget = fillets[nextIndex] ? fillets[nextIndex].start : points[nextIndex]
    if (Math.hypot(nextTarget[0] - cur[0], nextTarget[1] - cur[1]) > 1e-4) {
      cmds.push(lineSegment(cur, nextTarget))
      cur = nextTarget
    }
  }
  if (closed) cmds.push("Z")
  return cmds.join("")
}

/** Build a soft-corner (squircle-like) rectangle path using signature cubic fillets. */
export function softRectPath(x, y, width, height, rx = 3, handleRatio = SIGNATURE_HANDLE) {
  const pts = [
    [x, y],
    [x + width, y],
    [x + width, y + height],
    [x, y + height],
  ]
  return buildPolylinePath(pts, { closed: true, radius: rx, softCorners: handleRatio })
}

/** Compact relative/cardinal line segment between two points. */
export function lineSegment(from, to) {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  if (Math.abs(dy) < 1e-6) return `h${fmt(dx)}`
  if (Math.abs(dx) < 1e-6) return `v${fmt(dy)}`
  return `L${fmt(to[0])} ${fmt(to[1])}`
}

/** Build a clean SVG path for an arc, optional U-cradle arms, or closed speech-bubble tail. */
export function buildArcPath(spec) {
  const rx = spec.rx ?? spec.r
  const ry = spec.ry ?? spec.r
  let p0
  let p1
  let largeArc = spec.largeArc
  let sweep = spec.sweep ?? 1

  if (spec.from && spec.to) {
    p0 = spec.from
    p1 = spec.to
    largeArc = largeArc ?? 0
  } else if (spec.opening && spec.cx !== undefined && spec.cy !== undefined) {
    // Opening oriented toward a target point (e.g. speech bubble tail at [21, 21]).
    const [tx, ty] = spec.opening.toward
    const midAngle = Math.atan2(ty - spec.cy, tx - spec.cx)
    const halfSpread = ((spec.opening.spreadDeg ?? 40) / 2) * DEG
    const a0 = midAngle - halfSpread
    const a1 = midAngle + halfSpread
    p0 = [spec.cx + rx * Math.cos(a0), spec.cy + ry * Math.sin(a0)]
    p1 = [spec.cx + rx * Math.cos(a1), spec.cy + ry * Math.sin(a1)]
    largeArc = largeArc ?? 1
    sweep = spec.sweep ?? 0
  } else {
    const a0 = (spec.startDeg ?? 0) * DEG
    const a1 = (spec.endDeg ?? 180) * DEG
    p0 = [spec.cx + rx * Math.cos(a0), spec.cy + ry * Math.sin(a0)]
    p1 = [spec.cx + rx * Math.cos(a1), spec.cy + ry * Math.sin(a1)]
    if (largeArc === undefined) {
      let delta = sweep ? a1 - a0 : a0 - a1
      while (delta < 0) delta += 2 * Math.PI
      while (delta >= 2 * Math.PI) delta -= 2 * Math.PI
      largeArc = delta > Math.PI ? 1 : 0
    }
  }

  const arms = spec.arms
  if (arms) {
    const [startArm, endArm] = Array.isArray(arms) ? arms : [arms, arms]
    // Extend straight arms backwards from p0 and forwards from p1 along the arc tangents.
    const a0 = Math.atan2((p0[1] - spec.cy) / ry, (p0[0] - spec.cx) / rx)
    const a1 = Math.atan2((p1[1] - spec.cy) / ry, (p1[0] - spec.cx) / rx)
    const dir = sweep ? 1 : -1
    // Tangent along arc at angle a is dir * (-sin a, cos a).
    const t0 = [-Math.sin(a0) * dir, Math.cos(a0) * dir]
    const t1 = [-Math.sin(a1) * dir, Math.cos(a1) * dir]
    const s0 = [p0[0] - t0[0] * startArm, p0[1] - t0[1] * startArm]
    const e1 = [p1[0] + t1[0] * endArm, p1[1] + t1[1] * endArm]
    const cmds = [`M${fmt(s0[0])} ${fmt(s0[1])}`]
    if (startArm) cmds.push(lineSegment(s0, p0))
    const relDx = p1[0] - p0[0]
    const relDy = p1[1] - p0[1]
    cmds.push(`a${fmt(rx)} ${fmt(ry)} 0 ${largeArc} ${sweep} ${fmt(relDx)} ${fmt(relDy)}`)
    if (endArm) cmds.push(lineSegment(p1, e1))
    if (spec.closed) cmds.push("Z")
    return { d: cmds.join(""), start: s0, end: e1, arcStart: p0, arcEnd: p1 }
  }

  const cmds = [
    `M${fmt(p0[0])} ${fmt(p0[1])}`,
    `A${fmt(rx)} ${fmt(ry)} ${fmt(spec.rot ?? 0)} ${largeArc} ${sweep} ${fmt(p1[0])} ${fmt(p1[1])}`,
  ]
  if (spec.tailTo) cmds.push(`L${fmt(spec.tailTo[0])} ${fmt(spec.tailTo[1])}`)
  if (spec.closed) cmds.push("Z")
  return { d: cmds.join(""), start: p0, end: spec.tailTo ?? p1, arcStart: p0, arcEnd: p1 }
}

/** Build a rotated pointed capsule/barrel (e.g., pencil) cleanly from tip, length, width, and angleDeg. */
export function buildBarrelPath({ tip, length, width, angleDeg = -45, tipLength = null }) {
  const rad = angleDeg * DEG
  const ux = Math.cos(rad)
  const uy = Math.sin(rad)
  const nx = -uy
  const ny = ux
  const r = width / 2
  const cone = tipLength ?? width * 1.1
  const bodyLen = length - cone - r
  const p = (along, across) => [tip[0] + ux * along + nx * across, tip[1] + uy * along + ny * across]
  const sL = p(cone, -r)
  const eL = p(cone + bodyLen, -r)
  const eR = p(cone + bodyLen, r)
  const sR = p(cone, r)
  const d = `M${fmt(tip[0])} ${fmt(tip[1])} ${fmt(sL[0])} ${fmt(sL[1])} ${fmt(eL[0])} ${fmt(eL[1])}A${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(eR[0])} ${fmt(eR[1])}L${fmt(sR[0])} ${fmt(sR[1])}Z`
  return {
    d,
    anchors: {
      tip,
      capCenter: p(cone + bodyLen, 0),
      capTop: p(cone + bodyLen + r, 0),
      shoulderLeft: sL,
      shoulderRight: sR,
      capSeamLeft: eL,
      capSeamRight: eR,
    },
    axis: [ux, uy],
    normal: [nx, ny],
  }
}

/** Convert any compiled SVG element descriptor into sampled subpaths (reusing audit-icons parsePath/sampleSub). */
export function elementToSubpaths(el, step = 0.2) {
  let d = ""
  if (el.tag === "path") {
    d = el.attrs.d
  } else if (el.tag === "line") {
    d = `M${el.attrs.x1} ${el.attrs.y1}L${el.attrs.x2} ${el.attrs.y2}`
  } else if (el.tag === "polyline" || el.tag === "polygon") {
    const nums = el.attrs.points.trim().split(/[\s,]+/).map(Number)
    const parts = []
    for (let i = 0; i < nums.length; i += 2) parts.push(`${i === 0 ? "M" : "L"}${nums[i]} ${nums[i + 1]}`)
    if (el.tag === "polygon") parts.push("Z")
    d = parts.join("")
  } else if (el.tag === "circle") {
    const cx = Number(el.attrs.cx)
    const cy = Number(el.attrs.cy)
    const r = Number(el.attrs.r)
    d = `M${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}Z`
  } else if (el.tag === "rect") {
    const x = Number(el.attrs.x)
    const y = Number(el.attrs.y)
    const w = Number(el.attrs.width)
    const h = Number(el.attrs.height)
    const rx = Math.min(Number(el.attrs.rx ?? 0), w / 2)
    const ry = Math.min(Number(el.attrs.ry ?? rx), h / 2)
    if (rx > 0) {
      d = `M${x + rx} ${y}H${x + w - rx}A${rx} ${ry} 0 0 1 ${x + w} ${y + ry}V${y + h - ry}A${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h}H${x + rx}A${rx} ${ry} 0 0 1 ${x} ${y + h - ry}V${y + ry}A${rx} ${ry} 0 0 1 ${x + rx} ${y}Z`
    } else {
      d = `M${x} ${y}H${x + w}V${y + h}H${x}Z`
    }
  }
  const { subs, coords } = parsePath(d)
  const sampled = subs.map((sub) => ({
    closed: sub.closed,
    ...sampleSub(sub, step),
  }))
  return { subs, sampled, coords }
}

/** Bounding box of centerline geometry and ink box (accounting for stroke half-width or filled radius). */
export function computeElementBounds(el) {
  const sw = el.attrs.stroke === "none" ? 0 : Number(el.attrs["stroke-width"] ?? STROKE)
  const half = sw / 2
  const { sampled } = elementToSubpaths(el, 0.15)
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const sub of sampled) {
    for (const { p } of sub.pts) {
      if (p[0] < x0) x0 = p[0]
      if (p[1] < y0) y0 = p[1]
      if (p[0] > x1) x1 = p[0]
      if (p[1] > y1) y1 = p[1]
    }
  }
  if (!Number.isFinite(x0)) {
    return {
      geo: { x0: 0, y0: 0, x1: 0, y1: 0, width: 0, height: 0, cx: 0, cy: 0 },
      ink: { x0: 0, y0: 0, x1: 0, y1: 0, width: 0, height: 0, cx: 0, cy: 0 },
      sw,
    }
  }
  const geo = { x0, y0, x1, y1, width: x1 - x0, height: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }
  const ink = {
    x0: x0 - half,
    y0: y0 - half,
    x1: x1 + half,
    y1: y1 + half,
    width: x1 - x0 + sw,
    height: y1 - y0 + sw,
    cx: (x0 + x1) / 2,
    cy: (y0 + y1) / 2,
  }
  return { geo, ink, sw }
}

/** Standard anchor dictionary exposed by every compiled part. */
export function defaultAnchors(geo, extra = {}) {
  return {
    center: [geo.cx, geo.cy],
    centre: [geo.cx, geo.cy],
    top: [geo.cx, geo.y0],
    bottom: [geo.cx, geo.y1],
    left: [geo.x0, geo.cy],
    right: [geo.x1, geo.cy],
    topLeft: [geo.x0, geo.y0],
    topRight: [geo.x1, geo.y0],
    bottomLeft: [geo.x0, geo.y1],
    bottomRight: [geo.x1, geo.y1],
    ...extra,
  }
}

function pointInPolygon(poly, x, y) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

function pointToSegmentDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax
  const dy = by - ay
  const lenSq = dx * dx + dy * dy
  if (lenSq < 1e-12) return Math.hypot(px - ax, py - ay)
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

function distToElement(point, cutterEl, cutterSampled) {
  const [px, py] = point
  const filled = cutterEl.attrs.fill && cutterEl.attrs.fill !== "none"
  const sw = cutterEl.attrs.stroke === "none" ? 0 : Number(cutterEl.attrs["stroke-width"] ?? STROKE)
  let best = Infinity
  for (const sub of cutterSampled) {
    const pts = sub.pts.map((s) => s.p)
    if (filled && sub.closed && pts.length > 2 && pointInPolygon(pts, px, py)) return 0
    for (let i = 1; i < pts.length; i++) {
      const d = pointToSegmentDist(px, py, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])
      if (d < best) best = d
    }
    if (pts.length === 1) {
      const d = Math.hypot(px - pts[0][0], py - pts[0][1])
      if (d < best) best = d
    }
  }
  return Math.max(0, best - sw / 2)
}

function simplifyPolyline(pts, tol = 0.03) {
  if (pts.length <= 2) return pts
  let maxDist = 0
  let maxIdx = 0
  const [ax, ay] = pts[0]
  const [bx, by] = pts[pts.length - 1]
  for (let i = 1; i < pts.length - 1; i++) {
    const d = pointToSegmentDist(pts[i][0], pts[i][1], ax, ay, bx, by)
    if (d > maxDist) {
      maxDist = d
      maxIdx = i
    }
  }
  if (maxDist <= tol) return [pts[0], pts[pts.length - 1]]
  const left = simplifyPolyline(pts.slice(0, maxIdx + 1), tol)
  const right = simplifyPolyline(pts.slice(maxIdx), tol)
  return [...left.slice(0, -1), ...right]
}

/**
 * Mask-free geometric path cutout (`cutOutOf`): breaks `targetEl` wherever its ink would
 * come within `gap` units of `cutterEl`'s ink, returning a plain `<path>` element with ZERO masks/clips.
 */
export function cutElementWithGap(targetEl, cutterEl, gap = 1.5) {
  const targetSw = targetEl.attrs.stroke === "none" ? 0 : Number(targetEl.attrs["stroke-width"] ?? STROKE)
  const clearance = targetSw / 2 + gap
  const { sampled: targetSubs } = elementToSubpaths(targetEl, 0.12)
  const { sampled: cutterSubs } = elementToSubpaths(cutterEl, 0.12)
  const isClear = (pt) => distToElement(pt, cutterEl, cutterSubs) >= clearance

  const refineBoundary = (a, b, aClear) => {
    let lo = 0
    let hi = 1
    for (let k = 0; k < 12; k++) {
      const mid = (lo + hi) / 2
      const pt = [a[0] + (b[0] - a[0]) * mid, a[1] + (b[1] - a[1]) * mid]
      if (isClear(pt) === aClear) lo = mid
      else hi = mid
    }
    const t = aClear ? lo : hi
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  }

  const outPaths = []
  for (const sub of targetSubs) {
    const pts = sub.pts.map((s) => s.p)
    if (pts.length < 2) continue
    const clearFlags = pts.map(isClear)
    if (clearFlags.every(Boolean)) {
      // Uncut subpath: simplify lightly and emit.
      const simp = simplifyPolyline(pts, 0.025)
      const segs = [`M${fmt(simp[0][0])} ${fmt(simp[0][1])}`]
      for (let i = 1; i < simp.length; i++) segs.push(lineSegment(simp[i - 1], simp[i]))
      if (sub.closed) segs.push("Z")
      outPaths.push(segs.join(""))
      continue
    }
    if (clearFlags.every((c) => !c)) continue

    // If closed, rotate so we start at a cut (not-clear) point to avoid splitting a surviving run at seam 0.
    let ordered = pts
    let flags = clearFlags
    if (sub.closed) {
      const cutIdx = flags.findIndex((c) => !c)
      if (cutIdx > 0) {
        const ring = pts.slice(0, -1)
        const ringFlags = flags.slice(0, -1)
        ordered = [...ring.slice(cutIdx), ...ring.slice(0, cutIdx), ring[cutIdx]]
        flags = [...ringFlags.slice(cutIdx), ...ringFlags.slice(0, cutIdx), ringFlags[cutIdx]]
      }
    }

    const runs = []
    let current = null
    for (let i = 0; i < ordered.length; i++) {
      const curClear = flags[i]
      if (curClear) {
        if (!current) {
          current = []
          if (i > 0 && !flags[i - 1]) current.push(refineBoundary(ordered[i - 1], ordered[i], false))
        }
        current.push(ordered[i])
      } else if (current) {
        current.push(refineBoundary(ordered[i - 1], ordered[i], true))
        runs.push(current)
        current = null
      }
    }
    if (current) runs.push(current)

    for (const run of runs) {
      if (run.length < 2) continue
      const totalLen = run.reduce((acc, p, i) => (i ? acc + Math.hypot(p[0] - run[i - 1][0], p[1] - run[i - 1][1]) : 0), 0)
      if (totalLen < 0.25) continue
      const simp = simplifyPolyline(run, 0.025)
      const segs = [`M${fmt(simp[0][0])} ${fmt(simp[0][1])}`]
      for (let i = 1; i < simp.length; i++) segs.push(lineSegment(simp[i - 1], simp[i]))
      outPaths.push(segs.join(""))
    }
  }

  const attrs = { ...targetEl.attrs }
  delete attrs.x; delete attrs.y; delete attrs.width; delete attrs.height; delete attrs.rx; delete attrs.ry
  delete attrs.cx; delete attrs.cy; delete attrs.r; delete attrs.x1; delete attrs.y1; delete attrs.x2; delete attrs.y2; delete attrs.points
  attrs.d = outPaths.join("")
  return { tag: "path", attrs }
}

/** Measure minimum ink-edge-to-ink-edge gap between two compiled elements (ignoring touching contacts). */
export function measurePairGap(elA, elB, { ignoreTouching = true } = {}) {
  const { sampled: subsA } = elementToSubpaths(elA, 0.2)
  const { sampled: subsB } = elementToSubpaths(elB, 0.2)
  const swA = elA.attrs.stroke === "none" ? 0 : Number(elA.attrs["stroke-width"] ?? STROKE)
  const swB = elB.attrs.stroke === "none" ? 0 : Number(elB.attrs["stroke-width"] ?? STROKE)
  const fillA = elA.attrs.fill && elA.attrs.fill !== "none"
  const fillB = elB.attrs.fill && elB.attrs.fill !== "none"
  const half = (swA + swB) / 2

  const ptsA = subsA.flatMap((s) => s.pts.map((q) => q.p))
  const ptsB = subsB.flatMap((s) => s.pts.map((q) => q.p))
  const polysA = fillA ? subsA.filter((s) => s.closed).map((s) => s.pts.map((q) => q.p)) : []
  const polysB = fillB ? subsB.filter((s) => s.closed).map((s) => s.pts.map((q) => q.p)) : []

  // Detect if centerlines or ink overlap/touch directly (e.g. stem touching cradle, flap touching envelope).
  let touches = false
  let minGap = Infinity
  let closestA = null
  let closestB = null

  for (const pA of ptsA) {
    if (polysB.some((poly) => pointInPolygon(poly, pA[0], pA[1]))) {
      touches = true
      if (ignoreTouching) return { touches: true, gap: 0, pA, pB: pA }
    }
    for (const pB of ptsB) {
      const d = Math.hypot(pA[0] - pB[0], pA[1] - pB[1])
      const gap = d - half
      if (gap <= 0.02) {
        touches = true
        if (ignoreTouching) return { touches: true, gap: 0, pA, pB }
      } else if (gap < minGap) {
        minGap = gap
        closestA = pA
        closestB = pB
      }
    }
  }
  if (polysA.length) {
    for (const pB of ptsB) {
      if (polysA.some((poly) => pointInPolygon(poly, pB[0], pB[1]))) {
        touches = true
        if (ignoreTouching) return { touches: true, gap: 0, pA: pB, pB }
      }
    }
  }
  return { touches, gap: Number.isFinite(minGap) ? minGap : Infinity, pA: closestA, pB: closestB }
}
