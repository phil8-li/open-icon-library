import contract from "./fixtures/contract-0.1.0.json" with { type: "json" }
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"
import { Children } from "react"
import icons from "@phil8-li/open-icon-library/icons.json" with { type: "json" }
import * as react from "@phil8-li/open-icon-library/react"
import { isPositive, resolveIconStroke } from "@phil8-li/open-icon-library/stroke"
import { createMotionController } from "@phil8-li/open-icon-library/motion"
import { parseXml } from "../scripts/audit-icons.mjs"
import * as catalogMeta from "../site/catalog-meta.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const render = (Icon, props = {}) => Icon.render(props, null).props

test("README.md motion example runs cleanly against motion.mjs without calling binding.dispose()", () => {
  const readme = readFileSync(join(ROOT, "README.md"), "utf8")
  const match = readme.match(/### Optional on-demand motion[\s\S]*?```js\n([\s\S]*?)```/)
  assert.ok(match, "README.md must contain a fenced js example under Optional on-demand motion")
  const snippet = match[1]
  assert.doesNotMatch(snippet, /binding\.dispose\s*\(/, "README.md must not call binding.dispose() on a disposer function")

  // Execute the body of the README snippet against real createMotionController.
  const body = snippet.replace(/^\s*import\s+[^\n]+\n/m, "")
  const buttonEl = { addEventListener() {}, removeEventListener() {} }
  const slotEl = { isConnected: true, querySelector() { return null } }
  const runSnippet = new Function("createMotionController", "buttonEl", "slotEl", body)
  runSnippet(createMotionController, buttonEl, slotEl)
})

test("create-icon.mjs respects consumer viewBox override for RTL mirroring and absoluteStrokeWidth", () => {
  // createIcon (directional RTL + non-24 viewBox override)
  const arrow = render(react.ArrowRight, {
    viewBox: "10 0 40 40",
    rtl: true,
    size: 20,
    strokeWidth: 2,
    absoluteStrokeWidth: true,
  })
  assert.equal(arrow.viewBox, "10 0 40 40")
  assert.equal(arrow.strokeWidth, 4) // 2 * 40 / 20
  assert.equal(arrow["data-rtl"], "mirrored")
  assert.equal(arrow.children.props.transform, "translate(60 0) scale(-1 1)") // 2*10 + 40

  // createSimpleIcon (non-directional + viewBox override across all valid SVG separators)
  for (const vb of ["0 0 48 48", "0,0,48,48", "0, 0, 48, 48", "0\t0\t48\t48", "0   0   48   48"]) {
    const search = render(react.Search, {
      viewBox: vb,
      size: 24,
      strokeWidth: 2,
      absoluteStrokeWidth: true,
    })
    assert.equal(search.viewBox, vb)
    assert.equal(search.strokeWidth, 4, `Search absolute stroke for viewBox=${JSON.stringify(vb)}`)

    const arrowVb = render(react.ArrowRight, {
      viewBox: vb,
      rtl: true,
      size: 24,
      strokeWidth: 2,
      absoluteStrokeWidth: true,
    })
    assert.equal(arrowVb.strokeWidth, 4, `ArrowRight absolute stroke for viewBox=${JSON.stringify(vb)}`)
    assert.equal(arrowVb.children.props.transform, "translate(48 0) scale(-1 1)")
  }
  const search16 = render(react.Search, {
    viewBox: "0 0 16 16",
    size: 16,
    strokeWidth: 2,
    absoluteStrokeWidth: true,
  })
  assert.equal(search16.viewBox, "0 0 16 16")
  assert.equal(search16.strokeWidth, 2) // 2 * 16 / 16

  // Malformed viewBox override falls back safely to master viewBox without NaN
  const malformed = render(react.ArrowRight, {
    viewBox: "invalid",
    rtl: true,
    size: 16,
    strokeWidth: 2,
    absoluteStrokeWidth: true,
  })
  assert.equal(malformed.strokeWidth, 3) // 2 * 24 / 16
  assert.equal(malformed.children.props.transform, "translate(24 0) scale(-1 1)")

  // Explicit viewBox: undefined preserves master viewBox
  const undefVb = render(react.TaskInlineCheckIcon, { viewBox: undefined })
  assert.equal(undefVb.viewBox, "0 0 12 12")
})

test("create-icon.mjs normalizes null, empty, and whitespace sizes to 24 and handles invalid/CSS sizes safely", () => {
  for (const Icon of [react.Search, react.ArrowRight, react.ThumbsUp, react.TaskInlineCheckIcon]) {
    for (const empty of [null, undefined, "", "   ", "\t\n"]) {
      const props = render(Icon, { size: empty })
      assert.equal(props.width, 24, `${Icon.displayName} width for ${JSON.stringify(empty)}`)
      assert.equal(props.height, 24, `${Icon.displayName} height for ${JSON.stringify(empty)}`)
    }
    for (const invalid of [0, -1, "0", "-1", NaN, Infinity, -Infinity, true, false, "0x10"]) {
      const props = render(Icon, { size: invalid, strokeWidth: 2, absoluteStrokeWidth: true })
      assert.equal(props.strokeWidth, 2, `${Icon.displayName} unscaled stroke for ${String(invalid)}`)
    }
    for (const validCss of ["1em", "16px", "1.5rem", "var(--icon-size)"]) {
      const props = render(Icon, { size: validCss, strokeWidth: 2, absoluteStrokeWidth: true })
      assert.equal(props.width, validCss)
      assert.equal(props.height, validCss)
      assert.equal(props.strokeWidth, 2)
    }
  }
  // Trimmed numeric string size still activates compact master; invalid sizes never do
  const trimmedCompact = render(react.ThumbsUp, { size: " 16 " })
  assert.equal(trimmedCompact.width, "16")
  assert.equal(Children.count(trimmedCompact.children.props.children), 1)
  for (const bad of [null, "", "   ", 0, -1, "0x10", NaN, Infinity]) {
    assert.equal(Children.count(render(react.ThumbsUp, { size: bad }).children.props.children), 2)
  }
})

test("create-icon.mjs treats whitespace-only accessibility props as empty and preserves boolean focusable", () => {
  for (const Icon of [react.Search, react.ArrowRight]) {
    for (const ws of [" ", "   ", "\t\n"]) {
      const props = render(Icon, { "aria-label": ws, "aria-labelledby": ws, title: ws, role: ws })
      assert.equal(props["aria-hidden"], true)
      assert.equal(props.focusable, "false")
      assert.equal(props.role, undefined)
      assert.equal(props["aria-label"], undefined)
      assert.equal(props["aria-labelledby"], undefined)
      assert.equal(props.title, undefined)
    }
    assert.equal(render(Icon, { focusable: undefined }).focusable, "false")
    assert.equal(render(Icon, { focusable: true }).focusable, true)
    assert.equal(render(Icon, { focusable: false }).focusable, false)
    assert.equal(render(Icon, { focusable: "true" }).focusable, "true")
    assert.equal(render(Icon, { focusable: "false" }).focusable, "false")
  }
})

test("stroke.mjs rejects non-decimal numeric literals such as 0x10, 0b10, 0o10", () => {
  for (const bad of ["0x10", "0X10", "0b10", "0B10", "0o10", "0O10"]) {
    assert.equal(isPositive(bad), false, `isPositive(${bad}) must be false`)
    assert.equal(resolveIconStroke(bad, 2, true), 2)
    assert.equal(resolveIconStroke(16, 2, true, bad), 2)
    assert.equal(resolveIconStroke(16, bad, true), bad)
  }
})

test("full icon matrix: sizes 15/16/17/24, strings, absoluteStrokeWidth, compact, RTL, and a11y", () => {
  assert.deepEqual(icons.map(i => i.name).filter(id => contract.ids.includes(id)), contract.ids)
  const sizes = [15, 16, 17, 24, "15", "16", "17", "24", "1em", "16px"]
  let rtlCount = 0
  let nonRtlCount = 0
  // Every element of a master, with its attributes, read from the SVG text and from the React tree. The stroke width is
  // left out, because the renderer scales it and the check above covers it.
  const plain = (tag, { children, strokeWidth, ...attrs }) => [tag, attrs]
  const camel = (attrs) => Object.fromEntries(Object.entries(attrs).map(([key, value]) => [key.startsWith("data-") ? key : key.replace(/-([a-z])/g, (_, c) => c.toUpperCase()), value]))
  const drawn = (node) => node.children.flatMap((child) => [plain(child.tag, camel(child.attrs)), ...drawn(child)])
  const rendered = (children) => Children.toArray(children).flatMap((child) => [plain(child.type, child.props), ...rendered(child.props.children)])

  for (const icon of icons) {
    const Icon = react[icon.aliases[0]]
    const vbMatch = icon.svg.match(/viewBox="([^"]+)"/)
    assert.ok(vbMatch, `${icon.name}: missing viewBox`)
    const [minX, , vbWidth] = vbMatch[1].trim().split(/[\s,]+/).map(Number)
    const nativeStrokeMatch = icon.svg.split(">")[0].match(/ stroke-width="([^"]+)"/)
    const nativeStroke = nativeStrokeMatch ? Number(nativeStrokeMatch[1]) : null

    for (const size of sizes) {
      const props = render(Icon, { size, absoluteStrokeWidth: true })
      assert.equal(props.width, size, `${icon.name} width at ${size}`)
      assert.equal(props.height, size, `${icon.name} height at ${size}`)
      assert.equal(props["aria-hidden"], true, `${icon.name} decorative aria-hidden at ${size}`)
      assert.equal(props.focusable, "false", `${icon.name} focusable at ${size}`)

      if (nativeStroke !== null) {
        const expectedStroke = resolveIconStroke(size, nativeStroke, true, vbWidth)
        assert.equal(props.strokeWidth, expectedStroke, `${icon.name} strokeWidth at ${size}`)
      } else {
        assert.equal(props.strokeWidth, undefined, `${icon.name} fill-only must keep strokeWidth undefined`)
      }

      const compact = icon.compactSvg && isPositive(size) && Number(size) <= 16
      const master = compact ? icon.compactSvg : icon.svg
      const expected = drawn(parseXml(master))
      const actual = rendered(props.children)
      assert.equal(actual.length, expected.length, `${icon.name} element count at ${size}`)
      assert.deepEqual(actual, expected, `${icon.name} drawing at ${size}`)
    }

    // Labeled accessibility check
    const labeled = render(Icon, { "aria-label": icon.name })
    assert.equal(labeled.role, "img", `${icon.name} labeled role`)
    assert.equal(labeled["aria-hidden"], undefined, `${icon.name} labeled aria-hidden`)

    // RTL check
    const rtlProps = render(Icon, { rtl: true })
    if (icon.rtl) {
      rtlCount += 1
      assert.equal(rtlProps["data-rtl"], "mirrored", `${icon.name} rtl marker`)
      assert.equal(rtlProps.children.type, "g")
      assert.equal(rtlProps.children.props.transform, `translate(${2 * minX + vbWidth} 0) scale(-1 1)`)
    } else {
      nonRtlCount += 1
      assert.equal(rtlProps["data-rtl"], undefined, `${icon.name} non-directional must not mirror`)
    }
  }

  const added = icons.filter(i => !contract.ids.includes(i.name))
  assert.equal(rtlCount, 27 + added.filter(i => i.rtl).length)
  assert.equal(nonRtlCount, 148 + added.filter(i => !i.rtl).length)
})

