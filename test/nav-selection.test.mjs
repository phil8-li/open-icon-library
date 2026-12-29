import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

import { createMotionController, MotionStoryRun } from "../motion.mjs"
import { collect, parseXml, sampleSub } from "../scripts/audit-icons.mjs"
import { downsample, GRID, holes, rasterize } from "../scripts/raster.mjs"
import { createNavSelectionHost, NAV_ITEMS } from "../site/nav-selection-demo.mjs"
import {
  createNavStory,
  createProportionalStory,
  handleTip,
  homeDoor,
  NAV_DURATION,
  NAV_KEYS,
  NAV_STORIES,
  PLANE_REST,
  planeWings,
  renderNavMarkupAt,
  selectedMarkup,
  squeezeKeys,
  valueAt,
} from "../site/nav-selection-stories.mjs"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const readSvg = (name) => fs.readFileSync(path.join(ROOT, "svg", `${name}.svg`), "utf8").trim()

const GOLDEN_PLANE_POSE_1_1 =
  "M5.405 10.924L2.119 6.371A3.608 3.608 0 0 1 5.484 0.678L20.436 2.515A3.608 3.608 0 0 1 23.286 7.578L17.281 20.903A3.608 3.608 0 0 1 10.658 20.801L8.45 15.464L16.473 9.004A1 1 0 0 0 15.486 7.265L5.405 10.924Z"

function loadNavIcons() {
  const repoPlaneFilled = readSvg("paper-plane-filled")
  assert.ok(
    repoPlaneFilled.includes(PLANE_REST),
    "svg/paper-plane-filled.svg must carry the merged canonical paper-plane-filled path",
  )
  return {
    home: readSvg("home"),
    "paper-plane": readSvg("paper-plane"),
    "paper-plane-filled": repoPlaneFilled,
    bell: readSvg("bell"),
    search: readSvg("search"),
  }
}

const SAMPLE_TIMES = Array.from({ length: 39 }, (_, i) => i * 10) // 0, 10, ..., 380

function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

async function flushMicrotasks(turns = 8) {
  for (let i = 0; i < turns; i += 1) await Promise.resolve()
}

// ---------------------------------------------------------------------------
// Strict Mock DOM (MutationObserver, IntersectionObserver, matchMedia, rAF,
// timers, focus tracking, XML->DOM SVG mounting, and leak accounting)
// ---------------------------------------------------------------------------

