import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"
import { SLIDERS, buildDemoData } from "../scripts/build-program-demo-data.mjs"
import { bubblePathFor, formatProgramSnippet, initProgramChapter, readState } from "../site/landing/program-chapter.js"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const DATA_PATH = join(ROOT, "site/landing/program-demo-data.json")
const SCRIPT_PATH = join(ROOT, "scripts/build-program-demo-data.mjs")

test("build-program-demo-data.mjs --check passes and JSON stays compact (< 25 KiB)", () => {
  const result = spawnSync(process.execPath, [SCRIPT_PATH, "--check"], { cwd: ROOT, encoding: "utf8" })
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const raw = readFileSync(DATA_PATH, "utf8")
  assert.ok(Buffer.byteLength(raw) < 25 * 1024, `program-demo-data.json is ${Buffer.byteLength(raw)} B (limit < 25 KiB)`)
})

test("program-demo-data.json contains real Fits, too-large, too-small, and 16 px gap verdicts from the real checker", () => {
  const data = JSON.parse(readFileSync(DATA_PATH, "utf8"))
  const released = readFileSync(join(ROOT, "catalog/message-circle/icon.svg"), "utf8").trim()
  const releasedD = released.match(/d="([^"]+)"/)[1]

  const expectedStates = SLIDERS.r.values.length * SLIDERS.tail.values.length * SLIDERS.spread.values.length
  assert.equal(data.states.length, expectedStates)

  // Canonical fitted state matches catalog/message-circle/icon.svg byte-for-byte.
  const fitState = readState(data, ...data.fitIndices)
  assert.equal(fitState.ok, true)
  assert.equal(fitState.verdict, "Fits.")
  assert.equal(fitState.d, releasedD)
  assert.equal(fitState.fix, "")

  // Real verdicts across the slider space.
  const verdicts = new Set(data.states.map((tuple) => data.verdicts[tuple[1]].text))
  assert.ok(verdicts.has("Fits."))
  assert.ok(verdicts.has("Looks larger than its neighbours."))
  assert.ok(verdicts.has("The gap closes at 16 px."))
  assert.ok(verdicts.has("Looks smaller than its neighbours."))

  // Oversized bubble triggers real class-size/edge warning with named-part fix.
  const large = readState(data, SLIDERS.r.values.length - 1, SLIDERS.tail.fitIndex, SLIDERS.spread.fitIndex)
  assert.equal(large.ok, false)
  assert.equal(large.verdict, "Looks larger than its neighbours.")
  assert.match(large.fix, /bubble: reduce r/)

  // Narrow opening triggers real 16 px gap warning with light16 below legibility limit.
  const pinched = readState(data, SLIDERS.r.fitIndex, SLIDERS.tail.fitIndex, 0)
  assert.equal(pinched.ok, false)
  assert.equal(pinched.verdict, "The gap closes at 16 px.")
  assert.ok(pinched.light16 < data.classLimits.light16Min)
  assert.match(pinched.fix, /spreadDeg/)

  // Undersized bubble triggers real too-small warning with named-part fix.
  const small = readState(data, 0, SLIDERS.tail.fitIndex, SLIDERS.spread.fitIndex)
  assert.equal(small.ok, false)
  assert.equal(small.verdict, "Looks smaller than its neighbours.")
  assert.match(small.fix, /bubble: increase r/)

  // Embeds all 4 neighbours and 5 animation decision steps.
  assert.deepEqual(data.neighbors.map((n) => n.id), ["home", "search", "calendar", "bell"])
  assert.equal(data.animationSteps.length, 5)
  assert.deepEqual(data.animationSteps.map((s) => s.id), ["trigger", "reuse", "anchor", "poses", "interruption"])
})

test("program-chapter.js bubblePathFor matches the compiled icon-program path at fitted state", () => {
  const data = JSON.parse(readFileSync(DATA_PATH, "utf8"))
  const [ri, ti, si] = data.fitIndices
  const r = data.sliders.r.values[ri]
  const tail = data.sliders.tail.values[ti]
  const spread = data.sliders.spread.values[si]
  assert.equal(bubblePathFor(r, tail, spread), readState(data, ri, ti, si).d)

  const snippet = formatProgramSnippet(r, tail, spread)
  assert.equal(snippet.split("\n").length, 10)
  assert.match(snippet, /id: "message-circle"/)
  assert.match(snippet, /spreadDeg: 40\.5/)
})

test("buildDemoData is deterministic across runs", async () => {
  const disk = readFileSync(DATA_PATH, "utf8")
  const fresh = `${JSON.stringify(await buildDemoData(ROOT))}\n`
  assert.equal(fresh, disk)
})

