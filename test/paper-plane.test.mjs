import { Node } from "../scripts/lib/story-node.mjs"
import contract from "./fixtures/contract-0.1.0.json" with { type: "json" }
// The two paper planes, and the three icons that stand next to them in a navigation bar.
//
// These tests measure the drawings; they hold no picture snapshot. Every failure names the icon and the consumer that is
// wrong, because one drawing reaches a user in many ways: the SVG file, icons.json, React, the sprite and the site.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"
import * as react from "@phil8-li/open-icon-library/react"
import { createSprite, spriteSymbol } from "../sprite.mjs"
import { parsePath, parseXml, sampleSub } from "../scripts/audit-icons.mjs"
import { foldReleases, readCurrentDrawings } from "../scripts/build-history.mjs"
import { GRID, downsample, holes, inkStats, isLegible, legibility, rasterize } from "../scripts/raster.mjs"
import { STORIES } from "../site/engine/stories/directional.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const read = (file) => readFileSync(join(ROOT, file), "utf8")
const icons = JSON.parse(read("icons.json"))
const catalog = new Map(icons.map((icon) => [icon.name, icon]))

const SIZES = [16, 20, 24, 32]
const DPRS = [1, 2]
const THEMES = {
  light: { ink: [26, 26, 26], paper: [255, 255, 255] },
  dark: { ink: [245, 245, 245], paper: [17, 17, 17] },
  blue: { ink: [255, 255, 255], paper: [26, 115, 232] },
  amber: { ink: [0, 0, 0], paper: [249, 171, 0] },
}
const DRAWING = {
  "paper-plane": "M6.9 13 3.1 9.4A3.15 3.15 0 0 1 5.1 3.5L19.5 3.52A3.15 3.15 0 0 1 22.04 8L14.55 20.4A3.15 3.15 0 0 1 9.1 19.6L6.9 13ZM6.9 13L15.8 8",
  "paper-plane-filled": "M6.355 12.444L2.422 8.677A3.608 3.608 0 0 1 4.923 2.463L20.003 2.488A3.608 3.608 0 0 1 23.098 7.939L15.334 20.997A3.608 3.608 0 0 1 8.734 20.035L7.27 14.224L16.473 9.004A1 1 0 0 0 15.486 7.265L6.355 12.444Z",
}
const ALIASES = {
  home: ["Home"],
  "paper-plane": ["PaperPlaneIcon"],
  "paper-plane-filled": ["PaperPlaneFilledIcon"],
  bell: ["Bell"],
  search: ["Search", "SearchIcon"],
}
const IDS = Object.keys(ALIASES)
// The middle of the open crease of the filled plane, from its mouth at the outer edge to its round inner end.
const CREASE = { mouth: [6.8125, 13.334], end: [15.4, 8.45] }

/** Fail once with every problem, so that one run names every icon and consumer that is wrong. */
const none = (problems, what) => assert.equal(problems.length, 0, `${what}:\n${problems.map((line) => `  - ${line}`).join("\n")}\n`)

// ---------------------------------------------------------------- consumers
const ATTRIBUTE = { viewBox: "viewBox" }
const kebab = (key) => ATTRIBUTE[key] ?? key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
const LEFT_OUT = new Set(["children", "focusable", "aria-hidden", "data-rtl", "ref"])
function markup({ type, props }) {
  const attributes = Object.entries(props).filter(([key, value]) => !LEFT_OUT.has(key) && value !== undefined).map(([key, value]) => ` ${kebab(key)}="${value}"`)
  return `<${type}${attributes.join("")}>${[props.children ?? []].flat(3).map(markup).join("")}</${type}>`
}
const renderReact = (Icon, props) => markup(Icon.render(props, null))
const fromSymbol = (symbol) => symbol.replace(/^<symbol id="[^"]*"/, "<svg").replace(/<\/symbol>$/, "</svg>")
const symbolIn = (file, name) => {
  const found = read(file).match(new RegExp(`<symbol id="icon-${name}"[\\s\\S]*?</symbol>`))?.[0]
  assert.ok(found, `${file}: no symbol icon-${name}`)
  return fromSymbol(found)
}