function createMockEnv({ reducedMotion = false } = {}) {
  const globalNames = [
    "window",
    "document",
    "IntersectionObserver",
    "MutationObserver",
    "requestAnimationFrame",
    "cancelAnimationFrame",
    "setTimeout",
    "clearTimeout",
  ]
  const saved = globalNames.map((name) => [name, globalThis[name]])

  const connectedObservers = new Set()
  const intersectionObservers = new Set()
  const mqlListeners = new Set()
  const docListeners = new Set()
  const frames = new Map()
  const timers = new Map()
  const live = { animations: 0, elementListeners: 0 }
  let now = 0
  let nextId = 0

  function emitMutation(type, target, attributeName = null) {
    for (const observer of connectedObservers) {
      const matched = observer.targets.some(
        ({ node, options }) =>
          options[type] && (node === target || (options.subtree && node.contains(target)))
      )
      if (matched) observer.records.push({ type, target, attributeName })
    }
  }

  class MockStyle {
    constructor(owner) {
      this.owner = owner
      this.values = new Map()
    }
    read(text) {
      this.values.clear()
      for (const part of (text ?? "").split(";")) {
        const [, name, value, important] =
          /^\s*([\w-]+)\s*:\s*(.*?)\s*(!\s*important)?\s*$/.exec(part) ?? []
        if (name) this.values.set(name, [value, important ? "important" : ""])
      }
    }
    get text() {
      return [...this.values]
        .map(([name, [value, priority]]) => `${name}: ${value}${priority ? " !important" : ""};`)
        .join(" ")
    }
    get cssText() {
      return this.text
    }
    set cssText(value) {
      this.owner.setAttribute("style", value)
    }
    getPropertyValue(name) {
      return this.values.get(name)?.[0] ?? ""
    }
    getPropertyPriority(name) {
      return this.values.get(name)?.[1] ?? ""
    }
    setProperty(name, value, priority = "") {
      const old = this.values.get(name)
      if (value ? old?.[0] === value && old[1] === priority : !old) return
      if (value) this.values.set(name, [value, priority])
      else this.values.delete(name)
      this.owner.attrs.set("style", this.text)
      emitMutation("attributes", this.owner, "style")
    }
    [Symbol.iterator]() {
      return this.values.keys()
    }
  }

  class MockElement {
    constructor(tagName, attrs = {}, children = []) {
      this.tagName = tagName
      this.parentNode = null
      this.children = []
      this.attrs = new Map()
      this.style = new MockStyle(this)
      this.listeners = new Map()
      this._textContent = ""
      for (const [k, v] of Object.entries(attrs)) this.setAttribute(k, v)
      for (const child of children) this.insertBefore(child, null)
    }
    get isConnected() {
      return this === body || Boolean(this.parentNode?.isConnected)
    }
    get nextSibling() {
      if (!this.parentNode) return null
      return this.parentNode.children[this.parentNode.children.indexOf(this) + 1] ?? null
    }
    get id() {
      return this.getAttribute("id") ?? ""
    }
    set id(v) {
      this.setAttribute("id", v)
    }
    get textContent() {
      return this._textContent
    }
    set textContent(v) {
      this._textContent = String(v ?? "")
    }
    get attributes() {
      const owner = this
      return [...this.attrs.keys()].map((name) => ({
        localName: name.split(":").pop(),
        get value() {
          return owner.getAttribute(name)
        },
        set value(val) {
          owner.setAttribute(name, val)
        },
      }))
    }
    getAttribute(name) {
      return this.attrs.get(name) ?? null
    }
    setAttribute(name, value) {
      this.attrs.set(name, String(value))
      if (name === "style") this.style.read(value)
      emitMutation("attributes", this, name)
    }
    removeAttribute(name) {
      if (!this.attrs.delete(name)) return
      if (name === "style") this.style.read("")
      emitMutation("attributes", this, name)
    }
    contains(node) {
      for (let cur = node; cur; cur = cur.parentNode) if (cur === this) return true
      return false
    }
    removeChild(node) {
      const idx = this.children.indexOf(node)
      if (idx === -1) throw new Error("NotFoundError: child not found")
      this.children.splice(idx, 1)
      node.parentNode = null
      emitMutation("childList", this)
      return node
    }
    insertBefore(node, ref) {
      if (ref && ref.parentNode !== this) throw new Error("NotFoundError: ref not child")
      if (node === ref) ref = node.nextSibling
      node.parentNode?.removeChild(node)
      const at = ref ? this.children.indexOf(ref) : this.children.length
      this.children.splice(at, 0, node)
      node.parentNode = this
      emitMutation("childList", this)
      return node
    }
    after(node) {
      this.parentNode.insertBefore(node, this.nextSibling)
    }
    remove() {
      this.parentNode?.removeChild(this)
    }
    getRootNode() {
      let cur = this
      while (cur.parentNode) cur = cur.parentNode
      return cur === body ? globalThis.document : cur
    }
    *walk() {
      for (const child of this.children) {
        yield child
        yield* child.walk()
      }
    }
    querySelectorAll(selector) {
      const predicate =
        selector === "*"
          ? () => true
          : selector === "[id]"
            ? (n) => n.attrs.has("id")
            : selector === "[data-fx-active]"
              ? (n) => n.attrs.has("data-fx-active")
              : selector.startsWith("#")
                ? (n) => n.id === selector.slice(1)
                : (n) => n.tagName.toLowerCase() === selector.toLowerCase()
      return [...this.walk()].filter(predicate)
    }
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] ?? null
    }
    cloneNode(deep = false) {
      return new MockElement(
        this.tagName,
        Object.fromEntries(this.attrs),
        deep ? this.children.map((c) => c.cloneNode(true)) : []
      )
    }
    addEventListener(type, fn) {
      let set = this.listeners.get(type)
      if (!set) {
        set = new Set()
        this.listeners.set(type, set)
      }
      if (!set.has(fn)) {
        set.add(fn)
        live.elementListeners += 1
      }
    }
    removeEventListener(type, fn) {
      const set = this.listeners.get(type)
      if (set && set.delete(fn)) live.elementListeners -= 1
    }
    dispatchEvent(event) {
      const set = this.listeners.get(event.type)
      if (!set) return
      for (const fn of [...set]) fn(event)
    }
    focus() {
      doc.activeElement = this
      this.dispatchEvent({ type: "focus", target: this })
    }
    click() {
      this.focus()
      this.dispatchEvent({ type: "click", target: this, detail: 1 })
    }
    /** Simulate native `<button>` keyboard activation via Enter or Space (produces one click). */
    pressKey(key) {
      this.focus()
      this.dispatchEvent({ type: "keydown", key, target: this })
      if (key === "Enter" || key === " ") {
        this.dispatchEvent({ type: "click", target: this, detail: 0 })
      }
    }
    animate() {
      live.animations += 1
      let active = true
      return {
        currentTime: 0,
        pause() {},
        cancel() {
          if (active) live.animations -= 1
          active = false
        },
      }
    }
    get html() {
      const attrs = [...this.attrs].map(([k, v]) => ` ${k}="${v}"`).join("")
      return `<${this.tagName}${attrs}>${this.children.map((c) => c.html).join("")}</${this.tagName}>`
    }
  }

  function xmlToElement(node) {
    return new MockElement(
      node.tag,
      node.attrs,
      node.children.map((child) => xmlToElement(child))
    )
  }

  function renderSlot(slot, svgMarkup) {
    while (slot.children.length > 0) {
      slot.removeChild(slot.children[0])
    }
    const parsed = parseXml(svgMarkup)
    assert.ok(parsed, `Expected valid SVG markup: ${svgMarkup}`)
    slot.insertBefore(xmlToElement(parsed), null)
  }

  class MockMutationObserver {
    constructor(callback) {
      this.callback = callback
      this.targets = []
      this.records = []
    }
    observe(node, options) {
      this.targets = this.targets.filter((t) => t.node !== node)
      this.targets.push({ node, options })
      connectedObservers.add(this)
    }
    disconnect() {
      this.targets = []
      this.records = []
      connectedObservers.delete(this)
    }
  }

  class MockIntersectionObserver {
    constructor(callback) {
      this.callback = callback
      this.targets = new Set()
      intersectionObservers.add(this)
    }
    observe(node) {
      this.targets.add(node)
    }
    unobserve(node) {
      this.targets.delete(node)
    }
    disconnect() {
      this.targets.clear()
      intersectionObservers.delete(this)
    }
  }

  const body = new MockElement("body")
  const media = { matches: reducedMotion }
  const doc = {
    hidden: false,
    activeElement: body,
    body,
    getElementById: (id) => body.querySelector(`#${id}`),
    addEventListener: (_type, fn) => docListeners.add(fn),
    removeEventListener: (_type, fn) => docListeners.delete(fn),
  }

  globalThis.window = {
    matchMedia: () => ({
      media: "(prefers-reduced-motion: reduce)",
      get matches() {
        return media.matches
      },
      addEventListener: (type, fn) => {
        if (type === "change") mqlListeners.add(fn)
      },
      removeEventListener: (type, fn) => {
        if (type === "change") mqlListeners.delete(fn)
      },
    }),
  }
  globalThis.document = doc
  globalThis.MutationObserver = MockMutationObserver
  globalThis.IntersectionObserver = MockIntersectionObserver
  globalThis.requestAnimationFrame = (fn) => {
    const id = ++nextId
    frames.set(id, fn)
    return id
  }
  globalThis.cancelAnimationFrame = (id) => {
    frames.delete(id)
  }
  globalThis.setTimeout = (fn, delay = 0) => {
    const id = ++nextId
    timers.set(id, { fn, at: now + delay })
    return id
  }
  globalThis.clearTimeout = (id) => {
    timers.delete(id)
  }

  function flushObservers() {
    for (let turn = 0; turn < 20; turn += 1) {
      const due = [...connectedObservers].filter((o) => o.records.length > 0)
      if (due.length === 0) break
      for (const o of due) {
        const batch = o.records.splice(0)
        o.callback(batch, o)
      }
    }
  }

  function stepFrame(dt = 10) {
    flushObservers()
    now += dt
    for (const [id, timer] of [...timers]) {
      if (timer.at <= now) {
        timers.delete(id)
        timer.fn()
      }
    }
    const batch = [...frames]
    frames.clear()
    for (const [, fn] of batch) fn(now)
    flushObservers()
  }

  function advance(totalMs, step = 10) {
    let remaining = totalMs
    while (remaining > 0) {
      const dt = Math.min(step, remaining)
      stepFrame(dt)
      remaining -= dt
    }
  }

  function setReducedMotion(value) {
    media.matches = Boolean(value)
    for (const fn of [...mqlListeners]) {
      fn({ matches: media.matches, media: "(prefers-reduced-motion: reduce)" })
    }
    flushObservers()
  }

  function createNavDom() {
    const nav = new MockElement("nav", { "data-testid": "test-nav" })
    const buttons = new Map()
    const slots = new Map()
    const badges = new Map()
    for (const item of NAV_ITEMS) {
      const slot = new MockElement("span", { "data-icon-slot": "true" })
      const children = [slot]
      if (item.hasBadge) {
        const badge = new MockElement("span", { "data-badge": item.id })
        badges.set(item.id, badge)
        children.push(badge)
      }
      const button = new MockElement("button", { type: "button", "data-tab": item.id }, children)
      buttons.set(item.id, button)
      slots.set(item.id, slot)
      nav.insertBefore(button, null)
    }
    body.insertBefore(nav, null)
    return { nav, buttons, slots, badges }
  }

  function restore() {
    for (const [name, val] of saved) {
      if (val === undefined) delete globalThis[name]
      else globalThis[name] = val
    }
  }

  return {
    body,
    doc,
    el: (tag, attrs, children) => new MockElement(tag, attrs, children),
    renderSlot,
    createNavDom,
    flushObservers,
    stepFrame,
    advance,
    setReducedMotion,
    frames,
    timers,
    connectedObservers,
    intersectionObservers,
    mqlListeners,
    docListeners,
    live,
    restore,
  }
}

// ---------------------------------------------------------------------------
// 1. Keyframes, smoothstep math & equal-duration comparison helper
// ---------------------------------------------------------------------------

