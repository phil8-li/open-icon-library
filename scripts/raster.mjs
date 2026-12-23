// Draw a glyph into an exact black-and-white bitmap and measure its ink, without a browser.
//
// The canvas is 960 x 960 for the 24-unit grid (1u = 40 cells), because 960 divides by every size we check.
// All masters use round caps and joins, so a stroke is a chain of capsules and a fill is a scan-line polygon.
// Anything this file cannot draw exactly throws: a wrong picture would give a wrong verdict without a warning.
// A cell is ink when its centre is inside the shape. That puts the area of a curve within 0.2%, and of a 2u line at 45 degrees
// within 0.5%, because every row of such a line rounds the same way.
//
// "Ink" here is area, not perception. docs/OPTICS.md says what the numbers mean and what they do not.
import { collect, parseXml, sampleSub } from "./audit-icons.mjs"

export const GRID = 960
/** Sizes in px (1x) that the library promises to be legible at. */
export const SIZES = Object.freeze([12, 16, 20, 24, 32, 48, 64])
const U = GRID / 24
const CURVE_STEP = 0.1 // u between samples on a curve; the chord error on a 1u radius is about 0.001u
const FARTHEST = 100 * GRID // cells from the canvas corner; a point beyond this is a mistake, and rounding would move the picture

/**
 * Limits for one size. `light`: the least paper a counter must show in its best pixel. `join`: the ink level at which
 * two parts may first touch, exclusive. 16 and 20 px are the sizes that toolbars use, so they carry a margin:
 * a browser flattens curves in its own way and can move one pixel past the 50% line.
 */
export const legibilityLimits = (size) => size === 16 || size === 20 ? { light: 0.55, join: 0.4 } : { light: 0.5, join: 0.505 }
export const isLegible = ({ light, join }, size) => {
  const limit = legibilityLimits(size)
  return light >= limit.light && join < limit.join
}

// ---------------------------------------------------------------- drawing
const TAGS = new Set(["svg", "g", "path", "line", "polyline", "polygon", "circle", "ellipse", "rect"])
const ATTRIBUTES = new Set([
  "xmlns", "viewBox", "width", "height", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "fill-rule",
  "transform", "d", "points", "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry",
])
const OPACITY = new Set(["opacity", "fill-opacity", "stroke-opacity"])

function assertDrawable(node, root = false) {
  if (!TAGS.has(node.tag) || (node.tag === "svg") !== root) throw new Error(`raster: <${node.tag}> is not supported; draw the shape itself`)
  for (const [key, value] of Object.entries(node.attrs)) {
    if (OPACITY.has(key) && Number(value) === 1) continue
    if (!ATTRIBUTES.has(key) && !key.startsWith("data-")) throw new Error(`raster: ${key}="${value}" on <${node.tag}> is not supported; express it in the geometry`)
  }
  if (root && node.attrs.transform) throw new Error("raster: transform on <svg> is not supported; put it on a <g>")
  for (const child of node.children) assertDrawable(child)
}

function apply(m, [x, y]) {
  const point = [(m[0] * x + m[2] * y + m[4]) * U, (m[1] * x + m[3] * y + m[5]) * U]
  if (!point.every((v) => Math.abs(v) <= FARTHEST)) throw new RangeError(`raster: the point ${x},${y} is too far from the canvas`)
  return point
}

function fillRow(bits, y, x0, x1) {
  // A cell is ink when its centre is inside [x0, x1).
  const from = Math.max(0, Math.ceil(x0 - 0.5))
  const to = Math.min(GRID, Math.ceil(x1 - 0.5))
  if (from < to) bits.fill(1, y * GRID + from, y * GRID + to)
}

