#!/usr/bin/env node
// Standalone zero-leak motion lifecycle stress benchmark.
// Usage: node scripts/stress-motion.mjs [--cycles 100] [--icons 200] [--json]
//
// Exercises both `motion.mjs` (`createMotionController`) and `site/engine/player.mjs`
// (`IconMotionPlayer`) across N icons x M mount/unmount cycles (default 200 x 100 = 20,000
// icon lifecycle ops per engine), covering static mounts, cancelled intent hovers, running
// animations, `holds: true` mid-reverse re-entry, `releaseAfterHold`, offscreen/visibility
// transitions, reduced-motion toggles, detached slots, and racing async `loadStory` calls. For
// `motion.mjs` it also checks that every slot ends with the host's own nodes and nothing else, that no
// `MutationObserver` stays connected, and that failed loads reach `onError`.

import assert from "node:assert/strict"
import { performance } from "node:perf_hooks"
import { createMotionController } from "../motion.mjs"
import { IconMotionPlayer } from "../site/engine/player.mjs"

function parseArgs(argv) {
  let cycles = 100
  let icons = 200
  let json = false
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === "--cycles") cycles = Math.max(1, Number(argv[++i]))
    else if (a === "--icons") icons = Math.max(1, Number(argv[++i]))
    else if (a === "--json") json = true
    else if (a === "-h" || a === "--help") {
      console.log("usage: node scripts/stress-motion.mjs [--cycles 100] [--icons 200] [--json]")
      process.exit(0)
    } else {
      throw new Error(`Unknown argument: ${a}`)
    }
  }
  if (!Number.isFinite(cycles) || !Number.isFinite(icons)) {
    throw new Error("--cycles and --icons must be finite numbers")
  }
  return { cycles, icons, json }
}

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

async function flushMicrotasks(turns = 6) {
  for (let i = 0; i < turns; i++) await Promise.resolve()
}

function percentile(sorted, p) {
  if (!sorted.length) return 0
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * (sorted.length - 1)))
  return sorted[idx]
}