test("site/catalog-meta.mjs scales stroke widths proportionally for non-24 viewBox icons", () => {
  assert.equal(typeof catalogMeta.resolvePreviewStroke, "function", "catalog-meta.mjs must export resolvePreviewStroke")

  // Nominal 24-unit stroke control matches React absoluteStrokeWidth at 24px
  assert.equal(catalogMeta.resolvePreviewStroke(24, 2, 24, false), 2)
  assert.equal(catalogMeta.resolvePreviewStroke(24, 2, 12, false), 1)
  assert.equal(catalogMeta.resolvePreviewStroke(24, 2, 16, false), 2 * 16 / 24)
  assert.equal(catalogMeta.resolvePreviewStroke(24, 2, 20, false), 2 * 20 / 24)

  // Absolute mode matches React resolveIconStroke across all grids & sizes
  for (const grid of [12, 16, 20, 24]) {
    for (const size of [15, 16, 17, 24, 32]) {
      assert.equal(
        catalogMeta.resolvePreviewStroke(size, 2, grid, true),
        resolveIconStroke(size, 2, true, grid)
      )
    }
  }
})

test("site/landing/app.js clears cached enginePromise on rejection so retries recover", () => {
  const appJs = readFileSync(join(ROOT, "site/landing/app.js"), "utf8")
  const fnStart = appJs.indexOf("function loadEngine()")
  const fnEnd = appJs.indexOf("function svgMarkupFor")
  assert.ok(fnStart >= 0 && fnEnd > fnStart)
  const block = appJs.slice(fnStart, fnEnd)
  assert.match(block, /\.catch\([\s\S]*?enginePromise\s*=\s*null/, "loadEngine must clear enginePromise on rejection")
})

test("tools/entity.json script count and head metadata stay in sync with repo", () => {
  const entity = JSON.parse(readFileSync(join(ROOT, "tools/entity.json"), "utf8"))
  const scripts = readdirSync(join(ROOT, "scripts")).filter((f) => f.endsWith(".mjs"))
  assert.equal(entity.counts.scripts, scripts.length, `expected ${scripts.length} scripts in tools/entity.json`)
  assert.notEqual(entity.headShortSha, "ad1b405", "tools/entity.json headShortSha must not be stale ad1b405")
})

test("motion.mjs handles 1,000 simultaneous mounts with O(active) global control ops and zero leaks", () => {
  const prevWin = globalThis.window
  const prevDoc = globalThis.document
  const prevIO = globalThis.IntersectionObserver
  const prevRaf = globalThis.requestAnimationFrame
  const prevCaf = globalThis.cancelAnimationFrame

  let hostListeners = 0
  let docListeners = 0
  let observed = 0
  let ioActive = 0
  const docHandlers = new Map()
  let docHidden = false
  const rafs = new Map()
  let nextRaf = 1

  class MiniEl {
    constructor(tag) {
      this.tagName = tag
      this.isConnected = true
      this.children = []
      this.parentNode = null
      this.dataset = {}
      const display = ["", ""]
      this.style = {
        getPropertyValue: () => display[0],
        getPropertyPriority: () => display[1],
        setProperty(_, value, priority = "") { display.splice(0, 2, value, priority) },
        * [Symbol.iterator]() {},
      }
      this._l = new Map()
    }
    append(c) { this.children.push(c); c.parentNode = this }
    get nextSibling() { return this.parentNode?.children[this.parentNode.children.indexOf(this) + 1] ?? null }
    insertBefore(n, ref) { this.children.splice(ref ? this.children.indexOf(ref) : this.children.length, 0, n); n.parentNode = this }
    remove() { this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1); this.parentNode = null }
    getAttribute() { return null }
    removeAttribute() {}
    addEventListener(t, fn) {
      let s = this._l.get(t)
      if (!s) { s = new Set(); this._l.set(t, s) }
      if (!s.has(fn)) { s.add(fn); hostListeners += 1 }
    }
    removeEventListener(t, fn) {
      const s = this._l.get(t)
      if (s && s.delete(fn)) hostListeners -= 1
    }
    querySelector(sel) { return sel === "svg" ? this.children[0] || null : null }
    contains(n) { return this.children.includes(n) }
    cloneNode() { return new MiniEl(this.tagName) }
    animate() { return { currentTime: 0, pause() {}, cancel() {} } }
  }

  globalThis.window = {
    matchMedia() { return { matches: false, addEventListener() {}, removeEventListener() {} } },
  }
  globalThis.document = {
    get hidden() { return docHidden },
    addEventListener(t, fn) { docHandlers.set(t, fn); docListeners += 1 },
    removeEventListener(t) { if (docHandlers.delete(t)) docListeners -= 1 },
  }
  globalThis.IntersectionObserver = class {
    constructor() { this.t = new Set(); ioActive += 1 }
    observe(el) { if (!this.t.has(el)) { this.t.add(el); observed += 1 } }
    unobserve(el) { if (this.t.delete(el)) observed -= 1 }
    disconnect() { observed -= this.t.size; this.t.clear(); ioActive -= 1 }
  }
  globalThis.requestAnimationFrame = (fn) => { const id = nextRaf++; rafs.set(id, fn); return id }
  globalThis.cancelAnimationFrame = (id) => { rafs.delete(id) }

  try {
    const story = { duration: 200, holds: false, animate(svg, ctx) { ctx.waapi(svg, [{ opacity: 1 }, { opacity: 0.5 }], { duration: 200 }) } }
    const ctrl = createMotionController({ stories: { ping: story } })
    const disposers = []
    let activeSlot = null

    for (let i = 0; i < 1000; i++) {
      const host = new MiniEl("button")
      const slot = new MiniEl("span")
      slot.append(new MiniEl("svg"))
      if (i === 500) activeSlot = slot
      disposers.push(ctrl.bind(host, slot, "ping"))
    }
    assert.equal(ctrl.getStats().bindings, 1000)
    assert.equal(observed, 1000)

    // Start 1 active run among 999 idle bindings; test pauseAll/resumeAll/visibilitychange/stopAll
    const run = ctrl.play(activeSlot)
    assert.ok(run)
    assert.equal(run.state, "running")
    assert.equal(ctrl.getStats().activeRuns, 1)

    ctrl.pauseAll()
    assert.equal(run.state, "paused")
    ctrl.resumeAll()
    assert.equal(run.state, "running")

    docHidden = true
    docHandlers.get("visibilitychange")?.()
    assert.equal(run.state, "paused")
    docHidden = false
    docHandlers.get("visibilitychange")?.()
    assert.equal(run.state, "running")

    ctrl.stopAll()
    assert.equal(run.state, "cancelled")
    assert.equal(ctrl.getStats().activeRuns, 0)

    for (const d of disposers) d()
    assert.deepEqual(ctrl.getStats(), { bindings: 0, activeRuns: 0, pendingLoads: 0, observing: false })
    assert.equal(hostListeners, 0)
    assert.equal(docListeners, 0)
    assert.equal(observed, 0)
    assert.equal(ioActive, 0)
    assert.equal(rafs.size, 0)
    ctrl.dispose()
  } finally {
    globalThis.window = prevWin
    globalThis.document = prevDoc
    globalThis.IntersectionObserver = prevIO
    globalThis.requestAnimationFrame = prevRaf
    globalThis.cancelAnimationFrame = prevCaf
  }
})