// A capsule is convex, so one interval per row describes it: two discs and the box between them.
function capsule(bits, a, b, r) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  const nx = length ? (-(b[1] - a[1]) / length) * r : 0
  const ny = length ? ((b[0] - a[0]) / length) * r : 0
  const box = [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]
  const top = Math.max(0, Math.ceil(Math.min(a[1], b[1]) - r - 0.5))
  const bottom = Math.min(GRID - 1, Math.floor(Math.max(a[1], b[1]) + r - 0.5))
  for (let row = top; row <= bottom; row++) {
    const y = row + 0.5
    let x0 = Infinity
    let x1 = -Infinity
    for (const [cx, cy] of [a, b]) {
      const half = r * r - (y - cy) * (y - cy)
      if (half < 0) continue
      x0 = Math.min(x0, cx - Math.sqrt(half))
      x1 = Math.max(x1, cx + Math.sqrt(half))
    }
    if (length) for (let k = 0; k < 4; k++) {
      const [px, py] = box[k]
      const [qx, qy] = box[(k + 1) % 4]
      if (py <= y === qy <= y) continue
      const x = px + ((y - py) / (qy - py)) * (qx - px)
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
    }
    if (x0 < x1) fillRow(bits, row, x0, x1)
  }
}

// A fill that is thinner than one cell can fall between the cell centres and vanish.
function assertThick(points, tag) {
  const low = [Infinity, Infinity]
  const high = [-Infinity, -Infinity]
  for (const point of points) for (const axis of [0, 1]) {
    low[axis] = Math.min(low[axis], point[axis])
    high[axis] = Math.max(high[axis], point[axis])
  }
  const thin = Math.min(high[0] - low[0], high[1] - low[1])
  if (thin > 0 && thin < 1) throw new Error(`raster: the fill of <${tag}> is ${(thin / U).toFixed(3)}u thin; draw a stroke or a fill of ${1 / U}u or more`)
}

function polygon(bits, outlines, evenodd) {
  const rows = new Map()
  for (const points of outlines) points.forEach((b, k) => {
    const a = points[(k || points.length) - 1]
    const [low, high] = a[1] < b[1] ? [a, b] : [b, a]
    const last = Math.min(GRID - 1, Math.ceil(high[1] - 0.5) - 1)
    for (let row = Math.max(0, Math.ceil(low[1] - 0.5)); row <= last; row++) {
      const x = low[0] + ((row + 0.5 - low[1]) / (high[1] - low[1])) * (high[0] - low[0])
      if (!rows.has(row)) rows.set(row, [])
      rows.get(row).push([x, low === a ? 1 : -1])
    }
  })
  for (const [row, crossings] of rows) {
    crossings.sort((p, q) => p[0] - q[0])
    let winding = 0
    for (let k = 0; k + 1 < crossings.length; k++) {
      winding += crossings[k][1]
      if (evenodd ? k % 2 === 0 : winding) fillRow(bits, row, crossings[k][0], crossings[k + 1][0])
    }
  }
}

