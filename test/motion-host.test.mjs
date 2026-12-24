// The host of an icon may change its own nodes at any moment of a story. These tests play the host:
// a small DOM with the rules that matter here (a wrong `removeChild` throws, mutation records arrive
// after the host's update), a plain array as the model of what the host rendered, and fixed seeds.

import assert from "node:assert/strict"
import test from "node:test"
import { MotionStoryRun, createMotionController } from "../motion.mjs"

const SEED = 0x1c0a2

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function createDom({ observers: withObservers = true } = {}) {
  const names = ["window", "document", "IntersectionObserver", "MutationObserver", "requestAnimationFrame",
    "cancelAnimationFrame", "setTimeout", "clearTimeout"]
  const saved = names.map((name) => [name, globalThis[name]])
  const live = { animations: 0, listeners: 0 }
  const connected = new Set()

  function record(type, target, attributeName) {
    for (const observer of connected) {
      const seen = observer.targets.some(
        ({ node, options }) => options[type] && (node === target || (options.subtree && node.contains(target)))
      )
      if (seen) observer.records.push({ type, target, attributeName })
    }
  }

  class Style {
    constructor(owner) {
      this.owner = owner
      this.values = new Map()
    }
    read(text) {
      this.values.clear()
      for (const part of (text ?? "").split(";")) {
        const [, name, value, important] = /^\s*([\w-]+)\s*:\s*(.*?)\s*(!\s*important)?\s*$/.exec(part) ?? []
        if (name) this.values.set(name, [value, important ? "important" : ""])
      }
    }
    get text() {
      return [...this.values].map(([name, [value, priority]]) => `${name}: ${value}${priority && " !important"};`).join(" ")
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
      record("attributes", this.owner, "style")
    }
    [Symbol.iterator]() {
      return this.values.keys()
    }
  }

  class Element {
    constructor(tagName, attrs = {}, children = []) {
      this.tagName = tagName
      this.parentNode = null
      this.children = []
      this.attrs = new Map()
      this.style = new Style(this)
      this.listeners = new Map()
      for (const [name, value] of Object.entries(attrs)) this.setAttribute(name, value)
      for (const child of children) this.insertBefore(child, null)
    }
    get isConnected() {
      return this === body || Boolean(this.parentNode?.isConnected)
    }
    get nextSibling() {
      return this.parentNode?.children[this.parentNode.children.indexOf(this) + 1] ?? null
    }
    get id() {
      return this.getAttribute("id") ?? ""
    }
    set id(value) {
      this.setAttribute("id", value)
    }
    get attributes() {
      const owner = this
      return [...this.attrs.keys()].map((name) => ({
        localName: name.split(":").pop(),
        get value() {
          return owner.getAttribute(name)
        },
        set value(value) {
          owner.setAttribute(name, value)
        },
      }))
    }
    getAttribute(name) {
      return this.attrs.get(name) ?? null
    }
    setAttribute(name, value) {
      this.attrs.set(name, String(value))
      if (name === "style") this.style.read(value)
      record("attributes", this, name)
    }
    removeAttribute(name) {
      if (!this.attrs.delete(name)) return
      if (name === "style") this.style.read("")
      record("attributes", this, name)
    }
    contains(node) {
      for (let at = node; at; at = at.parentNode) if (at === this) return true
      return false
    }
    removeChild(node) {
      const index = this.children.indexOf(node)
      if (index === -1) throw new Error("NotFoundError: the node to be removed is not a child of this node")
      this.children.splice(index, 1)
      node.parentNode = null
      record("childList", this)
      return node
    }
    insertBefore(node, ref) {
      if (ref && ref.parentNode !== this) {
        throw new Error("NotFoundError: the node before which the new node is to be inserted is not a child of this node")
      }
      if (node === ref) ref = node.nextSibling
      node.parentNode?.removeChild(node)
      this.children.splice(ref ? this.children.indexOf(ref) : this.children.length, 0, node)
      node.parentNode = this
      record("childList", this)
      return node
    }
    getRootNode() {
      let at = this
      while (at.parentNode) at = at.parentNode
      return at === body ? globalThis.document : at
    }
    after(node) {
      this.parentNode.insertBefore(node, this.nextSibling)
    }
    remove() {
      this.parentNode?.removeChild(this)
    }
    *walk() {
      for (const child of this.children) {
        yield child
        yield* child.walk()
      }
    }
    querySelectorAll(selector) {
      const match = {
        "*": () => true,
        svg: (node) => node.tagName === "svg",
        "[id]": (node) => node.attrs.has("id"),
        "[data-fx-active]": (node) => node.attrs.has("data-fx-active"),
      }[selector] ?? ((node) => selector === `#${node.id}`)
      return [...this.walk()].filter(match)
    }
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] ?? null
    }
    cloneNode() {
      return new Element(this.tagName, Object.fromEntries(this.attrs), this.children.map((child) => child.cloneNode()))
    }
    addEventListener(type, fn) {
      this.listeners.set(type, fn)
      live.listeners += 1
    }
    removeEventListener(type) {
      if (this.listeners.delete(type)) live.listeners -= 1
    }
    fire(type) {
      this.listeners.get(type)?.({ type, pointerType: "mouse" })
    }
    animate() {
      live.animations += 1
      let open = true
      return {
        currentTime: 0,
        pause() {},
        cancel() {
          if (open) live.animations -= 1
          open = false
        },
      }
    }
    get html() {
      const attrs = [...this.attrs].map(([name, value]) => ` ${name}="${value}"`).join("")
      return `<${this.tagName}${attrs}>${this.children.map((child) => child.html).join("")}</${this.tagName}>`
    }
  }

  class Observer {
    constructor(callback) {
      this.callback = callback
      this.targets = []
      this.records = []
    }
    observe(node, options) {
      this.targets = this.targets.filter((target) => target.node !== node)
      this.targets.push({ node, options })
      connected.add(this)
    }
    disconnect() {
      this.targets = []
      this.records = []
      connected.delete(this)
    }
  }

  const body = new Element("body")
  const media = { matches: false, listeners: new Set() }
  const visibility = new Set()
  const screens = new Set()
  const timers = new Map()
  const frames = new Map()
  let now = 0
  let ids = 0

  globalThis.window = {
    matchMedia: () => ({
      get matches() {
        return media.matches
      },
      addEventListener: (_, fn) => media.listeners.add(fn),
      removeEventListener: (_, fn) => media.listeners.delete(fn),
    }),
  }
  globalThis.document = {
    hidden: false,
    getElementById: (id) => body.querySelector(`#${id}`),
    addEventListener: (_, fn) => visibility.add(fn),
    removeEventListener: (_, fn) => visibility.delete(fn),
  }
  globalThis.IntersectionObserver = class {
    constructor(callback) {
      this.callback = callback
      screens.add(this)
    }
    observe() {}
    unobserve() {}
    disconnect() {
      screens.delete(this)
    }
  }
  if (withObservers) globalThis.MutationObserver = Observer
  else delete globalThis.MutationObserver
  globalThis.requestAnimationFrame = (fn) => {
    frames.set(++ids, fn)
    return ids
  }
  globalThis.cancelAnimationFrame = (id) => frames.delete(id)
  globalThis.setTimeout = (fn, delay) => {
    timers.set(++ids, { fn, at: now + delay })
    return ids
  }
  globalThis.clearTimeout = (id) => timers.delete(id)

  return {
    body,
    el: (tagName, attrs, children) => new Element(tagName, attrs, children),
    /** What a browser does at the end of a task: call the observers until no record is left. */
    settle() {
      for (let turn = 0; turn < 20; turn++) {
        const due = [...connected].filter((observer) => observer.records.length)
        if (!due.length) return
        for (const observer of due) observer.callback(observer.records.splice(0))
      }
      throw new Error("the runtime and the host change the slot in an endless loop")
    },
    frame(ms) {
      now += ms
      const due = [...frames.values()]
      frames.clear()
      for (const fn of due) fn(now)
    },
    wait(ms) {
      now += ms
      for (const [id, timer] of [...timers]) {
        if (timer.at <= now && timers.delete(id)) timer.fn()
      }
    },
    setHidden(value) {
      globalThis.document.hidden = value
      for (const fn of [...visibility]) fn()
    },
    setReduced(value) {
      media.matches = value
      for (const fn of [...media.listeners]) fn({ matches: value })
    },
    setOnScreen(slot, isIntersecting) {
      for (const screen of screens) screen.callback([{ target: slot, isIntersecting }])
    },
    leaks: () => ({ ...live, observers: connected.size, timers: timers.size, frames: frames.size,
      copies: body.querySelectorAll("[data-fx-active]").length }),
    restore() {
      for (const [name, value] of saved) {
        if (value === undefined) delete globalThis[name]
        else globalThis[name] = value
      }
    },
  }
}