function installInstrumentedEnv() {
  const saved = {
    window: globalThis.window,
    document: globalThis.document,
    IntersectionObserver: globalThis.IntersectionObserver,
    MutationObserver: globalThis.MutationObserver,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
  }

  let now = 0
  let nextTimerId = 1
  let nextIntervalId = 1
  let nextRafId = 1

  const activeTimers = new Map()
  const activeIntervals = new Map()
  const activeRafs = new Map()
  const mqlListeners = new Set()
  const docListeners = new Map()
  const activeObservers = new Set()

  const counters = {
    timersCreated: 0,
    timersCleared: 0,
    timersFired: 0,
    intervalsCreated: 0,
    rafsCreated: 0,
    rafsCancelled: 0,
    rafsFired: 0,
    ioCreated: 0,
    ioDisconnected: 0,
    ioObservedPeak: 0,
    ioObservedCurrent: 0,
    docListenerCount: 0,
    hostListenerCount: 0,
    hostListenersAdded: 0,
    hostListenersRemoved: 0,
    activeAnimations: 0,
    mutationObservers: 0,
    clones: 0,
    mutations: 0,
  }

  const mql = {
    media: "(prefers-reduced-motion: reduce)",
    matches: false,
    addEventListener(type, fn) {
      if (type === "change") mqlListeners.add(fn)
    },
    removeEventListener(type, fn) {
      if (type === "change") mqlListeners.delete(fn)
    },
  }

  const doc = {
    hidden: false,
    addEventListener(type, fn) {
      let set = docListeners.get(type)
      if (!set) {
        set = new Set()
        docListeners.set(type, set)
      }
      if (!set.has(fn)) {
        set.add(fn)
        counters.docListenerCount += 1
      }
    },
    removeEventListener(type, fn) {
      const set = docListeners.get(type)
      if (set && set.delete(fn)) {
        counters.docListenerCount -= 1
      }
    },
  }

  class MockIntersectionObserver {
    constructor(callback, options) {
      this.callback = callback
      this.options = options
      this.targets = new Set()
      this.disconnected = false
      counters.ioCreated += 1
      activeObservers.add(this)
    }
    observe(el) {
      if (this.disconnected || this.targets.has(el)) return
      this.targets.add(el)
      counters.ioObservedCurrent += 1
      if (counters.ioObservedCurrent > counters.ioObservedPeak) {
        counters.ioObservedPeak = counters.ioObservedCurrent
      }
    }
    unobserve(el) {
      if (this.targets.delete(el)) {
        counters.ioObservedCurrent -= 1
      }
    }
    disconnect() {
      if (this.disconnected) return
      this.disconnected = true
      counters.ioObservedCurrent -= this.targets.size
      this.targets.clear()
      activeObservers.delete(this)
      counters.ioDisconnected += 1
    }
  }

  // Counts connections only. `test/motion-host.test.mjs` covers what the callback does.
  class MockMutationObserver {
    constructor() {
      this.connected = false
    }
    observe() {
      if (!this.connected) counters.mutationObservers += 1
      this.connected = true
    }
    disconnect() {
      if (this.connected) counters.mutationObservers -= 1
      this.connected = false
    }
  }

  class MockAnimation {
    constructor() {
      this.currentTime = 0
      this.cancelled = false
      counters.activeAnimations += 1
    }
    pause() {}
    cancel() {
      if (!this.cancelled) {
        this.cancelled = true
        counters.activeAnimations -= 1
      }
    }
  }

  function createStyle() {
    const values = new Map()
    return {
      getPropertyValue: (name) => values.get(name)?.[0] ?? "",
      getPropertyPriority: (name) => values.get(name)?.[1] ?? "",
      setProperty(name, value, priority = "") {
        if (value) values.set(name, [value, priority])
        else values.delete(name)
      },
    }
  }

  class MockElement {
    constructor(tagName) {
      this.tagName = tagName
      this.isConnected = true
      this.parent = null
      this.children = []
      this.dataset = {}
      this.style = createStyle()
      this._listeners = null
      this._mutations = 0
    }
    append(child) {
      child.parent = this
      this.children.push(child)
    }
    get parentNode() {
      return this.parent
    }
    get nextSibling() {
      return this.parent?.children[this.parent.children.indexOf(this) + 1] ?? null
    }
    insertBefore(node, ref) {
      counters.mutations += 1
      this._mutations += 1
      if (ref && !this.children.includes(ref)) throw new Error("insertBefore: ref is not a child")
      if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1)
      this.children.splice(ref ? this.children.indexOf(ref) : this.children.length, 0, node)
      node.parent = this
      return node
    }
    removeChild(node) {
      counters.mutations += 1
      this._mutations += 1
      const idx = this.children.indexOf(node)
      if (idx === -1) throw new Error("removeChild: not a child of this node")
      this.children.splice(idx, 1)
      node.parent = null
      return node
    }
    after(node) {
      this.parent.insertBefore(node, this.nextSibling)
    }
    remove() {
      this.parent?.removeChild(this)
    }
    getAttribute() {
      return null
    }
    removeAttribute() {}
    addEventListener(type, fn, opts) {
      const signal = opts && typeof opts === "object" ? opts.signal : null
      if (signal?.aborted) return
      if (!this._listeners) this._listeners = new Map()
      let set = this._listeners.get(type)
      if (!set) {
        set = new Set()
        this._listeners.set(type, set)
      }
      if (!set.has(fn)) {
        set.add(fn)
        counters.hostListenerCount += 1
        counters.hostListenersAdded += 1
        if (signal) {
          signal.addEventListener("abort", () => this.removeEventListener(type, fn), { once: true })
        }
      }
    }
    removeEventListener(type, fn) {
      if (!this._listeners) return
      const set = this._listeners.get(type)
      if (set && set.delete(fn)) {
        counters.hostListenerCount -= 1
        counters.hostListenersRemoved += 1
      }
    }
    dispatchEvent(event) {
      if (!this._listeners) return
      const ev = typeof event === "string" ? { type: event } : event
      const set = this._listeners.get(ev.type)
      if (!set || set.size === 0) return
      for (const fn of [...set]) fn(ev)
    }
    querySelector(selector) {
      if (selector === "svg") {
        for (let i = 0; i < this.children.length; i++) {
          if (this.children[i].tagName === "svg") return this.children[i]
        }
      }
      return null
    }
    replaceChildren(...nodes) {
      counters.mutations += 1
      this._mutations += 1
      for (let i = 0; i < this.children.length; i++) this.children[i].parent = null
      this.children = nodes
      for (let i = 0; i < nodes.length; i++) nodes[i].parent = this
    }
    contains(node) {
      return this === node || this.children.includes(node)
    }
    closest(selector) {
      let cur = this
      while (cur) {
        if (selector === "[data-fx-host]" && cur.dataset.fxHost !== undefined) return cur
        cur = cur.parent
      }
      return null
    }
    cloneNode() {
      counters.clones += 1
      const copy = new MockElement(this.tagName)
      copy.dataset = { ...this.dataset }
      return copy
    }
    animate() {
      return new MockAnimation()
    }
    getTotalLength() {
      return 32
    }
  }

  function createTile(fxHost) {
    const host = new MockElement("button")
    if (fxHost) host.dataset.fxHost = "true"
    const slot = new MockElement("span")
    const svg = new MockElement("svg")
    slot.append(svg)
    host.append(slot)
    return { host, slot, svg }
  }

  globalThis.window = {
    matchMedia() {
      return mql
    },
  }
  globalThis.document = doc
  globalThis.IntersectionObserver = MockIntersectionObserver
  globalThis.MutationObserver = MockMutationObserver
  globalThis.setTimeout = (fn, delay = 0) => {
    const id = nextTimerId++
    counters.timersCreated += 1
    activeTimers.set(id, { fn, at: now + Math.max(0, delay) })
    return id
  }
  globalThis.clearTimeout = (id) => {
    if (activeTimers.delete(id)) counters.timersCleared += 1
  }
  globalThis.setInterval = (fn, delay = 0) => {
    const id = nextIntervalId++
    counters.intervalsCreated += 1
    activeIntervals.set(id, { fn, delay })
    return id
  }
  globalThis.clearInterval = (id) => {
    activeIntervals.delete(id)
  }
  globalThis.requestAnimationFrame = (fn) => {
    const id = nextRafId++
    counters.rafsCreated += 1
    activeRafs.set(id, fn)
    return id
  }
  globalThis.cancelAnimationFrame = (id) => {
    if (activeRafs.delete(id)) counters.rafsCancelled += 1
  }

  function advanceTimers(ms) {
    const target = now + ms
    while (activeTimers.size > 0) {
      let earliestId = null
      let earliestAt = Infinity
      for (const [id, entry] of activeTimers.entries()) {
        if (entry.at <= target && entry.at < earliestAt) {
          earliestAt = entry.at
          earliestId = id
        }
      }
      if (earliestId === null) break
      const entry = activeTimers.get(earliestId)
      activeTimers.delete(earliestId)
      now = entry.at
      counters.timersFired += 1
      entry.fn()
    }
    now = target
  }

  function stepFrame(ts) {
    if (activeRafs.size === 0) return
    const batch = [...activeRafs.values()]
    activeRafs.clear()
    for (let i = 0; i < batch.length; i++) {
      counters.rafsFired += 1
      batch[i](ts)
    }
  }

  function setReducedMotion(value) {
    if (mql.matches === value) return
    mql.matches = value
    for (const fn of [...mqlListeners]) fn({ matches: value, media: mql.media })
  }

  function setHidden(value) {
    if (doc.hidden === value) return
    doc.hidden = value
    const set = docListeners.get("visibilitychange")
    if (!set) return
    for (const fn of [...set]) fn({ type: "visibilitychange" })
  }

  function notifyIntersecting(entries) {
    for (const io of activeObservers) {
      const relevant = entries.filter((e) => io.targets.has(e.target))
      if (relevant.length) io.callback(relevant, io)
    }
  }

  function snapshot() {
    return {
      activeTimers: activeTimers.size,
      activeIntervals: activeIntervals.size,
      activeRafs: activeRafs.size,
      observedElements: counters.ioObservedCurrent,
      activeObservers: activeObservers.size,
      ioCreated: counters.ioCreated,
      ioDisconnected: counters.ioDisconnected,
      mqlListeners: mqlListeners.size,
      docListeners: counters.docListenerCount,
      hostListeners: counters.hostListenerCount,
      activeAnimations: counters.activeAnimations,
      mutationObservers: counters.mutationObservers,
    }
  }

  function assertZeroLeaks(label) {
    const s = snapshot()
    assert.equal(s.activeTimers, 0, `${label}: ${s.activeTimers} leaked timers`)
    assert.equal(s.activeIntervals, 0, `${label}: ${s.activeIntervals} leaked intervals`)
    assert.equal(s.activeRafs, 0, `${label}: ${s.activeRafs} leaked rAFs`)
    assert.equal(s.observedElements, 0, `${label}: ${s.observedElements} leaked IO targets`)
    assert.equal(s.activeObservers, 0, `${label}: ${s.activeObservers} undisconnected IO`)
    assert.equal(s.ioDisconnected, s.ioCreated, `${label}: IO disconnect count mismatch`)
    assert.equal(s.mqlListeners, 0, `${label}: ${s.mqlListeners} leaked MQL listeners`)
    assert.equal(s.docListeners, 0, `${label}: ${s.docListeners} leaked document listeners`)
    assert.equal(s.hostListeners, 0, `${label}: ${s.hostListeners} leaked host listeners`)
    assert.equal(s.activeAnimations, 0, `${label}: ${s.activeAnimations} leaked WAAPI animations`)
    assert.equal(s.mutationObservers, 0, `${label}: ${s.mutationObservers} leaked MutationObservers`)
  }

  function resetCounters() {
    for (const k of Object.keys(counters)) counters[k] = 0
  }

  function restore() {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete globalThis[k]
      else globalThis[k] = v
    }
  }

  return {
    counters,
    createTile,
    advanceTimers,
    stepFrame,
    setReducedMotion,
    setHidden,
    notifyIntersecting,
    snapshot,
    assertZeroLeaks,
    resetCounters,
    restore,
  }
}