/** Uint8Array(GRID * GRID), row by row, 1 = ink. Throws for anything that is not a plain round-capped drawing. */
export function rasterize(svgText) {
  const svg = parseXml(svgText)
  if (!svg) throw new Error("raster: no <svg>")
  assertDrawable(svg, true)
  const box = (svg.attrs.viewBox ?? "0 0 24 24").trim().split(/[\s,]+/).map(Number)
  if (box.length !== 4 || !box.every(Number.isFinite) || !(box[2] > 0) || box[2] !== box[3]) throw new Error(`raster: viewBox "${svg.attrs.viewBox}" is not a square`)
  const unit = 24 / box[2]
  const style = { fill: "black", stroke: "none", "stroke-width": "1", "stroke-linecap": "butt", "stroke-linejoin": "miter", "fill-rule": "nonzero" }
  for (const key of Object.keys(style)) if (svg.attrs[key] !== undefined) style[key] = svg.attrs[key]
  const shapes = []
  const info = { elements: {}, transforms: [], defs: new Set(), markup: new Set(), colours: new Set() }
  collect(svg, { style, m: [unit, 0, 0, unit, -box[0] * unit, -box[1] * unit] }, shapes, info)

  const bits = new Uint8Array(GRID * GRID)
  for (const { subs, style: paint, m, tag } of shapes) {
    const [across, down] = [Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])]
    const scale = Math.max(across, down) // the finer step wins when a transform stretches one axis
    const even = Math.abs(across - down) < 1e-6 && Math.abs(m[0] * m[2] + m[1] * m[3]) < 1e-6
    // A move without a line draws nothing. A closed one (M4 4Z) is a dot when it has a round cap.
    const drawn = subs.filter((sub) => sub.segs.length || sub.closed)
    const outlines = drawn.map((sub) => (sub.segs.length ? sub.segs : [{ type: "L", p0: sub.start, p1: sub.start }]).map((segment) =>
      (segment.type === "L" ? [segment.p0, segment.p1] : sampleSub({ segs: [segment], closed: false }, CURVE_STEP / scale).pts.map((s) => s.p)).map((p) => apply(m, p))))
    if (paint.fill !== "none" && paint.stroke === "none") assertThick(outlines.flat(2), tag)
    if (paint.fill !== "none") polygon(bits, outlines.map((segments) => segments.flat()), paint["fill-rule"] === "evenodd")
    if (paint.stroke === "none") continue
    if (!even) throw new Error(`raster: <${tag}> has a stroke under a transform that does not keep its shape`)
    if (paint["stroke-linecap"] !== "round" || paint["stroke-linejoin"] !== "round") throw new Error(`raster: <${tag}> has a ${paint["stroke-linecap"]} cap and a ${paint["stroke-linejoin"]} join; only round is supported`)
    const radius = (parseFloat(paint["stroke-width"]) * scale * U) / 2
    if (!(radius >= 0)) throw new Error(`raster: stroke-width="${paint["stroke-width"]}" is not a number`)
    if (radius) for (const segments of outlines) for (const points of segments) for (let k = 1; k < points.length; k++) capsule(bits, points[k - 1], points[k], radius)
  }
  return bits
}

// ---------------------------------------------------------------- regions
// Runs of equal cells per row, joined with union-find: ink parts with 8 neighbours, paper with 4. One pass per bitmap,
// kept for all sizes. The cache holds a bitmap only as long as the caller does; do not change a bitmap after a measurement.
const cache = new WeakMap()
function regions(bits) {
  if (!(bits instanceof Uint8Array) || bits.length !== GRID * GRID) throw new RangeError(`raster: expected a Uint8Array of ${GRID * GRID} cells, got ${bits?.length}`)
  const known = cache.get(bits)
  if (known) return known
  const runs = []
  const parent = []
  const find = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  // Four cells at a time: most of a drawing is long runs. A view that starts between two words needs a copy first.
  const aligned = bits.byteOffset % 4 ? new Uint8Array(bits) : bits
  const words = new Uint32Array(aligned.buffer, aligned.byteOffset, bits.length / 4)
  let start = 0 // first run of the row above
  for (let y = 0; y < GRID; y++) {
    const row = y * GRID
    const first = runs.length
    let above = start
    for (let i = row, stop = row + GRID; i < stop;) {
      const ink = bits[i]
      const same = ink * 0x01010101
      const from = i++
      while (i < stop) {
        if (i % 4 === 0 && words[i / 4] === same) i += 4
        else if (bits[i] === ink) i++
        else break
      }
      const id = runs.length
      const x0 = from - row
      const x1 = i - row
      runs.push({ ink, y, x0, x1 })
      parent.push(id)
      while (above < first && runs[above].x1 < x0) above++
      for (let k = above; k < first && runs[k].x0 <= x1; k++) {
        const other = runs[k]
        if (other.ink === ink && other.x0 < x1 + ink && x0 < other.x1 + ink) parent[find(id)] = find(k)
      }
    }
    start = first
  }
  const byRoot = new Map()
  runs.forEach((run, id) => {
    const root = find(id)
    let region = byRoot.get(root)
    if (!region) byRoot.set(root, (region = { ink: run.ink === 1, area: 0, outside: false, runs: [] }))
    region.area += run.x1 - run.x0
    region.outside ||= run.y === 0 || run.y === GRID - 1 || run.x0 === 0 || run.x1 === GRID
    region.runs.push(run)
  })
  const all = [...byRoot.values()]
  const result = { parts: all.filter((r) => r.ink), enclosed: all.filter((r) => !r.ink && !r.outside), shares: new Map() }
  cache.set(bits, result)
  return result
}