test("initProgramChapter drives sliders, Fit reset, 5-step stepper, and Stop now interrupt", async () => {
  const data = JSON.parse(readFileSync(DATA_PATH, "utf8"))
  const makeEl = (attrs = {}) => {
    const map = new Map(Object.entries(attrs))
    const listeners = new Map()
    const el = {
      dataset: {},
      style: {},
      textContent: "",
      value: "",
      min: "",
      max: "",
      step: "",
      disabled: false,
      hidden: false,
      getAttribute: (k) => map.get(k) ?? null,
      setAttribute: (k, v) => map.set(k, String(v)),
      querySelector: () => null,
      cloneNode: () => makeEl(Object.fromEntries(map)),
      replaceChildren() {},
      addEventListener: (t, fn) => {
        if (!listeners.has(t)) listeners.set(t, [])
        listeners.get(t).push(fn)
      },
      removeEventListener: (t, fn) => {
        const list = listeners.get(t)
        if (list) listeners.set(t, list.filter((x) => x !== fn))
      },
      dispatch(t) {
        for (const fn of listeners.get(t) ?? []) fn({ type: t })
      },
    }
    return el
  }

  const sliderR = makeEl({ "data-program-slider": "r" })
  const sliderTail = makeEl({ "data-program-slider": "tail" })
  const sliderSpread = makeEl({ "data-program-slider": "spread" })
  const livePath = makeEl({ "data-program-live-path": "" })
  const codeEl = makeEl({ "data-program-code": "" })
  const verdictEl = makeEl({ "data-program-verdict": "" })
  const metricsEl = makeEl({ "data-program-metrics": "" })
  const fixEl = makeEl({ "data-program-fix": "" })
  const fitBtn = makeEl({ "data-program-fit": "" })
  const stepBtns = [0, 1, 2, 3, 4].map((i) => makeEl({ "data-program-step": String(i) }))
  const stepTitleEl = makeEl({ "data-program-step-title": "" })
  const stepBodyEl = makeEl({ "data-program-step-body": "" })
  const animSlot = makeEl({ "data-program-anim-slot": "", "data-size": "48" })
  const playBtn = makeEl({ "data-program-anim-play": "" })
  const stopBtn = makeEl({ "data-program-anim-stop": "" })
  const animStatusEl = makeEl({ "data-program-anim-status": "" })

  // Stub document.createElement("template") for parseIconSvg in Node.
  const prevDoc = globalThis.document
  globalThis.document = {
    createElement: () => ({
      innerHTML: "",
      content: { firstElementChild: makeEl({ viewBox: "0 0 24 24", "stroke-width": "2" }) },
    }),
  }

  let activeRuns = 0
  let stopped = false
  const fakePlayer = {
    bindHost: () => () => {},
    playSlot: () => {
      activeRuns = 1
      return {
        currentTime: 180,
        duration: 460,
        onTime(cb) { cb(180, 460, "running") },
        onDone() {},
      }
    },
    stopSlot: () => {
      stopped = true
      activeRuns = 0
    },
    getStats: () => ({ activeRuns }),
  }

  const bySelector = {
    '[data-program-slider="r"], #program-r': sliderR,
    '[data-program-slider="tail"], #program-tail': sliderTail,
    '[data-program-slider="spread"], #program-spread': sliderSpread,
    "[data-program-code]": codeEl,
    "[data-program-verdict]": verdictEl,
    "[data-program-metrics]": metricsEl,
    "[data-program-fix]": fixEl,
    "[data-program-fit]": fitBtn,
    "[data-program-step-title]": stepTitleEl,
    "[data-program-step-body]": stepBodyEl,
    "[data-program-anim-slot]": animSlot,
    "[data-program-anim-play]": playBtn,
    "[data-program-anim-stop]": stopBtn,
    "[data-program-anim-status]": animStatusEl,
  }
  const section = {
    dataset: {},
    querySelector: (sel) => bySelector[sel] ?? null,
    querySelectorAll: (sel) => {
      if (sel.includes("data-program-live-path")) return [livePath]
      if (sel === "[data-program-step]") return stepBtns
      return []
    },
  }

  try {
    const api = await initProgramChapter(section, {
      data,
      player: fakePlayer,
      reduce: { matches: false, addEventListener() {}, removeEventListener() {} },
    })

    // Initial fitted state
    assert.equal(verdictEl.textContent, "Fits.")
    assert.equal(fitBtn.disabled, true)
    assert.equal(livePath.getAttribute("d"), readState(data, ...data.fitIndices).d)

    // Drag bubble size to max -> triggers real warning & enables Fit
    sliderR.value = String(SLIDERS.r.values.length - 1)
    sliderR.dispatch("input")
    assert.equal(verdictEl.textContent, "Looks larger than its neighbours.")
    assert.equal(fitBtn.disabled, false)
    assert.match(codeEl.textContent, /r: 10\.5/)

    // Narrow opening -> triggers 16 px gap warning
    sliderR.value = String(SLIDERS.r.fitIndex)
    sliderSpread.value = "0"
    sliderSpread.dispatch("input")
    assert.equal(verdictEl.textContent, "The gap closes at 16 px.")
    assert.match(fixEl.textContent, /spreadDeg/)

    // Fit restores canonical state synchronously in Node (no rAF)
    fitBtn.dispatch("click")
    assert.equal(verdictEl.textContent, "Fits.")
    assert.equal(fitBtn.disabled, true)

    // Stepper switches through all 5 decisions
    stepBtns[4].dispatch("click")
    assert.equal(stepTitleEl.textContent, "5. End & interruption")
    assert.match(stepBodyEl.textContent, /static SVG/)

    // Play & Stop now interrupt immediately with 0 active runs
    await api.playAnimation()
    assert.equal(stopBtn.disabled, false)
    stopBtn.dispatch("click")
    assert.equal(stopped, true)
    assert.equal(stopBtn.disabled, true)
    assert.match(animStatusEl.textContent, /Stopped at 180 ms.*0 active runs/)

    api.dispose()
  } finally {
    globalThis.document = prevDoc
  }
})
