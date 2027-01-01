// Deterministic Icon Program Compiler.
// Program (plain JS object or function returning one) -> canonical 24px `icon.svg` (and optional 16px `icon-16.svg`),
// plus resolved part geometry, anchors, and motion metadata.
// Zero external dependencies, zero SVG ids, zero transform wrappers, stable element order.

import { parsePath } from "../audit-icons.mjs"
import { ERROR_CODES, IconProgramError } from "./errors.mjs"
import {
  CANVAS,
  STROKE,
  buildArcPath,
  buildBarrelPath,
  buildPolylinePath,
  computeElementBounds,
  cutElementWithGap,
  defaultAnchors,
  fmt,
  lineSegment,
  snapHalf,
  softRectPath,
} from "./geometry.mjs"
import { OPTICAL_CLASSES } from "./classes.mjs"

export const ROOT_24 = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">`
export const ROOT_16 = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">`

const PART_NAME = /^[a-z][a-z0-9_-]*$/i
const ALLOWED_PRIMITIVES = new Set(["circle", "rect", "line", "polyline", "polygon", "arc", "barrel", "path"])
const ALLOWED_PAINTS = new Set([undefined, "none", "currentColor"])
const RELATION_FIELDS = ["centeredOn", "centredOn", "alignedWith", "touches", "clearOf", "offsetFrom", "cutOutOf"]
const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v)

/** Normalize a program export (plain object or factory function). */
export function resolveProgramInput(input) {
  const program = typeof input === "function" ? input() : input
  if (!isPlainObject(program)) {
    throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, "Program must be a plain object or a function returning one.")
  }
  return program
}

/** Validate top-level program structure, part names, paint rules, and class name. */
function validateProgram(program) {
  if (typeof program.id !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(program.id)) {
    throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Program "id" must be a kebab-case string (e.g. "message-circle"), got ${JSON.stringify(program.id)}.`)
  }
  if (program.class !== undefined && !OPTICAL_CLASSES.includes(program.class)) {
    throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Unknown class "${program.class}". Use one of: ${OPTICAL_CLASSES.join(", ")}.`)
  }
  if (!isPlainObject(program.parts) || Object.keys(program.parts).length === 0) {
    throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Program "${program.id}" must define a non-empty "parts" object.`)
  }
  for (const [name, spec] of Object.entries(program.parts)) {
    if (!PART_NAME.test(name)) {
      throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Part name "${name}" must start with a letter and use only letters, digits, "-" or "_".`, { part: name })
    }
    if (!isPlainObject(spec)) {
      throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Part "${name}" must be an object.`, { part: name })
    }
    if (!ALLOWED_PRIMITIVES.has(spec.type)) {
      throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Part "${name}" has unknown type "${spec.type}". Use one of: ${[...ALLOWED_PRIMITIVES].join(", ")}.`, { part: name })
    }
    if (!ALLOWED_PAINTS.has(spec.fill)) {
      throw new IconProgramError(ERROR_CODES.NON_CANONICAL_STYLE, `Part "${name}" sets fill="${spec.fill}". Use "currentColor" or "none" only.`, { part: name })
    }
    if (!ALLOWED_PAINTS.has(spec.stroke)) {
      throw new IconProgramError(ERROR_CODES.NON_CANONICAL_STYLE, `Part "${name}" sets stroke="${spec.stroke}". Use "currentColor" or "none" only.`, { part: name })
    }
    if (spec.strokeWidth !== undefined && Math.abs(Number(spec.strokeWidth) - STROKE) > 1e-6) {
      throw new IconProgramError(ERROR_CODES.NON_CANONICAL_STYLE, `Part "${name}" sets strokeWidth=${spec.strokeWidth}. Library icons always use strokeWidth=2 on the 24u grid.`, { part: name })
    }
    if (spec.id !== undefined || spec.transform !== undefined || spec.opacity !== undefined || spec.style !== undefined) {
      throw new IconProgramError(ERROR_CODES.NON_CANONICAL_STYLE, `Part "${name}" uses forbidden SVG metadata (id, transform, opacity, or style). Express position and occlusion in plain coordinates.`, { part: name })
    }
  }
}

