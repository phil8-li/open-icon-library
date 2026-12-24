#!/usr/bin/env node
// Measure the visual language of the icon library and flag outliers.
//
//   node scripts/audit-icons.mjs [--json metrics.json] [--md summary.md] [--top 30] [svg-dir]
//
// Parses every SVG under svg/ (default) with a dependency-free path parser and
// reports, per glyph and for the whole library: viewBox, stroke widths, caps,
// joins, element types, fill usage, geometry and ink bounding boxes on the
// 24-unit grid, live-area occupancy, corner radii (rect rx, arc radii, and radii
// estimated from cubic/quadratic corner fillets), smallest gap between strokes,
// open terminals, off-grid coordinates, ink density, and departures from the
// dominant conventions. All lengths are normalised to a 24-unit grid so glyphs
// drawn on 20-, 16-, 12- or 8-unit boxes compare with the rest.
//
// Without --json/--md the markdown summary goes to stdout. The numbers are
// measurements of the geometry only; visual judgement still needs a rendered
// review sheet (scripts/render-sheet.mjs) and a reviewer.
import { readFileSync, readdirSync, realpathSync, writeFileSync, existsSync } from "node:fs"
import { basename, dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")

// ---------------------------------------------------------------- arguments
function parseArgs(argv) {
  const opt = { json: "", md: "", top: 30, dir: join(ROOT, "svg") }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === "--json") opt.json = argv[++i]
    else if (a === "--md") opt.md = argv[++i]
    else if (a === "--top") opt.top = Number(argv[++i])
    else if (a === "-h" || a === "--help") {
      console.log("usage: audit-icons.mjs [--json out.json] [--md out.md] [--top 30] [svg-dir]")
      process.exit(0)
    } else opt.dir = resolve(a)
  }
  return opt
}

// ---------------------------------------------------------------- tiny XML
// Enough XML for icon files: elements, attributes, self-closing tags, nesting.
// Returns the <svg> node, or undefined when there is none. Throws for markup that it cannot read, because a tag that is
// skipped would leave the checks with a drawing that nobody ships. A browser refuses such a file too.
export function parseXml(src) {
  const root = { tag: "#root", attrs: {}, children: [] }
  const stack = [root]
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<!DOCTYPE[^>[]*>|<\/([\w:-]+)\s*>|<([\w:-]+)((?:\s+[\w:-]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>|(<)/g
  let m
  while ((m = re.exec(src))) {
    if (m[5]) throw new Error(`cannot read the markup at ${JSON.stringify(src.slice(m.index, m.index + 40))}; close every tag and quote every attribute value`)
    if (m[1]) {
      const open = stack.length > 1 ? stack.pop().tag : ""
      if (open !== m[1]) throw new Error(`</${m[1]}> closes ${open ? `<${open}>` : "nothing"}`)
      continue
    }
    if (!m[2]) continue
    const attrs = {}
    const ar = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g
    let a
    while ((a = ar.exec(m[3] || ""))) {
      if (Object.hasOwn(attrs, a[1])) throw new Error(`<${m[2]}> has ${a[1]} twice`)
      attrs[a[1]] = a[2] ?? a[3]
    }
    const node = { tag: m[2], attrs, children: [] }
    stack[stack.length - 1].children.push(node)
    if (!m[4]) stack.push(node)
  }
  if (stack.length > 1) throw new Error(`<${stack[stack.length - 1].tag}> is not closed`)
  if (root.children.length > 1) throw new Error(`the file has ${root.children.length} root elements`)
  return root.children.find((n) => n.tag === "svg")
}

// ---------------------------------------------------------------- matrices
const I = [1, 0, 0, 1, 0, 0]
const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
]
const apply = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
const scaleOf = (m) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]))