test("valueAt evaluates exact keyframes, segment smoothstep 3u^2 - 2u^3, and clamps cleanly", () => {
  assert.deepEqual(NAV_KEYS, {
    door: [[0, 0], [136, 1], [174, 1], [307, -0.075], [365, 0]],
    upperWing: [[0, 0], [115, 1], [153, 1], [290, -0.09], [362, 0]],
    lowerWing: [[0, 0], [28, 0], [150, 1], [173, 1], [322, -0.06], [380, 0]],
    clapper: [[0, 0], [78, -15], [180, 10], [268, -4], [352, 0]],
    body: [[0, 0], [45, 0], [132, -9], [238, 5], [320, -1.4], [380, 0]],
    search: [[0, 0], [110, -5], [130, -5], [260, 3.5], [270, 3.5], [370, 0], [380, 0]],
  })

  for (const [name, keys] of Object.entries(NAV_KEYS)) {
    for (const [t, expected] of keys) {
      assert.equal(valueAt(keys, t), expected, `${name} key at ${t}ms must be exact`)
    }
    assert.equal(valueAt(keys, -50), keys[0][1], `${name} clamps before t=0`)
    assert.equal(valueAt(keys, 380), 0, `${name} settles to 0 at t=380ms`)
    assert.equal(valueAt(keys, 500), 0, `${name} stays at 0 past t=380ms`)

    // Verify smoothstep formula on every non-flat segment
    for (let i = 1; i < keys.length; i += 1) {
      const [t0, v0] = keys[i - 1]
      const [t1, v1] = keys[i]
      for (const u of [0.25, 0.5, 0.75]) {
        const ms = t0 + (t1 - t0) * u
        const expected = v0 + (v1 - v0) * (3 * u * u - 2 * u * u * u)
        assert.ok(
          Math.abs(valueAt(keys, ms) - expected) < 1e-12,
          `${name} smoothstep mismatch at ${ms}ms`
        )
      }
    }
  }

  // Verify equal-duration proportional helper
  const squeezed = squeezeKeys([[0, 0], [380, -5], [760, 0]], NAV_DURATION)
  assert.deepEqual(squeezed, [[0, 0], [190, -5], [380, 0]])

  const propStory = createProportionalStory({ duration: 760, holds: false, animate(_svg, run) {
    run.morph({ duration: 760, onUpdate: () => {} })
  } }, NAV_DURATION)
  assert.equal(propStory.duration, NAV_DURATION)
  assert.equal(propStory.holds, false)
})

// ---------------------------------------------------------------------------
// 2. Geometry, anchors, rest identity, gaps, containment & drift gates
// ---------------------------------------------------------------------------

test("Home doorway opens wider & taller while keeping roof, outer walls and base completely fixed", () => {
  const icons = loadNavIcons()
  const restSelected = selectedMarkup("home", icons.home)
  const restD = restSelected.match(/d="([^"]+)"/)[1]
  const restShell = restD.match(/^M9\.5 21(H6.+)h-3\.5v-4\.5a2\.5 2\.5 0 0 0-5 0Z$/)[1]

  // Exact rest identity at 0 ms and 380 ms
  assert.equal(renderNavMarkupAt("home", restSelected, 0), restSelected)
  assert.equal(renderNavMarkupAt("home", restSelected, 380), restSelected)

  // Peak (136..174 ms): half-width 3.85, straight side height 6.45 (y = 21 - 6.45 = 14.55)
  const peakD = homeDoor(restD, 1)
  assert.ok(peakD.includes(restShell), "Home roof, outer walls and base must stay constant")
  assert.ok(peakD.startsWith("M8.15 21"), `Expected M8.15 21, got ${peakD.slice(0, 20)}`)
  assert.ok(peakD.endsWith("H15.85V14.55A3.85 3.85 0 0 0 8.15 14.55Z"), `Unexpected peak arch: ${peakD}`)

  // Every 10 ms frame preserves outer shell and never adds transform/scale/opacity
  for (const ms of SAMPLE_TIMES) {
    const markup = renderNavMarkupAt("home", restSelected, ms)
    assert.ok(markup.includes(restShell), `Home shell changed at ${ms}ms`)
    assert.ok(!markup.includes("transform="), `Home must not bounce/transform whole house at ${ms}ms`)
    assert.ok(!markup.includes("opacity"), `Home must not flash opacity at ${ms}ms`)
  }

  // 960 px raster drift check: ZERO changed cells outside doorway x in [8, 16], y in [11, 24]
  const restBits = rasterize(restSelected)
  const peakBits = rasterize(renderNavMarkupAt("home", restSelected, 140))
  let outsideChanges = 0
  for (let py = 0; py < GRID; py += 1) {
    const uy = (py + 0.5) / 40
    for (let px = 0; px < GRID; px += 1) {
      const idx = py * GRID + px
      if (restBits[idx] !== peakBits[idx]) {
        const ux = (px + 0.5) / 40
        if (ux < 8 || ux > 16 || uy < 11 || uy > 24) outsideChanges += 1
      }
    }
  }
  assert.equal(outsideChanges, 0, "Home outer roof/walls/base must have 0 changed cells on 960 px raster")

  // Doorway negative space stays clearly open at 16 px and 20 px
  for (const size of [16, 20]) {
    for (const [label, bits] of [["rest", restBits], ["peak", peakBits]]) {
      const grid = downsample(bits, size)
      const row = Math.floor((18.5 / 24) * size)
      const midCol = Math.floor(size / 2)
      const bestPaper = Math.max(1 - grid[row * size + midCol], 1 - grid[row * size + midCol - 1])
      assert.ok(bestPaper >= 0.95, `Home doorway at ${size}px (${label}) must show clear paper, got ${bestPaper}`)
    }
  }

  // Changed drawing guard
  assert.throws(() => homeDoor("M0 0L24 24Z", 0.5), /nav home: the drawing changed/)
})