const NO_LEAKS = { animations: 0, listeners: 0, observers: 0, timers: 0, frames: 0, copies: 0 }
const shown = (parent) => parent.querySelectorAll("svg").filter((svg) => svg.style.getPropertyValue("display") !== "none")
const story = (extra = {}) => ({
  duration: 400,
  animate(svg, ctx) {
    ctx.track(svg, { x: (ms) => ms / 100 })
  },
  ...extra,
})

/** One control with one icon, and a story that is 100 ms in. */
function hoverScene(options, { attrs = {}, wrap = false, holds = false, ...controller } = {}) {
  const dom = createDom(options)
  const icon = dom.el("svg", { width: "24", ...attrs }, [dom.el("path", { d: "M1 1h9" })])
  const holder = wrap ? dom.el("b", {}, [icon]) : icon
  const slot = dom.el("span", {}, [holder])
  const host = dom.el("button", {}, [slot])
  dom.body.insertBefore(host, null)
  const motion = createMotionController({ stories: { s: story({ holds }) }, intentMs: 0, ...controller })
  const unbind = motion.bind(host, slot, "s")
  host.fire("pointerenter")
  dom.settle()
  dom.frame(0)
  dom.frame(100)
  const finish = () => {
    dom.settle()
    dom.frame(16)
    dom.settle()
    unbind()
    motion.dispose()
    assert.deepEqual(dom.leaks(), NO_LEAKS)
  }
  return { dom, icon, holder, slot, host, motion, unbind, finish }
}

/**
 * Every host change by name. Each uses only nodes the host owns, as a framework does.
 * `ends`: the story stops. `redrawn`: only an observer can see it; without one the story plays to its end.
 */
const CHANGES = {
  "icon swapped": {
    run({ dom, slot, icon }) {
      const next = dom.el("svg", { width: "24", class: "x" })
      slot.insertBefore(next, icon)
      slot.removeChild(icon)
      return [next]
    },
    ends: true,
  },
  "sibling inserted before the icon": {
    run({ dom, slot, icon }) {
      const sibling = dom.el("i")
      slot.insertBefore(sibling, icon)
      return [sibling, icon]
    },
  },
  "sibling added after the icon": {
    run({ dom, slot, icon }) {
      const sibling = dom.el("i")
      slot.insertBefore(sibling, null)
      return [icon, sibling]
    },
  },
  "icon removed through parentNode": {
    run({ icon }) {
      icon.parentNode.removeChild(icon)
      return []
    },
    ends: true,
  },
  "size and label changed": {
    run({ icon }) {
      icon.setAttribute("width", "40")
      icon.setAttribute("aria-label", "Close")
      return [icon]
    },
    copies: { width: "40", "aria-label": "Close" },
  },
  "right-to-left group added": {
    run({ dom, icon }) {
      const [path] = icon.children
      const group = dom.el("g", { transform: "matrix(-1 0 0 1 24 0)" })
      icon.insertBefore(group, path)
      group.insertBefore(path, null)
      return [icon]
    },
    ends: true,
    redrawn: true,
  },
  "16 px drawing used": {
    run({ icon }) {
      icon.setAttribute("width", "16")
      icon.children[0].setAttribute("d", "M2 2h8")
      return [icon]
    },
    ends: true,
    redrawn: true,
  },
  "keyed icons reordered": {
    run({ dom, slot, icon }) {
      const sibling = dom.el("i")
      slot.insertBefore(sibling, null)
      slot.insertBefore(sibling, icon)
      return [sibling, icon]
    },
  },
  "slot removed": {
    run({ slot, icon }) {
      slot.parentNode.removeChild(slot)
      return [icon]
    },
    // Nobody can see a detached slot. The next frame ends the run, not the observer.
    detached: true,
  },
  "parent emptied": {
    run({ slot }) {
      for (const node of [...slot.children]) slot.removeChild(node)
      return []
    },
    ends: true,
  },
}

for (const observers of [true, false]) {
  const label = observers ? "with MutationObserver" : "without MutationObserver"

  test(`each host change during a story works, ${label}`, () => {
    for (const [name, { run, ends = false, redrawn = false, copies = {}, detached = false }] of Object.entries(CHANGES)) {
      const scene = hoverScene({ observers })
      const { dom, slot, motion } = scene
      try {
        assert.equal(motion.getStats().activeRuns, 1, name)
        const expected = run(scene)
        dom.settle()
        if (!observers) dom.frame(16)
        const visible = expected.filter((node) => node.tagName === "svg").length
        if (!detached) assert.equal(shown(slot).length, visible, `${name}: number of visible icons`)
        const stopped = ends && (observers || !redrawn)
        if (!detached) assert.equal(motion.getStats().activeRuns, stopped ? 0 : 1, `${name}: running stories`)
        if (observers) {
          const [copy] = slot.querySelectorAll("[data-fx-active]")
          for (const [attr, value] of Object.entries(copies)) assert.equal(copy.getAttribute(attr), value, name)
        }
        dom.frame(1000)
        assert.deepEqual(slot.children, expected, `${name}: only the host's nodes, in the host's order`)
        assert.equal(motion.getStats().activeRuns, 0, name)
        scene.finish()
      } finally {
        dom.restore()
      }
    }
  })
}

