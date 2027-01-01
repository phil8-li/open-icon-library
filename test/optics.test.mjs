import contract from "./fixtures/contract-0.1.0.json" with { type: "json" }
import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"
import { measure } from "../scripts/audit-icons.mjs"
import { RULES, checkOptics, describe, masterId, readMasters } from "../scripts/check-optics.mjs"
import { GRID, SIZES, downsample, holes, inkStats, isLegible, legibility, legibilityLimits, rasterize } from "../scripts/raster.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const masters = readMasters(ROOT)
const exceptions = JSON.parse(readFileSync(join(ROOT, "scripts/optics-exceptions.json"), "utf8"))
const svgOf = (name, compact = false) => masters.find((m) => m.name === name && m.compact === compact).svg
const drawing = (body, { box = "0 0 24 24", root = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="${box}" ${root}>${body}</svg>`
const near = (actual, expected, share, message) =>
  assert.ok(Math.abs(actual - expected) <= expected * share, `${message}: ${actual} is not within ${share * 100}% of ${expected}`)
const area = (svg) => inkStats(rasterize(svg)).coverage * 576

test("every master passes every optics rule, or has a written exception", () => {
  const { findings, excused, rows } = checkOptics({ masters, exceptions })
  assert.deepEqual(findings.map(describe), [])
  assert.equal(rows.length, masters.length)
  assert.equal(excused.length, exceptions.length)
  for (const { name, compact } of masters) {
    const { legibility: seen } = rows.find((row) => row.id === masterId({ name, compact }))
    const hasSmall = masters.some((m) => m.compact && m.name === name)
    assert.deepEqual(Object.keys(seen).map(Number), SIZES.filter((size) => compact ? size <= 16 : !hasSmall || size > 16), `${masterId({ name, compact })}: sizes`)
  }
})

test("all 16 px masters share one root, and each belongs to a primary", () => {
  const root = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
  const small = masters.filter((m) => m.compact)
  assert.equal(small.filter(m => contract.ids.includes(m.name)).length, 22)
  for (const { name, svg } of small) {
    assert.ok(svg.startsWith(root), `${name}: root of the 16 px master`)
    assert.ok(masters.some((m) => m.name === name && !m.compact), `${name}: no primary drawing`)
  }
})

test("the 16 px masters of 0.3.0 clear the sizes that their primaries miss", async (t) => {
  // Each row: what the gate says about the primary alone. Before 0.3.0 each of these needed a written exception.
  for (const [name, misses] of [
    ["source-app-artifact", ["closed@12", "closed@16"]],
    ["users", ["merged@12"]],
    ["wifi-off", ["merged@16"]],
  ]) await t.test(name, () => {
    const primary = { name, compact: false, svg: svgOf(name) }
    const small = masters.find((m) => m.name === name && m.compact)
    assert.ok(small, `svg/compact/${name}.svg is missing`)
    const atSmall = ({ rule }) => /@(12|16)$/.test(rule)
    assert.deepEqual(checkOptics({ masters: [primary] }).findings.filter(atSmall).map((f) => f.rule), misses, "the primary alone")
    assert.deepEqual(checkOptics({ masters: [primary, small] }).findings.filter(atSmall), [], "with its 16 px master")
    assert.deepEqual(exceptions.filter((row) => row.glyph === `${name}@16` || (row.glyph === name && atSmall(row))), [], "no written exception is left at 12 or 16 px")

    // A pass by a hair is no reason for a second drawing, so the new one must keep a clear margin.
    const bits = rasterize(small.svg)
    for (const size of [12, 16]) {
      const { light, join } = legibility(bits, size)
      const limit = legibilityLimits(size)
      assert.ok(light >= limit.light + 0.2, `${size} px: light ${light}, limit ${limit.light}`)
      assert.ok(join <= limit.join - 0.1, `${size} px: join ${join}, limit ${limit.join}`)
    }
    // Stories find parts by position, on both drawings.
    const tags = (svg) => [...inside(svg).matchAll(/<([a-z]+)/g)].map(([, tag]) => tag)
    assert.deepEqual(tags(small.svg), tags(primary.svg), "the same elements in the same order")
  })
})

// ---------------------------------------------------------------- rasteriser
test("the rasteriser draws known shapes to within 0.2% of their exact area", () => {
  const solid = 'fill="currentColor"'
  near(area(drawing('<circle cx="12" cy="12" r="7"></circle>', { root: solid })), Math.PI * 49, 0.002, "circle")
  near(area(drawing('<circle cx="12" cy="12" r="7"></circle>')), Math.PI * (64 - 36), 0.002, "ring")
  near(area(drawing('<path d="M5 7 17 16"></path>')), 15 * 2 + Math.PI, 0.002, "line with round caps")
  near(area(drawing('<rect x="4" y="5" width="16" height="12" rx="3"></rect>', { root: solid })), 16 * 12 - (4 - Math.PI) * 9, 0.002, "rounded rectangle")
  near(area(drawing('<path fill-rule="evenodd" d="M4 4h16v16H4ZM8 8h8v8H8Z"></path>', { root: solid })), 256 - 64, 0.002, "even-odd square with a hole")
  near(area(drawing('<path d="M4 4h16v16H4ZM8 8h8v8H8Z"></path>', { root: solid })), 256, 0.002, "nonzero square, both loops the same way")
  near(area(drawing('<path d="M4 4h16v16H4ZM8 8v8h8V8Z"></path>', { root: solid })), 256 - 64, 0.002, "nonzero square, opposite loops")
  near(area(drawing('<path d="M12 12h.01"></path>')), Math.PI, 0.01, "a dot made of two caps")
})

test("ink centre, holes and pixel shares have their exact values", () => {
  const ring = rasterize(drawing('<circle cx="14" cy="11" r="6"></circle>'))
  const { center, coverage } = inkStats(ring)
  assert.ok(Math.hypot(center[0] - 2, center[1] + 1) < 0.005, `centre ${center}`)
  assert.equal(holes(ring).length, 1)
  near(holes(ring)[0], Math.PI * 25, 0.002, "hole")
  for (const size of SIZES) {
    const mean = downsample(ring, size).reduce((sum, v) => sum + v, 0) / size ** 2
    assert.ok(Math.abs(mean - coverage) < 1e-9, `${size} px keeps all ink`)
  }
  const line = downsample(rasterize(drawing('<path d="M4 5h16"></path>')), 12)
  assert.equal(line[2 * 12 + 5], 1, "a 2u line on 5u fills one row at 12 px")
  assert.equal(line[1 * 12 + 5], 0)
  assert.equal(GRID % 64, 0)
  assert.deepEqual(inkStats(rasterize(drawing(""))), { coverage: 0, center: [0, 0] })
})

test("other view boxes give the same picture as the same drawing on the 24 grid", () => {
  const boxes = masters.filter((m) => !/viewBox="0 0 24 24"/.test(m.svg))
  assert.equal(boxes.length, 5)
  for (const { name, svg } of boxes) {
    const [x, y, width] = svg.match(/viewBox="([^"]+)"/)[1].split(/[\s,]+/).map(Number)
    const [, attrs, body] = svg.trim().match(/^<svg([^>]*)>([\s\S]*)<\/svg>$/)
    const wrapped = `<svg${attrs.replace(/viewBox="[^"]*"/, 'viewBox="0 0 24 24"')}><g transform="scale(${24 / width}) translate(${-x} ${-y})">${body}</g></svg>`
    const native = rasterize(svg)
    const scaled = rasterize(wrapped)
    let different = 0
    for (let i = 0; i < native.length; i++) if (native[i] !== scaled[i]) different++
    assert.ok(different <= 20, `${name}: ${different} of ${native.length} cells differ`)
  }
})