// A number as SVG writes it, with an optional px. A percentage or another unit depends on the page, so it throws.
const NUMBER = /^\s*[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?(?:px)?\s*$/
function numberOf(value, what) {
  const number = NUMBER.test(value) ? parseFloat(value) : NaN
  if (!Number.isFinite(number)) throw new Error(`${what}="${value}" is not a plain number`)
  return number
}

const TRANSFORM_VALUES = { matrix: [6], translate: [1, 2], scale: [1, 2], rotate: [1, 3], skewX: [1], skewY: [1] }
export function parseTransform(s) {
  let m = I
  if (!s) return m
  const rest = s.replace(/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g, (call, name, values) => {
    const v = values.trim().split(/[\s,]+/)
    return TRANSFORM_VALUES[name].includes(v.length) && v.every((x) => x && Number.isFinite(Number(x))) ? "" : call
  })
  if (/[^\s,]/.test(rest)) throw new Error(`cannot read transform="${s}"`)
  const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g
  let t
  while ((t = re.exec(s))) {
    const v = t[2].trim().split(/[\s,]+/).map(Number)
    let n = I
    if (t[1] === "matrix") n = v
    else if (t[1] === "translate") n = [1, 0, 0, 1, v[0], v[1] ?? 0]
    else if (t[1] === "scale") n = [v[0], 0, 0, v[1] ?? v[0], 0, 0]
    else if (t[1] === "rotate") {
      const r = (v[0] * Math.PI) / 180
      const c = Math.cos(r)
      const sn = Math.sin(r)
      n = [c, sn, -sn, c, 0, 0]
      if (v.length >= 3) n = mul(mul([1, 0, 0, 1, v[1], v[2]], n), [1, 0, 0, 1, -v[1], -v[2]])
    } else if (t[1] === "skewX") n = [1, 0, Math.tan((v[0] * Math.PI) / 180), 1, 0, 0]
    else if (t[1] === "skewY") n = [1, Math.tan((v[0] * Math.PI) / 180), 0, 1, 0, 0]
    m = mul(m, n)
  }
  return m
}

// ---------------------------------------------------------------- path data
// Returns subpaths: { start, closed, segs: [{type:'L'|'C'|'Q'|'A', p0, ..., p1}] }
// in absolute user units. Also returns the anchor points (move/segment ends).
// Throws for data that is cut off or that it cannot read. A browser would draw the part before the error.
export function parsePath(d) {
  const TOKEN = /[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g
  const toks = d.match(TOKEN) || []
  const junk = d.replace(TOKEN, "").match(/[^\s,]/)
  if (junk) throw new Error(`path data has "${junk[0]}", which is no command and no number`)
  if (toks.length && !/^[mM]$/.test(toks[0])) throw new Error(`path data starts with "${toks[0]}", not with M`)
  let i = 0
  const num = () => {
    const value = i < toks.length ? Number(toks[i]) : NaN
    if (!Number.isFinite(value)) throw new Error(`path data: ${cmd} needs a number, but ${i < toks.length ? `"${toks[i]}" follows` : "the data ends"}`)
    i++
    return value
  }
  const subs = []
  let cur = [0, 0]
  let start = [0, 0]
  let sub = null
  let cmd = ""
  let lastCtrl = null
  let lastType = ""
  const coords = []
  const ensure = () => {
    if (!sub) {
      sub = { start: cur.slice(), closed: false, segs: [] }
      subs.push(sub)
    }
  }
  while (i < toks.length) {
    if (/^[a-zA-Z]$/.test(toks[i])) cmd = toks[i++]
    else if (cmd === "z" || cmd === "Z") throw new Error(`path data: "${toks[i]}" follows Z without a command`)
    const rel = cmd === cmd.toLowerCase()
    const C = cmd.toUpperCase()
    const pt = () => {
      const x = num()
      const y = num()
      return rel ? [cur[0] + x, cur[1] + y] : [x, y]
    }
    if (C === "Z") {
      if (sub) {
        if (Math.hypot(cur[0] - start[0], cur[1] - start[1]) > 1e-6) sub.segs.push({ type: "L", p0: cur, p1: start.slice() })
        sub.closed = true
      }
      cur = start.slice()
      sub = null
      lastType = "Z"
      continue
    }
    if (C === "M") {
      cur = pt()
      start = cur.slice()
      coords.push(cur)
      sub = { start: cur.slice(), closed: false, segs: [] }
      subs.push(sub)
      cmd = rel ? "l" : "L"
      lastType = "M"
      continue
    }
    ensure()
    let seg
    if (C === "L") seg = { type: "L", p0: cur, p1: pt() }
    else if (C === "H") {
      const x = num()
      seg = { type: "L", p0: cur, p1: [rel ? cur[0] + x : x, cur[1]] }
    } else if (C === "V") {
      const y = num()
      seg = { type: "L", p0: cur, p1: [cur[0], rel ? cur[1] + y : y] }
    } else if (C === "C") {
      const c1 = pt()
      const c2 = pt()
      seg = { type: "C", p0: cur, c1, c2, p1: pt() }
    } else if (C === "S") {
      const c1 = lastType === "C" && lastCtrl ? [2 * cur[0] - lastCtrl[0], 2 * cur[1] - lastCtrl[1]] : cur.slice()
      const c2 = pt()
      seg = { type: "C", p0: cur, c1, c2, p1: pt() }
    } else if (C === "Q") {
      const c = pt()
      seg = { type: "Q", p0: cur, c, p1: pt() }
    } else if (C === "T") {
      const c = lastType === "Q" && lastCtrl ? [2 * cur[0] - lastCtrl[0], 2 * cur[1] - lastCtrl[1]] : cur.slice()
      seg = { type: "Q", p0: cur, c, p1: pt() }
    } else if (C === "A") {
      const rx = Math.abs(num())
      const ry = Math.abs(num())
      const rot = num()
      // flags may be packed ("a1 1 0 011 1"); split single digits when needed
      const flag = () => {
        const t = toks[i] ?? ""
        if (t.length > 1 && /^[01]/.test(t)) {
          toks[i] = t.slice(1)
          return Number(t[0])
        }
        const value = num()
        if (value !== 0 && value !== 1) throw new Error(`path data: an arc flag is ${value}, not 0 or 1`)
        return value
      }
      const large = flag()
      const sweep = flag()
      seg = { type: "A", p0: cur, rx, ry, rot, large, sweep, p1: pt() }
    } else throw new Error(`path data: "${cmd}" is not a command`)
    sub.segs.push(seg)
    coords.push(seg.p1) // anchors only: Bézier control points may sit off-grid
    lastCtrl = seg.c2 || seg.c || null
    lastType = seg.type
    cur = seg.p1
  }
  return { subs, coords }
}

// Arc endpoint -> center parameterisation (SVG spec F.6.5).
function arcCenter(s) {
  let { rx, ry } = s
  const [x1, y1] = s.p0
  const [x2, y2] = s.p1
  if (!rx || !ry) return null
  const phi = (s.rot * Math.PI) / 180
  const cp = Math.cos(phi)
  const sp = Math.sin(phi)
  const dx = (x1 - x2) / 2
  const dy = (y1 - y2) / 2
  if (!dx && !dy) return null // no arc between a point and itself; a round cap still draws a dot there
  const x1p = cp * dx + sp * dy
  const y1p = -sp * dx + cp * dy
  const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry)
  if (lam > 1) {
    rx *= Math.sqrt(lam)
    ry *= Math.sqrt(lam)
  }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p
  let k = Math.sqrt(Math.max(0, num / den))
  if (s.large === s.sweep) k = -k
  const cxp = (k * rx * y1p) / ry
  const cyp = (-k * ry * x1p) / rx
  const cx = cp * cxp - sp * cyp + (x1 + x2) / 2
  const cy = sp * cxp + cp * cyp + (y1 + y2) / 2
  const ang = (ux, uy, vx, vy) => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
    return a
  }
  const t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry)
  let dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry)
  if (!s.sweep && dt > 0) dt -= 2 * Math.PI
  if (s.sweep && dt < 0) dt += 2 * Math.PI
  return { cx, cy, rx, ry, phi, t1, dt }
}

function segPoint(s, t) {
  if (s.type === "L") return [s.p0[0] + (s.p1[0] - s.p0[0]) * t, s.p0[1] + (s.p1[1] - s.p0[1]) * t]
  if (s.type === "Q") {
    const u = 1 - t
    return [u * u * s.p0[0] + 2 * u * t * s.c[0] + t * t * s.p1[0], u * u * s.p0[1] + 2 * u * t * s.c[1] + t * t * s.p1[1]]
  }
  if (s.type === "C") {
    const u = 1 - t
    const a = u * u * u
    const b = 3 * u * u * t
    const c = 3 * u * t * t
    const d = t * t * t
    return [a * s.p0[0] + b * s.c1[0] + c * s.c2[0] + d * s.p1[0], a * s.p0[1] + b * s.c1[1] + c * s.c2[1] + d * s.p1[1]]
  }
  if (s.type === "A") {
    const g = s._g || (s._g = arcCenter(s))
    if (!g) return segPoint({ type: "L", p0: s.p0, p1: s.p1 }, t)
    const th = g.t1 + g.dt * t
    const x = g.rx * Math.cos(th)
    const y = g.ry * Math.sin(th)
    return [g.cx + Math.cos(g.phi) * x - Math.sin(g.phi) * y, g.cy + Math.sin(g.phi) * x + Math.cos(g.phi) * y]
  }
}