/** Every way a user can get the drawing, as [consumer, svg markup]. */
async function consumersOf(name) {
  const icon = catalog.get(name)
  const list = [
    [`svg/${name}.svg`, read(`svg/${name}.svg`).trim()],
    ["icons.json svg", icon.svg],
    [`sprite.svg #icon-${name}`, symbolIn("sprite.svg", name)],
    ["sprite.mjs spriteSymbol()", fromSymbol(spriteSymbol("x", icon.svg))],
    ["sprite.mjs spriteSymbol({ cssStroke })", fromSymbol(spriteSymbol("x", icon.svg, { cssStroke: true }))],
  ]
  if (read("site/confusions.html").includes(`id="icon-${name}"`)) list.push([`site/confusions.html #icon-${name}`, symbolIn("site/confusions.html", name)])
  const { default: direct } = await import(`@phil8-li/open-icon-library/icons/${name}`)
  list.push([`icons/${name} default`, renderReact(direct, {})])
  for (const alias of icon.aliases) {
    for (const size of SIZES) list.push([`react ${alias} size=${size}`, renderReact(react[alias], { size })])
    list.push([`react ${alias} strokeWidth=3`, renderReact(react[alias], { strokeWidth: 3 })])
    list.push([`react ${alias} absoluteStrokeWidth`, renderReact(react[alias], { size: 16, absoluteStrokeWidth: true })])
  }
  return list
}