test("a slot can be used again after a swap, in the same task and by the next story", () => {
  const scene = hoverScene()
  const { dom, slot, icon, motion, host } = scene
  try {
    const next = dom.el("svg", { class: "next" })
    slot.removeChild(icon)
    slot.insertBefore(next, null)
    // Before any mutation record arrives, the old run is still there. It must not count as running.
    const run = motion.play(slot, { restart: false })
    assert.equal(run.originalSvg, next)
    dom.settle()
    assert.equal(motion.getStats().activeRuns, 1)
    assert.equal(shown(slot).length, 1)
    motion.stop(slot)
    assert.equal(motion.seek(slot, 50).originalSvg, next)
    slot.removeChild(next)
    slot.insertBefore(icon, null)
    assert.equal(motion.seek(slot, 60).originalSvg, icon)

    // A callback may start the next story: the slot is already at rest then.
    motion.stop(slot)
    let again = null
    motion.play(slot).onDone(() => {
      assert.equal(slot.html, `<span>${icon.html}</span>`)
      again = motion.play(slot)
    })
    dom.frame(0)
    dom.frame(500)
    assert.equal(again.state, "running")
    assert.equal(shown(slot).length, 1)
    host.fire("pointerleave")
    scene.finish()
  } finally {
    dom.restore()
  }
})

test("a story that repeats itself from onDone never runs twice in one slot, and ends with the binding", () => {
  const scene = hoverScene()
  const { dom, slot, icon, motion, unbind } = scene
  const other = createMotionController({ stories: { s: story() }, onError: (error) => errors.push(error) })
  const errors = []
  try {
    const repeat = (run) => run?.onDone(() => repeat(motion.play(slot)))
    repeat(motion.play(slot))
    assert.equal(slot.children.length, 2)
    const run = motion.play(slot)
    dom.settle()
    assert.equal(slot.children.length, 2, "one original and one copy after a restart")
    assert.equal(run.state, "running")

    // A second controller loses here: the first one starts again at once.
    other.bind(dom.el("button"), slot, "s")
    assert.equal(other.play(slot), null)
    dom.settle()
    assert.equal(slot.children.length, 2)
    assert.equal(errors[0].code, "stage-failed")
    other.dispose()

    // `stop()` ends one run. The next one, that its callback starts, still hears `stopAll()` and pauses.
    motion.stop(slot)
    motion.pauseAll()
    assert.equal(motion.getStats().activeRuns, 1)
    assert.deepEqual({ ...dom.leaks(), listeners: 0 }, { ...NO_LEAKS, animations: 1, observers: 1, copies: 1 })
    motion.resumeAll()

    // The host swaps the icon and plays again before the observer hears of it.
    const next = dom.el("svg")
    slot.removeChild(icon)
    slot.insertBefore(next, null)
    assert.equal(motion.play(slot, { restart: false }).originalSvg, next)
    dom.settle()
    assert.equal(slot.children.length, 2)

    unbind()
    assert.deepEqual(slot.children, [next])
    assert.equal(motion.getStats().activeRuns, 0)
    motion.dispose()
    assert.deepEqual(dom.leaks(), NO_LEAKS)
  } finally {
    dom.restore()
  }
})

test("a held story ends when the host removes an element between the slot and the icon", () => {
  const scene = hoverScene({}, { wrap: true, holds: true })
  const { dom, slot, holder, motion } = scene
  try {
    dom.frame(500)
    assert.equal(motion.getStats().activeRuns, 1)
    assert.equal(shown(slot).length, 1)
    slot.removeChild(holder)
    const next = dom.el("svg")
    slot.insertBefore(next, null)
    dom.settle()
    assert.equal(motion.getStats().activeRuns, 0)
    assert.deepEqual(slot.children, [next])
    scene.finish()
  } finally {
    dom.restore()
  }
})

test("a copy that another script removes stays removed, and the original shows again", () => {
  const scene = hoverScene()
  const { dom, slot, icon, motion } = scene
  try {
    slot.querySelector("[data-fx-active]").remove()
    dom.settle()
    assert.equal(motion.getStats().activeRuns, 0)
    assert.deepEqual(shown(slot), [icon])
    scene.finish()
  } finally {
    dom.restore()
  }
})

test("the last story wins when two controllers play in one slot", () => {
  const scene = hoverScene()
  const { dom, slot, icon, host, motion } = scene
  const other = createMotionController({ stories: { s: story() } })
  try {
    other.bind(host, slot, "s")
    const run = other.play(slot)
    assert.equal(motion.getStats().activeRuns, 0)
    assert.equal(run.stageSvg.style.getPropertyValue("display"), "")
    assert.equal(shown(slot).length, 1)
    other.dispose()
    assert.deepEqual(shown(slot), [icon])
  } finally {
    motion.dispose()
    dom.restore()
  }
})

test("the picture at rest is byte-identical to the one before the story", () => {
  const styles = [undefined, "display:block", "display: block;", "color:red", "color: red; display: inline !important;", ""]
  for (const observers of [true, false]) {
    for (const style of styles) {
      const scene = hoverScene({ observers }, { attrs: style === undefined ? {} : { style } })
      const { dom, slot, icon, motion } = scene
      try {
        assert.equal(icon.style.getPropertyValue("display"), "none")
        motion.stop(slot)
        assert.equal(icon.getAttribute("style"), style ?? null)
        const before = slot.html
        motion.play(slot)
        dom.frame(0)
        dom.frame(500)
        assert.equal(motion.getStats().activeRuns, 0)
        assert.equal(slot.html, before)
        scene.finish()
      } finally {
        dom.restore()
      }
    }
  }
})

test("inline styles that the host writes during a story show at once and stay after it", () => {
  const scene = hoverScene({}, { attrs: { style: "color: red; margin: 1px;" } })
  const { dom, slot, icon, motion } = scene
  try {
    const [copy] = slot.querySelectorAll("[data-fx-active]")
    copy.style.setProperty("transform-origin", "50% 0") // written by the story
    icon.style.setProperty("color", "blue")
    icon.style.setProperty("margin", "")
    dom.settle()
    assert.equal(copy.getAttribute("style"), "color: blue; transform-origin: 50% 0;")
    assert.deepEqual(shown(slot), [copy])

    icon.setAttribute("style", "color: green") // drops our display value too
    dom.settle()
    assert.deepEqual(shown(slot), [copy])
    assert.equal(copy.style.getPropertyValue("color"), "green")

    icon.style.setProperty("display", "none") // the host hides its icon
    dom.settle()
    assert.deepEqual(shown(slot), [])
    icon.style.setProperty("display", "inline-block")
    dom.settle()
    assert.deepEqual(shown(slot), [copy])

    icon.style.setProperty("display", "block") // the story ends before the observer hears of it
    motion.stop(slot)
    assert.equal(icon.getAttribute("style"), "color: green; display: block;")
    scene.finish()
  } finally {
    dom.restore()
  }
})

