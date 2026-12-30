import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import test from "node:test"
import { parseXml } from "../scripts/audit-icons.mjs"
import { Node, element, storyRuns, withStoryDOM } from "../scripts/lib/story-node.mjs"
import { ICON_STORIES } from "../site/engine/stories.mjs"
import {
  MOTION,
  SPRINGS,
  arcLunge,
  follow,
  go,
  hinge,
  impulse,
  physicalSpring,
  settleMs,
} from "../site/engine/physics.mjs"

const icons = JSON.parse(await readFile(new URL("../icons.json", import.meta.url), "utf8"))

test("ICON_STORIES has exact 1:1 parity with icons.json and valid metadata", () => {
  const iconNames = icons.map((i) => i.name).sort()
  const storyNames = Object.keys(ICON_STORIES).sort()

  const missingStories = iconNames.filter((n) => !ICON_STORIES[n])
  const orphanStories = storyNames.filter((n) => !iconNames.includes(n))
  assert.deepEqual(missingStories, [], `Icons missing animation stories: ${missingStories.join(", ")}`)
  assert.deepEqual(orphanStories, [], `Orphan stories without icons: ${orphanStories.join(", ")}`)
  assert.equal(storyNames.length, iconNames.length)

  for (const [name, story] of Object.entries(ICON_STORIES)) {
    assert.ok([1, 2, 3].includes(story.rung), `${name}: invalid rung ${story.rung}`)
    assert.equal(typeof story.means, "string", `${name}: means must be a string`)
    assert.ok(story.means.trim().length > 0, `${name}: means must be non-empty`)
    assert.equal(typeof story.says, "string", `${name}: says must be a string`)
    assert.ok(story.says.trim().length > 0, `${name}: says must be non-empty`)
    assert.equal(typeof story.holds, "boolean", `${name}: holds must be boolean`)
    assert.equal(typeof story.animate, "function", `${name}: animate must be a function`)
    assert.ok(story.duration >= 150 && story.duration <= 2000, `${name}: duration ${story.duration} out of range`)
  }
})

test("icon physics primitives support material profiles, curved arcLunge, impulses, and spring dur fitting", () => {
  // 1. Named material profiles & physicalSpring helper
  for (const [key, s] of Object.entries(MOTION)) {
    assert.ok(s.freq > 0 && s.zeta > 0, `MOTION.${key} must have positive freq and zeta`)
  }
  const ps = physicalSpring({ mass: 1.5, stiffness: 400, damping: 38 })
  assert.ok(ps.freq > 0 && ps.zeta > 0)

  // 2. Critical-damping zero-displacement impulse does not truncate before its peak (P2.2)
  const critImp = settleMs({ freq: 1.0, zeta: 1.0 }, 0, 100)
  assert.ok(critImp > 350, `critical impulse settleMs (${critImp}) must extend past 159ms peak`)

  // 3. go() respects dur when ease: "spring" (P2.1)
  const lid = go(-22, { dur: 300, ease: "spring", spring: MOTION.lid })
  assert.equal(lid(0), 0)
  assert.equal(lid(300), -22)

  // 4. arcLunge has exact zero endpoints, smooth curved mid-flight, and returns to 0
  const peel = arcLunge([2.1, -2.1], { bend: 0.6, out: 190, hold: 150, spring: MOTION.paper })
  assert.equal(peel.x(0), 0)
  assert.equal(peel.y(0), 0)
  assert.ok(Math.abs(peel.x(190) - 2.1) < 1e-3 && Math.abs(peel.y(190) - -2.1) < 1e-3)
  assert.ok(Math.abs(peel.x(760)) < 0.05 && Math.abs(peel.y(760)) < 0.05)

  // 5. follow(), impulse(), and hinge() produce finite curves
  const lagged = follow(lid, { lag: 40, gain: 0.8 })
  assert.equal(lagged(20), 0)
  assert.ok(Math.abs(lagged(340) - -17.6) < 1e-3)
  const imp = impulse({ at: 50, v0: 30, spring: MOTION.detent })
  assert.equal(imp(0), 0)
  assert.ok(Math.abs(imp(90)) > 0.1)
  const h = hinge(-22, { dur: 320, spring: MOTION.lid })
  assert.equal(h(320), -22)
})

