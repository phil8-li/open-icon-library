#!/usr/bin/env node
// Threads-direction specimen generator.
//
//   node skills/icon-direction-threads/scripts/build-specimens.mjs [outDir]
//
// Every glyph below is ORIGINAL geometry authored on our 24-unit grid from the
// measured principles in ../references/principles.md (no reference path data).
// Helpers produce exact tangent-arc rounded polygons and continuous-corner
// ("squircle") containers so radii stay consistent across the family.
import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))
const outDir = resolve(process.argv[2] || join(here, "../../../site/directions/threads"))

const n = (v) => {
  const r = Math.round(v * 100) / 100
  return Object.is(r, -0) ? "0" : String(r)
}
const pt = (p) => `${n(p[0])} ${n(p[1])}`
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]
const add = (a, b) => [a[0] + b[0], a[1] + b[1]]
const mul = (a, k) => [a[0] * k, a[1] * k]
const len = (a) => Math.hypot(a[0], a[1])
const unit = (a) => mul(a, 1 / len(a))

// Corner of a rounded polygon: tangent points + arc command.
function corner(prev, p, next, r) {
  if (!r) return { t1: p, t2: p, arc: "" }
  const u1 = unit(sub(prev, p))
  const u2 = unit(sub(next, p))
  const theta = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])))
  const t = r / Math.tan(theta / 2)
  const t1 = add(p, mul(u1, t))
  const t2 = add(p, mul(u2, t))
  const din = sub(p, prev)
  const dout = sub(next, p)
  const sweep = din[0] * dout[1] - din[1] * dout[0] > 0 ? 1 : 0
  return { t1, t2, arc: `A${n(r)} ${n(r)} 0 0 ${sweep} ${pt(t2)}` }
}

/** Closed polygon with a radius per vertex ([x, y, r]). */
export function roundPoly(vs) {
  const P = vs.map((v) => [v[0], v[1]])
  const c = vs.map((v, i) => corner(P[(i - 1 + P.length) % P.length], P[i], P[(i + 1) % P.length], v[2] || 0))
  let d = `M${pt(c[0].t2)}`
  for (let i = 1; i <= P.length; i++) {
    const k = c[i % P.length]
    d += `L${pt(k.t1)}${k.arc}`
  }
  return d + "Z"
}

/** Open polyline with a radius per interior vertex. */
export function roundLine(vs) {
  const P = vs.map((v) => [v[0], v[1]])
  let d = `M${pt(P[0])}`
  for (let i = 1; i < P.length - 1; i++) {
    const k = corner(P[i - 1], P[i], P[i + 1], vs[i][2] || 0)
    d += `L${pt(k.t1)}${k.arc}`
  }
  return d + `L${pt(P[P.length - 1])}`
}

/**
 * Continuous-corner rectangle. k = corner extent (where the straight edge
 * starts, measured from the centerline corner); c = control-point fraction
 * (0.4477 = circular arc; smaller = squarer shoulder, softer entry).
 */
export function squircle(x0, y0, x1, y1, k, c = 0.24) {
  const q = k * c
  return (
    `M${n(x0 + k)} ${n(y0)}H${n(x1 - k)}C${n(x1 - q)} ${n(y0)} ${n(x1)} ${n(y0 + q)} ${n(x1)} ${n(y0 + k)}` +
    `V${n(y1 - k)}C${n(x1)} ${n(y1 - q)} ${n(x1 - q)} ${n(y1)} ${n(x1 - k)} ${n(y1)}` +
    `H${n(x0 + k)}C${n(x0 + q)} ${n(y1)} ${n(x0)} ${n(y1 - q)} ${n(x0)} ${n(y1 - k)}` +
    `V${n(y0 + k)}C${n(x0)} ${n(y0 + q)} ${n(x0 + q)} ${n(y0)} ${n(x0 + k)} ${n(y0)}Z`
  )
}

const polar = (cx, cy, r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)]

// ---- shared parts -------------------------------------------------------
const C = 2 // regular stroke (F3)
const SQ = { x0: 2.5, y0: 2.5, x1: 21.5, y1: 21.5, k: 6.2 } // container: ink 1.5..22.5
const container = squircle(SQ.x0, SQ.y0, SQ.x1, SQ.y1, SQ.k)

// Home: doorless soft pentagon (F11). Base r4, eaves r2.4, apex r3.
const houseD = roundPoly([
  [2.5, 21.3, 4.6],
  [2.5, 11.1, 2.4],
  [12, 2.0, 3.4],
  [21.5, 11.1, 2.4],
  [21.5, 21.3, 4.6],
])