const approxLen = (s) => {
  if (s.type === "L") return Math.hypot(s.p1[0] - s.p0[0], s.p1[1] - s.p0[1])
  let L = 0
  let p = s.p0
  for (let k = 1; k <= 16; k++) {
    const q = segPoint(s, k / 16)
    L += Math.hypot(q[0] - p[0], q[1] - p[1])
    p = q
  }
  return L
}

// The most samples one segment may ask for: a curve about 80 canvases long at the finest step in use. More is a mistake in the
// file, and the memory for it would stop the process.
const MAX_SAMPLES = 20_000

// Sample a subpath every ~step units; each sample carries arc-length position.
export function sampleSub(sub, step) {
  const out = []
  let pos = 0
  for (const s of sub.segs) {
    const L = approxLen(s)
    const n = Math.max(1, Math.ceil(L / step))
    if (!(n <= MAX_SAMPLES)) throw new RangeError(`a segment from ${s.p0} to ${s.p1} is ${L} units long, too long to draw`)
    for (let k = out.length ? 1 : 0; k <= n; k++) out.push({ p: segPoint(s, k / n), at: pos + (L * k) / n })
    pos += L
  }
  if (!sub.segs.length) out.push({ p: sub.start, at: 0 })
  // unit tangent per sample from neighbours; mark open-path terminals
  for (let k = 0; k < out.length; k++) {
    const a = out[Math.max(0, k - 1)].p
    const b = out[Math.min(out.length - 1, k + 1)].p
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    out[k].t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    out[k].end = !sub.closed && (k === 0 || k === out.length - 1)
  }
  return { pts: out, length: pos }
}

// Tangent directions at segment ends.
function tangents(s) {
  const d = (a, b) => [b[0] - a[0], b[1] - a[1]]
  const nz = (v, alt) => (Math.hypot(v[0], v[1]) > 1e-6 ? v : alt)
  if (s.type === "L") {
    const v = d(s.p0, s.p1)
    return [v, v]
  }
  if (s.type === "Q") return [nz(d(s.p0, s.c), d(s.p0, s.p1)), nz(d(s.c, s.p1), d(s.p0, s.p1))]
  if (s.type === "C") return [nz(d(s.p0, s.c1), nz(d(s.p0, s.c2), d(s.p0, s.p1))), nz(d(s.c2, s.p1), nz(d(s.c1, s.p1), d(s.p0, s.p1)))]
  const a = segPoint(s, 0.001)
  const b = segPoint(s, 0.999)
  return [d(s.p0, a), d(b, s.p1)]
}
const angleBetween = (u, v) => {
  const c = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1)
  return Math.acos(Math.max(-1, Math.min(1, c)))
}

// Estimate fillet radius of a curve used as a corner: r = t / tan(turn/2),
// where t is the tangent length from the curve ends to the virtual corner.
function filletRadius(s) {
  if (s.type === "A") {
    if (!s.rx || Math.abs(s.rx - s.ry) > 0.01) return null
    const g = arcCenter(s)
    const sweep = g ? Math.abs(g.dt) : 0
    return sweep > (25 * Math.PI) / 180 && sweep < (155 * Math.PI) / 180 ? { r: g.rx, handle: null, arc: true } : null
  }
  if (s.type === "L") return null
  const [t0, t1] = tangents(s)
  const turn = angleBetween(t0, t1)
  if (turn < (25 * Math.PI) / 180 || turn > (155 * Math.PI) / 180) return null
  const chord = Math.hypot(s.p1[0] - s.p0[0], s.p1[1] - s.p0[1])
  if (chord > 9) return null
  // virtual corner: p0 + a*t0 = p1 - b*t1  =>  a*t0 + b*t1 = p1 - p0
  const det = t0[0] * t1[1] - t0[1] * t1[0]
  if (Math.abs(det) < 1e-9) return null
  const rx = s.p1[0] - s.p0[0]
  const ry = s.p1[1] - s.p0[1]
  const a = (rx * t1[1] - ry * t1[0]) / det
  const b = (t0[0] * ry - t0[1] * rx) / det
  if (a <= 0 || b <= 0) return null
  const ta = a * Math.hypot(...t0)
  const tb = b * Math.hypot(...t1)
  if (Math.max(ta, tb) / Math.min(ta, tb) > 2.2) return null // asymmetric: not a fillet
  const r = ((ta + tb) / 2) / Math.tan(turn / 2)
  // handle ratio: control-arm length / tangent length. A circular 90° arc is
  // 0.552; larger values (0.65–0.75) give a softer, squircle-like corner.
  const handle = s.type === "C" ? (Math.hypot(...t0) + Math.hypot(...t1)) / (ta + tb) : null
  return { r, handle }
}

// ---------------------------------------------------------------- shapes
// null for a shape that a browser does not draw: no points, or a radius, width or height of zero.
function shapeToSubs(node) {
  const n = (k, d = 0) => (node.attrs[k] === undefined ? d : numberOf(node.attrs[k], `${k} of <${node.tag}>`))
  const size = (k, d) => {
    const value = n(k, d)
    if (value < 0) throw new Error(`${k} of <${node.tag}> is negative`)
    return value
  }
  const tag = node.tag
  if (tag === "path") return parsePath(node.attrs.d || "")
  if (tag === "line") {
    const p0 = [n("x1"), n("y1")]
    const p1 = [n("x2"), n("y2")]
    return { subs: [{ start: p0, closed: false, segs: [{ type: "L", p0, p1 }] }], coords: [p0, p1] }
  }
  if (tag === "polyline" || tag === "polygon") {
    const v = (node.attrs.points || "").trim().split(/[\s,]+/).filter(Boolean).map((x) => numberOf(x, `points of <${tag}>`))
    if (v.length % 2) throw new Error(`points of <${tag}> has ${v.length} numbers; the last point has no y`)
    if (!v.length) return null
    const pts = []
    for (let k = 0; k < v.length; k += 2) pts.push([v[k], v[k + 1]])
    const segs = []
    for (let k = 1; k < pts.length; k++) segs.push({ type: "L", p0: pts[k - 1], p1: pts[k] })
    if (tag === "polygon" && pts.length > 2) segs.push({ type: "L", p0: pts[pts.length - 1], p1: pts[0] })
    return { subs: [{ start: pts[0], closed: tag === "polygon", segs }], coords: pts }
  }
  if (tag === "circle" || tag === "ellipse") {
    const cx = n("cx")
    const cy = n("cy")
    const rx = tag === "circle" ? size("r") : size("rx", size("ry"))
    const ry = tag === "circle" ? rx : size("ry", rx)
    if (!rx || !ry) return null
    const a = [cx + rx, cy]
    const b = [cx - rx, cy]
    const arc = (p0, p1) => ({ type: "A", p0, p1, rx, ry, rot: 0, large: 0, sweep: 1 })
    return { subs: [{ start: a, closed: true, segs: [arc(a, b), arc(b, a)], circle: { cx, cy, r: rx, ry } }], coords: [[cx, cy]] }
  }
  if (tag === "rect") {
    const x = n("x")
    const y = n("y")
    const w = size("width")
    const h = size("height")
    if (!w || !h) return null
    let rx = size("rx", size("ry"))
    let ry = size("ry", rx)
    rx = Math.min(rx, w / 2)
    ry = Math.min(ry, h / 2)
    const segs = []
    const P = (px, py) => [px, py]
    const L = (p0, p1) => segs.push({ type: "L", p0, p1 })
    const A = (p0, p1) => segs.push({ type: "A", p0, p1, rx, ry, rot: 0, large: 0, sweep: 1 })
    if (rx > 0) {
      L(P(x + rx, y), P(x + w - rx, y))
      A(P(x + w - rx, y), P(x + w, y + ry))
      L(P(x + w, y + ry), P(x + w, y + h - ry))
      A(P(x + w, y + h - ry), P(x + w - rx, y + h))
      L(P(x + w - rx, y + h), P(x + rx, y + h))
      A(P(x + rx, y + h), P(x, y + h - ry))
      L(P(x, y + h - ry), P(x, y + ry))
      A(P(x, y + ry), P(x + rx, y))
    } else {
      L(P(x, y), P(x + w, y))
      L(P(x + w, y), P(x + w, y + h))
      L(P(x + w, y + h), P(x, y + h))
      L(P(x, y + h), P(x, y))
    }
    return { subs: [{ start: segs[0].p0, closed: true, segs, rect: { x, y, w, h, rx, ry } }], coords: [[x, y], [x + w, y + h]] }
  }
  return null
}