test("Chats paper-plane-filled unfolds wings around fixed nose & inner crease, preserving golden pose and transparent crease", () => {
  const icons = loadNavIcons()
  const restSelected = selectedMarkup("paper-plane-filled", icons["paper-plane-filled"])

  // Exact rest identity at 0 ms and 380 ms
  assert.equal(renderNavMarkupAt("paper-plane-filled", restSelected, 0), restSelected)
  assert.equal(renderNavMarkupAt("paper-plane-filled", restSelected, 380), restSelected)

  // Exact golden pose at (1, 1)
  assert.equal(planeWings(PLANE_REST, 1, 1), GOLDEN_PLANE_POSE_1_1)

  // Check every 10 ms frame: fixed inner crease, preserved R=3.608 arcs, outer gap >= 1.75u,
  // transparent open crease (0 enclosed holes), nose drift <= 0.02 u^2, and viewBox containment.
  const restBits = rasterize(restSelected)
  let minGap = Infinity
  let maxNoseDriftU2 = 0

  for (const ms of SAMPLE_TIMES) {
    const kU = valueAt(NAV_KEYS.upperWing, ms)
    const kL = valueAt(NAV_KEYS.lowerWing, ms)
    const d = planeWings(PLANE_REST, kU, kL)
    assert.ok(
      d.includes("L16.473 9.004A1 1 0 0 0 15.486 7.265"),
      `Inner crease tip drifted at ${ms}ms`
    )
    const arcCount = (d.match(/A3\.608 3\.608 0 0 1 /g) ?? []).length
    assert.equal(arcCount, 3, `Expected 3 rounded R=3.608 corners at ${ms}ms`)

    const px = 6.355 - 0.95 * kU
    const py = 12.444 - 1.52 * kU
    const qx = 7.27 + 1.18 * kL
    const qy = 14.224 + 1.24 * kL
    minGap = Math.min(minGap, Math.hypot(px - qx, py - qy))

    const markup = renderNavMarkupAt("paper-plane-filled", restSelected, ms)
    assert.ok(!markup.includes("transform="), `Chats must morph path, not scale/transform at ${ms}ms`)
    const bits = rasterize(markup)

    // Transparent crease open to the outside -> 0 enclosed paper holes
    assert.deepEqual(holes(bits), [], `Chats crease became enclosed at ${ms}ms`)

    // Zero border clipping (ink stays inside 24x24 viewBox)
    for (let i = 0; i < GRID; i += 1) {
      assert.equal(bits[i], 0, `Top edge overflow at ${ms}ms`)
      assert.equal(bits[(GRID - 1) * GRID + i], 0, `Bottom edge overflow at ${ms}ms`)
      assert.equal(bits[i * GRID], 0, `Left edge overflow at ${ms}ms`)
      assert.equal(bits[i * GRID + (GRID - 1)], 0, `Right edge overflow at ${ms}ms`)
    }

    // Nose drift in x > 21.5, y < 7.2
    let noseChangedCells = 0
    for (let pyCell = 0; pyCell < Math.floor(7.2 * 40); pyCell += 1) {
      for (let pxCell = Math.ceil(21.5 * 40); pxCell < GRID; pxCell += 1) {
        const idx = pyCell * GRID + pxCell
        if (bits[idx] !== restBits[idx]) noseChangedCells += 1
      }
    }
    maxNoseDriftU2 = Math.max(maxNoseDriftU2, noseChangedCells / (40 * 40))
  }

  assert.ok(minGap >= 1.75, `Chats min outer crease gap ${minGap.toFixed(3)}u < 1.75u`)
  assert.ok(maxNoseDriftU2 <= 0.02, `Chats nose drift ${maxNoseDriftU2.toFixed(4)}u^2 > 0.02u^2`)

  // Changed drawing guard (rejects arbitrary or pre-0.3.0 Lucide geometry)
  assert.throws(() => planeWings("M2 2L22 12L2 22Z", 0.5, 0.5), /nav paper-plane-filled: the drawing changed/)
  assert.throws(
    () =>
      planeWings(
        "M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",
        0.5,
        0.5,
      ),
    /nav paper-plane-filled: the drawing changed/,
  )
})

test("Notifications bell swings clapper around (12,12) leading body around (12,3) by 45 ms with safe gap", () => {
  const icons = loadNavIcons()
  const restSelected = selectedMarkup("bell", icons.bell)

  // Selected markup fills body only; clapper remains stroked arc
  const bodyMatch = restSelected.match(/<path fill="currentColor" d="[^"]*Z"/)
  assert.ok(bodyMatch, "Bell selected markup must fill closed body path only")
  assert.equal((restSelected.match(/fill="currentColor"/g) ?? []).length, 1)

  // Exact rest identity at 0 ms and 380 ms
  assert.equal(renderNavMarkupAt("bell", restSelected, 0), restSelected)
  assert.equal(renderNavMarkupAt("bell", restSelected, 380), restSelected)

  // 45 ms nav body delay (and site's original 55 ms showcase delay remains untouched)
  assert.equal(valueAt(NAV_KEYS.body, 45), 0)
  assert.ok(valueAt(NAV_KEYS.clapper, 45) < -5, "Clapper must already be moving at 45 ms")
  const siteSignals = fs.readFileSync(path.join(ROOT, "site", "engine", "stories", "signals.mjs"), "utf8")
  assert.ok(siteSignals.includes("at: 55"), "Site original 55 ms bell delay must stay untouched")

  // Verify pivot invariance and minimum clapper-body gap >= 0.55u across all 10 ms samples
  const parsed = parseXml(restSelected)
  const shapes = []
  collect(parsed, { style: { fill: "none", stroke: "currentColor", "stroke-width": "2" }, m: [1, 0, 0, 1, 0, 0] }, shapes, {
    elements: {},
    transforms: [],
    defs: new Set(),
    markup: new Set(),
    colours: new Set(),
  })
  const clapperPts = shapes[0].subs.flatMap((s) => sampleSub(s, 0.05).pts.map((p) => p.p))
  const bodyPts = shapes[1].subs.flatMap((s) => sampleSub(s, 0.05).pts.map((p) => p.p))
  const rotPt = ([x, y], deg, [cx, cy]) => {
    const r = (deg * Math.PI) / 180
    const dx = x - cx
    const dy = y - cy
    return [cx + dx * Math.cos(r) - dy * Math.sin(r), cy + dx * Math.sin(r) + dy * Math.cos(r)]
  }

  let minGap = Infinity
  for (const ms of SAMPLE_TIMES) {
    const clDeg = valueAt(NAV_KEYS.clapper, ms)
    const boDeg = valueAt(NAV_KEYS.body, ms)
    // Pivot invariance (0 drift)
    assert.deepEqual(rotPt([12, 12], clDeg, [12, 12]), [12, 12])
    assert.deepEqual(rotPt([12, 3], boDeg, [12, 3]), [12, 3])

    const rCl = clapperPts.map((p) => rotPt(p, clDeg, [12, 12]))
    const rBo = bodyPts.map((p) => rotPt(p, boDeg, [12, 3]))
    let frameMinCenterDist = Infinity
    for (const a of rCl) {
      for (const b of rBo) {
        const d = Math.hypot(a[0] - b[0], a[1] - b[1])
        if (d < frameMinCenterDist) frameMinCenterDist = d
      }
    }
    minGap = Math.min(minGap, frameMinCenterDist - 2) // subtract 2u (1u half-stroke each)
  }
  assert.ok(minGap >= 0.55, `Bell min clapper-body gap ${minGap.toFixed(3)}u < 0.55u`)

  // Shape-based lookup works even if path order is reversed in DOM
  const env = createMockEnv()
  try {
    const slot = env.el("span")
    env.body.insertBefore(slot, null)
    const paths = [...restSelected.matchAll(/<path[^>]*><\/path>/g)].map((m) => m[0])
    const reversedBell = restSelected.replace(paths[0] + paths[1], paths[1] + paths[0])
    env.renderSlot(slot, reversedBell)
    const run = new MotionStoryRun(slot, slot.querySelector("svg"), NAV_STORIES.bell)
    NAV_STORIES.bell.animate(run.stageSvg, run)
    run.seek(78)
    const stagePaths = run.stageSvg.querySelectorAll("path")
    const bodyEl = stagePaths.find((p) => /Z$/i.test(p.getAttribute("d")))
    const clapperEl = stagePaths.find((p) => p !== bodyEl)
    assert.equal(clapperEl.getAttribute("transform"), "rotate(-15 12 12)")
    assert.ok(bodyEl.getAttribute("transform")?.includes("12 3"))
    run.cancel()
  } finally {
    env.restore()
  }
})

