import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"
import { RULES, checkOptics, describe, masterId, readMasters } from "../scripts/check-optics.mjs"
import { GRID, SIZES, downsample, holes, inkStats, isLegible, legibility, rasterize } from "../scripts/raster.mjs"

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
  assert.equal(small.length, 19)
  for (const { name, svg } of small) {
    assert.ok(svg.startsWith(root), `${name}: root of the 16 px master`)
    assert.ok(masters.some((m) => m.name === name && !m.compact), `${name}: no primary drawing`)
  }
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
  ]) assert.throws(() => rasterize(svg), message)
  const bits = rasterize(drawing(line))
  assert.throws(() => legibility(bits, 18), RangeError)
  assert.throws(() => holes(new Uint8Array(4)), RangeError)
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
  const row = exceptions.find((e) => e.glyph === "play")
  const rules = (rows) => checkOptics({ masters: play, exceptions: rows }).findings.map((f) => f.rule)
  assert.deepEqual(rules([row]), [])
  assert.deepEqual(rules([]), ["centre"])
  assert.deepEqual(rules([{ ...row, value: row.value + 0.04 }]), [])
  assert.deepEqual(rules([{ ...row, value: row.value + 0.1 }]), ["centre", "stale-exception"])
  assert.deepEqual(rules([row, { ...row, rule: "edge" }]), ["stale-exception"])
  assert.deepEqual(rules([row, { ...row, glyph: "no-such-icon" }]), ["stale-exception"])
  assert.deepEqual(rules([row, { ...row, rule: "no-such-rule" }]), ["stale-exception"])
  assert.deepEqual(rules([row, { ...row }]), ["stale-exception"], "a second row for the same finding is dead weight")
  assert.deepEqual(rules([{ ...row, reason: " " }]), ["centre", "stale-exception"])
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

test("the command prints one line per finding and exits 1 only when there is one", () => {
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