test("a display that the host writes during a story is the one after it", () => {
  const styles = [null, "display: block;", "color: red; display: block;", "color: red;", ""]
  const writes = {
    "hides the icon": (at) => at.style.setProperty("display", "none"),
    "shows it another way": (at) => at.style.setProperty("display", "inline-block", "important"),
    "clears its display": (at) => at.style.setProperty("display", ""),
    "removes the attribute": (at) => at.removeAttribute("style"),
    "writes a new text": (at) => at.setAttribute("style", "display:none"),
    "writes two at once": (at) => (at.style.setProperty("display", "none"), at.style.setProperty("color", "blue")),
    "hides, then changes a colour": [(at) => at.style.setProperty("display", "none"), (at) => at.style.setProperty("color", "blue")],
    "changes a colour, then removes the attribute": [(at) => at.style.setProperty("color", "blue"), (at) => at.removeAttribute("style")],
    "hides it, then shows it again": [(at) => at.style.setProperty("display", "none"), (at) => at.style.setProperty("display", "")],
  }
  for (const observers of [true, false]) {
    for (const style of styles) {
      for (const [name, write] of Object.entries(writes)) {
        const scene = hoverScene({ observers }, { attrs: style === null ? {} : { style } })
        const { dom, slot, icon, motion } = scene
        const twin = dom.el("svg", style === null ? {} : { style })
        try {
          for (const step of [write].flat()) {
            step(icon)
            step(twin)
            dom.settle()
            const hidden = twin.style.getPropertyValue("display") === "none"
            if (observers) assert.equal(shown(slot).length, hidden ? 0 : 1, `${style}, ${name}: during the story`)
          }
          assert.equal(motion.getStats().activeRuns, 1)
          motion.stop(slot)
          // Without an observer nobody sees that a value came and went, and an empty attribute may be missing.
          const rest = (at) => (observers ? at.getAttribute("style") : at.getAttribute("style") || null)
          assert.equal(rest(icon), rest(twin), `${style}, ${name}: after it`)
          scene.finish()
        } finally {
          dom.restore()
        }
      }
    }
  }
})

test("a copy that cannot be placed leaves the page as it was", () => {
  const broken = new Error("broken")
  const faults = {
    "no style object methods": ({ icon }) => void (icon.style = {}),
    "the insert throws": ({ icon }) => void (icon.after = () => { throw broken }),
    "the first observe() throws": () => void (globalThis.MutationObserver.prototype.observe = () => { throw broken }),
    "the second observe() throws": () => {
      const { observe } = globalThis.MutationObserver.prototype
      let calls = 0
      globalThis.MutationObserver.prototype.observe = function (...args) {
        if (++calls === 2) throw broken
        observe.apply(this, args)
      }
    },
  }
  for (const [name, breakIt] of Object.entries(faults)) {
    const dom = createDom()
    try {
      const icon = dom.el("svg", { style: "display:block" })
      const slot = dom.el("span", {}, [icon])
      dom.body.insertBefore(slot, null)
      const before = slot.html
      const errors = []
      const motion = createMotionController({ stories: { s: story() }, onError: (error) => errors.push(error.code) })
      motion.bind(slot, slot, "s")
      breakIt({ icon })
      assert.equal(motion.play(slot), null, name)
      assert.deepEqual(errors, ["stage-failed"], name)
      assert.equal(slot.html, before, name)
      motion.dispose()
      assert.deepEqual(dom.leaks(), NO_LEAKS, name)
    } finally {
      dom.restore()
    }
  }
})

test("either after() or insertBefore() is enough to place the copy", () => {
  for (const missing of ["after", "insertBefore"]) {
    const dom = createDom()
    try {
      const icon = dom.el("svg")
      const slot = dom.el("span", {}, [icon])
      dom.body.insertBefore(slot, null)
      const insert = slot.insertBefore.bind(slot)
      if (missing === "after") icon.after = undefined
      else {
        slot.insertBefore = undefined
        icon.after = (node) => insert(node, icon.nextSibling)
      }
      const run = new MotionStoryRun(slot, icon, story())
      assert.deepEqual(slot.children, [icon, run.stageSvg], `without ${missing}()`)
      run.cancel()
      assert.deepEqual(slot.children, [icon])
    } finally {
      dom.restore()
    }
  }
})

test("ids that the drawing refers to are renamed in the copy, after the story has set up", () => {
  const dom = createDom()
  try {
    const icon = dom.el("svg", {}, [
      dom.el("clipPath", { id: "clip" }, [dom.el("path", { id: "part" })]),
      dom.el("path", { "clip-path": "url(#clip)", fill: "#clip", style: "mask: url('#clip');" }),
      dom.el("use", { "xlink:href": "#part" }),
      dom.el("use", { href: "sprite.svg#clip" }),
      dom.el("title", { id: "title" }),
    ])
    const slot = dom.el("span", {}, [icon])
    dom.body.insertBefore(slot, null)
    const before = icon.html
    let found = null
    const own = story({ animate: (svg) => void (found = svg.querySelector("#clip")) })
    const run = new MotionStoryRun(slot, icon, own)
    own.animate(run.stageSvg)
    run.seek(10)
    run.seek(20)
    const [clip, path, use, external, title] = run.stageSvg.children
    assert.equal(found, clip)
    assert.equal(clip.id, "clip-fx")
    assert.equal(path.getAttribute("clip-path"), "url(#clip-fx)")
    assert.equal(path.getAttribute("fill"), "#clip", "a colour is not a reference")
    assert.equal(path.getAttribute("style"), "mask: url('#clip-fx')" + ";")
    assert.equal(use.getAttribute("xlink:href"), "#part-fx")
    assert.equal(external.getAttribute("href"), "sprite.svg#clip", "a reference to another file stays")
    assert.equal(title.id, "title")
    run.cancel()
    assert.equal(icon.html, before)
  } finally {
    dom.restore()
  }
})