/** Call visit(pixel, cells) for every pixel of a size x size picture that a region touches. */
function eachPixel(region, size, visit) {
  const cell = GRID / size
  for (const { y, x0, x1 } of region.runs) {
    const row = Math.floor(y / cell) * size
    for (let column = Math.floor(x0 / cell); column * cell < x1; column++) {
      visit(row + column, Math.min(x1, (column + 1) * cell) - Math.max(x0, column * cell))
    }
  }
}

function shareAt(bits, size) {
  if (!Number.isInteger(size) || size < 1 || GRID % size) throw new RangeError(`raster: size ${size} must be a whole number that divides ${GRID}`)
  const { parts, shares } = regions(bits)
  let share = shares.get(size)
  if (!share) {
    share = new Float64Array(size * size)
    for (const part of parts) eachPixel(part, size, (pixel, cells) => { share[pixel] += cells })
    const cell = GRID / size
    for (let i = 0; i < share.length; i++) share[i] /= cell * cell
    shares.set(size, share)
  }
  return share
}

// ---------------------------------------------------------------- measurements
/** Exact share of ink per pixel at one size: Float64Array(size * size), 0 to 1. */
export function downsample(bits, size) {
  return shareAt(bits, size).slice()
}

/** Ink coverage of the canvas (0 to 1) and the centre of the ink mass, in u from 12,12. An empty drawing has centre 0,0. */
export function inkStats(bits) {
  let area = 0
  let sumX = 0
  let sumY = 0
  for (const part of regions(bits).parts) for (const { y, x0, x1 } of part.runs) {
    area += x1 - x0
    sumX += ((x0 + x1) / 2) * (x1 - x0)
    sumY += (y + 0.5) * (x1 - x0)
  }
  return { coverage: area / (GRID * GRID), center: area ? [sumX / area / U - 12, sumY / area / U - 12] : [0, 0] }
}

/** Areas of the enclosed pieces of paper, in square units, smallest first. */
export function holes(bits) {
  return regions(bits).enclosed.map((region) => region.area / (U * U)).sort((a, b) => a - b)
}

/**
 * What survives at one size on a 1x screen.
 * light: for each counter of 1 square unit or more, the paper in its lightest pixel, counting pixels that are at least a
 *   quarter inside the counter. The value of the worst counter; 1 when there is no counter.
 * join: the ink level at which two separate parts first touch, sides or corners; 0 when they never do.
 */
export function legibility(bits, size) {
  const share = shareAt(bits, size)
  const { parts, enclosed } = regions(bits)
  const cell = GRID / size
  let light = 1
  for (const counter of enclosed) {
    if (counter.area < U * U) continue
    const cells = new Map()
    eachPixel(counter, size, (pixel, count) => cells.set(pixel, (cells.get(pixel) ?? 0) + count))
    let best = 0
    for (const [pixel, count] of cells) if (count >= (cell * cell) / 4) best = Math.max(best, 1 - share[pixel])
    light = Math.min(light, best)
  }
  let join = 0
  if (parts.length > 1) {
    const owner = new Int32Array(share.length).fill(-1)
    parts.forEach((part, id) => eachPixel(part, size, (pixel) => {
      if (owner[pixel] >= 0 && owner[pixel] !== id) join = Math.max(join, share[pixel])
      owner[pixel] = id
    }))
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const p = y * size + x
      if (owner[p] < 0) continue
      for (const [dx, dy] of [[1, 0], [-1, 1], [0, 1], [1, 1]]) {
        if (x + dx < 0 || x + dx >= size || y + dy >= size) continue
        const q = p + dy * size + dx
        if (owner[q] >= 0 && owner[q] !== owner[p]) join = Math.max(join, Math.min(share[p], share[q]))
      }
    }
  }
  return { light, join }
}