test("Search computes handle tip from SVG geometry and rotates rigidly around (21,21) with zero tip drift", () => {
  const icons = loadNavIcons()
  const restSelected = selectedMarkup("search", icons.search)
  assert.ok(restSelected.includes('stroke-width="2.75"'), "Selected search must use 2.75u stroke")
  assert.ok(restSelected.includes('fill="none"'), "Selected search lens must stay hollow")

  // Computed handle tip (including reversed & explicit L forms)
  assert.deepEqual(handleTip("M16.5 16.5 21 21", 10.5, 10.5), [21, 21])
  assert.deepEqual(handleTip("M21 21 16.5 16.5", 10.5, 10.5), [21, 21])
  assert.deepEqual(handleTip("M16.5 16.5L21 21", 10.5, 10.5), [21, 21])
  assert.deepEqual(handleTip("M4 4 1.5 1.5", 10, 10), [1.5, 1.5])
  assert.throws(() => handleTip("M1 2C3 4 5 6 7 8", 10, 10), /nav search: the drawing changed/)

  // Exact rest identity at 0 ms and 380 ms
  assert.equal(renderNavMarkupAt("search", restSelected, 0), restSelected)
  assert.equal(renderNavMarkupAt("search", restSelected, 380), restSelected)

  // Peak transforms are identical rigid rotations around (21, 21)
  const peakNeg = renderNavMarkupAt("search", restSelected, 120)
  assert.equal((peakNeg.match(/transform="rotate\(-5 21 21\)"/g) ?? []).length, 2)
  const peakPos = renderNavMarkupAt("search", restSelected, 265)
  assert.equal((peakPos.match(/transform="rotate\(3\.5 21 21\)"/g) ?? []).length, 2)

  // Zero handle-tip drift on 960 px raster (within 1.2u of (21, 21)) & hollow lens preserved & no overflow
  const restBits = rasterize(restSelected)
  for (const ms of [120, 265]) {
    const bits = rasterize(renderNavMarkupAt("search", restSelected, ms))
    assert.ok(holes(bits).length === 1 && holes(bits)[0] > 100, `Search lens must stay hollow at ${ms}ms`)
    let tipChanges = 0
    for (let py = Math.floor(19.8 * 40); py < Math.ceil(22.2 * 40); py += 1) {
      for (let px = Math.floor(19.8 * 40); px < Math.ceil(22.2 * 40); px += 1) {
        const ux = (px + 0.5) / 40
        const uy = (py + 0.5) / 40
        if (Math.hypot(ux - 21, uy - 21) <= 1.2 && bits[py * GRID + px] !== restBits[py * GRID + px]) {
          tipChanges += 1
        }
      }
    }
    assert.equal(tipChanges, 0, `Search handle tip drifted at ${ms}ms`)

    // Zero viewBox overflow
    for (let i = 0; i < GRID; i += 1) {
      assert.equal(bits[i], 0)
      assert.equal(bits[(GRID - 1) * GRID + i], 0)
      assert.equal(bits[i * GRID], 0)
      assert.equal(bits[i * GRID + (GRID - 1)], 0)
    }
  }
})

// ---------------------------------------------------------------------------
// 3. 10 ms Node 96x96 Raster Metrics Gate (MASTER_PLAN.md §D.3)
// ---------------------------------------------------------------------------