const ONE_SHOT = {
  duration: 180,
  holds: false,
  animate(svg, ctx) {
    ctx.waapi(svg, [{ opacity: 1 }, { opacity: 0.6 }, { opacity: 1 }], { duration: 180 })
    ctx.morph({ duration: 180, onUpdate() {} })
  },
}

const HOLD_STORY = {
  duration: 120,
  holds: true,
  animate(svg, ctx) {
    ctx.waapi(svg, [{ transform: "translateY(0)" }, { transform: "translateY(-2px)" }], {
      duration: 120,
    })
  },
}

const DRAW_STORY = {
  duration: 160,
  holds: false,
  animate(svg, ctx) {
    ctx.draw(svg, { duration: 160, mode: "appear" })
  },
}

async function runControllerSuite(env, { cycles, icons }) {
  env.resetCounters()
  env.setHidden(false)
  env.setReducedMotion(false)
  const rng = mulberry32(0x5eed1234)
  const cycleTimes = []
  let peakRss = 0
  let peakHeap = 0
  let frameTs = 0
  let asyncLoads = 0
  let asyncRejects = 0
  let asyncAborts = 0
  let staticVerified = 0
  let errorsReported = 0

  let controller = null
  let pendingDeferreds = []

  const makeController = (cycle) =>
    createMotionController({
      stories: { one: ONE_SHOT, hold: HOLD_STORY, draw: DRAW_STORY },
      offscreenPolicy: cycle % 5 === 0 ? "stop" : "pause",
      hiddenPolicy: cycle % 7 === 0 ? "stop" : "pause",
      intentMs: 50,
      clickHoldMs: 400,
      onError(error) {
        assert.equal(error.code, "story-load-failed")
        errorsReported += 1
      },
      loadStory(name, signal) {
        asyncLoads += 1
        const d = deferred()
        const shouldReject = rng() < 0.2
        if (shouldReject) asyncRejects += 1
        const record = { name, d, shouldReject, signal, settled: false }
        signal.addEventListener(
          "abort",
          () => {
            asyncAborts += 1
          },
          { once: true }
        )
        pendingDeferreds.push(record)
        return d.promise
      },
    })

  controller = makeController(0)
  const suiteStart = performance.now()

  for (let cycle = 0; cycle < cycles; cycle++) {
    // Rotate controller every 20 cycles to exercise both empty-drain and full destroy().
    if (cycle > 0 && cycle % 20 === 0) {
      controller.dispose()
      env.assertZeroLeaks(`motion.mjs rotate@${cycle}`)
      controller = makeController(cycle)
    }

    const t0 = performance.now()
    const tiles = new Array(icons)
    const disposers = new Array(icons)
    const offscreenTargets = []
    const midReverseTiles = []
    const detachTiles = []
    const asyncTiles = []
    pendingDeferreds = []

    const sharedLazyA = `lazy-a-${cycle}`
    const sharedLazyB = `lazy-b-${cycle}`

    for (let i = 0; i < icons; i++) {
      const tile = env.createTile(i % 2 === 0)
      tiles[i] = tile
      const bucket = i % 10

      if (bucket === 0 || bucket === 1) {
        // Pure static mount (never triggered)
        disposers[i] = controller.bind(tile.host, tile.slot, `static-never-loaded-${cycle}-${i}`)
        assert.equal(tile.slot._mutations, 0)
        assert.equal("_oilOriginalSvg" in tile.slot, false)
        staticVerified += 1
      } else if (bucket === 2) {
        // Cancelled hover intent (pointerleave / pointercancel / blur)
        disposers[i] = controller.bind(tile.host, tile.slot, "one")
        tile.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
        const ev = i % 3 === 0 ? "pointerleave" : i % 3 === 1 ? "pointercancel" : "blur"
        tile.host.dispatchEvent(ev)
      } else if (bucket === 3) {
        // Completed hover intent -> running one-shot (some draw)
        disposers[i] = controller.bind(tile.host, tile.slot, i % 2 === 0 ? "one" : "draw")
        tile.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
      } else if (bucket === 4) {
        // holds: true -> enter -> held -> leave -> mid-reverse re-enter
        disposers[i] = controller.bind(tile.host, tile.slot, "hold")
        tile.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
        midReverseTiles.push(tile)
      } else if (bucket === 5) {
        // releaseAfterHold click flow
        disposers[i] = controller.bind(tile.host, tile.slot, "hold")
        controller.play(tile.slot, { releaseAfterHold: true })
      } else if (bucket === 6) {
        // Offscreen pause/stop transition while running
        disposers[i] = controller.bind(tile.host, tile.slot, "one")
        controller.play(tile.slot)
        offscreenTargets.push({ target: tile.slot, isIntersecting: false })
      } else if (bucket === 7) {
        // Detach mid-run (zombie rAF test)
        disposers[i] = controller.bind(tile.host, tile.slot, "one")
        controller.play(tile.slot)
        detachTiles.push(tile)
      } else if (bucket === 8) {
        // Racing deduplicated async loadStory
        disposers[i] = controller.bind(tile.host, tile.slot, i % 2 === 0 ? sharedLazyA : sharedLazyB)
        controller.play(tile.slot)
        asyncTiles.push(tile)
      } else {
        // Individual async loadStory + seek/stop
        disposers[i] = controller.bind(tile.host, tile.slot, `lazy-u-${cycle}-${i}`)
        controller.play(tile.slot)
        if (rng() < 0.5) tile.host.dispatchEvent("pointerleave")
        else controller.stop(tile.slot)
      }
    }

    // Advance intent timers and first animation frames
    env.advanceTimers(55)
    env.stepFrame((frameTs += 16))
    env.stepFrame((frameTs += 130))

    // Trigger offscreen + mid-reverse re-hover + detach
    if (offscreenTargets.length) env.notifyIntersecting(offscreenTargets)
    for (const tile of midReverseTiles) tile.host.dispatchEvent("pointerleave")
    env.stepFrame((frameTs += 20))
    env.stepFrame((frameTs += 30))
    for (const tile of midReverseTiles) {
      if (rng() < 0.7) tile.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
    }
    for (const tile of detachTiles) tile.slot.isConnected = false
    env.stepFrame((frameTs += 25))

    // Overlap visibility toggle with offscreen targets
    if (cycle % 2 === 0) {
      env.setHidden(true)
      env.notifyIntersecting(offscreenTargets.map((e) => ({ target: e.target, isIntersecting: true })))
      env.setHidden(false)
    }

    // Settle half of pending async loads mid-cycle, half after unmount (stale epoch)
    for (let j = 0; j < pendingDeferreds.length; j += 2) {
      const rec = pendingDeferreds[j]
      rec.settled = true
      if (rec.shouldReject) rec.d.reject(new Error("simulated-load-error"))
      else rec.d.resolve(ONE_SHOT)
    }
    // Also cancel some async tiles right before microtasks settle
    for (let j = 0; j < asyncTiles.length; j += 3) {
      asyncTiles[j].host.dispatchEvent("pointerleave")
    }
    await flushMicrotasks(4)

    // Advance some click-hold timers (leave others pending until unmount)
    if (cycle % 3 === 0) env.advanceTimers(410)
    env.stepFrame((frameTs += 60))

    // Live reduced-motion toggle on every 4th cycle
    if (cycle % 4 === 0) {
      env.setReducedMotion(true)
      assert.equal(controller.getStats().activeRuns, 0)
      assert.equal(controller.getStats().pendingLoads, 0)
      env.setReducedMotion(false)
    }

    // Unmount all icons in this cycle
    for (let i = 0; i < icons; i++) {
      disposers[i]()
      assert.equal("_oilOriginalSvg" in tiles[i].slot, false)
      assert.deepEqual(tiles[i].slot.children, [tiles[i].svg], "only the host's own node stays")
      assert.equal(tiles[i].svg.style.getPropertyValue("display"), "")
    }
    assert.deepEqual(controller.getStats(), {
      bindings: 0,
      activeRuns: 0,
      pendingLoads: 0,
      observing: false,
    })

    // Resolve remaining async loads AFTER unmount (must never resurrect runs)
    for (const rec of pendingDeferreds) {
      if (rec.settled) continue
      rec.settled = true
      if (rec.shouldReject) rec.d.reject(new Error("late-reject"))
      else rec.d.resolve(ONE_SHOT)
    }
    await flushMicrotasks(6)
    env.advanceTimers(1000)
    env.stepFrame((frameTs += 100))

    env.assertZeroLeaks(`motion.mjs cycle=${cycle}`)

    cycleTimes.push(performance.now() - t0)
    const mem = process.memoryUsage()
    if (mem.rss > peakRss) peakRss = mem.rss
    if (mem.heapUsed > peakHeap) peakHeap = mem.heapUsed
  }

  controller.destroy()
  if (asyncRejects >= 50) assert.ok(errorsReported > 0, "failed loads must reach onError")
  env.assertZeroLeaks("motion.mjs final")
  const totalMs = performance.now() - suiteStart
  const sorted = [...cycleTimes].sort((a, b) => a - b)

  return {
    engine: "motion.mjs (createMotionController)",
    cycles,
    iconsPerCycle: icons,
    totalOps: cycles * icons,
    totalMs: +totalMs.toFixed(2),
    medianCycleMs: +percentile(sorted, 50).toFixed(3),
    p95CycleMs: +percentile(sorted, 95).toFixed(3),
    peakRssMiB: +(peakRss / (1024 * 1024)).toFixed(2),
    peakHeapMiB: +(peakHeap / (1024 * 1024)).toFixed(2),
    staticVerified,
    asyncLoads,
    asyncRejects,
    asyncAborts,
    errorsReported,
    ioCreated: env.counters.ioCreated,
    ioDisconnected: env.counters.ioDisconnected,
    ioObservedPeak: env.counters.ioObservedPeak,
    timersCreated: env.counters.timersCreated,
    rafsCreated: env.counters.rafsCreated,
    leaks: env.snapshot(),
  }
}