// Heart: wider than tall, plump lobes, softened tip (F14).
const heartD =
  "M12 7.2C10.7 4.8 8.9 3.6 7 3.6C4.2 3.6 2.2 5.8 2.2 9C2.2 12.6 5.2 16.2 10.8 21" +
  "C11.5 21.6 12.5 21.6 13.2 21C18.8 16.2 21.8 12.6 21.8 9C21.8 5.8 19.8 3.6 17 3.6C15.1 3.6 13.3 4.8 12 7.2Z"

// Conversation bubble: near-full circle, tail as an L-corner at lower-right (F15).
const BC = [11.6, 11.6]
const BR = 9.6
const bRight = polar(BC[0], BC[1], BR, 38)
const bBottom = polar(BC[0], BC[1], BR, 76)
const bubbleD = `M${pt(bRight)}A${BR} ${BR} 0 1 0 ${pt(bBottom)}L20.5 21.7Z`

// Repost loop: two counter-rotating arcs with L-bracket heads (F16).
const RC = [12, 12]
const RR = 9.2
function repostD() {
  // Mirrored vs the measured reference: brackets at upper-RIGHT and lower-LEFT,
  // arcs sweep counter-clockwise, radius 9.2, shorter arcs (wider gaps).
  const a0 = polar(RC[0], RC[1], RR, 335)
  const a1 = polar(RC[0], RC[1], RR, 200)
  const b0 = polar(RC[0], RC[1], RR, 155)
  const b1 = polar(RC[0], RC[1], RR, 20)
  const armV = 5
  const armH = 3.5
  return (
    `M${pt([a0[0], a0[1] - armV])}V${n(a0[1])}H${n(a0[0] - armH)}` +
    `M${pt(a0)}A${RR} ${RR} 0 0 0 ${pt(a1)}` +
    `M${pt([b0[0], b0[1] + armV])}V${n(b0[1])}H${n(b0[0] + armH)}` +
    `M${pt(b0)}A${RR} ${RR} 0 0 0 ${pt(b1)}`
  )
}

// Pencil on a 45-degree axis (F28): local frame -> grid.
function pencil() {
  const O = [3.5, 20.5]
  const dir = [Math.SQRT1_2, -Math.SQRT1_2]
  const perp = [Math.SQRT1_2, Math.SQRT1_2]
  const L = 22
  const w = 2.7
  const g = (x, y) => add(add(O, mul(dir, x)), mul(perp, y))
  const body = roundPoly([
    [...g(0, 0), 0.6],
    [...g(5, -w), 0.4],
    [...g(L, -w), 2],
    [...g(L, w), 2],
    [...g(5, w), 0.4],
  ])
  const nib = roundPoly([[...g(0, 0), 0.6], [...g(5, -w), 0.3], [...g(5, w), 0.3]])
  const tip = `M${pt(g(5, -w))}L${pt(g(5, w))}`
  const band = `M${pt(g(L - 4.6, -w))}L${pt(g(L - 4.6, w))}`
  return [body, tip + band, nib]
}

// Quote marks inside the bubble (F30, inferred).
const quoteMark = (cx, cy) => [
  `<circle cx="${n(cx)}" cy="${n(cy)}" r="1.2" fill="currentColor" stroke="none"/>`,
  `<path d="M${n(cx + 1.2)} ${n(cy)}c0 1.4-.6 2.4-1.7 2.9"/>`,
]

// ---- glyph table --------------------------------------------------------
const p = (d, extra = "") => `<path d="${d}"${extra}/>`
const FILL = ' fill="currentColor"'
const SOLID = ' fill="currentColor" stroke="none"'
const [pencilBody, pencilLines, pencilNib] = pencil()