test("a new id in the copy is free in the whole page, and the host's later references get it too", () => {
  const dom = createDom()
  try {
    const make = () => dom.el("svg", { style: "filter: url(#f); color: red;" }, [
      dom.el("filter", { id: "f" }),
      dom.el("linearGradient", { id: "g", n: "first" }),
      dom.el("linearGradient", { id: "g", n: "second" }),
      dom.el("linearGradient", { id: "g-fx" }),
      dom.el("linearGradient", { id: "late" }),
      dom.el("path", { fill: "url(#g)", stroke: "URL(#g-fx)", style: "fill: url( #g );" }),
    ])
    const icons = [make(), make()]
    const slots = icons.map((icon) => dom.el("span", {}, [icon]))
    for (const slot of slots) dom.body.insertBefore(slot, null)
    const before = dom.body.html
    const motion = createMotionController({ stories: { s: story() } })
    const runs = slots.map((slot) => (motion.bind(slot, slot, "s"), motion.play(slot)))
    const target = (run, value) => {
      const [, id] = /url\(\s*#([^\s)]+)/i.exec(value)
      const found = dom.body.querySelectorAll(`#${id}`)
      assert.ok(found.length && found.every((node) => run.stageSvg.contains(node)), `${value} finds only parts of its own copy`)
      return found
    }
    const check = () => {
      for (const run of runs) {
        const path = run.stageSvg.children[5]
        const [filter, first, second, suffixed] = run.stageSvg.children
        // Of two equal ids one browser uses the first and another the last, so both get the new one.
        assert.deepEqual(target(run, path.getAttribute("fill")), [first, second])
        assert.deepEqual(target(run, path.getAttribute("stroke")), [suffixed])
        assert.deepEqual(target(run, path.getAttribute("style")), [first, second])
        assert.deepEqual(target(run, run.stageSvg.style.getPropertyValue("filter")), [filter])
      }
    }
    check()
    icons[0].style.setProperty("color", "blue")
    icons[1].setAttribute("mask", "url(#late)")
    icons[1].setAttribute("fill", "#late")
    dom.settle()
    check()
    assert.equal(runs[0].stageSvg.style.getPropertyValue("color"), "blue")
    assert.deepEqual(target(runs[1], runs[1].stageSvg.getAttribute("mask")), [runs[1].stageSvg.children[4]])
    assert.equal(runs[1].stageSvg.getAttribute("fill"), "#late")
    motion.stopAll()
    icons[0].style.setProperty("color", "red")
    icons[1].removeAttribute("mask")
    icons[1].removeAttribute("fill")
    assert.equal(dom.body.html, before)
    motion.dispose()
  } finally {
    dom.restore()
  }
})

test("an svg stand-in without querySelector() still plays", () => {
  const scene = hoverScene()
  const { slot, icon, motion, dom } = scene
  try {
    const cloneNode = icon.cloneNode.bind(icon)
    icon.cloneNode = () => Object.assign(cloneNode(), { querySelector: undefined })
    assert.equal(motion.play(slot).state, "running")
    scene.finish()
  } finally {
    dom.restore()
  }
})

test("a story that the caller asks for wins over the one that an onDone callback starts", async () => {
  const other = story({ duration: 200 })
  // The callback's own story is there already, or has to load first.
  for (const loaded of [true, false]) {
    const dom = createDom()
    try {
      const slot = dom.el("span", {}, [dom.el("svg")])
      dom.body.insertBefore(slot, null)
      const own = story()
      const motion = createMotionController(loaded ? { stories: { s: own } } : { loadStory: async () => own })
      motion.bind(slot, slot, "s")
      const inner = []
      const repeat = (run) => run.onDone(() => inner.push(motion.play(slot)))
      repeat(motion.play(slot, { story: story() }))
      const run = motion.play(slot, { story: other })
      assert.equal(run.story, other)
      assert.deepEqual(inner, [null])
      assert.equal(motion.getStats().pendingLoads, 0)
      await null
      assert.equal(run.state, "running")
      assert.equal(slot.children.length, 2)
      // Without a story of its own, the caller gets the one that the callback started, as before.
      if (loaded) {
        repeat(run)
        assert.equal(motion.play(slot), inner[1])
        assert.equal(inner[1].state, "running")
      }
      motion.dispose()
      assert.deepEqual(dom.leaks(), NO_LEAKS)
    } finally {
      dom.restore()
    }
  }
})

test("play() starts nothing when an onDone callback has removed the binding", () => {
  for (const end of ["unbind", "dispose"]) {
    const scene = hoverScene()
    const { dom, slot, icon, motion, unbind } = scene
    try {
      motion.play(slot).onDone(() => (end === "unbind" ? unbind() : motion.dispose()))
      assert.equal(motion.play(slot), null, end)
      assert.deepEqual(slot.children, [icon])
      scene.finish()
    } finally {
      dom.restore()
    }
  }
})

test("a held story ends when an element that holds the icon moves inside the slot and then leaves", () => {
  const scene = hoverScene({}, { wrap: true, holds: true })
  const { dom, slot, holder, icon, motion } = scene
  try {
    dom.frame(500)
    const other = dom.el("div")
    slot.insertBefore(other, null)
    other.insertBefore(holder, null)
    dom.settle()
    assert.equal(motion.getStats().activeRuns, 1, "a move inside the slot does not end the story")
    assert.equal(shown(slot).length, 1)
    other.removeChild(holder)
    dom.settle()
    assert.equal(motion.getStats().activeRuns, 0)
    assert.deepEqual(holder.children, [icon])
    assert.equal(icon.getAttribute("style"), null)
    scene.finish()
  } finally {
    dom.restore()
  }
})

test("a second controller never takes the copy of the first one for the host's icon", () => {
  for (const swapped of [true, false]) {
    const scene = hoverScene()
    const { dom, slot, icon, host, motion } = scene
    const other = createMotionController({ stories: { s: story() } })
    try {
      other.bind(host, slot, "s")
      const next = dom.el("svg")
      slot.removeChild(icon)
      if (swapped) slot.insertBefore(next, null)
      const run = other.play(slot) // before any mutation record arrives
      assert.equal(run?.originalSvg, swapped ? next : undefined)
      dom.settle()
      assert.equal(other.getStats().activeRuns, swapped ? 1 : 0)
      assert.equal(motion.getStats().activeRuns, 0)
      other.dispose()
      assert.deepEqual(slot.children, swapped ? [next] : [])
    } finally {
      motion.dispose()
      dom.restore()
    }
  }
})

/** One random session. `model` holds the host's nodes in order; the host never looks at the DOM. */
function playSequence(random, observers) {
  const dom = createDom({ observers })
  const pick = (list) => list[Math.floor(random() * list.length)]
  const steps = 5 + Math.floor(random() * 36)
  const log = []
  let made = 0
  const makeIcon = () =>
    dom.el("svg", pick([{}, { style: "display: block;" }, { style: "color: red;", width: "24" }]), [dom.el("path", { d: `M${++made} 0` })])
  const makeSibling = () => dom.el("i", { "data-n": ++made })

  const slot = dom.el("span")
  const host = dom.el("button", {}, [slot])
  dom.body.insertBefore(host, null)
  const model = []
  // Icons whose `display` the host wrote. Ours stands in the same place of the text, so the order can differ, and only that.
  const reordered = new Set()
  // Attributes are a set. Declarations have an order, which counts for every icon that is not in `reordered`.
  const inOrder = (node, html) => {
    const [, tag, rest] = /^<svg([^>]*)>(.*)$/.exec(html) ?? [html, "", html]
    const sorted = (text) => `style="${text.split(/;\s*/).sort().join("; ")}"`
    const attrs = (tag.match(/[\w-]+="[^"]*"/g) ?? []).sort().join(" ")
    return (reordered.has(node) ? attrs.replace(/style="([^"]*)"/, (_, text) => sorted(text)) : attrs) + rest
  }
  // The host's record of each node, written only by the host.
  const want = new Map()
  const place = (node, index) => {
    const old = model.indexOf(node)
    if (old !== -1) model.splice(old, 1)
    slot.insertBefore(node, model[index] ?? null)
    model.splice(index, 0, node)
    if (!want.has(node)) want.set(node, node.html)
  }
  const drop = (node) => {
    slot.removeChild(node)
    model.splice(model.indexOf(node), 1)
  }
  /** Apply one change to the node on screen and to a plain copy of what the host last rendered. */
  const change = (node, edit) => {
    const twin = records.get(node) ?? records.set(node, node.cloneNode()).get(node)
    edit(node)
    edit(twin)
    want.set(node, twin.html)
  }
  const records = new Map()
  const icons = () => model.filter((node) => node.tagName === "svg")
  const wantShown = () => icons().filter((node) => records.get(node).style.getPropertyValue("display") !== "none")
  place(makeIcon(), 0)
  records.set(model[0], model[0].cloneNode())

  const motion = createMotionController({
    stories: { one: story(), hold: story({ holds: true, duration: 120 }) },
    intentMs: 40,
    clickHoldMs: 80,
    hiddenPolicy: pick(["pause", "stop"]),
    offscreenPolicy: pick(["pause", "stop"]),
    onError: ({ cause }) => {
      throw cause
    },
  })
  let unbind = motion.bind(host, slot, pick(["one", "hold"]))
  const spot = () => Math.floor(random() * (model.length + 1))

  const hostOps = {
    swap() {
      const old = pick(icons())
      if (!old) return
      const next = makeIcon()
      records.set(next, next.cloneNode())
      place(next, model.indexOf(old))
      drop(old)
    },
    insert: () => place(makeSibling(), spot()),
    addIcon() {
      if (icons().length >= 2) return
      const next = makeIcon()
      records.set(next, next.cloneNode())
      place(next, spot())
    },
    reorder() {
      if (model.length > 1) place(pick(model), Math.floor(random() * model.length))
    },
    remove() {
      if (model.length) drop(pick(model))
    },
    empty() {
      for (const node of [...slot.children]) slot.removeChild(node)
      model.length = 0
    },
    unmount() {
      if (host.parentNode) dom.body.removeChild(host)
      else dom.body.insertBefore(host, null)
    },
    attribute() {
      const node = pick(icons())
      const [name, value] = pick([["width", "16"], ["width", "40"], ["class", "on"], ["aria-label", "Close"], ["class", null]])
      if (node) change(node, (at) => (value === null ? at.removeAttribute(name) : at.setAttribute(name, value)))
    },
    style() {
      const node = pick(icons())
      const value = pick(["red", "blue", ""])
      if (node) change(node, (at) => at.style.setProperty("color", value))
    },
    display() {
      const node = pick(icons())
      const value = pick(["none", "block", "inline-block", ""])
      reordered.add(node)
      if (node) change(node, (at) => at.style.setProperty("display", value))
    },
    styleText() {
      const node = pick(icons())
      const value = pick([null, "color: green;", "display: block; color: green;"])
      if (node) change(node, (at) => (value === null ? at.removeAttribute("style") : at.setAttribute("style", value)))
    },
    drawing() {
      const node = pick(icons())
      const d = `M${++made} 1`
      if (node) change(node, (at) => at.children[0].setAttribute("d", d))
    },
  }
  const motionOps = {
    enter: () => host.fire("pointerenter"),
    leave: () => host.fire("pointerleave"),
    click: () => motion.play(slot, { restart: random() < 0.5, releaseAfterHold: random() < 0.5 }),
    seek: () => motion.seek(slot, pick([0, 60, 130, "rest"])),
    stop: () => motion.stop(slot),
    frame: () => dom.frame(pick([0, 16, 16, 90, 300])),
    timer: () => dom.wait(pick([20, 40, 90])),
    hide: () => dom.setHidden(true),
    show: () => dom.setHidden(false),
    leaveScreen: () => dom.setOnScreen(slot, false),
    enterScreen: () => dom.setOnScreen(slot, true),
    pause: () => motion.pauseAll(),
    resume: () => motion.resumeAll(),
    reduce: () => dom.setReduced(true),
    unreduce: () => dom.setReduced(false),
    rebind() {
      unbind()
      unbind = motion.bind(host, slot, pick(["one", "hold"]))
    },
  }
  // Starts, and the ends of each pause, come more often: most host changes should meet a running story.
  const motionNames = [...Object.keys(motionOps), "enter", "enter", "click", "click", "timer", "show", "enterScreen", "resume",
    "unreduce", "unreduce"]
  try {
    let changesDuringStory = 0
    for (let step = 0; step < steps; step++) {
      const kind = random() < 0.45 ? hostOps : motionOps
      const name = pick(kind === hostOps ? Object.keys(kind) : motionNames)
      log.push(name)
      if (kind === hostOps && motion.getStats().activeRuns) changesDuringStory += 1
      kind[name]()
      dom.settle()
      // Order of the host's own nodes, at every step and in both modes.
      assert.deepEqual(slot.children.filter((node) => model.includes(node)), model, "order of the host's nodes")
      if (!observers) continue
      assert.equal(shown(slot).length, wantShown().length, "each icon that the host shows is there exactly once")
      for (const copy of slot.querySelectorAll("[data-fx-active]")) {
        const original = slot.children[slot.children.indexOf(copy) - 1]
        assert.equal(original?.style.getPropertyValue("display"), "none", "the copy follows its original")
        for (const attr of ["width", "class", "aria-label"]) {
          assert.equal(copy.getAttribute(attr), original.getAttribute(attr), `the copy has the host's ${attr}`)
        }
        assert.equal(copy.style.getPropertyValue("color"), original.style.getPropertyValue("color"))
      }
    }
    unbind()
    motion.dispose()
    dom.settle()
    assert.deepEqual(slot.children, model, "after dispose the slot holds the host's nodes")
    for (const node of model) assert.equal(inOrder(node, node.html), inOrder(node, want.get(node)), "attribute by attribute")
    for (const node of want.keys()) assert.notEqual(node.style.getPropertyPriority("display"), "important", "a removed node is not left hidden")
    assert.deepEqual(dom.leaks(), NO_LEAKS)
    return changesDuringStory
  } catch (error) {
    error.message = `${error.message}\nsteps: ${log.join(", ")}`
    throw error
  } finally {
    dom.restore()
  }
}

test("2,000 random sessions of host changes and stories leave the host's own tree", () => {
  let changesDuringStory = 0
  for (let index = 0; index < 2000; index++) {
    for (const observers of [true, false]) {
      try {
        changesDuringStory += playSequence(mulberry32(SEED + index), observers)
      } catch (error) {
        error.message = `seed ${SEED + index}, ${observers ? "with" : "without"} MutationObserver: ${error.message}`
        throw error
      }
    }
  }
  assert.ok(changesDuringStory > 4000, `only ${changesDuringStory} host changes met a running story`)
})

const boom = new Error("boom")
const fail = () => {
  throw boom
}
/** Every way a story can fail: `[code, cause, controller options, steps]`. */
const FAILURES = {
  "loadStory rejects": ["story-load-failed", boom, { loadStory: async () => fail() }],
  "loadStory throws": ["story-load-failed", boom, { loadStory: fail }],
  "loadStory gives a module": ["story-invalid", 42, { loadStory: async () => 42 }],
  "animate throws": ["story-threw", boom, { stories: { s: story({ animate: fail }) } }],
  "a morph throws in the first frame": [
    "story-threw", boom, { stories: { s: story({ animate: (_, ctx) => ctx.morph({ onUpdate: fail, duration: 400 }) }) } },
  ],
  "a morph throws in a later frame": [
    "story-threw", boom,
    { stories: { s: story({ animate: (_, ctx) => ctx.morph({ duration: 400, onUpdate: (u) => u > 0.2 && fail() }) }) } },
    ({ dom }) => dom.frame(200),
  ],
  "onTime throws in a frame": ["story-threw", boom, {}, ({ dom, run }) => (run.onTime(fail), dom.frame(50))],
  "onTime throws when the page is hidden": ["story-threw", boom, {}, ({ dom, run }) => (run.onTime(fail), dom.setHidden(true))],
  "onTime throws in a seek": ["story-threw", boom, {}, ({ motion, slot, run }) => (run.onTime(fail), assert.equal(motion.seek(slot, 9), null))],
  "onHeld throws": [
    "story-threw", boom, { stories: { s: story({ holds: true }) } },
    ({ dom, run }) => (run.onHeld(fail), dom.frame(500)),
  ],
  "onDone throws": ["story-threw", boom, {}, ({ dom, run }) => (run.onDone(fail), dom.frame(500))],
  "a clean-up throws": ["story-threw", boom, {}, ({ dom, run }) => (run.cleanups.push(fail), dom.frame(500))],
  "the svg has no parent": [
    "stage-failed", null, {}, null,
    ({ slot, icon }) => {
      slot.removeChild(icon)
      slot.querySelector = () => icon
    },
  ],
}

async function runFailure(name, controllerOptions) {
  const [, , options, steps, prepare] = FAILURES[name]
  const dom = createDom()
  const warnings = []
  const reported = []
  const { warn } = console
  const { reportError } = globalThis
  console.warn = (...args) => warnings.push(args)
  globalThis.reportError = (error) => reported.push(error)
  try {
    const icon = dom.el("svg")
    const slot = dom.el("span", {}, [icon])
    const host = dom.el("button", {}, [slot])
    dom.body.insertBefore(host, null)
    prepare?.({ slot, icon })
    const motion = createMotionController({ stories: { s: story() }, ...(options.loadStory && { stories: {} }), ...options, ...controllerOptions })
    motion.bind(host, slot, "s")
    const results = []
    for (let round = 0; round < 3; round++) {
      const run = await motion.play(slot)
      results.push(run)
      if (run && steps) {
        dom.frame(0)
        steps({ dom, motion, slot, run })
      }
      dom.settle()
      dom.setHidden(false)
      assert.equal(motion.getStats().activeRuns, 0, `${name}: the run ended`)
      assert.equal(motion.getStats().pendingLoads, 0)
      if (!prepare) assert.equal(slot.html, "<span><svg></svg></span>", `${name}: the icon is at rest`)
    }
    motion.dispose()
    assert.deepEqual(dom.leaks(), NO_LEAKS)
    return { slot, warnings, reported, results, played: !steps }
  } finally {
    console.warn = warn
    if (reportError) globalThis.reportError = reportError
    else delete globalThis.reportError
    dom.restore()
  }
}

test("every story failure reaches onError, and play() gives null when the story cannot start", async () => {
  for (const [name, [code, cause]] of Object.entries(FAILURES)) {
    const errors = []
    const { slot, warnings, results, played } = await runFailure(name, { onError: (error) => errors.push(error) })
    if (played) assert.deepEqual(results, [null, null, null], name)
    assert.equal(errors.length, 3, `${name}: one report for each attempt`)
    for (const error of errors) {
      assert.deepEqual(Object.keys(error).sort(), ["cause", "code", "slot", "story"])
      assert.equal(error.code, code, name)
      assert.equal(error.story, "s")
      assert.equal(error.slot, slot)
      if (cause !== null) assert.equal(error.cause, cause, name)
    }
    assert.equal(warnings.length, 0, `${name}: onError replaces the warning`)
  }
})

test("without onError each failure warns once, not once for each hover", async () => {
  for (const [name, [code]] of Object.entries(FAILURES)) {
    const { warnings } = await runFailure(name)
    assert.equal(warnings.length, 1, name)
    assert.match(warnings[0][0], new RegExp(`^${code}: story "s" .*Check `), name)
    assert.notEqual(warnings[0][1], undefined, `${name}: the cause is in the warning`)
  }
})

test("an onError that throws goes to reportError and stops nothing", async () => {
  for (const name of Object.keys(FAILURES)) {
    const handlerError = new Error("handler")
    const { reported, warnings } = await runFailure(name, {
      onError() {
        throw handlerError
      },
    })
    assert.deepEqual(reported, [handlerError, handlerError, handlerError], name)
    assert.equal(warnings.length, 0)
  }
})

test("warnings are bounded, name inline stories, and preload() reports without a slot", async () => {
  const dom = createDom()
  const warnings = []
  const { warn } = console
  console.warn = (...args) => warnings.push(args[0])
  try {
    const slot = dom.el("span", {}, [dom.el("svg")])
    dom.body.insertBefore(slot, null)
    const motion = createMotionController({ loadStory: fail })
    for (let i = 0; i < 3; i++) {
      motion.bind(slot, slot, story({ animate: fail }))
      assert.equal(motion.play(slot), null)
    }
    assert.equal(warnings.length, 1)
    assert.match(warnings[0], /^story-threw: an inline story /)
    for (let i = 0; i < 200; i++) assert.equal(await motion.preload(`name-${i}`), null)
    assert.equal(warnings.length, 50)
    motion.dispose()

    const errors = []
    const loud = createMotionController({ loadStory: fail, onError: (error) => errors.push(error) })
    await loud.preload("x")
    assert.deepEqual(errors, [{ code: "story-load-failed", story: "x", slot: null, cause: boom }])
    loud.dispose()
  } finally {
    console.warn = warn
    dom.restore()
  }
})

test("an abort, a dispose, a pause, reduced motion or an empty answer is not an error", async () => {
  const ends = {
    leave: ({ host }) => host.fire("pointerleave"),
    stop: ({ motion, slot }) => motion.stop(slot),
    dispose: ({ motion }) => motion.dispose(),
    unbind: ({ unbind }) => unbind(),
    pause: ({ motion }) => motion.pauseAll(),
    hide: ({ dom }) => dom.setHidden(true),
    offscreen: ({ dom, slot }) => dom.setOnScreen(slot, false),
    reduce: ({ dom }) => dom.setReduced(true),
  }
  for (const [name, end] of Object.entries(ends)) {
    const dom = createDom()
    const errors = []
    try {
      const slot = dom.el("span", {}, [dom.el("svg")])
      const host = dom.el("button", {}, [slot])
      dom.body.insertBefore(host, null)
      const motion = createMotionController({
        onError: (error) => errors.push(error),
        loadStory: (_, signal) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason))),
      })
      const unbind = motion.bind(host, slot, "s")
      const played = motion.play(slot)
      end({ dom, motion, slot, host, unbind })
      assert.equal(await played, null, name)
      motion.dispose()
      assert.deepEqual(errors, [], name)
    } finally {
      dom.restore()
    }
  }
  {
    // The load fails, and the controller goes away before `preload()` hears of it.
    const errors = []
    const motion = createMotionController({ onError: (error) => errors.push(error), loadStory: async () => fail() })
    const loaded = motion.preload("s")
    await Promise.resolve().then(() => motion.dispose())
    assert.equal(await loaded, null)
    assert.deepEqual(errors, [])
  }
  for (const empty of [null, undefined]) {
    const errors = []
    const motion = createMotionController({ onError: (error) => errors.push(error), loadStory: async () => empty })
    assert.equal(await motion.preload("unknown"), null)
    assert.deepEqual(errors, [])
  }
})