/** Translate a raw SVG path string cleanly without adding any transform wrapper. */
function translatePathD(d, dx, dy) {
  if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) return d
  const { subs } = parsePath(d)
  const out = []
  for (const sub of subs) {
    const start = [sub.start[0] + dx, sub.start[1] + dy]
    out.push(`M${fmt(start[0])} ${fmt(start[1])}`)
    for (const s of sub.segs) {
      if (s.type === "L") {
        out.push(lineSegment([s.p0[0] + dx, s.p0[1] + dy], [s.p1[0] + dx, s.p1[1] + dy]))
      } else if (s.type === "C") {
        out.push(`C${fmt(s.c1[0] + dx)} ${fmt(s.c1[1] + dy)} ${fmt(s.c2[0] + dx)} ${fmt(s.c2[1] + dy)} ${fmt(s.p1[0] + dx)} ${fmt(s.p1[1] + dy)}`)
      } else if (s.type === "Q") {
        out.push(`Q${fmt(s.c[0] + dx)} ${fmt(s.c[1] + dy)} ${fmt(s.p1[0] + dx)} ${fmt(s.p1[1] + dy)}`)
      } else if (s.type === "A") {
        out.push(`A${fmt(s.rx)} ${fmt(s.ry)} ${fmt(s.rot)} ${s.large} ${s.sweep} ${fmt(s.p1[0] + dx)} ${fmt(s.p1[1] + dy)}`)
      }
    }
    if (sub.closed) out.push("Z")
  }
  return out.join("")
}

/** Return a copy of a part spec shifted by (dx, dy) in native coordinates (zero transforms). */
function shiftSpec(spec, dx, dy) {
  if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) return spec
  const next = { ...spec }
  if (spec.anchors) {
    next.anchors = Object.fromEntries(
      Object.entries(spec.anchors).map(([k, [x, y]]) => [k, [x + dx, y + dy]]),
    )
  }
  switch (spec.type) {
    case "circle":
      next.cx = (spec.cx ?? 12) + dx
      next.cy = (spec.cy ?? 12) + dy
      break
    case "rect":
      next.x = (spec.x ?? 0) + dx
      next.y = (spec.y ?? 0) + dy
      break
    case "line":
      if (spec.from && spec.to) {
        next.from = [spec.from[0] + dx, spec.from[1] + dy]
        next.to = [spec.to[0] + dx, spec.to[1] + dy]
      } else if (spec.x1 !== undefined && spec.y1 !== undefined && spec.x2 !== undefined && spec.y2 !== undefined) {
        next.x1 = spec.x1 + dx
        next.y1 = spec.y1 + dy
        next.x2 = spec.x2 + dx
        next.y2 = spec.y2 + dy
      } else {
        const len = spec.length ?? 0
        const rad = ((spec.angleDeg ?? 0) * Math.PI) / 180
        const x1 = (spec.x ?? 0) + dx
        const y1 = (spec.y ?? 0) + dy
        next.from = [x1, y1]
        next.to = [x1 + Math.cos(rad) * len, y1 + Math.sin(rad) * len]
      }
      break
    case "polyline":
    case "polygon":
      next.points = spec.points.map(([x, y]) => [x + dx, y + dy])
      break
    case "arc":
      if (spec.cx !== undefined) next.cx = spec.cx + dx
      if (spec.cy !== undefined) next.cy = spec.cy + dy
      if (spec.from) next.from = [spec.from[0] + dx, spec.from[1] + dy]
      if (spec.to) next.to = [spec.to[0] + dx, spec.to[1] + dy]
      if (spec.tailTo) next.tailTo = [spec.tailTo[0] + dx, spec.tailTo[1] + dy]
      if (spec.opening?.toward) next.opening = { ...spec.opening, toward: [spec.opening.toward[0] + dx, spec.opening.toward[1] + dy] }
      break
    case "barrel":
      next.tip = [spec.tip[0] + dx, spec.tip[1] + dy]
      break
    case "path":
      next.d = translatePathD(spec.d, dx, dy)
      break
  }
  return next
}