// ---------------------------------------------------------------- measurement
const U = GRID / 24
const cellAt = (bits, [x, y]) => bits[Math.floor(y * U) * GRID + Math.floor(x * U)]
const along = ({ mouth, end }, n = 21) => Array.from({ length: n }, (_, k) => mouth.map((v, axis) => v + ((end[axis] - v) * k) / (n - 1)))
const degrees = ([x0, y0], [x1, y1]) => (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI
const middle = (a, b) => a.map((v, axis) => (v + b[axis]) / 2)
const flat = (svg) => parseXml(svg).children.map(({ tag, attrs }) => ({ tag, attrs }))
const pathData = (svg) => [...svg.matchAll(/\sd="([^"]*)"/g)].map((match) => match[1])
const pictures = new Map()
const bitsOf = (svg) => pictures.get(svg) ?? pictures.set(svg, rasterize(svg)).get(svg)

/**
 * The colours a screen shows: each paint of each shape goes over the ones below it, with the exact cover of each pixel.
 * A white line that hides ink stays white here, so it cannot pass for an opening on a dark or a coloured surface.
 */
function paint(svg, px, { ink, paper }) {
  const NAMED = { currentColor: ink, white: [255, 255, 255], "#fff": [255, 255, 255], "#ffffff": [255, 255, 255] }
  const root = parseXml(svg)
  const canvas = Array.from({ length: px * px }, () => paper.slice())
  for (const { tag, attrs } of root.children) {
    const own = { fill: "black", stroke: "none", ...root.attrs, ...attrs }
    for (const part of ["fill", "stroke"]) {
      if (own[part] === "none") continue
      const colour = NAMED[own[part]]
      assert.ok(colour, `the test cannot paint ${part}="${own[part]}"`)
      const shape = { ...own, fill: "none", stroke: "none", [part]: "black" }
      for (const key of ["xmlns", "width", "height", "viewBox"]) delete shape[key]
      const layer = `<svg viewBox="${root.attrs.viewBox}"><${tag}${Object.entries(shape).map(([k, v]) => ` ${k}="${v}"`).join("")}></${tag}></svg>`
      const cover = downsample(rasterize(layer), px)
      canvas.forEach((pixel, i) => { if (cover[i]) for (let c = 0; c < 3; c++) pixel[c] += (colour[c] - pixel[c]) * cover[i] })
    }
  }
  return canvas
}
const distance = (a, b) => Math.hypot(...a.map((v, c) => v - b[c]))

/** How much of the surface shows through the crease at its darkest point: 1 = the surface itself, 0 = nothing. */
function creaseShows(svg, px, theme) {
  const canvas = paint(svg, px, theme)
  return Math.min(...along(CREASE).map(([x, y]) => {
    const [column, row] = [x, y].map((v) => Math.min(px - 1, Math.floor((v * px) / 24)))
    // The crease leans, so its clearest pixel can sit one row away from the axis.
    return Math.max(...[-1, 0, 1].map((step) => 1 - distance(canvas[(row + step) * px + column], theme.paper) / distance(theme.ink, theme.paper)))
  }))
}

/** The two edges of the notch in the solid contour, from its small round inner end. Null when the contour has no notch. */
function notch(d) {
  for (const { segs } of parsePath(d).subs) {
    const k = segs.findIndex((seg) => seg.type === "A" && Math.abs(seg.rx - 1) < 0.01)
    if (k > 0 && segs[k + 1]) return { mouth: middle(segs[k - 1].p0, segs[k + 1].p1), end: middle(segs[k].p0, segs[k].p1) }
  }
  return null
}
/** The free line inside the outline: the last open piece of the drawing. */
function innerLine(svg) {
  const sub = pathData(svg).flatMap((d) => parsePath(d).subs).filter((s) => s.segs.length && !s.closed).at(-1)
  return sub && { mouth: sub.start, end: sub.segs.at(-1).p1 }
}

// ---------------------------------------------------------------- the filled plane
test("paper-plane-filled is a fill without a stroke in every consumer", async () => {
  const problems = []
  for (const [consumer, svg] of await consumersOf("paper-plane-filled")) {
    const root = parseXml(svg).attrs
    if (root.fill !== "currentColor") problems.push(`paper-plane-filled | ${consumer} | fill is ${root.fill}, not currentColor`)
    if (root.stroke !== "none") problems.push(`paper-plane-filled | ${consumer} | stroke is ${root.stroke}, not none`)
    if (root["stroke-width"] !== undefined) problems.push(`paper-plane-filled | ${consumer} | stroke-width ${root["stroke-width"]} on a drawing without a stroke`)
    for (const { tag, attrs } of flat(svg)) if (attrs.fill || attrs.stroke) problems.push(`paper-plane-filled | ${consumer} | <${tag}> has its own paint (${attrs.fill ?? attrs.stroke})`)
  }
  none(problems, "forced or extra paint")
})

test("the crease of paper-plane-filled is an opening to the outside in every consumer", async () => {
  const problems = []
  for (const [consumer, svg] of await consumersOf("paper-plane-filled")) {
    const drawn = svg.replace(/var\(--icon-stroke, ([\d.]+)\)/, "$1")
    const bits = bitsOf(drawn)
    const points = along(CREASE)
    const ink = points.filter((point) => cellAt(bits, point)).length
    if (ink) problems.push(`paper-plane-filled | ${consumer} | ${ink} of ${points.length} points on the crease are ink`)
    // An opening that does not reach the outside would be a hole.
    if (holes(bits).some((area) => area > 0.01)) problems.push(`paper-plane-filled | ${consumer} | the crease is a closed hole`)
  }
  none(problems, "the crease is not transparent")
})

test("the surface shows through the crease at 16, 20, 24 and 32 px, 1x and 2x, on light, dark and coloured surfaces", async () => {
  const problems = []
  const drawings = [["react PaperPlaneFilledIcon", (size) => renderReact(react.PaperPlaneFilledIcon, { size })], ["sprite.svg #icon-paper-plane-filled", () => symbolIn("sprite.svg", "paper-plane-filled")]]
  for (const [consumer, draw] of drawings) for (const size of SIZES) for (const dpr of DPRS) for (const [name, theme] of Object.entries(THEMES)) {
    const shows = creaseShows(draw(size), size * dpr, theme)
    if (shows < 0.8) problems.push(`paper-plane-filled | ${consumer} | ${size} px at ${dpr}x on ${name}: ${(shows * 100).toFixed(0)}% of the surface shows, 80% needed`)
  }
  none(problems, "the crease closes")
})

test("the crease check rejects a white line and a surface-coloured line", () => {
  // The same plane without its notch, and a line painted over it. This is what the filled plane must never be.
  const masked = (colour) => `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-linecap="round" stroke-linejoin="round"><path d="M6.8 13.3L2.422 8.677A3.608 3.608 0 0 1 4.923 2.463L20.003 2.488A3.608 3.608 0 0 1 23.098 7.939L15.334 20.997A3.608 3.608 0 0 1 8.734 20.035Z"></path><path d="M6.8125 13.334L15.98 8.13" fill="none" stroke="${colour}" stroke-width="2"></path></svg>`
  assert.ok(creaseShows(masked("white"), 24, THEMES.light) > 0.8, "a white line looks open on white: one light surface proves nothing")
  for (const name of ["dark", "blue", "amber"]) assert.ok(creaseShows(masked("white"), 24, THEMES[name]) < 0.8, `a white line passed on ${name}`)
  assert.ok(along(CREASE).every((point) => cellAt(rasterize(masked("white")), point)), "the raster must count a white line as ink")
})

// ---------------------------------------------------------------- the outline plane
test("paper-plane is one round 2u line, and its inner line ends inside the wing", async () => {
  const problems = []
  for (const [consumer, svg] of await consumersOf("paper-plane")) {
    const root = parseXml(svg).attrs
    for (const [key, value] of [["fill", "none"], ["stroke", "currentColor"], ["stroke-linecap", "round"], ["stroke-linejoin", "round"]]) {
      if (root[key] !== value) problems.push(`paper-plane | ${consumer} | ${key} is ${root[key]}, not ${value}`)
    }
    const line = innerLine(svg)
    const drawn = svg.replace(/var\(--icon-stroke, ([\d.]+)\)/, "$1").replace(/stroke-width="[\d.]+"/, 'stroke-width="2"')
    const wings = holes(bitsOf(drawn)).filter((area) => area >= 1).length
    // A line that reaches the nose cuts the inside into two parts.
    if (!line) problems.push(`paper-plane | ${consumer} | there is no inner line`)
    else if (wings !== 1) problems.push(`paper-plane | ${consumer} | the inner line ends at ${line.end} and cuts the inside into ${wings} parts`)
    if (cellAt(bitsOf(drawn), [20, 6.1])) problems.push(`paper-plane | ${consumer} | there is ink at the middle of the nose, 20,6.1`)
  }
  none(problems, "the outline differs from its rule")
})

test("the inner line of paper-plane keeps clear of the outline at every size", () => {
  const problems = []
  const svg = catalog.get("paper-plane").svg
  const contour = pathData(svg).flatMap((d) => parsePath(d).subs).filter((sub) => sub.closed).flatMap((sub) => sampleSub(sub, 0.05).pts.map((s) => s.p))
  const { end } = innerLine(svg)
  const gap = Math.min(...contour.map((p) => Math.hypot(p[0] - end[0], p[1] - end[1]))) - 2
  if (gap < 2) problems.push(`paper-plane | svg/paper-plane.svg | ${gap.toFixed(2)}u of paper between the end of the inner line and the outline, 2u needed`)
  // The least paper between the end of the line and the nose, on the way that the line points.
  const [dx, dy] = [Math.cos(-0.5118), Math.sin(-0.5118)]
  for (const size of SIZES) for (const dpr of DPRS) {
    const px = size * dpr
    const share = downsample(bitsOf(svg), px)
    const best = Math.max(...Array.from({ length: 30 }, (_, k) => {
      const [x, y] = [end[0] + dx * (1 + k * 0.1), end[1] + dy * (1 + k * 0.1)].map((v) => Math.min(px - 1, Math.floor((v * px) / 24)))
      return 1 - share[y * px + x]
    }))
    if (best < 0.8) problems.push(`paper-plane | ${size} px at ${dpr}x | ${(best * 100).toFixed(0)}% paper in the best pixel in front of the inner line, 80% needed`)
  }
  none(problems, "the inner line touches the nose")
})

// ---------------------------------------------------------------- the pair
test("the planes are the published drawings, byte for byte in every consumer", async () => {
  const problems = []
  for (const [name, d] of Object.entries(DRAWING)) for (const [consumer, svg] of await consumersOf(name)) {
    const data = pathData(svg)
    if (data.length !== 1 || data[0] !== d) problems.push(`${name} | ${consumer} | old geometry: ${data.join(" + ")}`)
  }
  none(problems, "a consumer has other geometry")
})

test("a switch between outline and filled keeps the crease, the nose and the visual centre in place", () => {
  const problems = []
  const outline = catalog.get("paper-plane").svg
  const filled = catalog.get("paper-plane-filled").svg
  const line = innerLine(outline)
  const opening = pathData(filled).map(notch).find(Boolean)
  if (!opening) problems.push("paper-plane-filled | svg/paper-plane-filled.svg | the contour has no notch, so no crease is visible")
  else {
    const turn = Math.abs(degrees(line.mouth, line.end) - degrees(opening.mouth, opening.end))
    if (turn > 0.5) problems.push(`paper-plane, paper-plane-filled | the crease turns ${turn.toFixed(2)}° on a switch, 0.5° at most`)
    for (const [part, limit] of [["mouth", 0.5], ["end", 0.5]]) {
      const moved = Math.hypot(...line[part].map((v, axis) => v - opening[part][axis]))
      if (moved > limit) problems.push(`paper-plane, paper-plane-filled | the ${part} of the crease moves ${moved.toFixed(2)}u on a switch, ${limit}u at most`)
    }
  }
  const heading = (degrees(line.mouth, line.end) * Math.PI) / 180
  if (Math.abs(heading * 180 / Math.PI + 29.5) > 1) problems.push(`paper-plane | the crease points at ${(heading * 180 / Math.PI).toFixed(1)}°, not at the nose at -29.5°`)
  const front = (svg) => {
    const bits = bitsOf(svg)
    let far = -Infinity
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (bits[y * GRID + x]) far = Math.max(far, (x + 0.5) * Math.cos(heading) + (y + 0.5) * Math.sin(heading))
    return far / U
  }
  const nose = Math.abs(front(outline) - front(filled))
  if (nose > 0.5) problems.push(`paper-plane, paper-plane-filled | the nose moves ${nose.toFixed(2)}u on a switch, 0.5u at most`)
  const [a, b] = [outline, filled].map((svg) => inkStats(bitsOf(svg)).center)
  // The supplied outline reaches 0.92u farther left than the solid, which puts 0.76u between the two centres.
  if (Math.max(...a.map((v, axis) => Math.abs(v - b[axis]))) > 0.8) problems.push(`paper-plane, paper-plane-filled | the visual centre moves from ${a.map((v) => v.toFixed(2))} to ${b.map((v) => v.toFixed(2))}, 0.8u at most`)
  none(problems, "the pair is not aligned")
})

test("the planes need no 16 px master: size 16 draws the normal one, and it stays readable", () => {
  const problems = []
  const drawings = readCurrentDrawings(ROOT)
  for (const name of Object.keys(DRAWING)) {
    const icon = catalog.get(name)
    if (drawings.has(`${name}@16`) || icon.compactSvg) problems.push(`${name} | svg/compact/ | there is a 16 px master`)
    const [small, normal] = [16, 24].map((size) => pathData(renderReact(react[icon.aliases[0]], { size })).join())
    if (small !== normal) problems.push(`${name} | react size=16 | draws other geometry than size=24`)
    if (createSprite(icons, [name], { compact: true }).includes("-16\"")) problems.push(`${name} | createSprite({ compact }) | adds a -16 symbol`)
    for (const size of SIZES) if (!isLegible(legibility(bitsOf(icon.svg), size), size)) problems.push(`${name} | ${size} px | a counter closes or two parts touch`)
  }
  // The reason to have no compact master is that the crease is open at 16 px. If that ends, draw one.
  const shows = creaseShows(catalog.get("paper-plane-filled").svg, 16, THEMES.light)
  if (shows < 0.8) problems.push(`paper-plane-filled | 16 px at 1x | ${(shows * 100).toFixed(0)}% of the surface shows through the crease, so 16 px needs its own master`)
  none(problems, "the fallback at 16 px does not work")
})

test("rtl mirrors both planes and keeps the crease open", () => {
  for (const [name, alias] of [["paper-plane", "PaperPlaneIcon"], ["paper-plane-filled", "PaperPlaneFilledIcon"]]) {
    const [normal, mirrored] = [false, true].map((rtl) => rasterize(renderReact(react[alias], { rtl })))
    const wrong = along(CREASE).filter(([x, y]) => cellAt(normal, [x, y]) !== cellAt(mirrored, [24 - x, y])).length
    assert.equal(wrong, 0, `${name} | react ${alias} rtl | ${wrong} points on the crease differ from the mirrored drawing`)
  }
  assert.ok(along(CREASE).every(([x, y]) => !cellAt(rasterize(renderReact(react.PaperPlaneFilledIcon, { rtl: true })), [24 - x, y])), "paper-plane-filled | react rtl | the crease is ink")
})

// ---------------------------------------------------------------- the send story on the site

test("paper-plane and paper-plane-filled unfold their wings along the crease in 380 ms with fixed nose and exact rest", () => {
  const problems = []
  for (const name of Object.keys(DRAWING)) {
    const story = STORIES[name]
    assert.equal(story.duration, 380, `${name}: duration must be 380 ms`)
    assert.equal(story.holds, false, `${name}: must be a one-shot`)
    const svg = new Node("svg")
    for (const { tag, attrs } of flat(catalog.get(name).svg)) svg.appendChild(new Node(tag, attrs))
    const path = svg.children[0]
    const restD = path.attrs.d
    let update
    story.animate(svg, { morph: ({ onUpdate }) => { update = onUpdate } })
    assert.equal(typeof update, "function", `${name}: must register a morph update`)

    // Frame 0 and final 380 ms must return byte-identically to the static master path
    update(0, 0)
    assert.equal(path.attrs.d, restD, `${name}: frame 0 must equal rest`)
    update(1, 380)
    assert.equal(path.attrs.d, restD, `${name}: frame 380 ms must equal rest`)

    // Peak pose at 150 ms must stay inside 24x24 and keep nose + inner crease fixed while unfolding wings
    update(150 / 380, 150)
    const peakD = path.attrs.d
    assert.notEqual(peakD, restD, `${name}: peak pose at 150 ms must move`)
    if (name === "paper-plane-filled") {
      assert.ok(peakD.includes("L16.473 9.004A1 1 0 0 0 15.486 7.265"), `${name}: inner crease tip must stay fixed`)
      const peakSvg = catalog.get(name).svg.replace(restD, peakD)
      const peakBits = bitsOf(peakSvg)
      // Open crease at mouth remains transparent (zero ink) at peak
      assert.equal(cellAt(peakBits, [6.9, 13.3]), 0, `${name}: open crease must stay transparent at peak`)
      assert.equal(holes(peakBits).some((area) => area > 0.01), false, `${name}: crease must stay open to outside`)
    } else {
      assert.ok(peakD.includes("L15.8 8"), `${name}: inner crease tip (15.8, 8) must stay fixed`)
    }

    // Check containment across the full 380 ms timeline
    const reach = name === "paper-plane" ? 1 : 0
    for (const ms of [0, 70, 115, 138, 150, 204, 290, 322, 380]) {
      update(ms / 380, ms)
      const pts = parsePath(path.attrs.d).subs.filter((sub) => sub.segs.length).flatMap((sub) => sampleSub(sub, 0.2).pts.map((s) => s.p))
      const minX = Math.min(...pts.map(([x]) => x)) - reach
      const maxX = Math.max(...pts.map(([x]) => x)) + reach
      const minY = Math.min(...pts.map(([, y]) => y)) - reach
      const maxY = Math.max(...pts.map(([, y]) => y)) + reach
      if (minX < 0 || maxX > 24 || minY < 0 || maxY > 24) {
        problems.push(`${name} @ ${ms} ms | ink leaves 24x24 box: x=[${minX.toFixed(2)}, ${maxX.toFixed(2)}] y=[${minY.toFixed(2)}, ${maxY.toFixed(2)}]`)
      }
    }
  }
  none(problems, "the unfolding paper-plane story failed geometry checks")
})

// ---------------------------------------------------------------- the neighbours
test("home, planes, bell and search: every consumer and alias carries the drawing of the master", async () => {
  const problems = []
  for (const name of IDS) {
    const icon = catalog.get(name)
    assert.deepEqual(icon.aliases, ALIASES[name], `${name}: React names`)
    const master = flat(read(`svg/${name}.svg`))
    for (const [consumer, svg] of await consumersOf(name)) {
      if (JSON.stringify(flat(svg)) !== JSON.stringify(master)) problems.push(`${name} | ${consumer} | differs from svg/${name}.svg`)
    }
    for (const alias of icon.aliases) if (react[alias] !== react[icon.aliases[0]]) problems.push(`${name} | react ${alias} | is another component than ${icon.aliases[0]}`)
  }
  none(problems, "a consumer differs from its master")
})

test("home keeps its doorway, normal and selected, at every size", () => {
  const { svg } = catalog.get("home")
  for (const [state, drawn] of [["normal", svg], ["selected", svg.replace('fill="none"', 'fill="currentColor"')]]) {
    const bits = bitsOf(drawn)
    for (let y = 16; y < 24; y += 0.25) assert.equal(cellAt(bits, [12, y]), 0, `home ${state}: ink in the doorway at 12,${y}`)
    for (const x of [9.5, 14.5]) assert.equal(cellAt(bits, [x, 18.5]), 1, `home ${state}: no door frame at ${x},18.5`)
    for (const size of SIZES) for (const dpr of DPRS) {
      const px = size * dpr
      const row = downsample(bits, px).subarray(Math.floor((18.5 * px) / 24) * px).subarray(0, px)
      const open = 1 - Math.min(...row.subarray(Math.floor((11 * px) / 24), Math.ceil((13 * px) / 24)))
      assert.ok(open >= 0.8, `home ${state} ${size} px at ${dpr}x: ${(open * 100).toFixed(0)}% paper in the doorway`)
    }
  }
})

test("bell keeps a clapper that can move alone, normal and selected", () => {
  const { svg } = catalog.get("bell")
  const paths = flat(svg)
  assert.equal(paths.length, 2, "bell: two elements")
  assert.deepEqual(paths.map(({ attrs }) => /z$/i.test(attrs.d)), [false, true], "bell: an open clapper, then a closed body")
  for (const [state, drawn] of [["normal", svg], ["selected", svg.replace(/<path (?=d="[^"]*Z")/, '<path fill="currentColor" ')]]) {
    for (const size of SIZES) assert.ok(isLegible(legibility(bitsOf(drawn), size), size), `bell ${state}: clapper and body touch at ${size} px`)
    assert.equal(cellAt(bitsOf(drawn), [12, 19]), 0, `bell ${state}: no gap between body and clapper`)
  }
})

test("search keeps an empty lens and a handle that ends at 21,21, normal and selected", () => {
  const { svg } = catalog.get("search")
  const [handle, lens] = flat(svg)
  assert.deepEqual([lens.tag, lens.attrs.cx, lens.attrs.cy, lens.attrs.r], ["circle", "10.5", "10.5", "8"])
  assert.deepEqual(parsePath(handle.attrs.d).subs[0].segs.at(-1).p1, [21, 21])
  for (const [state, drawn] of [["normal", svg], ["selected", svg.replace('stroke-width="2"', 'stroke-width="2.75"')]]) {
    const bits = bitsOf(drawn)
    const [area, ...more] = holes(bits)
    assert.ok(area > 120 && more.length === 0, `search ${state}: the lens has ${area}u² of paper and ${more.length} other holes`)
    for (const size of SIZES) for (const dpr of DPRS) {
      const px = size * dpr
      assert.equal(downsample(bits, px)[Math.floor((10.5 * px) / 24) * (px + 1)], 0, `search ${state} ${size} px at ${dpr}x: ink in the middle of the lens`)
    }
  }
})

// Redrawn to match the apparent size of their neighbours: docs/OPTICS.md, "Optical size".
const RESIZED = [
  "calendar", "ellipsis", "history", "image", "link-2", "loader-circle", "microphone", "microphone@16", "moon", "refresh-cw", "rotate-ccw", "source-link",
]

test("0.3.0 redraws the two planes and the resized icons only, adds three 16 px masters, and solids that need their stroke keep it", () => {
  const { releases } = JSON.parse(read("history.json"))
  const at = releases.findIndex((release) => release.version === "0.3.0")
  assert.deepEqual([Object.keys(releases[at].added).filter(id => contract.ids.includes(id.split("@")[0])), releases[at].removed], [["source-app-artifact@16", "users@16", "wifi-off@16"], []])
  assert.deepEqual(Object.keys(releases[at].redrawn), [...Object.keys(DRAWING), ...RESIZED].sort(), "history.json 0.3.0 redrawn")
  const { state } = foldReleases(releases, at - 1)
  const now = foldReleases(releases, at).state
  const other = [...state].filter(([id, digest]) => !DRAWING[id] && now.get(id) !== digest).map(([id]) => id)
  assert.deepEqual(other.sort(), RESIZED, "drawings that changed besides the planes")
  assert.equal([...state.keys()].filter((id) => !DRAWING[id]).length, 192, "173 other icons and 19 masters for 16 px")
  // Their centre line needs the stroke to reach the outer edge. A rule "filled means no stroke" would make them smaller.
  for (const [name, alias] of [["star-filled", "StarFilledIcon"], ["pin-filled", "PinFilledIcon"]]) {
    for (const [consumer, svg] of [["svg", read(`svg/${name}.svg`)], ["sprite.svg", symbolIn("sprite.svg", name)], ["react", renderReact(react[alias], {})]]) {
      const { stroke, "stroke-width": width } = parseXml(svg).attrs
      assert.deepEqual([stroke, width], ["currentColor", "2"], `${name} | ${consumer} | lost its stroke`)
    }
  }
})