const SHAPES = new Set(["path", "line", "polyline", "polygon", "circle", "ellipse", "rect"])
const INHERITED = ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "opacity", "fill-rule"]

// Walk the tree, inheriting paint and composing transforms.
export function collect(node, ctx, out, info) {
  for (const child of node.children) {
    if (child.tag === "defs" || child.tag === "clipPath" || child.tag === "mask" || child.tag === "title" || child.tag === "desc") {
      info.defs.add(child.tag)
      continue
    }
    const style = { ...ctx.style }
    for (const k of INHERITED) if (child.attrs[k] !== undefined) style[k] = child.attrs[k]
    if (child.attrs.style) for (const decl of child.attrs.style.split(";")) {
      const [k, v] = decl.split(":").map((x) => x && x.trim())
      if (k && INHERITED.includes(k)) style[k] = v
    }
    if (style["stroke-width"] !== undefined) style["stroke-width"] = numberOf(style["stroke-width"], `stroke-width of <${child.tag}>`)
    const m = child.attrs.transform ? mul(ctx.m, parseTransform(child.attrs.transform)) : ctx.m
    if (child.attrs.transform) info.transforms.push({ tag: child.tag, value: child.attrs.transform })
    if (child.attrs["clip-path"]) info.defs.add("clip-path")
    if (child.attrs.opacity !== undefined && parseFloat(child.attrs.opacity) < 1) info.markup.add(parseFloat(child.attrs.opacity) === 0 ? "hidden element (opacity=0)" : "partial opacity")
    if (child.attrs["fill-opacity"] !== undefined) info.markup.add("fill-opacity tint")
    if (child.attrs.style) info.markup.add("inline style")
    for (const k of ["fill", "stroke"]) {
      const v = child.attrs[k]
      if (v !== undefined && v !== "none" && v !== "currentColor") info.colours.add(v)
    }
    if (child.attrs.mask) info.defs.add("mask")
    info.elements[child.tag] = (info.elements[child.tag] || 0) + 1
    if (child.tag === "g") collect(child, { style, m }, out, info)
    else if (SHAPES.has(child.tag)) {
      const g = shapeToSubs(child)
      if (g) out.push({ tag: child.tag, style, m, ...g, attrs: child.attrs })
    }
  }
}

// ---------------------------------------------------------------- per glyph
const round = (v, p = 2) => (v === null || v === undefined || !Number.isFinite(v) ? v : Math.round(v * 10 ** p) / 10 ** p)
const onGrid = (v, q) => Math.abs(v / q - Math.round(v / q)) < 1e-3

/** `gaps: false` skips the search for the smallest gap, the slowest part; minGap is then null. */
export function measure(svgText, name = "", options = {}) {
  try {
    return measureDrawing(svgText, name, options)
  } catch (error) {
    throw new Error(`${name}: ${error.message}`, { cause: error })
  }
}