async function runPlayerSuite(env, { cycles, icons }) {
  env.resetCounters()
  env.setHidden(false)
  env.setReducedMotion(false)
  const rng = mulberry32(0x12345eed)
  const stories = { one: ONE_SHOT, hold: HOLD_STORY, draw: DRAW_STORY }
  const cycleTimes = []
  let peakRss = 0
  let peakHeap = 0
  let frameTs = 0

  const makePlayer = (cycle) =>
    new IconMotionPlayer(stories, {
      offscreenPolicy: cycle % 5 === 0 ? "stop" : "pause",
      hiddenPolicy: cycle % 7 === 0 ? "stop" : "pause",
    })

  let player = makePlayer(0)
  const suiteStart = performance.now()

  for (let cycle = 0; cycle < cycles; cycle++) {
    if (cycle > 0 && cycle % 20 === 0) {
      player.destroy()
      env.assertZeroLeaks(`player.mjs rotate@${cycle}`)
      player = makePlayer(cycle)
    }

    const t0 = performance.now()
    const tiles = new Array(icons)
    const disposers = new Array(icons)
    const offscreenTargets = []
    const midReverseTiles = []
    const detachTiles = []

    for (let i = 0; i < icons; i++) {
      // Alternate data-fx-host presence to continuously guard against key-mismatch regressions.
      const tile = env.createTile(i % 2 === 0)
      tiles[i] = tile
      const bucket = i % 7

      if (bucket === 0) {
        disposers[i] = player.bindHost(tile.host, tile.slot, "one")
      } else if (bucket === 1) {
        disposers[i] = player.bindHost(tile.host, tile.slot, "one")
        tile.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
        const ev = i % 3 === 0 ? "pointerleave" : i % 3 === 1 ? "pointercancel" : "blur"
        tile.host.dispatchEvent(ev)
      } else if (bucket === 2) {
        disposers[i] = player.bindHost(tile.host, tile.slot, i % 2 === 0 ? "one" : "draw")
        tile.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
      } else if (bucket === 3) {
        disposers[i] = player.bindHost(tile.host, tile.slot, "hold")
        tile.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
        midReverseTiles.push(tile)
      } else if (bucket === 4) {
        disposers[i] = player.bindHost(tile.host, tile.slot, "hold")
        player.playSlot(tile.slot, { releaseAfterHold: true })
      } else if (bucket === 5) {
        disposers[i] = player.bindHost(tile.host, tile.slot, "one")
        player.playSlot(tile.slot)
        offscreenTargets.push({ target: tile.slot, isIntersecting: false })
      } else {
        disposers[i] = player.bindHost(tile.host, tile.slot, "one")
        player.playSlot(tile.slot)
        detachTiles.push(tile)
      }
    }

    env.advanceTimers(55)
    env.stepFrame((frameTs += 16))
    env.stepFrame((frameTs += 130))

    if (offscreenTargets.length) env.notifyIntersecting(offscreenTargets)
    for (const tile of midReverseTiles) tile.host.dispatchEvent("pointerleave")
    env.stepFrame((frameTs += 20))
    env.stepFrame((frameTs += 30))
    for (const tile of midReverseTiles) {
      if (rng() < 0.7) tile.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
    }
    for (const tile of detachTiles) tile.slot.isConnected = false
    env.stepFrame((frameTs += 25))

    if (cycle % 2 === 0) {
      env.setHidden(true)
      env.notifyIntersecting(offscreenTargets.map((e) => ({ target: e.target, isIntersecting: true })))
      env.setHidden(false)
    }
    if (cycle % 3 === 0) env.advanceTimers(510)
    if (cycle % 6 === 0) {
      player.stopAll()
      assert.equal(player.intentTimers.size, 0)
      assert.equal(player.clickHoldTimers.size, 0)
    }
    if (cycle % 4 === 0) {
      env.setReducedMotion(true)
      env.setReducedMotion(false)
    }

    for (let i = 0; i < icons; i++) {
      disposers[i]()
      assert.equal("_oilOriginalSvg" in tiles[i].slot, false)
      assert.equal("_oilIconName" in tiles[i].slot, false)
    }

    await flushMicrotasks(2)
    env.advanceTimers(1000)
    env.stepFrame((frameTs += 100))
    env.assertZeroLeaks(`player.mjs cycle=${cycle}`)

    cycleTimes.push(performance.now() - t0)
    const mem = process.memoryUsage()
    if (mem.rss > peakRss) peakRss = mem.rss
    if (mem.heapUsed > peakHeap) peakHeap = mem.heapUsed
  }

  player.destroy()
  env.assertZeroLeaks("player.mjs final")
  const totalMs = performance.now() - suiteStart
  const sorted = [...cycleTimes].sort((a, b) => a - b)

  return {
    engine: "site/engine/player.mjs (IconMotionPlayer)",
    cycles,
    iconsPerCycle: icons,
    totalOps: cycles * icons,
    totalMs: +totalMs.toFixed(2),
    medianCycleMs: +percentile(sorted, 50).toFixed(3),
    p95CycleMs: +percentile(sorted, 95).toFixed(3),
    peakRssMiB: +(peakRss / (1024 * 1024)).toFixed(2),
    peakHeapMiB: +(peakHeap / (1024 * 1024)).toFixed(2),
    ioCreated: env.counters.ioCreated,
    ioDisconnected: env.counters.ioDisconnected,
    ioObservedPeak: env.counters.ioObservedPeak,
    timersCreated: env.counters.timersCreated,
    rafsCreated: env.counters.rafsCreated,
    leaks: env.snapshot(),
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const env = installInstrumentedEnv()
  try {
    const controllerReport = await runControllerSuite(env, opts)
    const playerReport = await runPlayerSuite(env, opts)
    const summary = {
      passed: true,
      cycles: opts.cycles,
      icons: opts.icons,
      totalOpsPerEngine: opts.cycles * opts.icons,
      results: [controllerReport, playerReport],
    }

    if (opts.json) {
      console.log(JSON.stringify(summary, null, 2))
    } else {
      for (const r of summary.results) {
        console.log(
          `PASS ${r.engine}: ${r.iconsPerCycle}x${r.cycles} (${r.totalOps} ops) in ${r.totalMs} ms ` +
            `(median ${r.medianCycleMs} ms, p95 ${r.p95CycleMs} ms) | ` +
            `peak RSS ${r.peakRssMiB} MiB, heap ${r.peakHeapMiB} MiB | ` +
            `IO ${r.ioDisconnected}/${r.ioCreated} disconnected (peak ${r.ioObservedPeak} targets) | ` +
            `leaks: 0 timers, 0 intervals, 0 rAFs, 0 observed, 0 listeners, 0 anims, 0 mutation observers`
        )
      }
      console.log("STRESS: PASS")
    }
  } finally {
    env.restore()
  }
}

main().catch((err) => {
  console.error("STRESS: FAIL", err)
  process.exit(1)
})