/** Compile a single positioned part spec into an SVG element descriptor + anchors + bounds. */
function compilePartSpec(name, spec, { snap = false } = {}) {
  const s = (n) => (snap ? snapHalf(n) : n)
  const paintAttrs = {}
  if (spec.fill !== undefined && spec.fill !== "none") paintAttrs.fill = spec.fill
  if (spec.stroke !== undefined && spec.stroke !== "currentColor") paintAttrs.stroke = spec.stroke
  if (spec.fillRule !== undefined) paintAttrs["fill-rule"] = spec.fillRule

  let el
  let extraAnchors = {}
  const declaredRadii = []

  switch (spec.type) {
    case "circle": {
      const cx = s(spec.cx ?? 12)
      const cy = s(spec.cy ?? 12)
      const r = Number(spec.r)
      if (!(r > 0) || !Number.isFinite(cx) || !Number.isFinite(cy)) {
        throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Part "${name}" (circle) requires finite cx, cy and positive r.`, { part: name })
      }
      el = { tag: "circle", attrs: { cx: fmt(cx), cy: fmt(cy), r: fmt(r), ...paintAttrs } }
      extraAnchors = { center: [cx, cy], centre: [cx, cy] }
      break
    }
    case "rect": {
      const x = s(spec.x ?? 0)
      const y = s(spec.y ?? 0)
      const width = Number(spec.width)
      const height = Number(spec.height)
      const rx = spec.rx !== undefined ? Number(spec.rx) : 0
      const ry = spec.ry !== undefined ? Number(spec.ry) : rx
      if (!(width > 0) || !(height > 0) || rx < 0 || ry < 0) {
        throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Part "${name}" (rect) requires positive width/height and non-negative rx/ry.`, { part: name })
      }
      if (rx > 0) declaredRadii.push({ radius: rx, maxHalfDim: Math.min(width, height) / 2 })
      if (spec.softCorners && rx > 0) {
        const handle = typeof spec.softCorners === "number" ? spec.softCorners : undefined
        const d = softRectPath(x, y, width, height, rx, handle)
        el = { tag: "path", attrs: { d, ...paintAttrs } }
      } else {
        const attrs = { x: fmt(x), y: fmt(y), width: fmt(width), height: fmt(height) }
        if (rx > 0) attrs.rx = fmt(rx)
        if (spec.ry !== undefined && ry !== rx) attrs.ry = fmt(ry)
        el = { tag: "rect", attrs: { ...attrs, ...paintAttrs } }
      }
      break
    }
    case "line": {
      let from
      let to
      if (spec.from && spec.to) {
        from = [s(spec.from[0]), s(spec.from[1])]
        to = [s(spec.to[0]), s(spec.to[1])]
      } else if (spec.x1 !== undefined && spec.y1 !== undefined && spec.x2 !== undefined && spec.y2 !== undefined) {
        from = [s(spec.x1), s(spec.y1)]
        to = [s(spec.x2), s(spec.y2)]
      } else if (spec.length !== undefined) {
        const rad = ((spec.angleDeg ?? 0) * Math.PI) / 180
        const x1 = s(spec.x ?? 0)
        const y1 = s(spec.y ?? 0)
        from = [x1, y1]
        to = [s(x1 + Math.cos(rad) * spec.length), s(y1 + Math.sin(rad) * spec.length)]
      } else {
        throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Part "${name}" (line) needs from/to, x1/y1/x2/y2, or length.`, { part: name })
      }
      if (spec.as === "line") {
        el = { tag: "line", attrs: { x1: fmt(from[0]), y1: fmt(from[1]), x2: fmt(to[0]), y2: fmt(to[1]), ...paintAttrs } }
      } else {
        const d = `M${fmt(from[0])} ${fmt(from[1])}${lineSegment(from, to)}`
        el = { tag: "path", attrs: { d, ...paintAttrs } }
      }
      extraAnchors = { start: from, end: to }
      break
    }
    case "polyline":
    case "polygon": {
      const closed = spec.type === "polygon" || Boolean(spec.closed)
      if (!Array.isArray(spec.points) || spec.points.length < 2) {
        throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Part "${name}" (${spec.type}) requires at least 2 points.`, { part: name })
      }
      const pts = spec.points.map(([px, py]) => [s(px), s(py)])
      if (spec.radius > 0) declaredRadii.push({ radius: spec.radius, maxHalfDim: Infinity })
      if (Array.isArray(spec.cornerRadii)) {
        for (const r of spec.cornerRadii) if (r > 0) declaredRadii.push({ radius: r, maxHalfDim: Infinity })
      } else if (spec.cornerRadii && typeof spec.cornerRadii === "object") {
        for (const r of Object.values(spec.cornerRadii)) if (r > 0) declaredRadii.push({ radius: r, maxHalfDim: Infinity })
      }
      if ((spec.as === "polyline" || spec.as === "polygon") && !spec.radius && !spec.cornerRadii && !spec.softCorners) {
        el = { tag: spec.as, attrs: { points: pts.map(([px, py]) => `${fmt(px)} ${fmt(py)}`).join(" "), ...paintAttrs } }
      } else {
        const d = buildPolylinePath(pts, {
          closed,
          radius: spec.radius ?? 0,
          cornerRadii: spec.cornerRadii ?? null,
          softCorners: spec.softCorners ?? false,
        })
        el = { tag: "path", attrs: { d, ...paintAttrs } }
      }
      extraAnchors = { start: pts[0], end: pts[pts.length - 1] }
      break
    }
    case "arc": {
      const r = spec.r ?? spec.rx
      if (!(r > 0)) {
        throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Part "${name}" (arc) requires a positive radius r.`, { part: name })
      }
      const arcSpec = {
        ...spec,
        cx: spec.cx !== undefined ? s(spec.cx) : undefined,
        cy: spec.cy !== undefined ? s(spec.cy) : undefined,
      }
      const built = buildArcPath(arcSpec)
      el = { tag: "path", attrs: { d: built.d, ...paintAttrs } }
      extraAnchors = {
        start: built.start,
        end: built.end,
        arcStart: built.arcStart,
        arcEnd: built.arcEnd,
        ...(arcSpec.cx !== undefined && arcSpec.cy !== undefined ? { arcCenter: [arcSpec.cx, arcSpec.cy] } : {}),
        ...(spec.tailTo ? { tailTip: spec.tailTo, tip: spec.tailTo } : {}),
      }
      break
    }
    case "barrel": {
      if (!Array.isArray(spec.tip) || !(spec.length > 0) || !(spec.width > 0)) {
        throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Part "${name}" (barrel) requires tip: [x,y], length, and width.`, { part: name })
      }
      const built = buildBarrelPath(spec)
      el = { tag: "path", attrs: { d: built.d, ...paintAttrs } }
      extraAnchors = built.anchors
      break
    }
    case "path": {
      if (typeof spec.d !== "string" || !spec.d.trim()) {
        throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Part "${name}" (path) requires a non-empty SVG path string "d".`, { part: name })
      }
      el = { tag: "path", attrs: { d: spec.d.trim(), ...paintAttrs } }
      break
    }
  }

  const bounds = computeElementBounds(el)
  const anchors = defaultAnchors(bounds.geo, { ...extraAnchors, ...(spec.anchors ?? {}) })
  return { name, spec, el, bounds, anchors, declaredRadii }
}

/** Collect all relations targeting or declared on each part, normalizing inline fields + top-level `relations`. */
function collectRelations(program) {
  const partNames = new Set(Object.keys(program.parts))
  const byPart = new Map([...partNames].map((n) => [n, []]))
  const cuts = []

  const addRel = (part, kind, raw) => {
    if (!partNames.has(part)) {
      throw new IconProgramError(ERROR_CODES.UNKNOWN_PART, `Relation "${kind}" references unknown part "${part}". Available parts: ${[...partNames].join(", ")}.`, { part })
    }
    const items = Array.isArray(raw) ? raw : [raw]
    for (const item of items) {
      if (item === undefined || item === null) continue
      const rel = typeof item === "string" ? { target: item }
        : Array.isArray(item) ? { target: item }
        : { ...item }
      const target = rel.target
      if (typeof target === "string" && target !== "canvas" && !partNames.has(target)) {
        throw new IconProgramError(ERROR_CODES.UNKNOWN_PART, `Relation "${kind}" on "${part}" references unknown target "${target}". Available parts: ${[...partNames].join(", ")}.`, { parts: [part, target] })
      }
      if (kind === "cutOutOf") {
        if (typeof target !== "string" || !partNames.has(target)) {
          throw new IconProgramError(ERROR_CODES.UNKNOWN_PART, `cutOutOf on "${part}" must name an existing target part.`, { part })
        }
        cuts.push({ cutter: part, target, gap: rel.gap ?? 1.5 })
      } else {
        byPart.get(part).push({ kind: kind === "centredOn" ? "centeredOn" : kind, ...rel })
      }
    }
  }

  for (const [name, spec] of Object.entries(program.parts)) {
    for (const field of RELATION_FIELDS) {
      if (spec[field] !== undefined) addRel(name, field, spec[field])
    }
  }
  for (const entry of program.relations ?? []) {
    if (!isPlainObject(entry) || !entry.type) {
      throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `Each item in "relations" must be an object with a "type".`)
    }
    const part = entry.part ?? entry.cutter
    addRel(part, entry.type, entry)
  }
  return { byPart, cuts }
}

/** Resolve an anchor name on a compiled part (or canvas). */
function getAnchor(partObj, anchorName, contextLabel) {
  const pt = partObj.anchors[anchorName]
  if (!pt) {
    const known = Object.keys(partObj.anchors).join(", ")
    throw new IconProgramError(ERROR_CODES.UNKNOWN_ANCHOR, `${contextLabel} references unknown anchor "${anchorName}" on part "${partObj.name}". Known anchors: ${known}.`, { part: partObj.name })
  }
  return pt
}

function getEdgeCoord(bounds, edge) {
  switch (edge) {
    case "left": return ["x", bounds.geo.x0]
    case "right": return ["x", bounds.geo.x1]
    case "top": return ["y", bounds.geo.y0]
    case "bottom": return ["y", bounds.geo.y1]
    case "centerX":
    case "centreX": return ["x", bounds.geo.cx]
    case "centerY":
    case "centreY": return ["y", bounds.geo.cy]
    default: return null
  }
}

/** Apply layout relations to a part spec, returning the resolved compiled part. */
function applyLayoutRelations(name, rawSpec, relations, resolved, { snap = false } = {}) {
  let spec = { ...rawSpec }

  // 1. Handle radial clearOf BEFORE compiling final arc/circle geometry so radius is computed declaratively.
  for (const rel of relations) {
    if (rel.kind === "clearOf" && rel.side === "radial") {
      const target = resolved.get(rel.target)
      const gap = Number(rel.gap)
      const targetHalf = Math.max(target.bounds.ink.width, target.bounds.ink.height) / 2
      const targetWidthHalf = target.bounds.ink.width / 2
      const selfSw = spec.stroke === "none" ? 0 : STROKE
      // For a U-cradle wrapping a vertical capsule (e.g. microphone), radial clearance wraps the capsule's width.
      const baseHalf = rel.axis === "x" || (spec.type === "arc" && target.bounds.geo.height > target.bounds.geo.width)
        ? targetWidthHalf
        : targetHalf
      const computedR = baseHalf + gap + selfSw / 2
      if (spec.r === undefined || rel.computeRadius !== false) spec.r = computedR
      if (spec.cx === undefined) spec.cx = target.bounds.geo.cx
      if (spec.cy === undefined) {
        // Align arc center with bottom semicircle center of a capsule rect, or geometric center otherwise.
        spec.cy = target.spec.type === "rect" && target.spec.rx > 0 && target.bounds.geo.height > target.bounds.geo.width
          ? target.bounds.geo.y1 - target.spec.rx
          : target.bounds.geo.cy
      }
    }
  }

  let current = compilePartSpec(name, spec, { snap })

  for (const rel of relations) {
    let dx = 0
    let dy = 0
    if (rel.kind === "centeredOn") {
      const axis = rel.axis ?? "both"
      let targetPt
      if (rel.target === "canvas") targetPt = [CANVAS / 2, CANVAS / 2]
      else if (Array.isArray(rel.target)) targetPt = rel.target
      else targetPt = resolved.get(rel.target).anchors.center
      if (axis === "both" || axis === "x") dx = targetPt[0] - current.anchors.center[0]
      if (axis === "both" || axis === "y") dy = targetPt[1] - current.anchors.center[1]
    } else if (rel.kind === "alignedWith") {
      const targetBounds = rel.target === "canvas"
        ? { geo: { x0: 0, y0: 0, x1: CANVAS, y1: CANVAS, cx: CANVAS / 2, cy: CANVAS / 2 } }
        : resolved.get(rel.target).bounds
      const tEdge = getEdgeCoord(targetBounds, rel.edge)
      const sEdge = getEdgeCoord(current.bounds, rel.selfEdge ?? rel.edge)
      if (!tEdge || !sEdge || tEdge[0] !== sEdge[0]) {
        throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `alignedWith on "${name}" has invalid edge "${rel.edge}" / "${rel.selfEdge ?? rel.edge}".`, { part: name })
      }
      const off = rel.offset ?? 0
      if (tEdge[0] === "x") dx = tEdge[1] + off - sEdge[1]
      else dy = tEdge[1] + off - sEdge[1]
    } else if (rel.kind === "touches") {
      const target = resolved.get(rel.target)
      const targetAnchorName = rel.at ?? "center"
      const selfAnchorName = rel.selfAnchor ?? oppositeAnchor(targetAnchorName)
      const targetPt = getAnchor(target, targetAnchorName, `touches on "${name}"`)
      const selfPt = getAnchor(current, selfAnchorName, `touches on "${name}"`)
      if (rel.axis === "x") dx = targetPt[0] - selfPt[0]
      else if (rel.axis === "y") dy = targetPt[1] - selfPt[1]
      else {
        dx = targetPt[0] - selfPt[0]
        dy = targetPt[1] - selfPt[1]
      }
    } else if (rel.kind === "offsetFrom") {
      const target = resolved.get(rel.target)
      const targetPt = getAnchor(target, rel.anchor ?? "center", `offsetFrom on "${name}"`)
      const selfPt = getAnchor(current, rel.selfAnchor ?? "center", `offsetFrom on "${name}"`)
      dx = targetPt[0] + (rel.dx ?? 0) - selfPt[0]
      dy = targetPt[1] + (rel.dy ?? 0) - selfPt[1]
    } else if (rel.kind === "clearOf" && rel.side !== "radial") {
      const target = resolved.get(rel.target)
      const gap = Number(rel.gap)
      const side = rel.side ?? "bottom"
      if (side === "bottom") dy = (target.bounds.ink.y1 + gap) - current.bounds.ink.y0
      else if (side === "top") dy = (target.bounds.ink.y0 - gap) - current.bounds.ink.y1
      else if (side === "right") dx = (target.bounds.ink.x1 + gap) - current.bounds.ink.x0
      else if (side === "left") dx = (target.bounds.ink.x0 - gap) - current.bounds.ink.x1
      else {
        throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `clearOf on "${name}" has unknown side "${side}". Use top, bottom, left, right, or radial.`, { part: name })
      }
    }
    if (Math.abs(dx) > 1e-9 || Math.abs(dy) > 1e-9) {
      spec = shiftSpec(spec, dx, dy)
      current = compilePartSpec(name, spec, { snap })
    }
  }

  return current
}

function oppositeAnchor(anchor) {
  switch (anchor) {
    case "top": return "bottom"
    case "bottom": return "top"
    case "left": return "right"
    case "right": return "left"
    default: return "center"
  }
}

/** Serialize an SVG element deterministically with canonical attribute order and closing tags. */
function serializeElement(el) {
  const ORDER = ["d", "x", "y", "width", "height", "rx", "ry", "cx", "cy", "r", "x1", "y1", "x2", "y2", "points", "fill", "fill-rule", "stroke"]
  const keys = Object.keys(el.attrs).sort((a, b) => {
    const ia = ORDER.indexOf(a)
    const ib = ORDER.indexOf(b)
    if (ia !== -1 && ib !== -1) return ia - ib
    if (ia !== -1) return -1
    if (ib !== -1) return 1
    return a < b ? -1 : a > b ? 1 : 0
  })
  const attrText = keys.map((k) => `${k}="${el.attrs[k]}"`).join(" ")
  return `<${el.tag} ${attrText}></${el.tag}>`
}

/** Resolve motion metadata (anchor, actors, pivot) against the compiled parts. */
function resolveMotion(program, partsByName, partOrder) {
  if (!program.motion) return null
  const { anchor, actors, pivot, group } = program.motion
  const checkName = (n, role) => {
    if (!partsByName.has(n)) {
      throw new IconProgramError(ERROR_CODES.UNKNOWN_PART, `motion.${role} references unknown part "${n}". Available parts: ${partOrder.join(", ")}.`, { part: n })
    }
  }
  const anchorList = anchor === undefined ? [] : Array.isArray(anchor) ? anchor : [anchor]
  const actorList = actors === undefined ? [] : Array.isArray(actors) ? actors : [actors]
  for (const a of anchorList) checkName(a, "anchor")
  for (const a of actorList) checkName(a, "actors")

  let resolvedPivot = [12, 12]
  if (Array.isArray(pivot) && pivot.length === 2 && pivot.every(Number.isFinite)) {
    resolvedPivot = [Number(fmt(pivot[0])), Number(fmt(pivot[1]))]
  } else if (typeof pivot === "string") {
    const [partName, anchorName = "center"] = pivot.split(".")
    checkName(partName, "pivot")
    const pt = getAnchor(partsByName.get(partName), anchorName, `motion.pivot`)
    resolvedPivot = [Number(fmt(pt[0])), Number(fmt(pt[1]))]
  } else if (pivot !== undefined) {
    throw new IconProgramError(ERROR_CODES.INVALID_PROGRAM, `motion.pivot must be "part.anchor" or [x, y], got ${JSON.stringify(pivot)}.`)
  }

  // Record element tag + per-tag index for every part so story scaffolding wires exact selectors!
  const tagCounts = new Map()
  const indexMap = new Map()
  for (const name of partOrder) {
    const tag = partsByName.get(name).el.tag
    const idx = tagCounts.get(tag) ?? 0
    tagCounts.set(tag, idx + 1)
    indexMap.set(name, { tag, tagIndex: idx, childIndex: partOrder.indexOf(name) })
  }

  return {
    anchor: anchorList,
    actors: actorList,
    pivot: resolvedPivot,
    pivotSpec: pivot ?? null,
    group: group ?? null,
    selectors: Object.fromEntries(
      [...new Set([...anchorList, ...actorList])].map((n) => [n, indexMap.get(n)]),
    ),
  }
}

/** Build the compact (16px) variant of a program by applying `program.compact` overrides/omissions. */
export function buildCompactProgram(program) {
  if (!program.compact) return null
  const { omit = [], override = {}, add = {}, relations } = program.compact
  const omitSet = new Set(omit)
  for (const name of omit) {
    if (!Object.hasOwn(program.parts, name)) {
      throw new IconProgramError(ERROR_CODES.UNKNOWN_PART, `compact.omit references unknown part "${name}".`, { part: name })
    }
  }
  for (const name of Object.keys(override)) {
    if (!Object.hasOwn(program.parts, name)) {
      throw new IconProgramError(ERROR_CODES.UNKNOWN_PART, `compact.override references unknown part "${name}".`, { part: name })
    }
  }
  const parts = {}
  for (const [name, spec] of Object.entries(program.parts)) {
    if (omitSet.has(name)) continue
    parts[name] = Object.hasOwn(override, name) ? { ...spec, ...override[name] } : { ...spec }
  }
  for (const [name, spec] of Object.entries(add)) {
    parts[name] = { ...spec }
  }
  return {
    ...program,
    parts,
    relations: relations ?? (program.relations ?? []).filter((r) => !omitSet.has(r.part ?? r.cutter) && !omitSet.has(r.target)),
    compact: undefined,
  }
}

function compileSingle(program, { rootTag = ROOT_24, isCompact = false } = {}) {
  validateProgram(program)
  const snap = Boolean(program.snap)
  const partOrder = Object.keys(program.parts)
  const { byPart, cuts } = collectRelations(program)

  // Topological sort over relation dependencies with explicit cycle detection.
  const resolved = new Map()
  const visiting = new Set()
  const visit = (name, chain) => {
    if (resolved.has(name)) return
    if (visiting.has(name)) {
      const cycle = [...chain.slice(chain.indexOf(name)), name].join(" -> ")
      throw new IconProgramError(ERROR_CODES.CYCLIC_RELATION, `Relation cycle detected: ${cycle}. Give one part explicit coordinates to break the cycle.`, { parts: chain })
    }
    visiting.add(name)
    for (const rel of byPart.get(name)) {
      if (typeof rel.target === "string" && rel.target !== "canvas") {
        visit(rel.target, [...chain, name])
      }
    }
    const compiled = applyLayoutRelations(name, program.parts[name], byPart.get(name), resolved, { snap })
    visiting.delete(name)
    resolved.set(name, compiled)
  }
  for (const name of partOrder) visit(name, [])

  // Apply mask-free geometric cutouts (`cutOutOf`) after all parts are placed.
  for (const cut of cuts) {
    const target = resolved.get(cut.target)
    const cutter = resolved.get(cut.cutter)
    const cutEl = cutElementWithGap(target.el, cutter.el, cut.gap)
    const bounds = computeElementBounds(cutEl)
    resolved.set(cut.target, {
      ...target,
      el: cutEl,
      bounds,
      cutBy: [...(target.cutBy ?? []), { cutter: cut.cutter, gap: cut.gap }],
    })
  }

  // Emit SVG strictly in original declaration order so story element indexing stays stable.
  const parts = partOrder.map((name) => resolved.get(name))
  const body = parts.map((p) => serializeElement(p.el)).join("")
  const svg = `${rootTag}${body}</svg>`
  const motion = isCompact ? null : resolveMotion(program, resolved, partOrder)

  return {
    id: program.id,
    class: program.class ?? null,
    isCompact,
    svg,
    parts,
    partsByName: resolved,
    relations: byPart,
    cuts,
    motion,
  }
}

/**
 * Compile an icon program into deterministic canonical SVG(s) plus resolved part metadata.
 * Returns `{ id, class, svg, compactSvg, primary, compact, motion, program }`.
 */
export function compileProgram(input) {
  const program = resolveProgramInput(input)
  const primary = compileSingle(program, { rootTag: ROOT_24, isCompact: false })
  let compact = null
  if (program.compact) {
    const compactProgram = buildCompactProgram(program)
    compact = compileSingle(compactProgram, { rootTag: ROOT_16, isCompact: true })
  }
  return {
    id: program.id,
    class: program.class ?? null,
    svg: primary.svg,
    compactSvg: compact ? compact.svg : null,
    primary,
    compact,
    motion: primary.motion,
    program,
  }
}