function measureDrawing(svgText, name, { gaps = true }) {
  const svg = parseXml(svgText)
  if (!svg) throw new Error("no <svg>")
  const vb = (svg.attrs.viewBox || "0 0 24 24").trim().split(/[\s,]+/).map(Number)
  const unit = 24 / vb[2] // native units -> 24-grid units
  const root = {}
  for (const k of INHERITED) if (svg.attrs[k] !== undefined) root[k] = svg.attrs[k]
  const style = { fill: "black", stroke: "none", "stroke-width": "1", "stroke-linecap": "butt", "stroke-linejoin": "miter", ...root }
  const toGrid = [unit, 0, 0, unit, -vb[0] * unit, -vb[1] * unit]
  const info = { elements: {}, transforms: [], defs: new Set(), markup: new Set(), colours: new Set() }
  for (const k of ["fill", "stroke"]) {
    const v = svg.attrs[k]
    if (v !== undefined && v !== "none" && v !== "currentColor") info.colours.add(v)
  }
  if (svg.attrs.style) info.markup.add("inline style on <svg>")
  if (Object.keys(svg.attrs).some((k) => k.startsWith("data-"))) info.markup.add("data-* attributes")
  if (!svg.attrs.width && !svg.attrs.height) info.markup.add("no width/height")
  const shapes = []
  collect(svg, { style, m: toGrid }, shapes, info)

  const strokeWidths = new Set()
  const caps = new Set()
  const joins = new Set()
  let strokedShapes = 0
  let filledShapes = 0
  const geo = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  const ink = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  const radii = []
  const handles = []
  let arcCorners = 0
  let curveCorners = 0
  const rectRadii = []
  const circleRadii = []
  let terminals = 0
  let openSubs = 0
  let closedSubs = 0
  let strokeLength = 0
  let filledArea = 0
  let coordsTotal = 0
  let coordsHalf = 0
  let coordsQuarter = 0
  const offGridSamples = []
  const parts = [] // sampled stroked subpaths for gap analysis
  const fills = [] // sampled filled regions (polygons) that cover paper
  let minStroke = Infinity
  let maxCorner = 0

  for (const sh of shapes) {
    const st = sh.style
    const stroked = st.stroke && st.stroke !== "none"
    const filled = st.fill && st.fill !== "none"
    // The paint a shape ends up with: a missing fill is black, not currentColor.
    for (const paint of [st.fill, st.stroke]) if (paint && paint !== "none" && paint !== "currentColor") info.colours.add(paint)
    const sc = scaleOf(sh.m)
    const sw = stroked ? parseFloat(st["stroke-width"]) * sc : 0
    if (stroked) {
      strokedShapes++
      strokeWidths.add(round(sw, 3))
      caps.add(st["stroke-linecap"])
      joins.add(st["stroke-linejoin"])
      minStroke = Math.min(minStroke, sw)
    }
    if (filled) filledShapes++
    // coordinates on grid (after transform, in 24 units)
    const coordMatrix = sh.m
    for (const c of sh.coords) {
      const [x, y] = apply(coordMatrix, c)
      for (const v of [x, y]) {
        coordsTotal++
        if (onGrid(v, 0.5)) coordsHalf++
        if (onGrid(v, 0.25)) coordsQuarter++
        else if (offGridSamples.length < 6) offGridSamples.push(round(v, 3))
      }
    }
    if (sh.subs.some((s) => s.rect)) {
      const r = sh.subs[0].rect
      if (r.rx > 0) rectRadii.push(round(r.rx * sc, 2))
    }
    if (sh.subs.some((s) => s.circle)) circleRadii.push(round(sh.subs[0].circle.r * sc, 2))
    for (const sub of sh.subs) {
      // A move without a line draws nothing. A closed one (M4 4Z) is a dot when it has a round cap.
      if (!sub.segs.length && !(sub.closed && stroked)) continue
      const tsub = {
        ...sub,
        start: apply(sh.m, sub.start),
        segs: sub.segs.map((s) => {
          const t = { ...s, p0: apply(sh.m, s.p0), p1: apply(sh.m, s.p1) }
          if (s.c) t.c = apply(sh.m, s.c)
          if (s.c1) {
            t.c1 = apply(sh.m, s.c1)
            t.c2 = apply(sh.m, s.c2)
          }
          if (s.type === "A") {
            t.rx = s.rx * sc
            t.ry = s.ry * sc
            delete t._g
            if (sh.m[0] * sh.m[3] - sh.m[1] * sh.m[2] < 0) t.sweep = s.sweep ? 0 : 1
            t.rot = s.rot + (Math.atan2(sh.m[1], sh.m[0]) * 180) / Math.PI
          }
          return t
        }),
      }
      if (sub.closed) closedSubs++
      else {
        openSubs++
        if (stroked) terminals += 2
      }
      for (const s of tsub.segs) {
        if (!sub.circle && !sub.rect) {
          const f = filletRadius(s)
          if (f && f.r < 9) {
            radii.push(round(f.r, 2))
            if (f.handle && Math.abs(Math.PI / 2 - angleBetween(...tangents(s))) < 0.2) handles.push(f.handle)
            if (f.arc) arcCorners++
            else curveCorners++
          }
        }
      }
      const { pts, length } = sampleSub(tsub, 0.2)
      for (const { p } of pts) {
        geo.x0 = Math.min(geo.x0, p[0])
        geo.y0 = Math.min(geo.y0, p[1])
        geo.x1 = Math.max(geo.x1, p[0])
        geo.y1 = Math.max(geo.y1, p[1])
        const h = sw / 2
        ink.x0 = Math.min(ink.x0, p[0] - h)
        ink.y0 = Math.min(ink.y0, p[1] - h)
        ink.x1 = Math.max(ink.x1, p[0] + h)
        ink.y1 = Math.max(ink.y1, p[1] + h)
      }
      if (stroked) {
        strokeLength += length
        parts.push({ pts, sw, closed: sub.closed, length })
      }
      const solid = filled && parseFloat(st["fill-opacity"] ?? "1") * parseFloat(st.opacity ?? "1") > 0.5
      if (solid && pts.length > 2) {
        fills.push(pts.map((q) => q.p))
        if (!stroked) parts.push({ pts, sw: 0, closed: true, length }) // fill edge counts for gaps
      }
      if (filled && (sub.closed || !stroked)) {
        // shoelace on samples
        let A = 0
        for (let k = 0; k < pts.length; k++) {
          const a = pts[k].p
          const b = pts[(k + 1) % pts.length].p
          A += a[0] * b[1] - b[0] * a[1]
        }
        filledArea += Math.abs(A) / 2
      }
    }
  }

  // Smallest gap between strokes: the clear space between two pieces of ink
  // that are separated by paper. A candidate pair (sample a, sample b) counts
  // only if the midpoint between them is not itself covered by ink, which
  // rejects the two legs of a corner and stroke crossings.
  const { minGap, minGapAt } = gaps ? smallestGap(parts, fills) : { minGap: null, minGapAt: null }

  const W = ink.x1 - ink.x0
  const H = ink.y1 - ink.y0
  const sws = [...strokeWidths].sort((a, b) => a - b)
  const inkArea = strokeLength * (sws.length ? sws.reduce((s, v) => s + v, 0) / sws.length : 0) + filledArea
  const paint = strokedShapes && filledShapes ? "mixed" : filledShapes ? "fill" : "stroke"
  const rawStrokeWidth = svg.attrs["stroke-width"] ? Number(svg.attrs["stroke-width"]) : null
  const rawVb = svg.attrs.viewBox || ""

  return {
    name,
    viewBox: rawVb,
    unit: round(unit, 4),
    rootPaint: { fill: svg.attrs.fill ?? null, stroke: svg.attrs.stroke ?? null, strokeWidth: rawStrokeWidth },
    paint,
    strokeWidths: sws,
    caps: [...caps],
    joins: [...joins],
    elements: info.elements,
    transforms: info.transforms,
    defs: [...info.defs],
    markup: [...info.markup],
    colours: [...info.colours],
    subpaths: { open: openSubs, closed: closedSubs },
    terminals,
    geometryBox: [round(geo.x0), round(geo.y0), round(geo.x1), round(geo.y1)],
    inkBox: [round(ink.x0), round(ink.y0), round(ink.x1), round(ink.y1)],
    inkSize: [round(W), round(H)],
    centre: [round((ink.x0 + ink.x1) / 2), round((ink.y0 + ink.y1) / 2)],
    geometrySize: [round(geo.x1 - geo.x0), round(geo.y1 - geo.y0)],
    // centre-line extent vs the 20u live area (2..22); 1.0 = spans the live area
    occupancy: round(Math.max(geo.x1 - geo.x0, geo.y1 - geo.y0) / 20, 3),
    padding: round(Math.min(ink.x0, ink.y0, 24 - ink.x1, 24 - ink.y1)),
    density: round(inkArea / 576, 3),
    filledArea: round(filledArea),
    strokeLength: round(strokeLength, 1),
    cornerRadii: [...new Set(radii)].sort((a, b) => a - b),
    cornerHandle: handles.length ? round(quantile(handles, 0.5), 3) : null,
    cornerConstruction: { arc: arcCorners, cubic: curveCorners },
    rectRadii,
    circleRadii,
    minGap: Number.isFinite(minGap) ? round(minGap) : null,
    minGapAt,
    grid: {
      coords: coordsTotal,
      half: round(coordsHalf / (coordsTotal || 1), 3),
      quarter: round(coordsQuarter / (coordsTotal || 1), 3),
      offGridSamples,
    },
  }
}

