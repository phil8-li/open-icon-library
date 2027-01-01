import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import test from "node:test"
import { readRecords } from "../scripts/build-from-records.mjs"
import { checkOptics } from "../scripts/check-optics.mjs"
import {
  ERROR_CODES,
  IconProgramError,
  ROOT_16,
  ROOT_24,
  checkCompiledProgram,
  compileProgram,
  createBrief,
  fitProgram,
  scaffoldStory,
} from "../scripts/icon-program/index.mjs"
import { downsample, rasterize } from "../scripts/raster.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const CLI = join(ROOT, "scripts/icon-program/cli.mjs")
const runCli = (...args) => spawnSync(process.execPath, [CLI, ...args], { cwd: ROOT, encoding: "utf8" })

const PARITY_EXAMPLES = [
  ["message-circle", "round"],
  ["square", "square"],
  ["bookmark", "tall"],
  ["archive", "wide"],
  ["pencil", "diagonal"],
  ["ellipsis", "sparse"],
]

// ---------------------------------------------------------------- determinism & canonical output

test("compileProgram is byte-deterministic with canonical root, zero ids, zero transforms, and stable part order", () => {
  const program = {
    id: "sample-badge",
    class: "square",
    parts: {
      frame: { type: "rect", width: 18, height: 18, rx: 3, centeredOn: "canvas" },
      bar: { type: "line", length: 8, angleDeg: 0, centeredOn: "frame" },
    },
    motion: { anchor: "frame", actors: ["bar"], pivot: "bar.center" },
  }
  const a = compileProgram(program)
  const b = compileProgram(program)
  assert.equal(a.svg, b.svg)
  assert.ok(a.svg.startsWith(ROOT_24))
  assert.ok(a.svg.endsWith("</svg>"))
  assert.doesNotMatch(a.svg, /\bid="/)
  assert.doesNotMatch(a.svg, /\btransform="/)
  assert.doesNotMatch(a.svg, /<(?:defs|mask|clipPath)\b/)
  // Part declaration order: rect first, then path.
  assert.ok(a.svg.indexOf("<rect ") < a.svg.indexOf("<path "))
  assert.deepEqual(a.motion.pivot, [12, 12])
  assert.deepEqual(a.motion.selectors.frame, { tag: "rect", tagIndex: 0, childIndex: 0 })
  assert.deepEqual(a.motion.selectors.bar, { tag: "path", tagIndex: 0, childIndex: 1 })
})

// ---------------------------------------------------------------- all declarative relations

test("declarative relations (centeredOn/centredOn, alignedWith, touches, clearOf, offsetFrom, cutOutOf) resolve cleanly", () => {
  const program = {
    id: "relation-demo",
    class: "square",
    parts: {
      box: { type: "rect", width: 18, height: 18, rx: 3, centredOn: "canvas" },
      topBar: {
        type: "line",
        length: 8,
        angleDeg: 0,
        alignedWith: { target: "box", edge: "centerX" },
        offsetFrom: { target: "box", anchor: "top", selfAnchor: "center", dy: 5 },
      },
      bottomBar: {
        type: "line",
        length: 8,
        angleDeg: 0,
        centeredOn: { target: "topBar", axis: "x" },
        clearOf: { target: "topBar", side: "bottom", gap: 2 },
      },
      stem: {
        type: "line",
        length: 2,
        angleDeg: 90,
        touches: { target: "bottomBar", at: "bottom", selfAnchor: "top" },
      },
    },
  }
  const compiled = compileProgram(program)
  const check = checkCompiledProgram(compiled)
  assert.equal(check.ok, true, check.issues.map((i) => i.message).join("\n"))
  // topBar y = 3 + 5 = 8; bottomBar clearOf topBar by 2u -> ink y0 = (8+1)+2 = 11 -> centerline y = 12.
  assert.equal(compiled.primary.partsByName.get("topBar").anchors.center[1], 8)
  assert.equal(compiled.primary.partsByName.get("bottomBar").anchors.center[1], 12)
  // stem touches bottomBar.bottom (y=12) with selfAnchor=top -> runs y=12..14.
  assert.equal(compiled.primary.partsByName.get("stem").anchors.top[1], 12)
  assert.equal(compiled.primary.partsByName.get("stem").anchors.bottom[1], 14)

  // Radial clearOf computes cradle radius declaratively around capsule width (3 + 1 + 2 + 1 = 7).
  const radial = compileProgram({
    id: "radial-demo",
    class: "tall",
    parts: {
      stem: { type: "line", length: 3, angleDeg: 90, touches: { target: "cradle", at: "bottom", selfAnchor: "top" } },
      cradle: { type: "arc", startDeg: 0, endDeg: 180, arms: 2, clearOf: { target: "capsule", side: "radial", gap: 2 } },
      capsule: { type: "rect", y: 2, width: 6, height: 13, rx: 3, centeredOn: { target: "canvas", axis: "x" } },
    },
  })
  assert.equal(checkCompiledProgram(radial).ok, true)
  assert.equal(radial.primary.partsByName.get("cradle").spec.r, 7)
  assert.equal(radial.primary.partsByName.get("stem").anchors.bottom[1], 22)
})

test("cutOutOf produces a mask-free geometric path cutout that passes rasterize and checkOptics", () => {
  const slashOff = {
    id: "circle-off-demo",
    class: "round",
    grid: "relaxed",
    parts: {
      ring: { type: "circle", r: 9, centeredOn: "canvas" },
      slash: {
        type: "line",
        from: [3, 3],
        to: [21, 21],
        cutOutOf: { target: "ring", gap: 2.5 },
      },
    },
  }
  const compiled = compileProgram(slashOff)
  assert.doesNotMatch(compiled.svg, /<(?:mask|clipPath|defs)\b/)
  assert.equal(compiled.primary.partsByName.get("ring").el.tag, "path")
  // Ring was split into two disconnected open arcs on either side of the slash.
  const moveCount = (compiled.primary.partsByName.get("ring").el.attrs.d.match(/M/g) ?? []).length
  assert.equal(moveCount, 2)
  const optics = checkOptics({ masters: [{ name: slashOff.id, compact: false, svg: compiled.svg }] })
  assert.deepEqual(optics.findings, [])
})

test("cyclic relations and unknown part/anchor references throw coded IconProgramError", () => {
  assert.throws(
    () => compileProgram({
      id: "cycle-demo",
      parts: {
        a: { type: "circle", r: 4, centeredOn: "b" },
        b: { type: "circle", r: 4, centeredOn: "a" },
      },
    }),
    (err) => err instanceof IconProgramError && err.code === ERROR_CODES.CYCLIC_RELATION,
  )
  assert.throws(
    () => compileProgram({
      id: "unknown-part",
      parts: { a: { type: "circle", r: 4, touches: { target: "ghost", at: "top" } } },
    }),
    (err) => err instanceof IconProgramError && err.code === ERROR_CODES.UNKNOWN_PART,
  )
  assert.throws(
    () => compileProgram({
      id: "unknown-anchor",
      parts: {
        a: { type: "rect", width: 10, height: 10, centeredOn: "canvas" },
        b: { type: "line", length: 4, touches: { target: "a", at: "nonexistent" } },
      },
    }),
    (err) => err instanceof IconProgramError && err.code === ERROR_CODES.UNKNOWN_ANCHOR,
  )
})

// ---------------------------------------------------------------- 6-icon parity proof

test("all 6 reference programs across 6 optical classes match released catalog icons at 16, 24, and 96 px", async () => {
  const seenClasses = new Set()
  for (const [id, expectedClass] of PARITY_EXAMPLES) {
    seenClasses.add(expectedClass)
    const mod = await import(pathToFileURL(join(ROOT, `scripts/icon-program/examples/${id}.program.mjs`)).href)
    const compiled = compileProgram(mod.default)
    assert.equal(compiled.class, expectedClass, id)
    const check = checkCompiledProgram(compiled)
    assert.equal(check.ok, true, `${id} rules failed: ${check.issues.map((i) => i.message).join("; ")}`)
    const fit = await fitProgram(compiled)
    assert.equal(fit.ok, true, `${id} fit failed: ${fit.issues.map((i) => i.message).join("; ")}`)

    const released = readFileSync(join(ROOT, `catalog/${id}/icon.svg`), "utf8").trim()
    const refBits = rasterize(released)
    const gotBits = rasterize(compiled.svg)
    for (const size of [16, 24, 96]) {
      const a = downsample(refBits, size)
      const b = downsample(gotBits, size)
      let maxDiff = 0
      for (let i = 0; i < a.length; i++) maxDiff = Math.max(maxDiff, Math.abs(a[i] - b[i]))
      assert.ok(maxDiff <= 0.01, `${id}@${size}px max pixel diff ${maxDiff} exceeds 0.01`)
    }
  }
  assert.equal(seenClasses.size, 6)
})

// ---------------------------------------------------------------- 16px compact generation

test("compact block emits canonical 16px icon-16.svg from the same program with omitted parts and overrides", () => {
  const layered = {
    id: "stacked-card",
    class: "wide",
    parts: {
      frame: { type: "rect", width: 20, height: 16, rx: 3, centeredOn: "canvas" },
      topLine: { type: "line", from: [6, 9], to: [18, 9] },
      midLine: { type: "line", from: [6, 12], to: [18, 12] },
      botLine: { type: "line", from: [6, 15], to: [18, 15] },
    },
    compact: {
      omit: ["midLine"],
      override: {
        topLine: { from: [6, 9.5], to: [18, 9.5] },
        botLine: { from: [6, 14.5], to: [18, 14.5] },
      },
    },
  }
  const compiled = compileProgram(layered)
  assert.ok(compiled.compactSvg)
  assert.ok(compiled.compactSvg.startsWith(ROOT_16))
  assert.equal(compiled.primary.parts.length, 4)
  assert.equal(compiled.compact.parts.length, 3)
  assert.deepEqual(compiled.compact.parts.map((p) => p.name), ["frame", "topLine", "botLine"])
  const optics = checkOptics({ masters: [{ name: layered.id, compact: true, svg: compiled.compactSvg }] })
  assert.deepEqual(optics.findings, [])
})

// ---------------------------------------------------------------- motion scaffolding

test("scaffoldStory populates anchor, actors, and pivot, marks TODOs, and throws ICON_STORY_INCOMPLETE until authored", async () => {
  const mod = await import(pathToFileURL(join(ROOT, "scripts/icon-program/examples/message-circle.program.mjs")).href)
  const { code, motion } = scaffoldStory(mod.default)
  assert.deepEqual(motion.anchor, ["bubble"])
  assert.deepEqual(motion.actors, ["bubble"])
  assert.deepEqual(motion.pivot, [21, 21])
  assert.match(code, /verb: "TODO:/)
  assert.match(code, /means: "TODO:/)
  assert.match(code, /says: "TODO:/)
  assert.match(code, /whyRung: "TODO:/)
  assert.match(code, /\[21, 21\]/)
  assert.match(code, /ICON_STORY_INCOMPLETE/)

  // Executing the scaffolded story's animate() must throw ICON_STORY_INCOMPLETE (never invent a default wiggle!).
  const stripped = code.replace(/^import [^\n]+\n/, "").replace("export default ", "return ")
  const storyMap = new Function("timeline", "wrapPart", stripped)(() => () => 0, (n) => n)
  const story = storyMap["message-circle"]
  assert.ok(story && typeof story.animate === "function")
  const fakeSvg = { querySelectorAll: () => [{}] }
  assert.throws(
    () => story.animate(fakeSvg, {}),
    (err) => err.code === ERROR_CODES.STORY_INCOMPLETE && /ICON_STORY_INCOMPLETE/.test(err.message),
  )
})

// ---------------------------------------------------------------- negative tests: too big, too heavy, 0.5u gap, bad radius/grid

test("fitProgram refuses a too-big draft and proposes concrete named-part reduction (never scaling)", async () => {
  const tooBig = {
    id: "oversized-circle",
    class: "round",
    parts: {
      bubble: { type: "circle", r: 11, centeredOn: "canvas" },
    },
  }
  const report = await fitProgram(tooBig)
  assert.equal(report.ok, false)
  const codes = report.issues.map((i) => i.code)
  assert.ok(codes.includes(ERROR_CODES.TOO_BIG), `expected ICON_TOO_BIG, got ${codes}`)
  assert.ok(codes.includes(ERROR_CODES.OUT_OF_LIVE_AREA), `expected ICON_OUT_OF_LIVE_AREA, got ${codes}`)
  const proposalText = report.proposals.map((p) => p.text).join("\n")
  assert.match(proposalText, /bubble: reduce r from 11 to/)
  assert.doesNotMatch(proposalText, /scale\(/i)
})

test("fitProgram refuses a too-heavy draft and proposes named-part simplification", async () => {
  const tooHeavy = {
    id: "heavy-box",
    class: "square",
    parts: {
      frame: { type: "rect", width: 18, height: 18, rx: 3, centeredOn: "canvas" },
      solidFill: { type: "rect", width: 12, height: 12, rx: 2, fill: "currentColor", centeredOn: "frame" },
    },
  }
  const report = await fitProgram(tooHeavy)
  assert.equal(report.ok, false)
  assert.ok(report.issues.some((i) => i.code === ERROR_CODES.TOO_HEAVY))
  const proposalText = report.proposals.map((p) => p.text).join("\n")
  assert.match(proposalText, /solidFill:/)
})

test("rules and fitProgram strictly refuse a 0.5u gap (both clearOf and raw coords) naming both parts and exact fix", async () => {
  const viaClearOf = {
    id: "tight-clearof",
    class: "wide",
    parts: {
      topBar: { type: "line", from: [3, 10], to: [21, 10] },
      botBar: {
        type: "line",
        length: 18,
        angleDeg: 0,
        centeredOn: { target: "topBar", axis: "x" },
        clearOf: { target: "topBar", side: "bottom", gap: 0.5 },
      },
    },
  }
  const r1 = await fitProgram(viaClearOf)
  assert.equal(r1.ok, false)
  const gapIssue1 = r1.issues.find((i) => i.code === ERROR_CODES.TIGHT_GAP)
  assert.ok(gapIssue1, "expected ICON_TIGHT_GAP for clearOf gap: 0.5")
  assert.deepEqual(gapIssue1.parts.slice().sort(), ["botBar", "topBar"])
  assert.match(gapIssue1.suggestion, /Increase clearOf\.gap on "botBar" from 0\.5 to 1\.5 \(\+1u\)/)

  // Raw coordinates: topBar at y=10 (ink 9..11), botBar at y=12.5 (ink 11.5..13.5) -> exact 0.5u gap!
  const viaRaw = {
    id: "tight-raw",
    class: "wide",
    parts: {
      topBar: { type: "line", from: [3, 10], to: [21, 10] },
      botBar: { type: "line", from: [3, 12.5], to: [21, 12.5] },
    },
  }
  const r2 = await fitProgram(viaRaw)
  assert.equal(r2.ok, false)
  const gapIssue2 = r2.issues.find((i) => i.code === ERROR_CODES.TIGHT_GAP)
  assert.ok(gapIssue2, "expected ICON_TIGHT_GAP for raw 0.5u gap")
  assert.deepEqual(gapIssue2.parts.slice().sort(), ["botBar", "topBar"])
  assert.match(gapIssue2.message, /0\.5u gap/)
  assert.match(gapIssue2.suggestion, /Move "botBar" down by \+1u/)
})

test("rules catch non-normative corner radius, off-grid anchor, and non-canonical styles", () => {
  const badRadiusAndGrid = compileProgram({
    id: "bad-craft",
    class: "square",
    parts: {
      frame: { type: "rect", x: 3.2, y: 3, width: 18, height: 18, rx: 3.3 },
    },
  })
  const check = checkCompiledProgram(badRadiusAndGrid)
  assert.equal(check.ok, false)
  assert.ok(check.issues.some((i) => i.code === ERROR_CODES.NON_NORMATIVE_RADIUS && i.parts.includes("frame")))
  assert.ok(check.issues.some((i) => i.code === ERROR_CODES.OFF_GRID && i.parts.includes("frame")))

  assert.throws(
    () => compileProgram({
      id: "bad-color",
      parts: { dot: { type: "circle", r: 4, fill: "#ff0000" } },
    }),
    (err) => err instanceof IconProgramError && err.code === ERROR_CODES.NON_CANONICAL_STYLE,
  )
})

// ---------------------------------------------------------------- CLI & records integration

test("CLI commands brief, draw, fit, and story run cleanly end-to-end", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "oil-icon-program-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))

  const brief = runCli("brief", "demo-tile", "--class", "square", "--peers", "square,archive,mail", "--out-dir", dir)
  assert.equal(brief.status, 0, brief.stderr)
  assert.ok(existsSync(join(dir, "brief.md")))
  assert.ok(existsSync(join(dir, "program.mjs")))

  const draw = runCli("draw", join(dir, "program.mjs"), "--out", dir)
  assert.equal(draw.status, 0, draw.stderr)
  assert.ok(existsSync(join(dir, "icon.svg")))
  assert.equal(runCli("draw", join(dir, "program.mjs"), "--out", dir, "--check").status, 0)

  const fit = runCli("fit", join(dir, "program.mjs"), "--json")
  assert.equal(fit.status, 0, fit.stderr)
  assert.equal(JSON.parse(fit.stdout).ok, true)

  const story = runCli("story", join(dir, "program.mjs"), "--out", join(dir, "story.mjs"))
  assert.equal(story.status, 0, story.stderr)
  assert.match(readFileSync(join(dir, "story.mjs"), "utf8"), /ICON_STORY_INCOMPLETE/)

  // Negative CLI exit code on 0.5u gap program.
  const badPath = join(dir, "bad.program.mjs")
  writeFileSync(badPath, `export default { id: "bad-gap", class: "wide", parts: { a: { type: "line", from: [3, 10], to: [21, 10] }, b: { type: "line", from: [3, 12.5], to: [21, 12.5] } } }\n`)
  const badFit = runCli("fit", badPath)
  assert.equal(badFit.status, 1)
  assert.match(badFit.stdout, /ICON_TIGHT_GAP/)
})

test("build-from-records accepts optional program.mjs inside catalog/<id>/ while rejecting unexpected files", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "oil-prog-record-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  cpSync(join(ROOT, "catalog"), join(dir, "catalog"), { recursive: true })
  cpSync(join(ROOT, "site/engine"), join(dir, "site/engine"), { recursive: true })
  symlinkSync(join(ROOT, "node_modules"), join(dir, "node_modules"))

  // Adding optional program.mjs next to square's record passes readRecords() cleanly.
  cpSync(join(ROOT, "scripts/icon-program/examples/square.program.mjs"), join(dir, "catalog/square/program.mjs"))
  const { records } = readRecords(dir)
  assert.ok(records.some((r) => r.id === "square"))

  // Unexpected files are still refused.
  writeFileSync(join(dir, "catalog/square/notes.txt"), "stray")
  assert.throws(() => readRecords(dir), /catalog\/square: unexpected notes\.txt/)
})

test("createBrief produces 3-idea checklist and valid starter program", () => {
  const { briefMarkdown, programCode } = createBrief({ id: "signal-bell", cls: "tall", peers: ["bell", "microphone"] })
  assert.match(briefMarkdown, /Three metaphor ideas/)
  assert.match(briefMarkdown, /`bell`, `microphone`/)
  assert.match(programCode, /id: "signal-bell"/)
  assert.match(programCode, /class: "tall"/)
})