test("All four 380 ms selection stories match MASTER_PLAN §D.3 Node 96x96 peakDiff, maxJump and 0 endFrameDiff", () => {
  const icons = loadNavIcons()
  const expected = {
    home: { peak: 11.3, jump: 1.4 },
    "paper-plane-filled": { peak: 26.8, jump: 3.2 },
    bell: { peak: 24.3, jump: 5.6 },
    search: { peak: 54.6, jump: 10.7 },
  }

  for (const [name, gate] of Object.entries(expected)) {
    const restMarkup = selectedMarkup(name, icons[name])
    const restGrid = downsample(rasterize(restMarkup), 96)
    let restInk = 0
    for (let i = 0; i < restGrid.length; i += 1) restInk += restGrid[i]

    let peakDiff = 0
    let maxJump = 0
    let prev = null
    let endFrameDiff = null

    for (const ms of SAMPLE_TIMES) {
      const frameMarkup = renderNavMarkupAt(name, restMarkup, ms)
      assert.ok(!/scale\(/i.test(frameMarkup), `${name} must never use uniform scaling`)
      const grid = downsample(rasterize(frameMarkup), 96)

      let diffRest = 0
      for (let i = 0; i < grid.length; i += 1) diffRest += Math.abs(grid[i] - restGrid[i])
      const pctRest = (diffRest / restInk) * 100
      if (pctRest > peakDiff) peakDiff = pctRest
      if (ms === 380) endFrameDiff = pctRest

      if (prev) {
        let diffPrev = 0
        for (let i = 0; i < grid.length; i += 1) diffPrev += Math.abs(grid[i] - prev[i])
        const pctJump = (diffPrev / restInk) * 100
        if (pctJump > maxJump) maxJump = pctJump
      }
      prev = grid
    }

    assert.equal(endFrameDiff, 0, `${name} endFrameDiff must be 0`)
    assert.ok(
      Math.abs(peakDiff - gate.peak) <= 1.5,
      `${name} peakDiff ${peakDiff.toFixed(2)}% outside ${gate.peak}% ± 1.5%`
    )
    assert.ok(
      Math.abs(maxJump - gate.jump) <= 1.0,
      `${name} maxJump ${maxJump.toFixed(2)}% outside ${gate.jump}% ± 1.0%`
    )
  }
})

// ---------------------------------------------------------------------------
// 4. Full Host Lifecycle & Interruption Tests (public `motion.mjs` API only)
// ---------------------------------------------------------------------------

test("Host enforces NO-PLAY on initial load, state restore, re-selection, badge update, focus-only, and hover", () => {
  const env = createMockEnv()
  try {
    const icons = loadNavIcons()
    const { buttons, slots, badges } = env.createNavDom()
    const host = createNavSelectionHost({
      buttons,
      slots,
      badges,
      icons,
      renderSlot: env.renderSlot,
      initialTab: "home",
      initialBadge: 1,
    })

    // 1. Initial mount: home selected statically, 0 plays, 0 activeRuns, 0 rAFs
    assert.equal(host.getActiveTab(), "home")
    assert.equal(host.getPlayCount(), 0)
    assert.equal(host.getStats().activeRuns, 0)
    assert.equal(env.frames.size, 0)
    assert.equal(buttons.get("home").getAttribute("aria-current"), "page")
    assert.equal(buttons.get("chats").getAttribute("aria-current"), null)
    assert.equal(slots.get("home").querySelector("svg").getAttribute("fill"), "currentColor")
    assert.equal(badges.get("notifications").textContent, "1")

    const homeSvgBefore = slots.get("home").querySelector("svg")
    const badgeNodeBefore = badges.get("notifications")
    const notifSvgBefore = slots.get("notifications").querySelector("svg")

    // 2. Re-selecting already-selected tab -> 0 plays, exact same <svg> node identity
    buttons.get("home").click()
    assert.equal(host.getPlayCount(), 0)
    assert.equal(host.getStats().activeRuns, 0)
    assert.equal(slots.get("home").querySelector("svg"), homeSvgBefore)

    // 3. Focus-only & pointer hover (hover: false) -> 0 plays, 0 timers, 0 rAFs
    buttons.get("chats").focus()
    buttons.get("chats").dispatchEvent({ type: "pointerenter", pointerType: "mouse" })
    env.advance(100)
    assert.equal(host.getPlayCount(), 0)
    assert.equal(host.getStats().activeRuns, 0)
    assert.equal(env.timers.size, 0)
    assert.equal(env.frames.size, 0)

    // 4. Badge update -> updates count only, same badge node, 0 plays, icon untouched
    host.setBadge("notifications", 7)
    assert.equal(badges.get("notifications"), badgeNodeBefore)
    assert.equal(badges.get("notifications").textContent, "7")
    assert.equal(slots.get("notifications").querySelector("svg"), notifSvgBefore)
    assert.equal(host.getPlayCount(), 0)
    assert.equal(host.getStats().activeRuns, 0)

    // 5. State restore -> swaps glyphs cleanly with 0 plays
    host.restore("chats")
    assert.equal(host.getActiveTab(), "chats")
    assert.equal(host.getPlayCount(), 0)
    assert.equal(host.getStats().activeRuns, 0)
    assert.equal(env.frames.size, 0)
    assert.equal(buttons.get("chats").getAttribute("aria-current"), "page")
    assert.equal(buttons.get("home").getAttribute("aria-current"), null)
    assert.equal(slots.get("chats").querySelector("svg").getAttribute("stroke"), "none")
    assert.equal(slots.get("home").querySelector("svg").getAttribute("fill"), "none")

    host.dispose()
  } finally {
    env.restore()
  }
})

test("Pointer click and keyboard Enter/Space each trigger exactly one 380 ms run while preserving focus and I3 node identity", () => {
  const env = createMockEnv()
  try {
    const icons = loadNavIcons()
    const { nav, buttons, slots, badges } = env.createNavDom()
    const host = createNavSelectionHost({
      buttons,
      slots,
      badges,
      icons,
      renderSlot: env.renderSlot,
      initialTab: "home",
    })

    // 1. Pointer click on Chats
    const chatsBtn = buttons.get("chats")
    chatsBtn.click()
    assert.equal(host.getActiveTab(), "chats")
    assert.equal(host.getPlayCount(), 1)
    assert.equal(env.doc.activeElement, chatsBtn)

    // Frame 0: host's original selected <svg> is mounted (hidden while copy runs), copy is next sibling
    const chatsSlot = slots.get("chats")
    const originalChatsSvg = chatsSlot.children[0]
    const stageChatsSvg = chatsSlot.querySelector("[data-fx-active]")
    assert.ok(originalChatsSvg && stageChatsSvg)
    assert.equal(originalChatsSvg.nextSibling, stageChatsSvg)
    assert.equal(originalChatsSvg.querySelector("path").getAttribute("d"), PLANE_REST)

    // Mid-run at 150 ms: stage path has unfolded wings
    env.advance(160) // first rAF anchors timestamp, subsequent ticks advance elapsed time
    const midD = stageChatsSvg.querySelector("path").getAttribute("d")
    assert.notEqual(midD, PLANE_REST, "Chats wings must unfold mid-run")

    // Finish past 380 ms
    env.advance(300)
    assert.equal(host.getStats().activeRuns, 0)
    assert.equal(host.getStats().pendingLoads, 0)
    assert.equal(env.frames.size, 0)
    assert.equal(nav.querySelectorAll("[data-fx-active]").length, 0)
    // I3: exact same <svg> node restored, visible, byte-identical rest path
    assert.equal(chatsSlot.children.length, 1)
    assert.equal(chatsSlot.children[0], originalChatsSvg)
    assert.equal(originalChatsSvg.style.getPropertyValue("display"), "")
    assert.equal(originalChatsSvg.querySelector("path").getAttribute("d"), PLANE_REST)
    assert.equal(env.doc.activeElement, chatsBtn)

    // 2. Keyboard Enter on Notifications -> exactly 1 play, badge & focus stable
    const notifBtn = buttons.get("notifications")
    const notifBadge = badges.get("notifications")
    notifBtn.pressKey("Enter")
    assert.equal(host.getPlayCount(), 2)
    assert.equal(env.doc.activeElement, notifBtn)
    const originalBellSvg = slots.get("notifications").children[0]
    env.advance(420)
    assert.equal(host.getStats().activeRuns, 0)
    assert.equal(slots.get("notifications").children[0], originalBellSvg)
    assert.equal(badges.get("notifications"), notifBadge)
    assert.equal(notifBadge.textContent, "1")
    assert.equal(env.doc.activeElement, notifBtn)

    // 3. Keyboard Space on Search -> exactly 1 play, focus preserved
    const searchBtn = buttons.get("search")
    searchBtn.pressKey(" ")
    assert.equal(host.getPlayCount(), 3)
    assert.equal(env.doc.activeElement, searchBtn)
    const originalSearchSvg = slots.get("search").children[0]
    env.advance(420)
    assert.equal(host.getStats().activeRuns, 0)
    assert.equal(env.frames.size, 0)
    assert.equal(slots.get("search").children[0], originalSearchSvg)
    assert.equal(originalSearchSvg.getAttribute("stroke-width"), "2.75")
    assert.equal(env.doc.activeElement, searchBtn)

    host.dispose()
  } finally {
    env.restore()
  }
})

test("Rapid 80 ms switching (A->B->C and A->B->A) cancels old runs cleanly with zero leaked copies or rAFs", () => {
  const env = createMockEnv()
  try {
    const icons = loadNavIcons()
    const { nav, buttons, slots, badges } = env.createNavDom()
    const badgeRef = badges.get("notifications")
    const host = createNavSelectionHost({
      buttons,
      slots,
      badges,
      icons,
      renderSlot: env.renderSlot,
      initialTab: "home",
    })

    // A -> B -> C at 80 ms intervals (home -> chats -> notifications -> search)
    buttons.get("chats").click()
    env.advance(80)
    assert.equal(host.getStats().activeRuns, 1)

    buttons.get("notifications").click()
    assert.equal(slots.get("chats").querySelector("[data-fx-active]"), null)
    assert.equal(slots.get("chats").querySelector("svg").getAttribute("fill"), "none")
    env.advance(80)
    assert.equal(host.getStats().activeRuns, 1)

    buttons.get("search").click()
    const searchOriginalSvg = slots.get("search").children[0]
    assert.equal(slots.get("notifications").querySelector("[data-fx-active]"), null)
    assert.equal(host.getStats().activeRuns, 1)

    env.advance(420)
    assert.equal(host.getActiveTab(), "search")
    assert.equal(host.getStats().activeRuns, 0)
    assert.equal(host.getStats().pendingLoads, 0)
    assert.equal(env.frames.size, 0)
    assert.equal(nav.querySelectorAll("[data-fx-active]").length, 0)
    assert.equal(slots.get("search").children[0], searchOriginalSvg)
    assert.equal(badges.get("notifications"), badgeRef)

    // A -> B -> A at 80 ms interval (search -> chats -> search)
    buttons.get("chats").click()
    env.advance(80)
    assert.equal(host.getStats().activeRuns, 1)

    buttons.get("search").click()
    const searchReturnSvg = slots.get("search").children[0]
    assert.equal(slots.get("chats").querySelector("[data-fx-active]"), null)
    assert.equal(slots.get("chats").querySelector("svg").getAttribute("fill"), "none")

    env.advance(420)
    assert.equal(host.getActiveTab(), "search")
    assert.equal(host.getStats().activeRuns, 0)
    assert.equal(host.getStats().pendingLoads, 0)
    assert.equal(env.frames.size, 0)
    assert.equal(nav.querySelectorAll("[data-fx-active]").length, 0)
    assert.equal(slots.get("search").children[0], searchReturnSvg)
    assert.equal(searchReturnSvg.getAttribute("stroke-width"), "2.75")

    host.dispose()
  } finally {
    env.restore()
  }
})

test("Late-arriving async loadStory resolution never animates a deselected/stale tab", async () => {
  const env = createMockEnv()
  try {
    const icons = loadNavIcons()
    const { nav, buttons, slots, badges } = env.createNavDom()
    const loads = new Map()
    const aborted = []

    const host = createNavSelectionHost({
      buttons,
      slots,
      badges,
      icons,
      renderSlot: env.renderSlot,
      initialTab: "home",
      controllerOptions: {
        loadStory(name, signal) {
          const d = deferred()
          loads.set(name, d)
          signal.addEventListener("abort", () => aborted.push(name))
          return d.promise
        },
      },
    })

    // Click Chats -> frame 0 shows selected glyph immediately while story loads asynchronously
    buttons.get("chats").click()
    assert.equal(host.getActiveTab(), "chats")
    assert.equal(slots.get("chats").querySelector("svg").getAttribute("stroke"), "none")
    assert.equal(host.getStats().pendingLoads, 1)

    // 80 ms later (before Chats finishes loading), click Notifications
    env.advance(80)
    buttons.get("notifications").click()
    assert.ok(aborted.includes("paper-plane-filled"), "Stale Chats load signal must be aborted on stop()")

    // Resolve Notifications and finish its run
    const notifOriginalSvg = slots.get("notifications").children[0]
    loads.get("bell").resolve(NAV_STORIES.bell)
    await flushMicrotasks()
    assert.equal(host.getStats().activeRuns, 1)
    env.advance(420)
    assert.equal(host.getStats().activeRuns, 0)

    // Now resolve the stale Chats promise LATE!
    loads.get("paper-plane-filled").resolve(NAV_STORIES["paper-plane-filled"])
    await flushMicrotasks()

    assert.equal(host.getActiveTab(), "notifications")
    assert.equal(host.getStats().activeRuns, 0)
    assert.equal(host.getStats().pendingLoads, 0)
    assert.equal(env.frames.size, 0)
    assert.equal(nav.querySelectorAll("[data-fx-active]").length, 0)
    assert.equal(slots.get("chats").querySelector("svg").getAttribute("fill"), "none")
    assert.equal(slots.get("notifications").children[0], notifOriginalSvg)

    host.dispose()
  } finally {
    env.restore()
  }
})

test("Enabling prefers-reduced-motion before or mid-run stops motion immediately and preserves static selected glyph", () => {
  const env = createMockEnv({ reducedMotion: false })
  try {
    const icons = loadNavIcons()
    const { nav, buttons, slots, badges } = env.createNavDom()
    const host = createNavSelectionHost({
      buttons,
      slots,
      badges,
      icons,
      renderSlot: env.renderSlot,
      initialTab: "home",
    })

    // Start Bell run and advance mid-swing (120 ms)
    buttons.get("notifications").click()
    const bellOriginalSvg = slots.get("notifications").children[0]
    env.advance(120)
    assert.equal(host.getStats().activeRuns, 1)
    assert.ok(slots.get("notifications").querySelector("[data-fx-active]"))

    // Enable prefers-reduced-motion MID-RUN
    env.setReducedMotion(true)
    assert.equal(host.getStats().activeRuns, 0)
    assert.equal(host.getStats().pendingLoads, 0)
    assert.equal(env.frames.size, 0)
    assert.equal(nav.querySelectorAll("[data-fx-active]").length, 0)
    assert.equal(slots.get("notifications").children.length, 1)
    assert.equal(slots.get("notifications").children[0], bellOriginalSvg)
    assert.equal(bellOriginalSvg.style.getPropertyValue("display"), "")

    // Subsequent click while reduced motion is ON mounts exact selected glyph with 0 motion
    const playsBeforeReduced = host.getPlayCount()
    buttons.get("search").click()
    const searchOriginalSvg = slots.get("search").children[0]
    assert.equal(host.getActiveTab(), "search")
    assert.equal(host.getPlayCount(), playsBeforeReduced)
    assert.equal(host.getStats().activeRuns, 0)
    assert.equal(env.frames.size, 0)
    assert.equal(nav.querySelectorAll("[data-fx-active]").length, 0)
    assert.equal(searchOriginalSvg.getAttribute("stroke-width"), "2.75")

    host.dispose()
  } finally {
    env.restore()
  }
})

test("Unmounting mid-run cleans up rAFs, timers, observers, listeners, and stage copies", () => {
  const env = createMockEnv()
  try {
    const icons = loadNavIcons()
    const { nav, buttons, slots, badges } = env.createNavDom()
    const host = createNavSelectionHost({
      buttons,
      slots,
      badges,
      icons,
      renderSlot: env.renderSlot,
      initialTab: "home",
    })

    buttons.get("chats").click()
    env.advance(120)
    assert.equal(host.getStats().activeRuns, 1)
    assert.ok(env.frames.size > 0)

    // Unmount from DOM and dispose mid-run
    nav.remove()
    host.dispose()

    assert.equal(host.getStats().bindings, 0)
    assert.equal(host.getStats().activeRuns, 0)
    assert.equal(host.getStats().pendingLoads, 0)
    assert.equal(host.getStats().observing, false)
    assert.equal(env.frames.size, 0)
    assert.equal(env.timers.size, 0)
    assert.equal(env.connectedObservers.size, 0)
    assert.equal(env.intersectionObservers.size, 0)
    assert.equal(env.mqlListeners.size, 0)
    assert.equal(env.docListeners.size, 0)
    assert.equal(env.live.elementListeners, 0)
    assert.equal(env.live.animations, 0)
    assert.equal(nav.querySelectorAll("[data-fx-active]").length, 0)
  } finally {
    env.restore()
  }
})

test("Story load failure and changed drawing keep exact static selected glyph with zero leaks", async () => {
  const env = createMockEnv()
  try {
    const icons = loadNavIcons()
    const { nav, buttons, slots, badges } = env.createNavDom()
    const errors = []

    // Case A: rejected async loadStory
    const hostFail = createNavSelectionHost({
      buttons,
      slots,
      badges,
      icons,
      renderSlot: env.renderSlot,
      initialTab: "home",
      controllerOptions: {
        loadStory() {
          return Promise.reject(new Error("network down"))
        },
        onError: (e) => errors.push(e),
      },
    })

    buttons.get("chats").click()
    const chatsOriginalSvg = slots.get("chats").children[0]
    await flushMicrotasks()

    assert.equal(errors.length, 1)
    assert.equal(errors[0].code, "story-load-failed")
    assert.equal(errors[0].story, "paper-plane-filled")
    assert.equal(hostFail.getActiveTab(), "chats")
    assert.equal(hostFail.getStats().activeRuns, 0)
    assert.equal(hostFail.getStats().pendingLoads, 0)
    assert.equal(env.frames.size, 0)
    assert.equal(nav.querySelectorAll("[data-fx-active]").length, 0)
    assert.equal(slots.get("chats").children[0], chatsOriginalSvg)
    assert.equal(chatsOriginalSvg.querySelector("path").getAttribute("d"), PLANE_REST)
    hostFail.dispose()
    nav.remove()

    // Case B: changed drawing throws inside story -> story-threw, static glyph preserved
    const dom2 = env.createNavDom()
    const badIcons = {
      ...icons,
      "paper-plane-filled":
        '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M2 2L22 12L2 22Z"/></svg>',
    }
    const throwErrors = []
    const hostBad = createNavSelectionHost({
      ...dom2,
      icons: badIcons,
      renderSlot: env.renderSlot,
      initialTab: "home",
      controllerOptions: {
        onError: (e) => throwErrors.push(e),
      },
    })

    dom2.buttons.get("chats").click()
    const badOriginalSvg = dom2.slots.get("chats").children[0]
    assert.equal(throwErrors.length, 1)
    assert.equal(throwErrors[0].code, "story-threw")
    assert.equal(throwErrors[0].story, "paper-plane-filled")
    assert.equal(hostBad.getStats().activeRuns, 0)
    assert.equal(env.frames.size, 0)
    assert.equal(dom2.nav.querySelectorAll("[data-fx-active]").length, 0)
    assert.equal(dom2.slots.get("chats").children[0], badOriginalSvg)
    assert.equal(badOriginalSvg.style.getPropertyValue("display"), "")
    hostBad.dispose()
  } finally {
    env.restore()
  }
})

test("Mask and referenced SVG IDs on stage copies are isolated during run and cleaned up on stop/finish", () => {
  const env = createMockEnv()
  try {
    const icons = loadNavIcons()
    const maskedHome = icons.home.replace(
      "<path ",
      '<defs><mask id="door-mask"><rect width="24" height="24" fill="white"/></mask></defs><path mask="url(#door-mask)" '
    )
    const button = env.el("button", { type: "button" })
    const slot = env.el("span")
    button.insertBefore(slot, null)
    env.body.insertBefore(button, null)
    env.renderSlot(slot, selectedMarkup("home", maskedHome))

    const originalSvg = slot.children[0]
    const controller = createMotionController({ stories: NAV_STORIES })
    const unbind = controller.bind(button, slot, "home", { hover: false })

    controller.play(slot)
    const stageSvg = slot.querySelector("[data-fx-active]")
    assert.ok(stageSvg, "Stage copy must mount")
    // Referenced mask id is renamed in copy while original keeps #door-mask
    assert.equal(originalSvg.querySelector("mask").id, "door-mask")
    assert.equal(stageSvg.querySelector("mask").id, "door-mask-fx")
    assert.equal(stageSvg.querySelector("path").getAttribute("mask"), "url(#door-mask-fx)")

    // Interrupt mid-run -> stage copy and renamed mask id vanish cleanly
    env.advance(100)
    controller.stop(slot)
    assert.equal(slot.querySelector("[data-fx-active]"), null)
    assert.equal(env.body.querySelector("#door-mask-fx"), null)
    assert.equal(slot.children.length, 1)
    assert.equal(slot.children[0], originalSvg)
    assert.equal(originalSvg.querySelector("mask").id, "door-mask")
    assert.equal(originalSvg.querySelector("path").getAttribute("mask"), "url(#door-mask)")
    assert.equal(controller.getStats().activeRuns, 0)
    assert.equal(env.frames.size, 0)

    // Verify custom keyed story builder too
    const custom = createNavStory("home", { door: NAV_KEYS.door })
    assert.equal(custom.duration, NAV_DURATION)

    unbind()
    controller.dispose()
  } finally {
    env.restore()
  }
})

test("Isolated fixture uses public motion API only, forbids CSS SVG paint overrides, and DOM runs match pure renderer", () => {
  const demoJs = fs.readFileSync(path.join(ROOT, "site", "nav-selection-demo.mjs"), "utf8")
  const storiesJs = fs.readFileSync(path.join(ROOT, "site", "nav-selection-stories.mjs"), "utf8")
  const demoHtml = fs.readFileSync(path.join(ROOT, "site", "nav-selection-demo.html"), "utf8")

  const stripJsComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")
  const demoCode = stripJsComments(demoJs)
  const storiesCode = stripJsComments(storiesJs)

  // Public API isolation guard: no site/engine imports, no playSlot
  assert.ok(!/site\/engine|engine\//.test(demoCode), "nav-selection-demo.mjs must not import site/engine")
  assert.ok(!/site\/engine|engine\//.test(storiesCode), "nav-selection-stories.mjs must not import site/engine")
  assert.ok(!/\bplaySlot\b/.test(demoCode), "nav-selection-demo.mjs must not use site playSlot")
  assert.ok(demoCode.includes('from "../motion.mjs"'), "nav-selection-demo.mjs must import public motion.mjs")
  assert.ok(demoCode.includes("{ hover: false }"), "nav-selection-demo.mjs must bind with { hover: false }")

  // Demo HTML guard: noindex, relative URLs only, no CSS stroke/fill override on svg
  assert.ok(demoHtml.includes('name="robots" content="noindex'), "Demo fixture must be noindex")
  const styleBlock = demoHtml.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? ""
  assert.ok(!/\bsvg\s*\{[^}]*\b(?:stroke|fill)\s*:/i.test(styleBlock), "Demo CSS must not force stroke/fill on svg")
  for (const m of demoHtml.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const ref = m[1]
    assert.ok(!ref.startsWith("/"), `Demo HTML must use relative URLs, found ${ref}`)
  }

  // Parity check: MotionStoryRun DOM output at key times matches pure renderNavMarkupAt for all 4 stories
  const env = createMockEnv()
  try {
    const icons = loadNavIcons()
    for (const [name, sampleMs] of [
      ["home", [0, 136, 174, 307, 365, 380]],
      ["paper-plane-filled", [0, 28, 115, 150, 173, 290, 322, 380]],
      ["bell", [0, 45, 78, 132, 180, 238, 352, 380]],
      ["search", [0, 110, 130, 260, 270, 370, 380]],
    ]) {
      const restSelected = selectedMarkup(name, icons[name])
      const slot = env.el("span")
      env.body.insertBefore(slot, null)
      env.renderSlot(slot, restSelected)
      const run = new MotionStoryRun(slot, slot.querySelector("svg"), NAV_STORIES[name])
      NAV_STORIES[name].animate(run.stageSvg, run)
      for (const ms of sampleMs) {
        run.seek(ms)
        const expectedMarkup = renderNavMarkupAt(name, restSelected, ms)
        const expectedXml = parseXml(expectedMarkup)
        const actualChildren = run.stageSvg.children
        assert.equal(actualChildren.length, expectedXml.children.length, `${name}@${ms} child count`)
        for (let i = 0; i < actualChildren.length; i += 1) {
          assert.equal(
            actualChildren[i].getAttribute("d"),
            expectedXml.children[i].attrs.d ?? null,
            `${name}@${ms} child ${i} d`
          )
          assert.equal(
            actualChildren[i].getAttribute("transform"),
            expectedXml.children[i].attrs.transform ?? null,
            `${name}@${ms} child ${i} transform`
          )
        }
      }
      run.cancel()
      slot.remove()
    }
  } finally {
    env.restore()
  }
})