// Spatial-hash nearest-ink test over stroke samples.
const inside = (poly, x, y) => {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}
function smallestGap(parts, fills = []) {
  const cell = 1
  const grid = new Map()
  const key = (x, y) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`
  parts.forEach((part, pi) =>
    part.pts.forEach((s, si) => {
      const k = key(s.p[0], s.p[1])
      if (!grid.has(k)) grid.set(k, [])
      grid.get(k).push([pi, si])
    }),
  )
  const near = (x, y, r) => {
    const out = []
    const c0 = Math.floor((x - r) / cell)
    const c1 = Math.floor((x + r) / cell)
    const d0 = Math.floor((y - r) / cell)
    const d1 = Math.floor((y + r) / cell)
    for (let cx = c0; cx <= c1; cx++) for (let cy = d0; cy <= d1; cy++) for (const e of grid.get(`${cx},${cy}`) || []) out.push(e)
    return out
  }
  const covered = (x, y) => {
    if (fills.some((poly) => inside(poly, x, y))) return true
    for (const [pi, si] of near(x, y, 1.5)) {
      const s = parts[pi].pts[si].p
      if (Math.hypot(s[0] - x, s[1] - y) < parts[pi].sw / 2 + 0.02) return true
    }
    return false
  }
  let minGap = Infinity
  let minGapAt = null
  const LIMIT = 1.6 // only gaps narrower than this matter for the report
  parts.forEach((A, a) => {
    A.pts.forEach((pa) => {
      for (const [b, j] of near(pa.p[0], pa.p[1], LIMIT + 2)) {
        const B = parts[b]
        if (b < a) continue
        const pb = B.pts[j]
        const half = (A.sw + B.sw) / 2
        if (a === b) {
          let along = Math.abs(pb.at - pa.at)
          if (A.closed) along = Math.min(along, A.length - along)
          if (along < half * 2 + 0.5) continue
        }
        const dist = Math.hypot(pa.p[0] - pb.p[0], pa.p[1] - pb.p[1])
        const gap = dist - half
        if (gap <= 0.02 || gap >= minGap || gap > LIMIT) continue
        // A counter or channel faces both strokes squarely; the tapering white
        // inside an acute junction (arrowheads, chevrons) does not. Round caps
        // face every direction, so terminals skip the test.
        const ux = (pb.p[0] - pa.p[0]) / dist
        const uy = (pb.p[1] - pa.p[1]) / dist
        const square = (q) => q.end || Math.abs(q.t[0] * ux + q.t[1] * uy) < 0.34
        if (!square(pa) || !square(pb)) continue
        // probe the middle of the clear space, between the two ink edges
        const off = A.sw / 2 + gap / 2
        const mx = pa.p[0] + ux * off
        const my = pa.p[1] + uy * off
        if (covered(mx, my)) continue
        // A real gap is a local minimum of the clearance: stepping along A in
        // either direction does not bring the ink closer. Inside a junction
        // wedge the clearance keeps shrinking toward the apex, so skip it.
        const dmin = (p) => {
          let m = Infinity
          for (const q of B.pts) {
            if (a === b) {
              let along = Math.abs(q.at - p.at)
              if (A.closed) along = Math.min(along, A.length - along)
              if (along < half * 2 + 0.5) continue
            }
            m = Math.min(m, Math.hypot(p.p[0] - q.p[0], p.p[1] - q.p[1]))
          }
          return m
        }
        const ia = A.pts.indexOf(pa)
        const here = dmin(pa)
        if ([A.pts[ia - 2], A.pts[ia + 2]].some((q) => q && dmin(q) < here - 0.03)) continue
        minGap = gap
        minGapAt = [round(mx, 1), round(my, 1)]
      }
    })
  })
  return { minGap, minGapAt }
}

// ---------------------------------------------------------------- library
export const THRESHOLDS = { minOccupancy: 0.79, heavyDensity: 0.39, lightDensity: 0.134, minGap: 1, minPadding: 0.9, maxCentreOffset: 0.75, minHalfGrid: 0.6 }

const mode = (arr) => {
  const c = new Map()
  for (const v of arr) c.set(v, (c.get(v) || 0) + 1)
  return [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
}
const quantile = (arr, q) => {
  const s = arr.filter(Number.isFinite).sort((a, b) => a - b)
  if (!s.length) return null
  const p = (s.length - 1) * q
  const lo = Math.floor(p)
  return s[lo] + (s[Math.ceil(p)] - s[lo]) * (p - lo)
}
const hist = (arr, bin = 0.5) => {
  const c = {}
  for (const v of arr) {
    const k = (Math.round(v / bin) * bin).toFixed(1)
    c[k] = (c[k] || 0) + 1
  }
  return Object.fromEntries(Object.entries(c).sort((a, b) => Number(a[0]) - Number(b[0])))
}

function isIdentityWrapper(t) {
  return /^translate\(0(\.0+)? 0(\.0+)?\) scale\(1(\.0+)?\)$/.test(t.value.trim())
}

export function audit(dir) {
  const files = readdirSync(dir).filter((f) => f.endsWith(".svg")).sort()
  let catalog = []
  const catPath = join(dir, "..", "icons.json")
  if (existsSync(catPath)) catalog = JSON.parse(readFileSync(catPath, "utf8"))
  const meta = new Map(catalog.map((c) => [c.name, c]))
  const glyphs = files.map((f) => {
    const name = basename(f, ".svg")
    const g = measure(readFileSync(join(dir, f), "utf8"), name)
    const c = meta.get(name)
    g.set = c?.set ?? null
    g.source = c?.source ?? null
    return g
  })

  const stroked = glyphs.filter((g) => g.paint !== "fill")
  const conv = {
    viewBox: mode(glyphs.map((g) => g.viewBox)),
    strokeWidth: mode(stroked.flatMap((g) => g.strokeWidths)),
    cap: mode(stroked.flatMap((g) => g.caps)),
    join: mode(stroked.flatMap((g) => g.joins)),
    paint: mode(glyphs.map((g) => g.paint)),
  }
  const authoredStroke = stroked.filter((g) => g.source === "authored")
  const lucideStroke = stroked.filter((g) => g.source === "lucide")
  const stats = (gs) => ({
    count: gs.length,
    occupancy: { p10: round(quantile(gs.map((g) => g.occupancy), 0.1)), median: round(quantile(gs.map((g) => g.occupancy), 0.5)), p90: round(quantile(gs.map((g) => g.occupancy), 0.9)) },
    padding: { p10: round(quantile(gs.map((g) => g.padding), 0.1)), median: round(quantile(gs.map((g) => g.padding), 0.5)) },
    density: { p10: round(quantile(gs.map((g) => g.density), 0.1), 3), median: round(quantile(gs.map((g) => g.density), 0.5), 3), p90: round(quantile(gs.map((g) => g.density), 0.9), 3) },
    halfGrid: round(quantile(gs.map((g) => g.grid.half), 0.5), 3),
    halfGridMean: round(gs.reduce((s, g) => s + g.grid.half, 0) / (gs.length || 1), 3),
    cornerRadii: hist(gs.flatMap((g) => g.cornerRadii)),
    rectRadii: hist(gs.flatMap((g) => g.rectRadii)),
    minGap: { p10: round(quantile(gs.map((g) => g.minGap).filter((v) => v !== null), 0.1)), median: round(quantile(gs.map((g) => g.minGap).filter((v) => v !== null), 0.5)) },
    terminals: { median: quantile(gs.map((g) => g.terminals), 0.5) },
    cornerHandle: round(quantile(gs.map((g) => g.cornerHandle).filter((v) => v !== null), 0.5), 3),
    cornerConstruction: gs.reduce((acc, g) => ({ arc: acc.arc + g.cornerConstruction.arc, cubic: acc.cubic + g.cornerConstruction.cubic }), { arc: 0, cubic: 0 }),
  })
  const bySource = { authored: stats(authoredStroke), lucide: stats(lucideStroke), all: stats(stroked) }
  const sets = [...new Set(glyphs.map((g) => g.set))]
  const bySet = Object.fromEntries(sets.map((s) => [s, stats(stroked.filter((g) => g.set === s))]))

  // Fixed thresholds, calibrated on the 2026-12-20 baseline (authored p10
  // occupancy 0.81, authored median density 0.244), so audits of later trees
  // stay comparable instead of drifting with the library's own statistics.
  const { minOccupancy: p10Occ, heavyDensity, lightDensity } = THRESHOLDS
  // flags
  for (const g of glyphs) {
    const f = []
    const w = (score, code, msg) => f.push({ score, code, msg })
    if (g.viewBox !== conv.viewBox) w(2, "viewbox", `viewBox "${g.viewBox}" (library uses "${conv.viewBox}")`)
    if (g.paint !== "fill") {
      const off = g.strokeWidths.filter((s) => Math.abs(s - conv.strokeWidth) > 0.05)
      if (off.length) w(3, "stroke", `effective stroke ${off.join("/")}u on the 24 grid (library ${conv.strokeWidth}u)`)
      if (g.strokeWidths.length > 1) w(2, "stroke-mix", `mixes stroke widths ${g.strokeWidths.join(", ")}`)
      if (g.caps.some((c) => c !== conv.cap)) w(2, "cap", `linecap ${g.caps.join("/")}`)
      if (g.joins.some((j) => j !== conv.join)) w(2, "join", `linejoin ${g.joins.join("/")}`)
    }
    if (g.paint === "fill") w(1, "filled", "solid-fill glyph in a stroke library (check it is an intended state or mark)")
    if (g.paint === "mixed") w(0.5, "mixed-paint", "mixes stroke and solid fill")
    const scaleWrap = g.transforms.filter((t) => {
      const m = t.value.match(/scale\(([^)]*)\)/)
      return m && m[1].trim().split(/[\s,]+/).map(Number).some((v) => Math.abs(Math.abs(v) - 1) > 1e-3)
    })
    const idWrap = g.transforms.filter(isIdentityWrapper)
    const nudge = g.transforms.filter((t) => /^translate\([^)]*\) scale\(1(\.0+)?\)$/.test(t.value.trim()) && !isIdentityWrapper(t))
    if (scaleWrap.length) w(3, "scale-wrapper", `<g transform="${scaleWrap[0].value}"> rescales upstream geometry (stroke & radii no longer on grid)`)
    else if (nudge.length) w(1.5, "nudge-wrapper", `<g transform="${nudge[0].value}"> optical nudge wrapper instead of redrawn geometry`)
    if (idWrap.length) w(0.5, "identity-wrapper", "identity <g transform> wrapper (dead markup)")
    if (/^-/.test(g.viewBox.trim())) w(2, "viewbox-zoom", "negative-origin viewBox used to rescale the drawing")
    if (g.defs.length) w(1, "defs", `uses ${g.defs.join(", ")}`)
    if (g.colours.length) w(3, "colour", `hard-coded paint ${g.colours.slice(0, 3).join(", ")} (glyphs must inherit currentColor)`)
    if (g.markup.length) w(g.markup.some((m) => /hidden|style/.test(m)) ? 2 : 0.5, "markup", `non-canonical markup: ${g.markup.join(", ")}`)
    if (g.padding < THRESHOLDS.minPadding) w(2.5, "edge", `ink reaches ${g.padding}u from the canvas edge (keep ≥1u; live area 2–22)`)
    if (g.occupancy < p10Occ) w(2, "small", `centre-line only ${g.geometrySize.join("×")}u (occupancy ${g.occupancy} < ${p10Occ}, i.e. under ${p10Occ * 20}u)`)
    if (Math.abs(g.centre[0] - 12) > THRESHOLDS.maxCentreOffset || Math.abs(g.centre[1] - 12) > THRESHOLDS.maxCentreOffset) w(1, "off-centre", `ink centre at ${g.centre.join(",")} (≥0.75u off 12,12)`)
    if (g.paint === "stroke" && g.density > heavyDensity) w(1.5, "heavy", `ink density ${g.density} > ${heavyDensity} (reads heavier than the family)`)
    if (g.paint === "stroke" && g.density < lightDensity) w(1.5, "light", `ink density ${g.density} < ${lightDensity} (reads lighter; expected for single-stroke glyphs)`)
    if (g.minGap !== null && g.minGap < THRESHOLDS.minGap) w(g.minGap < 0.6 ? 2.5 : 1.5, "tight-gap", `clear gap ${g.minGap}u near ${g.minGapAt} (<1u closes up at 16 px)`)
    if (g.grid.half < THRESHOLDS.minHalfGrid && g.grid.coords > 4) w(1.5, "off-grid", `${Math.round(g.grid.half * 100)}% of coordinates on the 0.5u grid (e.g. ${g.grid.offGridSamples.slice(0, 3).join(", ")})`)
    const rs = [...g.cornerRadii, ...g.rectRadii].filter((r) => r >= 0.4 && r <= 6)
    const distinct = [...new Set(rs.map((r) => Math.round(r * 2) / 2))]
    if (distinct.length >= 4) w(1, "radii-mix", `${distinct.length} distinct corner radii (${distinct.sort((a, b) => a - b).join(", ")})`)
    if (g.source === "lucide") w(0.5, "lucide", "inherited Lucide drawing (different corner/grid habits than authored glyphs)")
    g.flags = f
    g.score = round(f.reduce((s, x) => s + x.score, 0), 2)
  }
  const outliers = glyphs
    .filter((g) => g.score > 0)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .map((g) => ({ name: g.name, set: g.set, source: g.source, score: g.score, flags: g.flags.map((x) => x.code), reasons: g.flags.map((x) => x.msg) }))

  const flagCounts = {}
  for (const g of glyphs) for (const fl of g.flags) flagCounts[fl.code] = (flagCounts[fl.code] || 0) + 1

  return {
    generated: new Date().toISOString().slice(0, 10),
    dir: dir.replace(ROOT + "/", ""),
    count: glyphs.length,
    conventions: conv,
    counts: {
      sets: Object.fromEntries(sets.map((s) => [s, glyphs.filter((g) => g.set === s).length])),
      paint: { stroke: glyphs.filter((g) => g.paint === "stroke").length, fill: glyphs.filter((g) => g.paint === "fill").length, mixed: glyphs.filter((g) => g.paint === "mixed").length },
      viewBoxes: Object.fromEntries([...new Set(glyphs.map((g) => g.viewBox))].map((v) => [v, glyphs.filter((g) => g.viewBox === v).length])),
      strokeWidths: hist(stroked.flatMap((g) => g.strokeWidths), 0.05),
      elements: glyphs.reduce((acc, g) => {
        for (const [k, v] of Object.entries(g.elements)) acc[k] = (acc[k] || 0) + v
        return acc
      }, {}),
      transforms: glyphs.filter((g) => g.transforms.length).length,
      flags: flagCounts,
    },
    bySource,
    bySet,
    outliers,
    glyphs,
  }
}

// ---------------------------------------------------------------- markdown
export function toMarkdown(r, top = 30) {
  const L = []
  const kv = (o) => Object.entries(o).map(([k, v]) => `${k}: ${v}`).join(" · ")
  L.push(`# Icon library audit`, "")
  L.push(`Generated by \`node scripts/audit-icons.mjs\` from \`${r.dir}/\` (${r.count} glyphs). All lengths in 24-grid units (u); 1u = 0.67 px at 16 px.`, "")
  L.push(`## Dominant conventions`, "")
  L.push(`- viewBox \`${r.conventions.viewBox}\`, paint \`${r.conventions.paint}\`, stroke ${r.conventions.strokeWidth}u, cap \`${r.conventions.cap}\`, join \`${r.conventions.join}\``)
  L.push(`- Sets: ${kv(r.counts.sets)}`)
  L.push(`- Paint: ${kv(r.counts.paint)}`)
  L.push(`- viewBoxes: ${kv(r.counts.viewBoxes)}`)
  L.push(`- Effective stroke widths on the 24 grid: ${kv(r.counts.strokeWidths)}`)
  L.push(`- Elements: ${kv(r.counts.elements)}; glyphs with transforms: ${r.counts.transforms}`)
  L.push("")
  L.push(`## Authored vs Lucide-inherited (stroked glyphs)`, "")
  L.push(`| metric | authored | lucide | all |`, `| --- | --- | --- | --- |`)
  const S = r.bySource
  const row = (label, f) => L.push(`| ${label} | ${f(S.authored)} | ${f(S.lucide)} | ${f(S.all)} |`)
  row("count", (s) => s.count)
  row("occupancy p10 / median / p90 (of 20u live area)", (s) => `${s.occupancy.p10} / ${s.occupancy.median} / ${s.occupancy.p90}`)
  row("min padding p10 / median", (s) => `${s.padding.p10} / ${s.padding.median}`)
  row("ink density p10 / median / p90", (s) => `${s.density.p10} / ${s.density.median} / ${s.density.p90}`)
  row("coords on 0.5u grid (mean)", (s) => `${Math.round(s.halfGridMean * 100)}%`)
  row("smallest gap p10 / median", (s) => `${s.minGap.p10} / ${s.minGap.median}`)
  row("open terminals (median)", (s) => s.terminals.median)
  row("90° corner handle ratio (median; circle = 0.552)", (s) => s.cornerHandle)
  row("path corners drawn as arc / cubic", (s) => `${s.cornerConstruction.arc} / ${s.cornerConstruction.cubic}`)
  L.push("")
  L.push(`Fillet radii found in paths (0.5u bins):`, "")
  for (const k of ["authored", "lucide"]) L.push(`- ${k}: ${kv(S[k].cornerRadii)}`)
  L.push(`- rect rx (all): ${kv(S.all.rectRadii)}`)
  L.push("")
  L.push(`## By set`, "")
  L.push(`| set | n | occupancy median | density median | 0.5u grid | gap p10 |`, `| --- | --- | --- | --- | --- | --- |`)
  for (const [k, s] of Object.entries(r.bySet)) L.push(`| ${k} | ${s.count} | ${s.occupancy.median} | ${s.density.median} | ${Math.round(s.halfGridMean * 100)}% | ${s.minGap.p10} |`)
  L.push("")
  L.push(`## Flag counts`, "", kv(r.counts.flags), "")
  L.push(`## Top ${top} outliers`, "")
  L.push(`| # | glyph | set | score | reasons |`, `| --- | --- | --- | --- | --- |`)
  r.outliers.slice(0, top).forEach((o, i) => L.push(`| ${i + 1} | ${o.name} | ${o.set}/${o.source} | ${o.score} | ${o.reasons.join("; ")} |`))
  L.push("")
  return L.join("\n")
}

// ---------------------------------------------------------------- main
// The address of a module is its real path, so a checkout that is reached through a link needs the real path here too.
if (existsSync(process.argv[1] ?? "") && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opt = parseArgs(process.argv.slice(2))
  const report = audit(opt.dir)
  const md = toMarkdown(report, opt.top)
  if (opt.json) writeFileSync(opt.json, JSON.stringify(report, null, 2) + "\n")
  if (opt.md) writeFileSync(opt.md, md + "\n")
  if (!opt.json && !opt.md) process.stdout.write(md + "\n")
  else console.error(`audited ${report.count} glyphs → ${[opt.json, opt.md].filter(Boolean).join(", ")}`)
}
