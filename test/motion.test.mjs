import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import test from "node:test"
import { build } from "esbuild"
import { MotionStoryRun, createMotionController, prefersReducedMotion } from "../motion.mjs"
import { IconMotionPlayer, StoryRun } from "../site/engine/player.mjs"

const root = fileURLToPath(new URL("../", import.meta.url))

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

function createMockEnv({ reducedMotion = false, hidden = false, legacyMatchMedia = false } = {}) {
  const saved = {
    window: globalThis.window,
    document: globalThis.document,
    IntersectionObserver: globalThis.IntersectionObserver,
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
  const timers = new Map()
  const intervals = new Map()
  const rafs = new Map()

  const mqlListeners = new Set()
  const mql = {
    media: "(prefers-reduced-motion: reduce)",
    matches: reducedMotion,
    ...(legacyMatchMedia
      ? {
          addListener(fn) {
            mqlListeners.add(fn)
          },
          removeListener(fn) {
            mqlListeners.delete(fn)
          },
        }
      : {
          addEventListener(type, fn) {
            if (type === "change") mqlListeners.add(fn)
          },
          removeEventListener(type, fn) {
            if (type === "change") mqlListeners.delete(fn)
          },
        }),
  }

  const docListeners = new Map()
  let docListenerCount = 0
  const doc = {
    hidden,
    addEventListener(type, fn) {
      let set = docListeners.get(type)
      if (!set) {
        set = new Set()
        docListeners.set(type, set)
      }
      if (!set.has(fn)) {
        set.add(fn)
        docListenerCount += 1
      }
    },
    removeEventListener(type, fn) {
      const set = docListeners.get(type)
      if (set && set.delete(fn)) {
        docListenerCount -= 1
      }
    },
  }

  const observers = []
  let disconnectedObservers = 0
  class MockIntersectionObserver {
    constructor(callback, options) {
      this.callback = callback
      this.options = options
      this.targets = new Set()
      this.disconnected = false
      observers.push(this)
    }
    observe(target) {
      if (!this.disconnected) this.targets.add(target)
    }
    unobserve(target) {
      this.targets.delete(target)
    }
    disconnect() {
      if (!this.disconnected) {
        this.disconnected = true
        this.targets.clear()
        disconnectedObservers += 1
      }
    }
  }

  const stats = {
    timersScheduled: 0,
    rafsScheduled: 0,
    clones: 0,
    mutations: 0,
    querySelectors: 0,
    hostListeners: 0,
    activeAnimations: 0,
    matchMediaCalls: 0,
    legacyMqlUsed: false,
  }
  if (legacyMatchMedia) {
    const origAdd = mql.addListener
    mql.addListener = (fn) => {
      stats.legacyMqlUsed = true
      origAdd(fn)
    }
  }

  class MockAnimation {
    constructor(keyframes, opts) {
      this.keyframes = keyframes
      this.opts = opts
      this.currentTime = 0
      this.paused = false
      this.cancelled = false
      stats.activeAnimations += 1
    }
    pause() {
      this.paused = true
    }
    cancel() {
      if (!this.cancelled) {
        this.cancelled = true
        stats.activeAnimations -= 1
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
      this._listeners = new Map()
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
      stats.mutations += 1
      if (ref && !this.children.includes(ref)) throw new Error("insertBefore: ref is not a child")
      if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1)
      this.children.splice(ref ? this.children.indexOf(ref) : this.children.length, 0, node)
      node.parent = this
      return node
    }
    removeChild(node) {
      stats.mutations += 1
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
      let set = this._listeners.get(type)
      if (!set) {
        set = new Set()
        this._listeners.set(type, set)
      }
      if (!set.has(fn)) {
        set.add(fn)
        stats.hostListeners += 1
        if (signal) {
          signal.addEventListener("abort", () => this.removeEventListener(type, fn), { once: true })
        }
      }
    }
    removeEventListener(type, fn) {
      const set = this._listeners.get(type)
      if (set && set.delete(fn)) {
        stats.hostListeners -= 1
      }
    }
    dispatchEvent(event) {
      const ev = typeof event === "string" ? { type: event } : event
      const set = this._listeners.get(ev.type)
      if (!set) return
      for (const fn of [...set]) fn(ev)
    }
    querySelector(selector) {
      stats.querySelectors += 1
      if (selector === "svg") {
        return this.children.find((c) => c.tagName === "svg") || null
      }
      return null
    }
    replaceChildren(...nodes) {
      stats.mutations += 1
      for (const c of this.children) c.parent = null
      this.children = []
      for (const n of nodes) {
        n.parent = this
        this.children.push(n)
      }
    }
    replaceChild(newNode, oldNode) {
      stats.mutations += 1
      const idx = this.children.indexOf(oldNode)
      if (idx === -1) throw new Error("replaceChild: oldNode not found")
      oldNode.parent = null
      newNode.parent = this
      this.children[idx] = newNode
      return oldNode
    }
    replaceWith(...nodes) {
      if (!this.parent) return
      stats.mutations += 1
      const idx = this.parent.children.indexOf(this)
      if (idx === -1) return
      const parent = this.parent
      this.parent = null
      for (const n of nodes) n.parent = parent
      parent.children.splice(idx, 1, ...nodes)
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
      stats.clones += 1
      const copy = new MockElement(this.tagName)
      copy.dataset = { ...this.dataset }
      return copy
    }
    animate(keyframes, opts) {
      return new MockAnimation(keyframes, opts)
    }
    getTotalLength() {
      return 40
    }
  }

  function createTile({ fxHost = false } = {}) {
    const host = new MockElement("button")
    if (fxHost) host.dataset.fxHost = "true"
    const slot = new MockElement("span")
    const svg = new MockElement("svg")
    slot.append(svg)
    host.append(slot)
    return { host, slot, svg }
  }

  globalThis.window = {
    matchMedia(query) {
      stats.matchMediaCalls += 1
      assert.equal(query, "(prefers-reduced-motion: reduce)")
      return mql
    },
  }
  globalThis.document = doc
  globalThis.IntersectionObserver = MockIntersectionObserver
  globalThis.setTimeout = (fn, delay = 0) => {
    stats.timersScheduled += 1
    const id = nextTimerId++
    timers.set(id, { fn, at: now + Math.max(0, delay) })
    return id
  }
  globalThis.clearTimeout = (id) => {
    timers.delete(id)
  }
  globalThis.setInterval = (fn, delay = 0) => {
    const id = nextIntervalId++
    intervals.set(id, { fn, delay })
    return id
  }
  globalThis.clearInterval = (id) => {
    intervals.delete(id)
  }
  globalThis.requestAnimationFrame = (fn) => {
    stats.rafsScheduled += 1
    const id = nextRafId++
    rafs.set(id, fn)
    return id
  }
  globalThis.cancelAnimationFrame = (id) => {
    rafs.delete(id)
  }

  function advanceTimers(ms) {
    const target = now + ms
    while (true) {
      let earliestId = null
      let earliestAt = Infinity
      for (const [id, entry] of timers.entries()) {
        if (entry.at <= target && entry.at < earliestAt) {
          earliestAt = entry.at
          earliestId = id
        }
      }
      if (earliestId === null) break
      const entry = timers.get(earliestId)
      timers.delete(earliestId)
      now = entry.at
      entry.fn()
    }
    now = target
  }

  function stepFrame(ts) {
    const batch = [...rafs.entries()]
    rafs.clear()
    for (const [, fn] of batch) fn(ts)
  }

  function setReducedMotion(value) {
    mql.matches = value
    for (const fn of [...mqlListeners]) {
      fn({ matches: value, media: mql.media })
    }
  }

  function setHidden(value) {
    doc.hidden = value
    const set = docListeners.get("visibilitychange")
    if (!set) return
    for (const fn of [...set]) fn({ type: "visibilitychange" })
  }

  function setIntersecting(target, isIntersecting) {
    for (const io of observers) {
      if (!io.disconnected && io.targets.has(target)) {
        io.callback([{ target, isIntersecting }], io)
      }
    }
  }

  function counts() {
    let observed = 0
    let activeObservers = 0
    for (const io of observers) {
      observed += io.targets.size
      if (!io.disconnected) activeObservers += 1
    }
    return {
      timers: timers.size,
      intervals: intervals.size,
      rafs: rafs.size,
      observersCreated: observers.length,
      observersActive: activeObservers,
      observersDisconnected: disconnectedObservers,
      observed,
      mqlListeners: mqlListeners.size,
      docListeners: docListenerCount,
      hostListeners: stats.hostListeners,
      activeAnimations: stats.activeAnimations,
    }
  }

  function restore() {
    for (const [key, val] of Object.entries(saved)) {
      if (val === undefined) delete globalThis[key]
      else globalThis[key] = val
    }
  }

  return {
    stats,
    mql,
    doc,
    createTile,
    advanceTimers,
    stepFrame,
    setReducedMotion,
    setHidden,
    setIntersecting,
    counts,
    restore,
  }
}

function makeStory({ duration = 200, holds = false, onAnimate, onMorph } = {}) {
  return {
    duration,
    holds,
    animate(svg, ctx) {
      if (onAnimate) onAnimate(svg, ctx)
      ctx.waapi(svg, [{ opacity: 1 }, { opacity: 0.5 }], { duration })
      if (onMorph) ctx.morph({ duration, onUpdate: onMorph })
    },
  }
}

test("SSR/Node import safety: zero browser globals required", () => {
  const code = `
    import assert from "node:assert/strict";
    import { prefersReducedMotion, MotionStoryRun, createMotionController } from "./motion.mjs";
    import { prefersReducedMotion as playerRm, IconMotionPlayer } from "./site/engine/player.mjs";
    assert.equal(typeof window, "undefined");
    assert.equal(typeof document, "undefined");
    assert.equal(prefersReducedMotion(), false);
    assert.equal(playerRm(), false);
    assert.equal(typeof MotionStoryRun, "function");
    const ctrl = createMotionController();
    const dispose = ctrl.bind(null, null, "search");
    dispose();
    assert.deepEqual(ctrl.getStats(), { bindings: 0, activeRuns: 0, pendingLoads: 0, observing: false });
    ctrl.dispose();
    const player = new IconMotionPlayer({});
    player.destroy();
  `
  execFileSync(process.execPath, ["--input-type=module", "-e", code], { cwd: root, stdio: "pipe" })
})

test("default-static guarantee, zero DOM expandos, and lazy ref-counted global resources", () => {
  const env = createMockEnv()
  try {
    let loadCalls = 0
    const ctrl = createMotionController({
      loadStory: async () => {
        loadCalls += 1
        return makeStory()
      },
    })

    // Before bind: zero global resources attached.
    assert.deepEqual(env.counts(), {
      timers: 0,
      intervals: 0,
      rafs: 0,
      observersCreated: 0,
      observersActive: 0,
      observersDisconnected: 0,
      observed: 0,
      mqlListeners: 0,
      docListeners: 0,
      hostListeners: 0,
      activeAnimations: 0,
    })
    assert.deepEqual(ctrl.getStats(), { bindings: 0, activeRuns: 0, pendingLoads: 0, observing: false })

    const a = env.createTile()
    const b = env.createTile()
    const slotKeysBefore = Object.keys(a.slot).sort()

    const d1 = ctrl.bind(a.host, a.slot, "search")
    assert.equal(env.stats.timersScheduled, 0)
    assert.equal(env.stats.rafsScheduled, 0)
    assert.equal(env.stats.mutations, 0)
    assert.equal(env.stats.clones, 0)
    assert.equal(env.stats.querySelectors, 0)
    assert.equal(loadCalls, 0)
    assert.deepEqual(Object.keys(a.slot).sort(), slotKeysBefore)
    assert.equal(Object.keys(a.slot).some((k) => k.startsWith("_oil")), false)
    assert.deepEqual(ctrl.getStats(), { bindings: 1, activeRuns: 0, pendingLoads: 0, observing: true })
    assert.equal(env.counts().observersCreated, 1)
    assert.equal(env.counts().observed, 1)
    assert.equal(env.counts().mqlListeners, 1)
    assert.equal(env.counts().docListeners, 1)

    const d2 = ctrl.bind(b.host, b.slot, "bell")
    assert.equal(env.counts().observersCreated, 1)
    assert.equal(env.counts().observed, 2)
    assert.equal(env.counts().mqlListeners, 1)
    assert.equal(env.counts().docListeners, 1)

    d1()
    d1() // idempotent
    assert.equal(env.counts().observersActive, 1)
    assert.equal(env.counts().observed, 1)
    assert.equal(env.counts().mqlListeners, 1)

    d2()
    assert.equal(env.counts().observersActive, 0)
    assert.equal(env.counts().observersDisconnected, 1)
    assert.equal(env.counts().observed, 0)
    assert.equal(env.counts().mqlListeners, 0)
    assert.equal(env.counts().docListeners, 0)
    assert.equal(env.counts().hostListeners, 0)
    assert.deepEqual(ctrl.getStats(), { bindings: 0, activeRuns: 0, pendingLoads: 0, observing: false })

    // Re-binding after draining to 0 re-attaches cleanly, then destroy() tears down.
    const c = env.createTile()
    ctrl.bind(c.host, c.slot, "compass")
    assert.equal(env.counts().observersActive, 1)
    assert.equal(env.counts().mqlListeners, 1)
    ctrl.destroy()
    ctrl.dispose() // idempotent
    assert.equal(env.counts().observersActive, 0)
    assert.equal(env.counts().observed, 0)
    assert.equal(env.counts().mqlListeners, 0)
    assert.equal(env.counts().docListeners, 0)
    assert.equal(env.counts().hostListeners, 0)
  } finally {
    env.restore()
  }
})

test("Safari legacy MediaQueryList addListener/removeListener fallback", () => {
  const env = createMockEnv({ legacyMatchMedia: true })
  try {
    const ctrl = createMotionController({ stories: { bell: makeStory() } })
    const { host, slot } = env.createTile()
    ctrl.bind(host, slot, "bell")
    assert.equal(env.stats.legacyMqlUsed, true)
    assert.equal(env.counts().mqlListeners, 1)
    ctrl.play(slot)
    assert.equal(ctrl.getStats().activeRuns, 1)
    env.setReducedMotion(true)
    assert.equal(ctrl.getStats().activeRuns, 0)
    ctrl.dispose()
    assert.equal(env.counts().mqlListeners, 0)
  } finally {
    env.restore()
  }
})

test("MotionStoryRun: track/draw/morph/waapi, zombie-rAF prevention, and _restoreRest cleanup", () => {
  const env = createMockEnv()
  try {
    // 1. track, draw (all 3 modes), morph, setRate, onTime, onDone, _restoreRest
    const { slot, svg } = env.createTile()
    const morphTimes = []
    let doneState = null
    let cleanupRan = false
    const story = {
      duration: 100,
      animate(stageSvg, ctx) {
        ctx.track(stageSvg, { x: (ms) => ms / 50, opacity: () => 0.8 }, 100)
        ctx.draw(stageSvg, { duration: 100, mode: "retract-draw" })
        ctx.draw(stageSvg, { duration: 100, mode: "loop" })
        ctx.draw(stageSvg, { duration: 100, mode: "appear" })
        ctx.morph({ duration: 100, onUpdate: (_p, local) => morphTimes.push(local) })
        ctx.cleanups.push(() => {
          cleanupRan = true
        })
      },
    }
    const run = new MotionStoryRun(slot, svg, story, 1)
    run.onDone((st) => {
      doneState = st
    })
    story.animate(run.stageSvg, run)
    run.start()
    env.stepFrame(100)
    run.setRate(2)
    env.stepFrame(125) // anchor reset -> still 0
    env.stepFrame(150) // 25 * 2 = 50
    assert.equal(run.currentTime, 50)
    env.stepFrame(175) // +50 = 100 -> finishes
    assert.equal(run.state, "finished")
    assert.equal(doneState, "finished")
    assert.equal(cleanupRan, true)
    assert.equal(slot.children[0], svg)
    assert.equal(run.waapis.length, 0)
    assert.equal(run.morphs.length, 0)
    assert.equal(run.cleanups.length, 0)
    assert.equal(run.doneCallbacks.length, 0)
    assert.equal(run.heldCallbacks.length, 0)
    assert.equal(run.timeListeners.length, 0)
    assert.equal(run.slot, null)
    assert.equal(run.stageSvg, null)
    assert.equal(run.originalSvg, null)
    assert.equal(env.counts().rafs, 0)
    assert.equal(env.counts().activeAnimations, 0)
    assert.ok(morphTimes.includes(50))

    // 2. Disconnecting slot before _tick prevents zombie rAF
    const t2 = env.createTile()
    const run2 = new MotionStoryRun(t2.slot, t2.svg, makeStory())
    run2.start()
    assert.equal(env.counts().rafs, 1)
    t2.slot.isConnected = false
    env.stepFrame(200)
    assert.equal(run2.state, "cancelled")
    assert.equal(env.counts().rafs, 0)

    // 3. Callback calling pause(), cancel(), or disconnecting slot inside renderAt() never leaks a rAF
    const t3 = env.createTile()
    const run3 = new MotionStoryRun(t3.slot, t3.svg, makeStory({ duration: 200 }))
    run3.morph({
      duration: 200,
      onUpdate: (_p, local) => {
        if (local >= 50) run3.pause()
      },
    })
    run3.start()
    env.stepFrame(0)
    env.stepFrame(60)
    assert.equal(run3.state, "paused")
    assert.equal(env.counts().rafs, 0)
    run3.cancel()

    const t4 = env.createTile()
    const run4 = new MotionStoryRun(t4.slot, t4.svg, makeStory({ duration: 200 }))
    run4.morph({
      duration: 200,
      onUpdate: (_p, local) => {
        if (local >= 40) t4.slot.isConnected = false
      },
    })
    run4.start()
    env.stepFrame(0)
    env.stepFrame(50)
    assert.equal(run4.state, "cancelled")
    assert.equal(env.counts().rafs, 0)

    // 4. Callback calling release() inside renderAt() does not schedule a duplicate rAF
    const t5 = env.createTile()
    const run5 = new MotionStoryRun(t5.slot, t5.svg, makeStory({ duration: 200, holds: true }))
    let released = false
    run5.morph({
      duration: 200,
      onUpdate: (_p, local) => {
        if (local >= 50 && !released) {
          released = true
          run5.release()
        }
      },
    })
    run5.start()
    env.stepFrame(0)
    env.stepFrame(50)
    assert.equal(run5.state, "reversing")
    assert.equal(env.counts().rafs, 1)
    run5.cancel()
    assert.equal(env.counts().rafs, 0)
  } finally {
    env.restore()
  }
})

test("prefers-reduced-motion blocks initial triggers, loadStory, and cancels live runs/timers/loads", async () => {
  const env = createMockEnv({ reducedMotion: true })
  try {
    let loadCalls = 0
    const ctrl = createMotionController({
      stories: { sync: makeStory() },
      loadStory: async () => {
        loadCalls += 1
        return makeStory()
      },
    })
    assert.equal(prefersReducedMotion(), true)
    const a = env.createTile()
    const b = env.createTile()
    ctrl.bind(a.host, a.slot, "sync")
    ctrl.bind(b.host, b.slot, "async")

    a.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
    assert.equal(env.counts().timers, 0)
    assert.equal(ctrl.play(a.slot), null)
    assert.equal(ctrl.play(b.slot), null)
    assert.equal(await ctrl.preload("async"), null)
    assert.equal(loadCalls, 0)

    // Turn reduced motion off -> verify live toggle back on kills everything.
    env.setReducedMotion(false)
    const pending = deferred()
    let capturedSignal = null
    const ctrl2 = createMotionController({
      stories: { active: makeStory({ duration: 300 }), hold: makeStory({ duration: 100, holds: true }) },
      loadStory: (_name, signal) => {
        capturedSignal = signal
        return pending.promise
      },
    })
    const activeTile = env.createTile()
    const intentTile = env.createTile()
    const holdTile = env.createTile()
    const asyncTile = env.createTile()
    ctrl2.bind(activeTile.host, activeTile.slot, "active")
    ctrl2.bind(intentTile.host, intentTile.slot, "active")
    ctrl2.bind(holdTile.host, holdTile.slot, "hold")
    ctrl2.bind(asyncTile.host, asyncTile.slot, "lazy")

    ctrl2.play(activeTile.slot)
    intentTile.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
    ctrl2.play(holdTile.slot, { releaseAfterHold: true })
    env.stepFrame(0)
    env.stepFrame(120) // holdTile enters held -> click-hold timer scheduled
    const loadPromise = ctrl2.play(asyncTile.slot)

    assert.equal(ctrl2.getStats().activeRuns, 2)
    assert.equal(ctrl2.getStats().pendingLoads, 1)
    assert.equal(env.counts().timers, 2) // intent + click-hold

    env.setReducedMotion(true)
    assert.equal(ctrl2.getStats().activeRuns, 0)
    assert.equal(ctrl2.getStats().pendingLoads, 0)
    assert.equal(env.counts().timers, 0)
    assert.equal(env.counts().rafs, 0)
    assert.equal(capturedSignal.aborted, true)
    assert.equal(activeTile.slot.children[0], activeTile.svg)

    // Resolving stale loadStory after reduced-motion toggle must NOT start a run.
    pending.resolve(makeStory())
    assert.equal(await loadPromise, null)
    assert.equal(ctrl2.getStats().activeRuns, 0)

    // respectReducedMotion: false ignores reduced motion
    const ctrl3 = createMotionController({
      stories: { s: makeStory() },
      respectReducedMotion: false,
    })
    const t = env.createTile()
    ctrl3.bind(t.host, t.slot, "s")
    assert.equal(env.counts().mqlListeners, 2) // only ctrl + ctrl2, not ctrl3
    const run = ctrl3.play(t.slot)
    assert.ok(run)
    ctrl.dispose()
    ctrl2.dispose()
    ctrl3.dispose()
  } finally {
    env.restore()
  }
})

test("offscreen and visibilitychange bitmask pause/resume without time jump, plus stop policy", () => {
  const env = createMockEnv()
  try {
    const ctrl = createMotionController({
      stories: { one: makeStory({ duration: 400 }), hold: makeStory({ duration: 100, holds: true }) },
      offscreenPolicy: "pause",
      hiddenPolicy: "pause",
    })
    const a = env.createTile()
    const b = env.createTile()
    const c = env.createTile()
    ctrl.bind(a.host, a.slot, "one")
    ctrl.bind(b.host, b.slot, "one")
    ctrl.bind(c.host, c.slot, "one")

    const run = ctrl.play(a.slot)
    b.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" }) // pending intent
    const seekRun = ctrl.seek(c.slot, 120)
    assert.equal(seekRun.state, "seeking")
    assert.equal(env.counts().timers, 1)

    env.stepFrame(1000)
    env.stepFrame(1100)
    assert.equal(run.currentTime, 100)
    assert.equal(env.counts().rafs, 1)

    // Go offscreen: clears pending intent timer, pauses run (0 rAF).
    env.setIntersecting(a.slot, false)
    env.setIntersecting(b.slot, false)
    env.setIntersecting(c.slot, false)
    assert.equal(run.state, "paused")
    assert.equal(env.counts().rafs, 0)
    assert.equal(env.counts().timers, 0)

    // Hide tab, then show tab: still offscreen -> MUST remain paused.
    env.setHidden(true)
    env.setHidden(false)
    assert.equal(run.state, "paused")
    assert.equal(env.counts().rafs, 0)

    // Also test MANUAL bit overlapping with onscreen return.
    ctrl.pauseAll()
    env.setIntersecting(a.slot, true)
    assert.equal(run.state, "paused")
    assert.equal(env.counts().rafs, 0)
    ctrl.resumeAll()
    assert.equal(run.state, "running")
    assert.equal(env.counts().rafs, 1)

    // Returning from long pause resets _anchorTs -> zero time jump.
    env.stepFrame(50000)
    assert.equal(run.currentTime, 100)
    env.stepFrame(50050)
    assert.equal(run.currentTime, 150)

    // Seeking run stays paused/seeking when returning onscreen.
    env.setIntersecting(c.slot, true)
    assert.equal(seekRun.state, "seeking")
    assert.equal(seekRun.currentTime, 120)

    ctrl.dispose()

    // Stop policy
    const ctrlStop = createMotionController({
      stories: { one: makeStory({ duration: 400 }) },
      offscreenPolicy: "stop",
      hiddenPolicy: "stop",
    })
    const d = env.createTile()
    const e = env.createTile()
    ctrlStop.bind(d.host, d.slot, "one")
    ctrlStop.bind(e.host, e.slot, "one")
    ctrlStop.play(d.slot)
    ctrlStop.play(e.slot)
    env.setIntersecting(d.slot, false)
    assert.equal(ctrlStop.getStats().activeRuns, 1)
    assert.equal(d.slot.children[0], d.svg)
    env.setHidden(true)
    assert.equal(ctrlStop.getStats().activeRuns, 0)
    env.setHidden(false)
    env.setIntersecting(d.slot, true)
    assert.equal(ctrlStop.getStats().activeRuns, 0)
    ctrlStop.dispose()
  } finally {
    env.restore()
  }
})

test("holds, mid-reverse resumeForward, releaseAfterHold, pointercancel, and blur", () => {
  const env = createMockEnv()
  try {
    const ctrl = createMotionController({
      stories: { h: makeStory({ duration: 100, holds: true }) },
      intentMs: 50,
      clickHoldMs: 500,
    })
    const { host, slot } = env.createTile()
    ctrl.bind(host, slot, "h")

    // Touch pointerenter ignored
    host.dispatchEvent({ type: "pointerenter", pointerType: "touch" })
    assert.equal(env.counts().timers, 0)

    // Hover intent cancelled by pointercancel / blur
    host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
    assert.equal(env.counts().timers, 1)
    host.dispatchEvent("pointercancel")
    assert.equal(env.counts().timers, 0)

    host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
    host.dispatchEvent("blur")
    assert.equal(env.counts().timers, 0)

    // Hover -> held -> leave (reverse) -> re-enter mid-reverse (resumeForward, no intent timer)
    host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
    env.advanceTimers(50)
    assert.equal(ctrl.getStats().activeRuns, 1)
    env.stepFrame(0)
    env.stepFrame(100) // held
    assert.equal(env.counts().rafs, 0)
    host.dispatchEvent("pointerleave")
    env.stepFrame(200)
    env.stepFrame(220) // reversing
    host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
    assert.equal(env.counts().timers, 0) // bypassed intent delay
    env.stepFrame(300)
    env.stepFrame(400) // back to held
    host.dispatchEvent("blur") // releases held run
    env.stepFrame(500)
    env.stepFrame(650) // finishes reversing to rest
    assert.equal(ctrl.getStats().activeRuns, 0)

    // releaseAfterHold starts countdown on arrival in held
    const run = ctrl.play(slot, { releaseAfterHold: true })
    assert.equal(env.counts().timers, 0)
    env.stepFrame(700)
    env.stepFrame(800)
    assert.equal(run.state, "held")
    assert.equal(env.counts().timers, 1)
    env.advanceTimers(500)
    assert.equal(run.state, "reversing")
    env.stepFrame(900)
    env.stepFrame(1050)
    assert.equal(ctrl.getStats().activeRuns, 0)

    ctrl.dispose()
  } finally {
    env.restore()
  }
})

test("async loadStory deduplication, caching, rejection recovery, and stale-epoch races", async () => {
  const env = createMockEnv()
  try {
    const calls = []
    let mode = "dedup"
    const dedupDef = deferred()
    let raceDef = null
    let raceSignal = null
    const bellStory = makeStory({ duration: 150 })

    const ctrl = createMotionController({
      loadStory(name, signal) {
        calls.push({ name, signal })
        if (mode === "dedup") return dedupDef.promise
        if (mode === "reject") return Promise.reject(new Error("boom"))
        if (mode === "throw") throw new Error("sync boom")
        if (mode === "race") {
          raceSignal = signal
          raceDef = deferred()
          return raceDef.promise
        }
        return Promise.resolve(bellStory)
      },
    })

    // 1. Concurrent deduplication + partial leave keeps shared signal alive
    const a = env.createTile()
    const b = env.createTile()
    ctrl.bind(a.host, a.slot, "bell")
    ctrl.bind(b.host, b.slot, "bell")
    const pa = ctrl.play(a.slot)
    const pb = ctrl.play(b.slot)
    assert.equal(calls.length, 1)
    assert.equal(ctrl.getStats().pendingLoads, 1)
    a.host.dispatchEvent("pointerleave")
    assert.equal(calls[0].signal.aborted, false)

    dedupDef.resolve(bellStory)
    const [ra, rb] = await Promise.all([pa, pb])
    assert.equal(ra, null)
    assert.ok(rb instanceof MotionStoryRun)
    assert.equal(ctrl.getStats().activeRuns, 1)
    assert.equal(ctrl.getStats().pendingLoads, 0)

    // 2. Cached result starts synchronously without calling loadStory again
    const ra2 = ctrl.play(a.slot)
    assert.ok(ra2 instanceof MotionStoryRun)
    assert.equal(calls.length, 1)
    ctrl.stopAll()

    // 3. Rejection & synchronous throw recovery (no unhandled rejections)
    const c = env.createTile()
    ctrl.bind(c.host, c.slot, "flaky")
    mode = "reject"
    assert.equal(await ctrl.play(c.slot), null)
    assert.equal(ctrl.getStats().pendingLoads, 0)
    mode = "throw"
    assert.equal(await ctrl.play(c.slot), null)
    assert.equal(ctrl.getStats().pendingLoads, 0)
    mode = "ok"
    const rc = await ctrl.play(c.slot)
    assert.ok(rc instanceof MotionStoryRun)
    ctrl.stopAll()

    // 4. Stale-epoch races across pointerleave, stop, offscreen, hidden, reducedMotion, dispose
    mode = "race"
    for (const reason of ["pointerleave", "stop", "offscreen", "hidden", "reducedMotion"]) {
      const tile = env.createTile()
      const unbind = ctrl.bind(tile.host, tile.slot, `race-${reason}`)
      const p = ctrl.play(tile.slot)
      const d = raceDef
      const sig = raceSignal
      if (reason === "pointerleave") tile.host.dispatchEvent("pointerleave")
      if (reason === "stop") ctrl.stop(tile.slot)
      if (reason === "offscreen") env.setIntersecting(tile.slot, false)
      if (reason === "hidden") env.setHidden(true)
      if (reason === "reducedMotion") env.setReducedMotion(true)
      assert.equal(sig.aborted, true, `${reason} should abort sole waiter`)
      d.resolve(bellStory)
      assert.equal(await p, null, `${reason} must ignore stale resolve`)
      assert.equal(ctrl.getStats().activeRuns, 0, `${reason} must not start run`)
      if (reason === "hidden") env.setHidden(false)
      if (reason === "reducedMotion") env.setReducedMotion(false)
      unbind()
    }

    // 5. preload deduplicates with play, caches, and aborts on dispose
    mode = "race"
    const pPreload = ctrl.preload("pre-shared")
    const preDef = raceDef
    const preSig = raceSignal
    const pt = env.createTile()
    ctrl.bind(pt.host, pt.slot, "pre-shared")
    const pPlayPre = ctrl.play(pt.slot)
    assert.equal(ctrl.getStats().pendingLoads, 1)
    pt.host.dispatchEvent("pointerleave")
    assert.equal(preSig.aborted, false, "preload waiter keeps shared load alive")
    preDef.resolve(bellStory)
    assert.equal(await pPreload, bellStory)
    assert.equal(await pPlayPre, null)
    assert.equal(await ctrl.preload("pre-shared"), bellStory)

    // 6. registerStory + dispose race
    const dPre = ctrl.bind(a.host, a.slot, "race-dispose")
    const pDisp = ctrl.play(a.slot)
    const dDisp = raceDef
    const sigDisp = raceSignal
    ctrl.registerStory("manual", bellStory)
    ctrl.dispose()
    assert.equal(sigDisp.aborted, true)
    dDisp.resolve(bellStory)
    assert.equal(await pDisp, null)
    dPre()
    assert.equal(ctrl.getStats().activeRuns, 0)
    assert.equal(ctrl.getStats().pendingLoads, 0)
  } finally {
    env.restore()
  }
})

test("tree-shaking isolation between /react and /motion", async () => {
  const reactBuild = await build({
    stdin: { contents: `export { SearchIcon } from "@phil8-li/open-icon-library/react"`, resolveDir: root },
    bundle: true,
    format: "esm",
    external: ["react"],
    minify: true,
    metafile: true,
    write: false,
  })
  const reactCode = reactBuild.outputFiles[0].text
  for (const forbidden of [
    "createMotionController",
    "MotionStoryRun",
    "prefersReducedMotion",
    "IntersectionObserver",
    "visibilitychange",
  ]) {
    assert.equal(reactCode.includes(forbidden), false, `react bundle must not include ${forbidden}`)
  }
  assert.equal(
    Object.keys(reactBuild.metafile.inputs).some((p) => p.includes("motion")),
    false
  )

  const motionBuild = await build({
    stdin: { contents: `export * from "@phil8-li/open-icon-library/motion"`, resolveDir: root },
    bundle: true,
    format: "esm",
    minify: true,
    metafile: true,
    write: false,
  })
  const motionInputs = Object.keys(motionBuild.metafile.inputs)
  assert.deepEqual(
    motionInputs.filter((p) => !p.startsWith("<")),
    ["motion.mjs"]
  )
  const motionCode = motionBuild.outputFiles[0].text
  for (const forbidden of ["react", "drawings", "icons.json", "site/engine", "createElement"]) {
    assert.equal(motionCode.includes(forbidden), false, `motion bundle must not include ${forbidden}`)
  }
})

test("site/engine/player.mjs: destroy(), stopAll() timer cleanup, expando cleanup, offscreen/visibility, and StoryRun guards", () => {
  const env = createMockEnv()
  try {
    const stories = {
      one: makeStory({ duration: 300 }),
      hold: makeStory({ duration: 100, holds: true }),
    }
    const player = new IconMotionPlayer(stories)

    // Host WITHOUT data-fx-host (regression check for mismatched WeakMap keys)
    const a = env.createTile({ fxHost: false })
    const b = env.createTile({ fxHost: false })
    const c = env.createTile({ fxHost: true })

    const da = player.bindHost(a.host, a.slot, "one")
    player.bindHost(b.host, b.slot, "hold")
    player.bindHost(c.host, c.slot, "one")
    assert.equal(a.slot._oilIconName, "one")
    assert.equal(env.counts().mqlListeners, 1)
    assert.equal(env.counts().docListeners, 1)
    assert.equal(env.counts().observersActive, 1)
    assert.equal(env.counts().observed, 3)

    // Pending intent timer + pending click-hold timer cleared by stopAll()
    a.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
    player.playSlot(b.slot, { releaseAfterHold: true })
    env.stepFrame(0)
    env.stepFrame(120) // b held -> click-hold timer queued
    assert.equal(env.counts().timers, 2)
    player.stopAll()
    assert.equal(env.counts().timers, 0)
    assert.equal(player._activeSlotSet.size, 0)

    // pointercancel / blur clear _hoveredHosts
    a.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
    assert.equal(player._hoveredHosts.has(a.host), true)
    a.host.dispatchEvent("pointercancel")
    assert.equal(player._hoveredHosts.has(a.host), false)
    a.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
    a.host.dispatchEvent("blur")
    assert.equal(player._hoveredHosts.has(a.host), false)
    assert.equal(env.counts().timers, 0)

    // bindHost disposer removes _oil* expandos
    da()
    assert.equal("_oilOriginalSvg" in a.slot, false)
    assert.equal("_oilIconName" in a.slot, false)

    // Offscreen + visibilitychange bitmask pause/resume with zero time jump
    const run = player.playSlot(c.slot)
    env.stepFrame(1000)
    env.stepFrame(1080)
    assert.equal(run.currentTime, 80)
    env.setIntersecting(c.slot, false)
    assert.equal(run.state, "paused")
    assert.equal(env.counts().rafs, 0)
    env.setHidden(true)
    env.setHidden(false)
    assert.equal(run.state, "paused")
    env.setIntersecting(c.slot, true)
    assert.equal(run.state, "running")
    env.stepFrame(9000)
    assert.equal(run.currentTime, 80)
    env.stepFrame(9040)
    assert.equal(run.currentTime, 120)

    // StoryRun._tick checks isConnected and state after renderAt and clears refs in _restoreRest
    const d = env.createTile()
    const sr = new StoryRun(d.slot, d.svg, stories.one)
    sr.morph({
      duration: 300,
      onUpdate: (_p, local) => {
        if (local >= 30) d.slot.isConnected = false
      },
    })
    sr.start()
    env.stepFrame(0)
    env.stepFrame(40)
    assert.equal(sr.state, "cancelled")
    assert.equal(sr.slot, null)
    assert.equal(sr.waapis.length, 0)
    assert.equal(env.counts().rafs, 1) // only c's run

    // destroy() tears down everything including remaining _oil* expandos
    player.destroy()
    assert.equal("_oilOriginalSvg" in b.slot, false)
    assert.equal("_oilIconName" in b.slot, false)
    assert.equal("_oilOriginalSvg" in c.slot, false)
    assert.equal("_oilIconName" in c.slot, false)
    const after = env.counts()
    assert.equal(after.timers, 0)
    assert.equal(after.rafs, 0)
    assert.equal(after.observed, 0)
    assert.equal(after.observersActive, 0)
    assert.equal(after.mqlListeners, 0)
    assert.equal(after.docListeners, 0)
    assert.equal(after.hostListeners, 0)
  } finally {
    env.restore()
  }

  // Safari legacy removeListener fallback on IconMotionPlayer
  const legacyEnv = createMockEnv({ legacyMatchMedia: true })
  try {
    const player = new IconMotionPlayer({ one: makeStory() })
    const { host, slot } = legacyEnv.createTile()
    player.bindHost(host, slot, "one")
    assert.equal(legacyEnv.stats.legacyMqlUsed, true)
    assert.equal(legacyEnv.counts().mqlListeners, 1)
    player.dispose()
    assert.equal(legacyEnv.counts().mqlListeners, 0)
  } finally {
    legacyEnv.restore()
  }
})

test("short leak regression: 20 icons x 10 mount/unmount cycles = 200 ops per engine", async () => {
  const env = createMockEnv()
  try {
    const stories = {
      one: makeStory({ duration: 120 }),
      hold: makeStory({ duration: 80, holds: true }),
    }
    const ctrl = createMotionController({
      stories,
      loadStory: () => Promise.resolve(stories.one),
    })
    const player = new IconMotionPlayer(stories)
    let ts = 0

    for (let cycle = 0; cycle < 10; cycle++) {
      const disposers = []
      const tiles = []
      for (let i = 0; i < 20; i++) {
        const tc = env.createTile({ fxHost: i % 2 === 0 })
        const tp = env.createTile({ fxHost: i % 2 === 0 })
        tiles.push({ tc, tp })
        const name = i % 3 === 0 ? "hold" : i % 3 === 1 ? "one" : `lazy-${cycle}-${i}`
        disposers.push(ctrl.bind(tc.host, tc.slot, name))
        disposers.push(player.bindHost(tp.host, tp.slot, i % 2 === 0 ? "hold" : "one"))

        if (i % 5 === 1) {
          tc.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
          tp.host.dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
        } else if (i % 5 === 2) {
          ctrl.play(tc.slot, { releaseAfterHold: true })
          player.playSlot(tp.slot, { releaseAfterHold: true })
        } else if (i % 5 === 3) {
          ctrl.play(tc.slot)
          env.setIntersecting(tc.slot, false)
          player.playSlot(tp.slot)
          env.setIntersecting(tp.slot, false)
        } else if (i % 5 === 4) {
          const r = ctrl.play(tc.slot)
          if (r && typeof r.then !== "function") env.stepFrame((ts += 40))
          tc.slot.isConnected = false
        }
      }
      env.advanceTimers(60)
      env.stepFrame((ts += 100))
      env.setHidden(true)
      env.setHidden(false)
      if (cycle % 3 === 2) {
        env.setReducedMotion(true)
        env.setReducedMotion(false)
      }
      for (const d of disposers) d()
      await flushMicrotasks()
      const c = env.counts()
      assert.equal(c.timers, 0, `cycle ${cycle}: leaked timers`)
      assert.equal(c.intervals, 0, `cycle ${cycle}: leaked intervals`)
      assert.equal(c.rafs, 0, `cycle ${cycle}: leaked rAFs`)
      assert.equal(c.observed, 0, `cycle ${cycle}: leaked IO targets`)
      assert.equal(c.observersActive, 0, `cycle ${cycle}: leaked IO instance`)
      assert.equal(c.mqlListeners, 0, `cycle ${cycle}: leaked MQL listeners`)
      assert.equal(c.docListeners, 0, `cycle ${cycle}: leaked document listeners`)
      assert.equal(c.hostListeners, 0, `cycle ${cycle}: leaked host listeners`)
      assert.equal(c.activeAnimations, 0, `cycle ${cycle}: leaked WAAPI animations`)
    }

    ctrl.dispose()
    player.destroy()
  } finally {
    env.restore()
  }
})

test("Motion review hardening: sibling DOM nodes survive swaps, mid-frame throws clean up, self-unsubscribing listeners never skip siblings", () => {
  const env = createMockEnv()
  try {
    // 1. Sibling DOM nodes inside slot survive animation start and rest restoration (both engines)
    const story = {
      duration: 200,
      holds: false,
      animate(svg, ctx) {
        ctx.waapi(svg, [{ opacity: 1 }, { opacity: 0.5 }], { duration: 200 })
      },
    }
    const ctrl = createMotionController({ stories: { ping: story } })
    const tile1 = env.createTile()
    const badge1 = { tagName: "span", parent: null, isConnected: true }
    tile1.slot.append(badge1)
    assert.equal(tile1.slot.children.length, 2)
    const dispose1 = ctrl.bind(tile1.host, tile1.slot, "ping")
    const run1 = ctrl.play(tile1.slot)
    assert.ok(run1)
    const during = tile1.slot.children
    const hostNodes = during.filter((node) => node === tile1.svg || node === badge1)
    assert.deepEqual(hostNodes, [tile1.svg, badge1], "the host's nodes stay in the slot, in their order")
    const visible = during.filter(
      (node) => node.tagName === "svg" && node.style.getPropertyValue("display") !== "none"
    )
    assert.deepEqual(visible, [run1.stageSvg], "exactly one visible svg during motion.mjs run")
    env.stepFrame(0)
    env.stepFrame(250)
    assert.equal(tile1.slot.children.length, 2)
    assert.equal(tile1.slot.children[0], tile1.svg, "original SVG restored in place")
    assert.equal(tile1.slot.children[1], badge1, "sibling badge preserved after motion.mjs rest restore")
    dispose1()
    ctrl.dispose()

    const player = new IconMotionPlayer({ ping: story })
    const tile2 = env.createTile({ fxHost: true })
    const badge2 = { tagName: "span", parent: null, isConnected: true }
    tile2.slot.append(badge2)
    const dispose2 = player.bindHost(tile2.host, tile2.slot, "ping")
    const run2 = player.playSlot(tile2.slot)
    assert.ok(run2)
    assert.equal(tile2.slot.children.length, 2)
    assert.equal(tile2.slot.children[1], badge2, "sibling badge preserved during player.mjs run")
    env.stepFrame(0)
    env.stepFrame(250)
    assert.equal(tile2.slot.children[0], tile2.svg)
    assert.equal(tile2.slot.children[1], badge2, "sibling badge preserved after player.mjs rest restore")
    dispose2()
    player.destroy()

    // 2. Exception thrown during a subsequent animation frame triggers _restoreRest("cancelled") with 0 leaks
    let frameCount = 0
    const throwingStory = {
      duration: 300,
      holds: false,
      animate(svg, ctx) {
        ctx.waapi(svg, [{ opacity: 1 }, { opacity: 0.2 }], { duration: 300 })
        ctx.morph({
          duration: 300,
          onUpdate() {
            frameCount += 1
            if (frameCount >= 2) throw new Error("boom mid-frame")
          },
        })
      },
    }
    const ctrl2 = createMotionController({ stories: { boom: throwingStory } })
    const tile3 = env.createTile()
    let doneState = null
    const dispose3 = ctrl2.bind(tile3.host, tile3.slot, "boom")
    const run3 = ctrl2.play(tile3.slot)
    run3.onDone((st) => {
      doneState = st
    })
    env.stepFrame(0)
    env.stepFrame(50)
    assert.equal(doneState, "cancelled")
    assert.equal(tile3.slot.children[0], tile3.svg)
    assert.equal(env.counts().rafs, 0)
    assert.equal(env.counts().activeAnimations, 0)
    dispose3()
    ctrl2.dispose()

    // 3. Self-unsubscribing onTime listener never causes the next listener to be skipped
    const ctrl3 = createMotionController({ stories: { ping: story } })
    const tile4 = env.createTile()
    const dispose4 = ctrl3.bind(tile4.host, tile4.slot, "ping")
    const run4 = ctrl3.play(tile4.slot)
    let firstCalls = 0
    let secondCalls = 0
    const unsubFirst = run4.onTime(() => {
      firstCalls += 1
      unsubFirst()
    })
    run4.onTime(() => {
      secondCalls += 1
    })
    run4.renderAt(100)
    assert.equal(firstCalls, 1)
    assert.equal(secondCalls, 1, "second listener must not be skipped when first unsubscribes")
    dispose4()
    ctrl3.dispose()
    assert.equal(env.counts().rafs, 0)
    assert.equal(env.counts().activeAnimations, 0)
  } finally {
    env.restore()
  }
})