test("the rasteriser draws edge cases as a browser does", () => {
  // Expected areas come from the SVG rules; Chromium 1243 at 480 px gave the same value for each, to within 0.5%.
  const dot = Math.PI
  const bar = 8 + Math.PI
  for (const [what, body, expected] of [
    ["a move alone", '<path d="M12 12"></path>', 0],
    ["a move alone, next to a line", '<path d="M4 4M8 12h4"></path>', bar],
    ["a closed move", '<path d="M12 12Z"></path>', dot],
    ["a line of no length", '<path d="M12 12h0"></path>', dot],
    ["an arc from a point to itself", '<path d="M12 12A5 5 0 1 0 12 12"></path>', dot],
    ["a line, then an arc from a point to itself", '<path d="M8 12h4A5 5 0 1 0 12 12"></path>', bar],
    ["a polygon of one point", '<polygon points="12 12"></polygon>', dot],
    ["a polyline of one point", '<polyline points="12 12"></polyline>', 0],
    ["a polyline without points", '<polyline points=""></polyline>', 0],
    ["a circle without a radius", '<circle cx="12" cy="12" r="0"></circle>', 0],
    ["a rectangle without a width", '<rect x="6" y="6" width="0" height="8"></rect>', 0],
    ["an ellipse with one radius", '<ellipse cx="12" cy="12" ry="4"></ellipse>', Math.PI * (25 - 9)],
    ["a stroke width in px", '<path stroke-width="4px" d="M4 12h8"></path>', 32 + Math.PI * 4],
  ]) {
    const actual = area(drawing(body))
    assert.ok(Math.abs(actual - expected) <= expected * 0.005, `${what}: ${actual}, not ${expected}`)
  }
})