test("a loadStory() that calls the controller finds its own load, and nothing stays behind", async () => {
  const calls = {
    stop: ({ motion, slot }) => motion.stop(slot),
    stopAll: ({ motion }) => motion.stopAll(),
    dispose: ({ motion }) => motion.dispose(),
    unbind: ({ unbind }) => unbind(),
    "seek to rest": ({ motion, slot }) => motion.seek(slot, "rest"),
    leave: ({ host }) => host.fire("pointerleave"),
    pause: ({ motion }) => motion.pauseAll(),
    hide: ({ dom }) => dom.setHidden(true),
  }
  for (const [name, call] of Object.entries(calls)) {
    const dom = createDom()
    try {
      const slot = dom.el("span", {}, [dom.el("svg")])
      const host = dom.el("button", {}, [slot])
      dom.body.insertBefore(host, null)
      const signals = []
      const errors = []
      let answer
      const scene = { dom, slot, host }
      scene.motion = createMotionController({
        onError: (error) => errors.push(error),
        loadStory(_, signal) {
          signals.push(signal)
          call(scene)
          return new Promise((resolve) => (answer = resolve))
        },
      })
      scene.unbind = scene.motion.bind(host, slot, "s")
      const played = scene.motion.play(slot)
      assert.deepEqual(signals.map((signal) => signal.aborted), [true], `${name}: the signal is aborted`)
      assert.equal(scene.motion.getStats().pendingLoads, 0, `${name}: no load is left`)
      answer(story())
      assert.equal(await played, null, name)
      assert.equal(scene.motion.getStats().activeRuns, 0, name)
      scene.motion.dispose()
      assert.deepEqual(errors, [], name)
      assert.deepEqual(dom.leaks(), NO_LEAKS, name)
    } finally {
      dom.restore()
    }
  }
})