const glyphs = {
  home: [p(houseD)],
  "home-filled": [p(houseD, FILL)],
  search: [`<circle cx="10.8" cy="10.8" r="8.4"/>`, p("M16.9 16.9L21.2 21.2")],
  // Active search = heavier 3u ring, not a solid disc (F12). Outer edge held.
  "search-filled": [`<circle cx="10.8" cy="10.8" r="7.9" stroke-width="3"/>`, p("M16.5 16.5L20.8 20.8", ' stroke-width="3"')],
  heart: [p(heartD)],
  "heart-filled": [p(heartD, FILL)],
  message: [p(bubbleD)],
  send: [
    p(roundPoly([
      [0.9, 1, 2.1],
      [23.4, 12, 2],
      [0.9, 23, 2.1],
      [4.8, 12, 1],
    ])),
    p("M5.6 12H12.8"),
  ],
  plus: [p("M12 3V21M3 12H21")],
  bell: [
    p(
      "M12 3.9C8.9 3.9 6.9 6.1 6.5 9L6 12.6C5.8 14 5 15.3 4.1 16.3C3.4 17.2 4.1 18.3 5.3 18.3H18.7" +
        "C19.9 18.3 20.6 17.2 19.9 16.3C19 15.3 18.2 14 18 12.6L17.5 9C17.1 6.1 15.1 3.9 12 3.9Z",
    ),
    p("M12 2.4V3.9"),
    // Clapper welded to the rim as a closed half-disc (F24).
    p("M9.4 18.3A2.6 2.6 0 0 0 14.6 18.3Z", FILL),
  ],
  user: [`<circle cx="12" cy="6.5" r="3.9"/>`, p("M3.6 21.3C4.3 17.6 6.3 15.2 9.2 15H14.8C17.7 15.2 19.7 17.6 20.4 21.3")],
  "user-filled": [
    `<circle cx="12" cy="6.5" r="3.9"${FILL}/>`,
    p("M3.8 20C4.6 17.3 6.5 15.2 9.2 15H14.8C17.5 15.2 19.4 17.3 20.2 20C20.5 20.9 20 21.4 19.1 21.4H4.9C4 21.4 3.5 20.9 3.8 20Z", FILL),
  ],
  // Settings = squircle + sliders, never a gear (F23). Horizontal rails are our own variation.
  settings: [p(container), p("M7.5 9H16.5M14.2 7.25V10.75M7.5 15H16.5M9.8 13.25V16.75")],
  bookmark: [p(roundPoly([[4.6, 2.3, 4.2], [19.4, 2.3, 4.2], [19.4, 22.6, 1.5], [12, 16.4, 1], [4.6, 22.6, 1.5]]))],
  "bookmark-filled": [p(roundPoly([[4.6, 2.3, 4.2], [19.4, 2.3, 4.2], [19.4, 22.6, 1.5], [12, 16.4, 1], [4.6, 22.6, 1.5]]), FILL)],
  camera: [
    p(roundPoly([
      [2.5, 6.6, 3.2],
      [7.4, 6.6, 1],
      [8.8, 4, 1.2],
      [15.2, 4, 1.2],
      [16.6, 6.6, 1],
      [21.5, 6.6, 3.2],
      [21.5, 20.4, 3.6],
      [2.5, 20.4, 3.6],
    ])),
    `<circle cx="12" cy="13.2" r="3.4"/>`,
  ],
  // Transport glyphs are solid by default (F26).
  play: [p(roundPoly([[4.2, 1.8, 2.6], [23.6, 12, 2.4], [4.2, 22.2, 2.6]]), FILL)],
  image: [p(container), `<circle cx="16.2" cy="7.8" r="1.5"${SOLID}/>`, p("M2.5 13.1C6.4 11.4 9.9 12.7 12.5 15C15 17.2 18.3 17.7 21.5 16")],
  // Nib is solid so its tiny counter never fills in at 16 px.
  pencil: [p(pencilBody), p(pencilLines), p(pencilNib, FILL)],
  more: [4.4, 12, 19.6].map((x) => `<circle cx="${x}" cy="12" r="1.8"${SOLID}/>`),
  close: [p("M5.5 5.5L18.5 18.5M18.5 5.5L5.5 18.5")],
  // ---- Threads extras ----
  repost: [p(repostD())],
  reposted: [p(repostD()), p("M8.9 12.4L11 14.5L15.1 10.4")],
  quote: [p(bubbleD), ...quoteMark(8.4, 10.3), ...quoteMark(14.2, 10.3)],
  menu: [p("M3.5 7.2H20.5M3.5 16.8H20.5")],
  insights: [p(container), p("M7.5 16.5V14M12 16.5V11M16.5 16.5V8")],
  // Floating flap chevron (never touching the walls) is our deviation.
  inbox: [p(squircle(2.4, 4, 21.6, 20, 4.8)), p("M6.6 8.8L11 11.9C11.6 12.3 12.4 12.3 13 11.9L17.4 8.8")],
}

mkdirSync(outDir, { recursive: true })
for (const [id, els] of Object.entries(glyphs)) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" ` +
    `stroke-width="${C}" stroke-linecap="round" stroke-linejoin="round">${els.join("")}</svg>\n`
  writeFileSync(join(outDir, `${id}.svg`), svg)
}
console.log(`wrote ${Object.keys(glyphs).length} glyphs to ${outDir}`)