test("a line at 45 degrees and a stretched curve keep their area", () => {
  // download-chevron: two lines of 7.5 x 7.5u, 2.55u wide, that meet at a right angle.
  const r = 1.275
  const length = 7.5 * Math.SQRT2
  near(area(svgOf("download-chevron")), 4 * r * length + 1.25 * Math.PI * r * r - r * r, 0.005, "download-chevron")
  near(area(drawing('<path d="M5 5 19 19"></path>')), 4 * 14 / Math.SQRT2 + Math.PI, 0.005, "2u diagonal")
  const solid = 'fill="currentColor"'
  for (const [transform, x, y, rx, ry] of [["scale(.1 2)", 120, 6, 0.4, 8], ["scale(2 .1)", 6, 120, 8, 0.4]]) {
    near(area(drawing(`<g transform="${transform}"><circle cx="${x}" cy="${y}" r="4"></circle></g>`, { root: solid })), Math.PI * rx * ry, 0.002, `circle under ${transform}`)
  }
})

test("a bitmap may start at any byte of its buffer", () => {
  const bits = rasterize(svgOf("gauge"))
  for (const offset of [1, 2, 3]) {
    const view = new Uint8Array(new ArrayBuffer(bits.length + 4), offset, bits.length)
    view.set(bits)
    assert.deepEqual(inkStats(view), inkStats(bits))
    assert.deepEqual(holes(view), holes(bits))
    assert.deepEqual(legibility(view, 16), legibility(bits, 16))
  }
})