test("a loadStory() that asks for the same story again shares the one load", async () => {
  for (const again of ["play", "preload"]) {
    const dom = createDom()
    try {
      const slot = dom.el("span", {}, [dom.el("svg")])
      dom.body.insertBefore(slot, null)
      const errors = []
      let loads = 0
      let inner
      const motion = createMotionController({
        onError: (error) => errors.push(error),
        async loadStory(name) {
          loads += 1
          inner = again === "play" ? motion.play(slot) : motion.preload(name)
          return story()
        },
      })
      motion.bind(slot, slot, "s")
      const outer = await motion.play(slot)
      const nested = await inner
      assert.deepEqual(errors, [], again)
      assert.equal(loads, 1, again)
      assert.equal(motion.getStats().pendingLoads, 0, again)
      assert.equal(motion.getStats().activeRuns, 1, again)
      // The later play() wins, as it does outside of loadStory().
      if (again === "play") assert.equal(outer, null)
      assert.equal((again === "play" ? nested : outer).state, "running")
      motion.dispose()
      assert.deepEqual(dom.leaks(), NO_LEAKS)
    } finally {
      dom.restore()
    }
  }
})

test("a stand-in that lacks one DOM method fails in play() or works to the end, and stop() never throws", () => {
  const methods = ["getAttribute", "setAttribute", "removeAttribute", "contains", "cloneNode", "after", "insertBefore", "remove", "removeChild"]
  const styleMethods = ["getPropertyValue", "getPropertyPriority", "setProperty"]
  const failed = []
  for (const observers of [true, false]) {
    for (const attrs of [{}, { style: "display:block" }]) {
      for (const missing of [...methods.map((name) => [name]), ...styleMethods.map((name) => [name]), ["remove", "removeChild"], ["setAttribute", "removeAttribute"]]) {
        const dom = createDom({ observers })
        const label = `without ${missing.join("() and ")}(), ${observers ? "" : "no "}observer, ${JSON.stringify(attrs)}`
        try {
          const icon = dom.el("svg", attrs)
          const slot = dom.el("span", {}, [icon])
          dom.body.insertBefore(slot, null)
          const before = slot.html
          // The stand-in itself still needs these methods, so only the runtime loses them.
          const insert = slot.insertBefore.bind(slot)
          const drop = slot.removeChild.bind(slot)
          const hide = (node) => {
            for (const name of missing) {
              if (styleMethods.includes(name)) node.style[name] = undefined
              else node[name] = undefined
            }
            return node
          }
          const cloneNode = icon.cloneNode.bind(icon)
          icon.cloneNode = () => {
            const copy = hide(cloneNode())
            if (copy.remove) copy.remove = () => void (copy.parentNode && drop(copy))
            return copy
          }
          icon.after = (node) => insert(node, icon.nextSibling)
          hide(icon)
          hide(slot)
          const errors = []
          const motion = createMotionController({ stories: { s: story() }, onError: ({ code }) => errors.push(code) })
          motion.bind(slot, slot, "s")
          const run = motion.play(slot)
          assert.deepEqual(errors, run ? [] : ["stage-failed"], label)
          if (run) {
            dom.settle()
            dom.frame(0)
            dom.frame(16)
            assert.equal(motion.play(slot)?.state, "running", label)
            motion.stop(slot)
          } else failed.push(missing.join("+"))
          motion.dispose()
          for (const name of missing) for (const node of [icon, slot, icon.style, slot.style]) delete node[name]
          assert.equal(shown(slot).length, 1, `${label}: the icon shows`)
          assert.deepEqual(slot.children, [icon], `${label}: no copy is left`)
          if (!missing.some((name) => /Attribute/.test(name))) assert.equal(slot.html, before, label)
          assert.deepEqual(dom.leaks(), NO_LEAKS, label)
        } finally {
          dom.restore()
        }
      }
    }
  }
  assert.deepEqual([...new Set(failed)].sort(), ["cloneNode", "contains", "getAttribute", "getPropertyPriority", "getPropertyValue", "remove+removeChild", "setProperty"])
})

test("an id on the host's own svg stays on the copy, so that a #id rule still styles it, and the host's comes first", () => {
  const dom = createDom()
  try {
    const icon = dom.el("svg", { id: "logo" }, [dom.el("path", { d: "M1 1h9" })])
    const slot = dom.el("span", {}, [icon])
    dom.body.insertBefore(slot, null)
    const before = slot.html
    const motion = createMotionController({ stories: { s: story() } })
    motion.bind(slot, slot, "s")
    const run = motion.play(slot)
    assert.equal(run.stageSvg.id, "logo")
    assert.equal(globalThis.document.getElementById("logo"), icon)
    motion.dispose()
    assert.equal(slot.html, before)
  } finally {
    dom.restore()
  }
})