test("story stroke literals stay at 2u or heavier with no stroke-opacity hairlines", async () => {
  const storiesDir = new URL("../site/engine/stories/", import.meta.url)
  const files = (await readdir(storiesDir)).filter((f) => f.endsWith(".mjs")).sort()
  const violations = []
  for (const file of files) {
    const src = await readFile(new URL(file, storiesDir), "utf8")
    if (/\bstroke-opacity\b/.test(src)) {
      violations.push(`${file}: contains stroke-opacity`)
    }
    // Check every stroke-width attribute literal in object/attribute blocks (including shared attr objects),
    // exempting explicit black mask occluders (e.g. stroke: "black").
    for (const m of src.matchAll(/\{([^{}]*["']?stroke-width["']?\s*:\s*["']?([0-9.]+)["']?[^{}]*)\}/g)) {
      const block = m[1]
      const width = Number(m[2])
      if (!Number.isFinite(width) || width >= 2) continue
      if (/["']?stroke["']?\s*:\s*["'](?:black|#000(?:000)?|none)["']/i.test(block)) continue
      violations.push(`${file}: stroke-width=${m[2]} (< 2)`)
    }
  }
  assert.deepEqual(violations, [], `Full-ink 2u story violations:\n${violations.join("\n")}`)
})

test("added marks flag interpolated opacity in keyframes and tracks", () => {
  const fades = withStoryDOM(() => icons.flatMap(({ name, svg }) =>
    recordFades(ICON_STORIES[name], element(parseXml(svg))).map(kind => name + ":" + kind)))
  assert.deepEqual(fades.sort(), [
    "assistant-monogram-g:extra-path", "assistant-monogram-m:extra-path",
    ...Array(5).fill("building-2:extra-rect"),
    ...Array(3).fill("flask-conical:extra-circle"),
    ...Array(5).fill("lightbulb:extra-path"),
    ...Array(4).fill("microphone:extra-path"),
    ...Array(3).fill("source-experiment:extra-circle"),
    ...Array(5).fill("wifi-off:path"),
  ])
})

test("flask bubbles expose the actual fade to the ink check", () => {
  const previous = globalThis.document
  const dots = []
  try {
    globalThis.document = { createElementNS: () => ({ dataset: {}, setAttribute(key, value) { this[key] = value } }) }
    const svg = { children: [], appendChild(dot) { this.children.push(dot) } }
    ICON_STORIES["flask-conical"].animate(svg, {
      waapi(dot, frames) {
        assert.equal(dot.dataset.fxExtra, "true")
        dots.push(frames.map(frame => frame.opacity))
      },
    })
    assert.deepEqual(dots, Array.from({ length: 3 }, () => [0, 1, 1]))
  } finally {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  }
})

function recordFades(story, svg = new Node("svg")) {
  const counts = new Map()
  function record(node, frames) {
    const values = Array.isArray(frames) ? frames.map(frame => frame.opacity) : [frames.opacity].flat()
    const offsets = Array.isArray(frames) ? frames.map(frame => frame.offset) : [frames.offset].flat()
    const start = node.style.opacity ?? node.getAttribute("opacity") ?? 1
    // A partial range interpolates from or back to the underlying opacity.
    if (values.length === 1 || offsets[0] > 0 || (offsets[values.length - 1] ?? 1) < 1) values.push(start)
    const levels = values.map(value => {
      const level = String(value ?? start).trim()
      return level.endsWith("%") ? parseFloat(level) / 100 : Number(level)
    })
    if (new Set(levels).size > 1) return (node.dataset.fxExtra ? "extra-" : "") + node.tagName
  }
  // Count repeated marks within a playback, without counting the same fade six times.
  for (const run of storyRuns(story, svg)) {
    const seen = new Map()
    run.waapi = (node, frames) => {
      const kind = record(node, frames)
      if (kind) seen.set(kind, (seen.get(kind) ?? 0) + 1)
    }
    story.animate(run.stageSvg, run)
    for (const [kind, n] of seen) counts.set(kind, Math.max(counts.get(kind) ?? 0, n))
  }
  return [...counts].flatMap(([kind, n]) => Array(n).fill(kind))
}

test("opacity changes depend on recorded values", () => {
  const wrong = []
  for (const values of [[0, 1], [1, 0], [0, .4, 0], [1, .3, 1], ["0", "1"], [1, 1], [0, 0], [1, "1"], [.5], [1], []]) {
    const changes = new Set(values.map(Number)).size > 1
    const frames = values.map(opacity => ({ opacity }))
    for (const animate of [
      (mark, ctx) => ctx.waapi(mark, frames, {}),
      (mark, ctx) => ctx.waapi(mark, { opacity: values }, {}),
    ]) {
      const destination = values.length === 1 && Number(values[0]) !== 1
      if (Boolean(recordFades({ animate, duration: 200 }).length) !== (changes || destination)) wrong.push(values)
    }
    const animate = (mark, ctx) => ctx.track(mark, { opacity: ms => values[Math.min(values.length - 1, Math.floor(ms / 100))] }, 200)
    if (Boolean(recordFades({ animate, duration: 200 }).length) !== changes) wrong.push(values)
  }
  assert.deepEqual(wrong, [])
  assert.deepEqual(recordFades({ animate(mark, ctx) { ctx.waapi(mark, [{ opacity: 1 }, { opacity: 1 }], {}) } }), [])
})

test("opacity offsets leave implicit endpoints at the starting value", () => {
  const missed = []
  for (const opacity of [.2, "40%", 0, "100%"]) {
    for (const [first, last] of [[0, 1], [.25, .75], [0, .8], [.1, 1], [null, .6], [.3, null], [null, null]]) {
      const expected = opacity !== "100%" && (first > 0 || (last ?? 1) < 1)
      for (const frames of [
        [{ offset: first, opacity }, { offset: last, opacity }],
        { offset: [first, last], opacity: [opacity, opacity] },
      ]) {
        const fades = recordFades({ animate(node, ctx) { ctx.waapi(node, frames) } })
        if (Boolean(fades.length) !== expected) missed.push(frames)
      }
    }
  }
  // A shorter offset list leaves the remaining offsets unspecified.
  for (const offset of [0, [0], [0, .5], [0, null]]) {
    const frames = { opacity: [.2, .2, .2], offset }
    if (recordFades({ animate(node, ctx) { ctx.waapi(node, frames) } }).length) missed.push(frames)
  }
  assert.equal(missed.length, 0)
})

test("missing opacity inherits the mark's starting value and percentages are numeric", () => {
  const missed = []
  for (const start of [1, .5, "25%", 0]) {
    const mark = new Node("path", { opacity: start })
    for (const value of [0, .4, "40%", "100%", "25%", "50%", 1]) {
      const number = x => String(x).endsWith("%") ? parseFloat(x) / 100 : Number(x)
      for (const frames of [[{ opacity: value }], { opacity: value }, { opacity: [value] }, [{}, { opacity: value }], [{ opacity: value }, {}], [{ opacity: value }, {}, { opacity: value }], { opacity: [undefined, value] }]) {
        const fades = recordFades({ animate(node, ctx) { ctx.waapi(node, frames) } }, mark)
        if (fades.length !== Number(number(start) !== number(value))) missed.push({ start, frames })
      }
    }
  }
  assert.equal(missed.length, 0)
})

test("missing track samples use the same starting opacity as keyframes", () => {
  for (const value of [0, .1, .3, .4, .6, .75, "20%", "75%", "100%", 1]) {
    const mark = new Node("path", { opacity: "50%" })
    for (const missing of [0, 1, 2]) {
      const animate = (node, ctx) => ctx.track(node, { opacity: ms => ms === missing ? undefined : value }, 2)
      // All 2 ms samples are in the non-held tail. Held tracks sample all three times.
      assert.deepEqual(recordFades({ animate }, mark), [])
      assert.deepEqual(recordFades({ animate, holds: true }, mark), ["path"])
    }
  }
})

test("track endpoints and draw modes use player frames", () => {
  const missed = []
  for (const end of [0, .1, .2, .25, .3, .4, .5, .6, .75, .8, .9, 1]) {
    for (const holds of [false, true]) {
      const animate = (node, ctx) => ctx.track(node, { opacity: () => 1 }, 400, { end: { opacity: end } })
      if (recordFades({ animate, holds }).length !== Number(!holds && end !== 1)) missed.push(end)
    }
  }
  for (const mode of ["appear", "loop", "retract-draw"]) {
    const animate = (node, ctx) => ctx.draw(node, { mode, duration: 220 })
    if (recordFades({ animate }).length !== Number(mode === "appear")) missed.push(mode)
  }
  assert.deepEqual(missed, [])
})

test("missing frames inherit inline opacity before the presentation attribute", () => {
  const missed = []
  for (const start of [0, .1, .25, .33, .5, .8, "5%", "17%", "60%", "90%", "100%"]) {
    const mark = new Node("path", { opacity: 1 })
    mark.style.opacity = start
    const animate = (node, ctx) => ctx.waapi(node, [{}, { opacity: start }])
    if (recordFades({ animate }, mark).length) missed.push(start)
  }
  assert.deepEqual(missed, [])
})

test("conditional fades are checked in every playback mode", () => {
  const missed = []
  for (const trigger of ["hover", "click", "manual"]) for (const reducedMotion of [false, true]) {
    for (const opacity of [0, .2, "40%", .6, .8, "90%", 1]) {
      const animate = (node, ctx) => {
        if (ctx.trigger === trigger && ctx.reducedMotion === reducedMotion) ctx.waapi(node, [{}, { opacity }])
      }
      if (recordFades({ animate }).length !== Number(opacity !== 1)) missed.push({ trigger, reducedMotion, opacity })
    }
  }
  assert.equal(missed.length, 0)
})