test("the rasteriser refuses what it cannot draw", () => {
  const line = '<path d="M4 4h16"></path>'
  for (const [message, svg] of [
    [/<mask>/, drawing(`<mask id="a">${line}</mask>`)],
    [/<use>/, drawing('<use href="#a"></use>')],
    [/clip-path/, drawing(`<g clip-path="url(#a)">${line}</g>`)],
    [/opacity/, drawing('<path opacity=".5" d="M4 4h16"></path>')],
    [/stroke-dasharray/, drawing('<path stroke-dasharray="2" d="M4 4h16"></path>')],
    [/style/, drawing('<path style="stroke:none" d="M4 4h16"></path>')],
    [/only round/, drawing('<path stroke-linecap="square" d="M4 4h16"></path>')],
    [/does not keep its shape/, drawing(`<g transform="scale(1 .5)">${line}</g>`)],
    [/not a square/, drawing(line, { box: "0 0 24 12" })],
    [/no <svg>/, "<path/>"],
    // markup that a browser refuses, or that would be skipped without a word
    [/cannot read the markup at "<mask hidden>/, drawing(`${line}<mask hidden></mask>`)],
    [/cannot read the markup at "<script async>/, drawing(`${line}<script async>alert(1)</script>`)],
    [/cannot read the markup/, drawing('<path d=M4,4h16></path>')],
    [/cannot read the markup/, drawing(`${line}<!-- no end`)],
    [/<\/b> closes <g>/, drawing(`<g>${line}</b>`)],
    [/<g> is not closed/, drawing(`<g>${line}`).replace("</svg>", "")],
    [/2 root elements/, drawing(line) + drawing(line)],
    [/d twice/, drawing('<path d="M4 4h16" d="M4 9h16"></path>')],
    [/<svg> is not supported/, drawing(`${line}<svg>${line}</svg>`)],
    [/transform on <svg>/, drawing(line).replace("<svg ", '<svg transform="translate(9 9)" ')],
    // numbers that are cut off, or that are no numbers
    [/L needs a number, but the data ends/, drawing('<path d="M4 12 L20"></path>')],
    [/L needs a number, but "h" follows/, drawing('<path d="M4 12L20h4"></path>')],
    [/a needs a number, but the data ends/, drawing('<path d="M4 12a4 4 0"></path>')],
    [/arc flag is 2/, drawing('<path d="M4 12A4 4 0 2 0 12 12"></path>')],
    [/"\?", which is no command/, drawing('<path d="M4 12h8?h4"></path>')],
    [/"X" is not a command/, drawing('<path d="M4 12X8 8"></path>')],
    [/starts with "L"/, drawing('<path d="L4 12h8"></path>')],
    [/follows Z/, drawing('<path d="M4 4h8v8Z9 9"></path>')],
    [/has 5 numbers/, drawing('<polyline points="4 4 12 12 20"></polyline>')],
    [/cx of <circle>="50%"/, drawing('<circle cx="50%" cy="12" r="4"></circle>')],
    [/r of <circle> is negative/, drawing('<circle cx="12" cy="12" r="-4"></circle>')],
    [/stroke-width of <path>="thin"/, drawing('<path stroke-width="thin" d="M4 4h16"></path>')],
    [/cannot read transform/, drawing(`<g transform="translate(6 6">${line}</g>`)],
    [/cannot read transform/, drawing(`<g transform="translate(6 6) turn(2)">${line}</g>`)],
    // pictures that do not fit in memory or fall between the cells
    [/too long to draw/, drawing('<path d="M2 2C2 1e7 1e7 1e7 1e7 2"></path>')],
    [/too long to draw/, drawing('<path d="M2 2C2 1e200 1e200 1e200 1e200 2"></path>')],
    [/too far from the canvas/, drawing('<path d="M2 2L1e200 2"></path>')],
    [/0\.020u thin/, drawing('<g transform="scale(.01 10)"><circle cx="1200" cy="1.2" r="1"></circle></g>', { root: 'fill="currentColor"' })],
  ]) assert.throws(() => rasterize(svg), message)
  const bits = rasterize(drawing(line))
  assert.throws(() => legibility(bits, 18), RangeError)
  assert.throws(() => holes(new Uint8Array(4)), RangeError)
  assert.throws(() => holes(Array.from(bits)), RangeError)
})

test("light falls when a counter closes, join rises when a gap closes", () => {
  const ring = (r) => rasterize(drawing(`<circle cx="12" cy="12" r="${r}"></circle>`))
  const bars = (gap) => rasterize(drawing(`<path d="M3 11h18M3 ${13 + gap}h18"></path>`))
  assert.equal(legibility(ring(9), 12).light, 1)
  assert.equal(isLegible(legibility(ring(2), 16), 16), false)
  assert.equal(legibility(ring(9), 12).join, 0, "one part cannot join")
  assert.equal(legibility(bars(2), 12).join, 0)
  assert.equal(isLegible(legibility(bars(0.5), 16), 16), false)
  assert.equal(isLegible(legibility(bars(0.5), 64), 64), true, "the same gap is wider than a pixel at 64 px")
  assert.equal(isLegible(legibility(bars(2), 16), 16), true)
})

// ---------------------------------------------------------------- mutants
// A mutant passes this test only when the named rule reports it. Another rule may report it too.
const bases = { stroked: "bookmark", filled: "assistant-monogram-m", grouped: "paperclip" }
const inside = (svg) => svg.match(/<svg[^>]*>([\s\S]*)<\/svg>/)[1]
const withBody = (svg, body) => svg.replace(/(<svg[^>]*>)[\s\S]*(<\/svg>)/, (_, open, close) => open + body + close)
const moved = (transform) => (svg) => withBody(svg, `<g transform="${transform}">${inside(svg)}</g>`)
const plus = (extra) => (svg) => withBody(svg, inside(svg) + extra)
const rootAttr = (name, value) => (svg) => svg.replace(/<svg[^>]*>/, (tag) => tag.replace(new RegExp(` ${name}="[^"]*"`), "").replace(/>$/, ` ${name}="${value}">`))
const paint = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
const both = ["stroked", "grouped"]
const every = ["stroked", "filled", "grouped"]
const mutants = [
  // the seven faults that every earlier gate let through
  ["stroke 3.5", "stroke", ["stroked"], rootAttr("stroke-width", "3.5")],
  ["shifted 3u to the right", "centre", every, moved("translate(3 0)")],
  ["scaled to 40%", "small", every, moved("translate(7.2 7.2) scale(.4)")],
  ["square caps and miter joins", "cap-join", both, (svg) => rootAttr("stroke-linejoin", "miter")(rootAttr("stroke-linecap", "square")(svg))],
  ["a 0.2u hole", "pinhole", ["stroked"], plus(`<circle cx="12" cy="10" r="1.1" ${paint}></circle>`)],
  ["hard-coded red paint", "colour", every, (svg) => svg.replaceAll("currentColor", "#f00")],
  ["the drawing of another icon", "duplicate", every, () => svgOf("square")],
  // more
  ["a miter join only", "cap-join", both, rootAttr("stroke-linejoin", "miter")],
  ["a butt cap on one part", "cap-join", every, plus(`<path d="M10 12h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="butt" stroke-linejoin="round"></path>`)],
  ["1.2u too low", "centre", every, moved("translate(0 1.2)")],
  ["a hard-coded fill on one part", "colour", every, plus('<circle cx="12" cy="12" r="1.5" fill="#000" stroke="none"></circle>')],
  ["a part with no paint at all, which is black", "colour", ["filled"], (svg) => svg.replace(/ fill="[^"]*"/g, "")],
  ["ink past the edge", "edge", every, plus(`<path d="M12 .5V4" ${paint}></path>`)],
  ["a counter filled in", "weight", ["stroked"], (svg) => rootAttr("fill", "currentColor")(withBody(svg, '<rect x="2" y="2" width="20" height="20" rx="3"></rect>'))],
  ["a hairline drawing", "weight", every, (svg) => withBody(svg, `<path d="M4 12h15" ${paint.replace('width="2"', 'width="1"')}></path>`)],
  ["a counter that closes at 16 px", "closed@16", every, (svg) => withBody(svg, `<path d="M3 6h18M3 18h18" ${paint}></path><circle cx="12" cy="12" r="1.8" ${paint}></circle>`)],
  ["two parts 0.6u apart", "merged@16", every, (svg) => withBody(svg, `<path d="M3 10.7h18M3 13.3h18M12 4v.01M12 20v.01" ${paint}></path>`)],
  ["two parts 0.6u apart, at 24 px", "merged@24", every, (svg) => withBody(svg, `<path d="M3 10.7h18M3 13.3h18M12 4v.01M12 20v.01" ${paint}></path>`)],
  ["a second stroke width in a nested group", "stroke", every, plus(`<g stroke-width="1"><g><path d="M9 12h6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"></path></g></g>`)],
  ["a stroke thinned by a scaled group", "stroke", ["stroked"], moved("translate(1.2 1.2) scale(.9)")],
  ["half transparent ink", "drawable", every, plus(`<path opacity=".5" d="M9 12h6" ${paint}></path>`)],
  ["a file without a drawing", "drawable", every, () => "not a drawing"],
  ["a mask", "drawable", every, plus('<mask id="m"></mask>')],
  ["a mask with an attribute that has no value", "drawable", every, plus("<mask hidden></mask>")],
  ["a path that is cut off", "drawable", every, plus(`<path d="M4 12 L20" ${paint}></path>`)],
  ["a dot at the corner, drawn as a closed move", "edge", every, plus(`<path d="M.5 .5Z" ${paint}></path>`)],
]

test("each seeded fault is reported by the rule that owns it", async (t) => {
  assert.ok(mutants.length >= 20)
  const others = masters.filter((m) => !m.compact && ["search", "square"].includes(m.name))
  for (const [kind, name] of Object.entries(bases)) {
    const clean = svgOf(name)
    assert.equal(/<g\b/.test(clean), kind === "grouped", `${name} is no longer a good ${kind} base`)
    assert.equal(/stroke="currentColor"/.test(clean), kind !== "filled", `${name} is no longer a good ${kind} base`)
    assert.deepEqual(checkOptics({ masters: [{ name, compact: false, svg: clean }] }).findings, [], `${name}: the clean base must pass`)
  }
  for (const [fault, rule, kinds, change] of mutants) await t.test(`${fault} -> ${rule}`, () => {
    assert.ok(RULES.includes(rule))
    for (const kind of kinds) {
      const svg = change(svgOf(bases[kind]))
      assert.notEqual(svg, svgOf(bases[kind]), `${kind}: the mutation changed nothing`)
      // Only a copy needs its neighbours; the others are judged alone to keep the test fast.
      const set = rule === "duplicate" ? others : []
      const { findings } = checkOptics({ masters: [...set, { name: bases[kind], compact: false, svg }] })
      const mine = findings.filter((f) => f.glyph === bases[kind]).map((f) => f.rule)
      assert.ok(mine.includes(rule), `${kind} base: expected ${rule}, got ${mine.join(", ") || "nothing"}`)
    }
  })
})

test("a 16 px master is judged at 12 and 16 px, and its primary only above", () => {
  const primary = { name: "gauge", compact: false, svg: svgOf("gauge") }
  const alone = checkOptics({ masters: [primary] }).findings.map((f) => f.rule)
  assert.ok(alone.includes("closed@12") && alone.includes("closed@16"), `without its 16 px master: ${alone}`)
  assert.deepEqual(checkOptics({ masters: [primary, { name: "gauge", compact: true, svg: svgOf("gauge", true) }] }).findings, [])
  const bad = checkOptics({ masters: [primary, { name: "gauge", compact: true, svg: primary.svg }] }).findings
  assert.deepEqual(bad.map((f) => `${f.glyph} ${f.rule}`), ["gauge@16 closed@12", "gauge@16 closed@16"])
  assert.match(describe(bad[0]), /^svg\/compact\/gauge\.svg: closed@12: 0\.\d\d \(limit >= 0\.5\)\. A counter fills up/)
})

// ---------------------------------------------------------------- exceptions
test("an exception excuses one measured value of one glyph and nothing else", () => {
  const play = [{ name: "play", compact: false, svg: svgOf("play") }]
  const row = exceptions.find((e) => e.glyph === "play" && e.rule === "centre")
  const sizeRow = exceptions.find((e) => e.glyph === "play" && e.rule === "class-size")
  const rules = (rows) => checkOptics({ masters: play, exceptions: rows }).findings.map((f) => f.rule)
  assert.deepEqual(rules([row, sizeRow]), [])
  assert.deepEqual(rules([sizeRow]), ["centre"])
  assert.deepEqual(rules([{ ...row, value: row.value + 0.04 }, sizeRow]), [])
  assert.deepEqual(rules([{ ...row, value: row.value + 0.1 }, sizeRow]), ["centre", "stale-exception"])
  assert.deepEqual(rules([row, sizeRow, { ...row, rule: "edge" }]), ["stale-exception"])
  assert.deepEqual(rules([row, sizeRow, { ...row, glyph: "no-such-icon" }]), ["stale-exception"])
  assert.deepEqual(rules([row, sizeRow, { ...row, rule: "no-such-rule" }]), ["stale-exception"])
  assert.deepEqual(rules([row, sizeRow, { ...row }]), ["stale-exception"], "a second row for the same finding is dead weight")
  assert.deepEqual(rules([{ ...row, reason: " " }, sizeRow]), ["centre", "stale-exception"])
})

test("class-size and class-weight reject drawings outside their optical class", () => {
  // An 18x18 centreline square (20x20u ink) passes; a 20x20 centreline square (22x22u ink) fails class-size.
  const normalSquare = drawing('<rect x="3" y="3" width="18" height="18" rx="3"></rect>')
  const oversizedSquare = drawing('<rect x="2" y="2" width="20" height="20" rx="3"></rect>')
  const heavySquare = drawing('<rect x="2" y="2" width="20" height="20" rx="3"></rect><path d="M2 8h20M2 13h20M2 18h20M9 2v20M15 2v20"></path>')
  const tinyDiagonal = drawing('<path d="M7 17 17 7M8.5 11.5l4 4"></path>')

  assert.deepEqual(checkOptics({ masters: [{ name: "box-ok", compact: false, svg: normalSquare }] }).findings.map((f) => f.rule), [])
  const bigRules = checkOptics({ masters: [{ name: "box-big", compact: false, svg: oversizedSquare }] }).findings.map((f) => f.rule)
  assert.ok(bigRules.includes("class-size"), `expected class-size for 22x22 square, got ${bigRules}`)

  const heavyRules = checkOptics({ masters: [{ name: "box-heavy", compact: false, svg: heavySquare }] }).findings.map((f) => f.rule)
  assert.ok(heavyRules.includes("class-size") && heavyRules.includes("class-weight"), `expected class-size and class-weight, got ${heavyRules}`)

  const smallDiag = checkOptics({ masters: [{ name: "diag-small", compact: false, svg: tinyDiagonal }] }).findings.map((f) => f.rule)
  assert.ok(smallDiag.includes("class-size"), `expected class-size for tiny diagonal, got ${smallDiag}`)

  // Deliberate exceptions (*-filled, assistant-monogram-*) skip class-size / class-weight.
  const filledRules = checkOptics({ masters: [{ name: "box-filled", compact: false, svg: oversizedSquare }] }).findings.map((f) => f.rule)
  assert.ok(!filledRules.includes("class-size") && !filledRules.includes("class-weight"))
})

test("one exception row excuses one finding, and a second fault of the same kind still fails", () => {
  const plusPart = (name, part) => [{ name, compact: false, svg: plus(part)(svgOf(name)) }]
  const rows = (name) => exceptions.filter((e) => e.glyph === name)
  const seen = (masters, exceptions) => {
    const { findings, excused } = checkOptics({ masters, exceptions })
    return [findings.map((f) => `${f.rule} ${f.shown}`), excused.length]
  }
  for (const [name, width, shown] of [["task-inline-check", ".5", "1.00"], ["download-chevron", "1", "1.50"], ["system-appearance", "1.6", "1.92"]]) {
    const hairline = plusPart(name, `<path d="M6 5h1" ${paint.replace('width="2"', `width="${width}"`)}></path>`)
    assert.deepEqual(seen(hairline, rows(name)), [[`stroke ${shown}`], 1], `${name}: the row for the known width must not hide the new one`)
  }
  const pinhole = `<circle cx="19" cy="5" r="1.53" ${paint}></circle>`
  assert.deepEqual(seen(plusPart("type-scale", pinhole), rows("type-scale")), [["pinhole 0.89"], 1])
  // Holes of 0.873 and 0.893. The row 0.9 fits both and 0.83 only the first, so the order of the rows must not matter.
  const two = [0.83, 0.9].map((value) => ({ glyph: "type-scale", rule: "pinhole", value, reason: "test" }))
  assert.deepEqual(seen(plusPart("type-scale", pinhole), two), [[], 2])
  assert.deepEqual(seen(plusPart("type-scale", pinhole), two.toReversed()), [[], 2])
})

test("a row without a usable value excuses nothing", () => {
  const hole = [{ name: "bookmark", compact: false, svg: plus(`<circle cx="12" cy="10" r="1.1" ${paint}></circle>`)(svgOf("bookmark")) }]
  for (const value of [null, undefined, "", "0.03", [0.03], NaN]) {
    const { findings, excused } = checkOptics({ masters: hole, exceptions: [{ glyph: "bookmark", rule: "pinhole", value, reason: "test" }] })
    assert.deepEqual([findings.map((f) => f.rule), excused], [["pinhole", "stale-exception"], []], `value ${JSON.stringify(value)}`)
  }
  assert.equal(checkOptics({ masters: hole, exceptions: [{ glyph: "bookmark", rule: "pinhole", value: 0.03, reason: "test" }] }).findings.length, 0)
  assert.equal(checkOptics({ masters: hole, exceptions: [{ glyph: "bookmark", rule: "pinhole", value: 0.03, reason: 5 }] }).findings.length, 2)
})

test("measure() sees a dot that is drawn as a closed move, and an arc of no length", () => {
  const at = (body) => measure(drawing(body), "test", { gaps: false })
  assert.equal(at('<path d="M12 12h4M.5 .5Z"></path>').padding, -0.5)
  assert.equal(at('<path d="M12 12h4M.5 .5"></path>').padding, 7, "a move alone draws nothing")
  assert.equal(at('<path d="M12 12A5 5 0 1 0 12 12"></path>').strokeLength, 0)
  assert.throws(() => at('<path d="M4 12 L20"></path>'), /^Error: test: path data: L needs a number/)
})

test("the command prints one line per finding and exits 1 when there is one", (t) => {
  // A small library in a folder of its own, because the script reads the drawings next to it.
  const dir = mkdtempSync(join(tmpdir(), "optics-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const folder of ["scripts/lib", "svg/compact"]) mkdirSync(join(dir, folder), { recursive: true })
  for (const file of ["audit-icons.mjs", "check-optics.mjs", "raster.mjs", "lib/optical-classes.mjs"]) cpSync(join(ROOT, "scripts", file), join(dir, "scripts", file))
  writeFileSync(join(dir, "svg/search.svg"), svgOf("search"))
  writeFileSync(join(dir, "svg/broken.svg"), drawing('<path d="M4 12 L20"></path>'))
  writeFileSync(join(dir, "svg/compact/search.svg"), rootAttr("stroke-width", "3.5")(svgOf("search")))
  writeFileSync(join(dir, "scripts/optics-exceptions.json"), JSON.stringify([{ glyph: "search", rule: "edge", value: 0, reason: "old" }]))
  const run = (...args) => spawnSync(process.execPath, [join(dir, "scripts/check-optics.mjs"), ...args], { encoding: "utf8" })

  const all = run("--json", join(dir, "out.json"))
  const lines = all.stderr.trim().split("\n")
  assert.equal(all.status, 1)
  assert.equal(lines[0], "svg/broken.svg: drawable: broken: path data: L needs a number, but the data ends (limit a plain stroked or filled drawing). Use only shapes, groups, fills and round strokes.")
  assert.equal(lines[1], "svg/compact/search.svg: stroke: 3.50 (limit 2u ± 0.05). Set one stroke width of 2u on the 24 grid.")
  assert.match(lines.at(-1), /^scripts\/optics-exceptions\.json: stale-exception: search edge 0 /)
  assert.match(all.stdout, new RegExp(`^check-optics: ${lines.length} findings \\(3 masters, ${RULES.length} rules, 0 written exceptions\\)\n$`))
  const report = JSON.parse(readFileSync(join(dir, "out.json"), "utf8"))
  assert.deepEqual(Object.keys(report), ["findings", "excused", "rows"])
  assert.deepEqual(report.findings.map(describe), lines)
  assert.deepEqual(report.rows.map((row) => row.id), ["broken", "search", "search@16"])

  const one = run("--glyph", "broken")
  assert.equal(one.status, 1)
  assert.equal(one.stderr.trim(), lines[0])
  assert.match(one.stdout, /check-optics: 1 finding \(1 masters/)
})

test("the command exits 0 for a clean icon and 2 for wrong use", () => {
  const script = join(ROOT, "scripts/check-optics.mjs")
  const output = execFileSync(process.execPath, [script, "--glyph", "gauge", "--timing"], { encoding: "utf8" })
  assert.match(output, /"id":"gauge@16"/)
  assert.match(output, /check-optics: OK \(2 masters/)
  for (const args of [["--glyph", "no-such-icon"], ["--glyph"], ["--nope"]]) {
    const { status, stderr } = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" })
    assert.equal(status, 2)
    assert.match(stderr, /usage: check-optics/)
  }
})
