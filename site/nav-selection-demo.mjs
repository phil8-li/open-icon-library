/**
 * Isolated navigation-selection host & demo bootstrap for Open Icon Library.
 *
 * Uses ONLY the public `@phil8-li/open-icon-library/motion` API:
 *   - `createMotionController`
 *   - `bind(button, slot, storyName, { hover: false })`
 *   - `stop(slot)` / `play(slot)` / `seek(slot, ms)` / `setPlaybackRate(rate)` / `dispose()`
 *
 * Imports nothing from `site/engine/` and never calls `playSlot`.
 */

import { createMotionController, prefersReducedMotion } from "../motion.mjs"
import { NAV_DURATION, NAV_STORIES, selectedMarkup } from "./nav-selection-stories.mjs"

export const NAV_ITEMS = Object.freeze([
  Object.freeze({
    id: "home",
    label: "Home",
    outline: "home",
    selected: "home",
    story: "home",
    hasBadge: false,
  }),
  Object.freeze({
    id: "chats",
    label: "Chats",
    outline: "paper-plane",
    selected: "paper-plane-filled",
    story: "paper-plane-filled",
    hasBadge: false,
  }),
  Object.freeze({
    id: "notifications",
    label: "Notifications",
    outline: "bell",
    selected: "bell",
    story: "bell",
    hasBadge: true,
  }),
  Object.freeze({
    id: "search",
    label: "Search",
    outline: "search",
    selected: "search",
    story: "search",
    hasBadge: false,
  }),
])

const ITEM_BY_ID = new Map(NAV_ITEMS.map((item) => [item.id, item]))
const ITEM_BY_KEY = new Map([
  ...NAV_ITEMS.map((item) => [item.id, item]),
  ...NAV_ITEMS.map((item) => [item.story, item]),
  ...NAV_ITEMS.map((item) => [item.outline, item]),
])

function resolveTabId(tabOrStory) {
  return ITEM_BY_KEY.get(tabOrStory)?.id ?? null
}

function getEntry(collection, key) {
  if (!collection) return null
  if (collection instanceof Map) return collection.get(key) ?? null
  return collection[key] ?? null
}

function defaultRenderSlot(slot, markup) {
  slot.innerHTML = markup
}

/**
 * Host-owned navigation selection controller.
 *
 * Rules enforced:
 * - Frame 0 immediately mounts the exact selected glyph.
 * - Order on selection change: stop(oldSlot) -> mount outline in oldSlot ->
 *   mount selected glyph in newSlot -> play(newSlot) once.
 * - No playback on initial mount, state restore, re-selecting the active tab,
 *   badge updates, or focus/hover alone.
 * - Native `<button>` click handles pointer click, Enter, and Space once each.
 * - Badges live as siblings outside icon slots so node identity stays fixed.
 */
export function createNavSelectionHost({
  buttons,
  slots,
  badges = null,
  icons,
  items = NAV_ITEMS,
  renderSlot = defaultRenderSlot,
  controller: externalController = null,
  controllerOptions = {},
  initialTab = "home",
  initialBadge = 1,
  staticComparison = false,
  onSelect = null,
  onRunStateChange = null,
} = {}) {
  if (!icons || typeof icons !== "object") {
    throw new Error("createNavSelectionHost: icons map is required.")
  }

  const errors = []
  const userOnError = controllerOptions?.onError
  const ownsController = !externalController
  const hasStories =
    controllerOptions && ("stories" in controllerOptions || "loadStory" in controllerOptions)

  const controller =
    externalController ??
    createMotionController({
      ...(hasStories ? {} : { stories: NAV_STORIES }),
      ...controllerOptions,
      onError(error) {
        errors.push(error)
        userOnError?.(error)
      },
    })

  const itemList = [...items]
  const byId = new Map(itemList.map((item) => [item.id, item]))
  let activeId = byId.has(initialTab) ? initialTab : itemList[0]?.id ?? null
  let isStatic = Boolean(staticComparison)
  let disposed = false
  let playCount = 0
  let selectCount = 0
  const unbinds = []
  const listenerRemovers = []

  const outlineSvg = (item) => {
    const raw = icons[item.outline]
    if (typeof raw !== "string") throw new Error(`nav host: missing icon "${item.outline}"`)
    return raw
  }

  const selectedSvg = (item) => {
    const raw = icons[item.selected]
    if (typeof raw !== "string") throw new Error(`nav host: missing icon "${item.selected}"`)
    return selectedMarkup(item.selected, raw)
  }

  const setButtonSelected = (button, isSelected) => {
    if (!button) return
    if (isSelected) {
      button.setAttribute("aria-current", "page")
      button.setAttribute("data-selected", "true")
    } else {
      button.removeAttribute("aria-current")
      button.setAttribute("data-selected", "false")
    }
  }

  function applyBadge(tabId, count) {
    const badge = getEntry(badges, tabId)
    if (!badge) return
    const n = Number(count)
    const visible = Number.isFinite(n) && n > 0
    badge.textContent = visible ? String(n) : ""
    if (visible) {
      badge.removeAttribute("hidden")
      badge.setAttribute("data-count", String(n))
    } else {
      badge.setAttribute("hidden", "")
      badge.setAttribute("data-count", "0")
    }
  }

  // Initial static mount: render all slots, bind with `{ hover: false }`, NEVER play.
  for (const item of itemList) {
    const button = getEntry(buttons, item.id)
    const slot = getEntry(slots, item.id)
    if (!button || !slot) continue

    const isSelected = item.id === activeId
    renderSlot(slot, isSelected ? selectedSvg(item) : outlineSvg(item))
    setButtonSelected(button, isSelected)

    if (item.hasBadge) {
      applyBadge(item.id, initialBadge)
    }

    const unbind = controller.bind(button, slot, item.story, { hover: false })
    unbinds.push(unbind)

    const onClick = () => {
      select(item.id, { animate: true, source: "click" })
    }
    if (typeof button.addEventListener === "function") {
      button.addEventListener("click", onClick)
      listenerRemovers.push(() => button.removeEventListener("click", onClick))
    }
  }

  function select(tabId, { animate = true, source = "user" } = {}) {
    if (disposed || !byId.has(tabId)) {
      return { changed: false, played: false, run: null }
    }
    if (tabId === activeId) {
      return { changed: false, played: false, run: null }
    }

    const previousId = activeId
    const oldItem = previousId ? byId.get(previousId) : null
    const newItem = byId.get(tabId)
    const oldSlot = previousId ? getEntry(slots, previousId) : null
    const oldButton = previousId ? getEntry(buttons, previousId) : null
    const newSlot = getEntry(slots, tabId)
    const newButton = getEntry(buttons, tabId)

    // 1. Stop old slot first (cancels any active run or pending async story load).
    if (oldSlot) {
      controller.stop(oldSlot)
      if (oldItem) renderSlot(oldSlot, outlineSvg(oldItem))
    }
    if (oldButton) setButtonSelected(oldButton, false)

    // 2. Mount exact selected glyph synchronously (frame 0 is already selected).
    if (newSlot) renderSlot(newSlot, selectedSvg(newItem))
    if (newButton) setButtonSelected(newButton, true)
    activeId = tabId
    selectCount += 1

    // 3. Play once only for real user selection when motion comparison is active.
    let run = null
    let played = false
    if (animate && !isStatic && newSlot) {
      run = controller.play(newSlot)
      if (run && typeof run.then === "function") {
        run.then((resolved) => {
          if (resolved) {
            playCount += 1
            if (typeof resolved.onDone === "function") {
              resolved.onDone(() => onRunStateChange?.())
            }
            onRunStateChange?.()
          }
        })
      } else if (run) {
        playCount += 1
        played = true
        if (typeof run.onDone === "function") {
          run.onDone(() => onRunStateChange?.())
        }
      }
    }

    onSelect?.({ id: tabId, previousId, source, played, run })
    return { changed: true, played, run }
  }

  function restore(tabId) {
    return select(tabId, { animate: false, source: "restore" })
  }

  function setBadge(tabId, count) {
    if (disposed) return
    applyBadge(tabId, count)
  }

  function seek(tabId, ms) {
    if (disposed || !byId.has(tabId)) return null
    if (tabId !== activeId) {
      restore(tabId)
    }
    const slot = getEntry(slots, tabId)
    if (!slot) return null
    return controller.seek(slot, ms)
  }

  function setStaticComparison(flag) {
    isStatic = Boolean(flag)
    if (isStatic) controller.stopAll()
  }

  function setPlaybackRate(rate) {
    controller.setPlaybackRate(rate)
  }

  function stopAll() {
    controller.stopAll()
  }

  function dispose() {
    if (disposed) return
    disposed = true
    for (const remove of listenerRemovers.splice(0)) remove()
    for (const unbind of unbinds.splice(0)) unbind()
    if (ownsController) controller.dispose()
  }

  return {
    select,
    restore,
    setBadge,
    seek,
    setStaticComparison,
    setPlaybackRate,
    stopAll,
    dispose,
    controller,
    getActiveTab: () => activeId,
    getPlayCount: () => playCount,
    getSelectCount: () => selectCount,
    getErrors: () => errors.slice(),
    getStats: () => controller.getStats(),
    getSlot: (tabId) => getEntry(slots, tabId),
    getButton: (tabId) => getEntry(buttons, tabId),
    getBadge: (tabId) => getEntry(badges, tabId),
    getSelectedMarkup: (tabId) => {
      const item = byId.get(tabId)
      return item ? selectedSvg(item) : null
    },
    getOutlineMarkup: (tabId) => {
      const item = byId.get(tabId)
      return item ? outlineSvg(item) : null
    },
  }
}

// ---------------------------------------------------------------------------
// Browser demo page bootstrap (no-op in Node unless explicitly called)
// ---------------------------------------------------------------------------

const SVG_FILES = ["home", "paper-plane", "paper-plane-filled", "bell", "search"]

async function fetchLibraryIcons(baseUrl = "../svg/") {
  const entries = await Promise.all(
    SVG_FILES.map(async (name) => {
      const response = await fetch(`${baseUrl}${name}.svg`)
      if (!response.ok) {
        throw new Error(`Failed to fetch ${baseUrl}${name}.svg (${response.status})`)
      }
      return [name, (await response.text()).trim()]
    })
  )
  return Object.fromEntries(entries)
}

function collectNavNodes(container) {
  const buttons = new Map()
  const slots = new Map()
  const badges = new Map()
  for (const item of NAV_ITEMS) {
    const button = container.querySelector(`button[data-tab="${item.id}"]`)
    const slot = button?.querySelector("[data-icon-slot]") ?? null
    const badge = button?.querySelector("[data-badge]") ?? null
    if (button) buttons.set(item.id, button)
    if (slot) slots.set(item.id, slot)
    if (badge) badges.set(item.id, badge)
  }
  return { buttons, slots, badges }
}

function createSegmentedBinding(doc, groupName, onChange) {
  const buttons = [...doc.querySelectorAll(`[data-group="${groupName}"] button[data-value]`)]
  const setActive = (value) => {
    for (const btn of buttons) {
      const active = btn.dataset.value === String(value)
      btn.setAttribute("aria-pressed", active ? "true" : "false")
      btn.dataset.active = active ? "true" : "false"
    }
  }
  for (const btn of buttons) {
    btn.addEventListener("click", () => {
      onChange(btn.dataset.value)
    })
  }
  return { setActive }
}

export async function mountNavDemoPage(doc = document, { icons: injectedIcons = null } = {}) {
  const root = doc.getElementById("nav-demo-root")
  if (!root) return null

  const icons = injectedIcons ?? (await fetchLibraryIcons("../svg/"))
  const params = new URLSearchParams(globalThis.location?.search ?? "")

  const state = {
    theme: params.get("theme") || "light",
    size: Number(params.get("size")) || 20,
    rate: Number(params.get("rate")) || 1,
    layout: params.get("layout") || "both",
    mode: params.get("mode") || "after",
    badge: 1,
    scrubMs: 0,
    lastEvent: "Mounted statically (0 plays)",
  }

  let syncing = false
  const specimenSlot = doc.querySelector('[data-testid="specimen-slot"]')
  const specimenHostButton = doc.querySelector('[data-testid="specimen-replay"]')
  const scrubInput = doc.getElementById("scrub-range")
  const scrubReadout = doc.getElementById("scrub-ms")
  const specimenLabel = doc.getElementById("specimen-tab-label")
  const statusEl = doc.getElementById("demo-status")
  const errorEl = doc.getElementById("demo-errors")

  const statusFields = {
    lastEvent: doc.querySelector('[data-stat="last-event"]'),
    plays: doc.querySelector('[data-stat="plays"]'),
    activeRuns: doc.querySelector('[data-stat="active-runs"]'),
    reducedMotion: doc.querySelector('[data-stat="reduced-motion"]'),
  }

  const updateTelemetry = () => {
    const totalPlays = dock.getPlayCount() + rail.getPlayCount()
    const totalActive =
      dock.getStats().activeRuns +
      rail.getStats().activeRuns +
      specimenController.getStats().activeRuns
    if (statusFields.lastEvent) statusFields.lastEvent.textContent = state.lastEvent
    if (statusFields.plays) statusFields.plays.textContent = String(totalPlays)
    if (statusFields.activeRuns) statusFields.activeRuns.textContent = String(totalActive)
    if (statusFields.reducedMotion) {
      statusFields.reducedMotion.textContent = prefersReducedMotion() ? "reduce" : "no-preference"
    }
    const allErrors = [...dock.getErrors(), ...rail.getErrors(), ...specimenErrors]
    if (errorEl) {
      if (allErrors.length === 0) {
        errorEl.hidden = true
        errorEl.textContent = ""
      } else {
        errorEl.hidden = false
        const last = allErrors.at(-1)
        errorEl.textContent = `${last.code} (${last.story ?? "inline"}): ${last.cause?.message ?? last.cause}`
      }
    }
    if (statusEl) {
      statusEl.textContent = state.lastEvent
    }
  }

  // Dedicated specimen slot controller for magnified & 10 ms deterministic capture.
  const specimenErrors = []
  const specimenController = createMotionController({
    stories: NAV_STORIES,
    playbackRate: state.rate,
    onError(error) {
      specimenErrors.push(error)
      updateTelemetry()
    },
  })
  let specimenTab = "home"
  let specimenUnbind = () => {}

  function mountSpecimen(tabId, { play = false } = {}) {
    const item = ITEM_BY_ID.get(tabId)
    if (!item || !specimenSlot) return null
    specimenController.stop(specimenSlot)
    specimenUnbind()
    specimenTab = tabId
    specimenSlot.innerHTML = selectedMarkup(item.selected, icons[item.selected])
    specimenUnbind = specimenController.bind(
      specimenHostButton ?? specimenSlot,
      specimenSlot,
      item.story,
      { hover: false }
    )
    if (specimenLabel) specimenLabel.textContent = `${item.label} (${item.story})`
    if (scrubInput) scrubInput.value = "0"
    if (scrubReadout) scrubReadout.textContent = "0 ms"
    state.scrubMs = 0
    if (play && state.mode !== "before") {
      const specimenRun = specimenController.play(specimenSlot)
      if (specimenRun && typeof specimenRun.onDone === "function") {
        specimenRun.onDone(() => updateTelemetry())
      }
      return specimenRun
    }
    return null
  }

  const dockNodes = collectNavNodes(doc.querySelector('[data-testid="bottom-dock"]'))
  const dockStaticNodes = collectNavNodes(doc.querySelector('[data-testid="bottom-dock-static"]'))
  const railNodes = collectNavNodes(doc.querySelector('[data-testid="left-rail"]'))
  const railStaticNodes = collectNavNodes(doc.querySelector('[data-testid="left-rail-static"]'))

  const onHostSelect = (sourceName, counterpartStatic) => ({
    id,
    source,
    played,
  }) => {
    state.lastEvent = `${sourceName}: ${source} -> ${id} (${played ? "played 1x" : "no-play"})`
    if (!syncing) {
      syncing = true
      try {
        counterpartStatic?.restore(id)
        mountSpecimen(id, { play: source === "click" && played })
      } finally {
        syncing = false
      }
    }
    updateTelemetry()
  }

  const dock = createNavSelectionHost({
    ...dockNodes,
    icons,
    initialTab: "home",
    initialBadge: state.badge,
    staticComparison: state.mode === "before",
    controllerOptions: { playbackRate: state.rate },
    onSelect: (evt) => onHostSelect("Bottom dock", dockStatic)(evt),
    onRunStateChange: updateTelemetry,
  })

  const dockStatic = createNavSelectionHost({
    ...dockStaticNodes,
    icons,
    initialTab: "home",
    initialBadge: state.badge,
    staticComparison: true,
    onSelect: (evt) => {
      if (!syncing && evt.source === "click") {
        syncing = true
        try {
          const res = dock.select(evt.id, { animate: state.mode !== "before", source: "click" })
          mountSpecimen(evt.id, { play: Boolean(res?.played) })
        } finally {
          syncing = false
        }
      }
      updateTelemetry()
    },
  })

  const rail = createNavSelectionHost({
    ...railNodes,
    icons,
    initialTab: "home",
    initialBadge: state.badge,
    staticComparison: state.mode === "before",
    controllerOptions: { playbackRate: state.rate },
    onSelect: (evt) => onHostSelect("Left rail", railStatic)(evt),
    onRunStateChange: updateTelemetry,
  })

  const railStatic = createNavSelectionHost({
    ...railStaticNodes,
    icons,
    initialTab: "home",
    initialBadge: state.badge,
    staticComparison: true,
    onSelect: (evt) => {
      if (!syncing && evt.source === "click") {
        syncing = true
        try {
          const res = rail.select(evt.id, { animate: state.mode !== "before", source: "click" })
          mountSpecimen(evt.id, { play: Boolean(res?.played) })
        } finally {
          syncing = false
        }
      }
      updateTelemetry()
    },
  })

  mountSpecimen("home", { play: false })

  // Controls
  const themeCtrl = createSegmentedBinding(doc, "theme", (v) => api.setTheme(v))
  const sizeCtrl = createSegmentedBinding(doc, "size", (v) => api.setSize(Number(v)))
  const rateCtrl = createSegmentedBinding(doc, "rate", (v) => api.setRate(Number(v)))
  const layoutCtrl = createSegmentedBinding(doc, "layout", (v) => api.setLayout(v))
  const modeCtrl = createSegmentedBinding(doc, "mode", (v) => api.setMode(v))

  if (specimenHostButton) {
    specimenHostButton.addEventListener("click", () => {
      if (state.mode === "before") return
      specimenController.play(specimenSlot)
      state.lastEvent = `Specimen: replayed ${specimenTab}`
      updateTelemetry()
    })
  }

  if (scrubInput) {
    scrubInput.max = String(NAV_DURATION)
    scrubInput.addEventListener("input", () => {
      const ms = Number(scrubInput.value)
      api.seek("all", specimenTab, ms)
    })
  }

  const badgeIncBtn = doc.getElementById("btn-badge-inc")
  const badgeResetBtn = doc.getElementById("btn-badge-reset")
  const restoreBtn = doc.getElementById("btn-restore-chats")

  badgeIncBtn?.addEventListener("click", () => {
    api.setBadge("notifications", state.badge + 1)
  })
  badgeResetBtn?.addEventListener("click", () => {
    api.setBadge("notifications", 1)
  })
  restoreBtn?.addEventListener("click", () => {
    const next = dock.getActiveTab() === "chats" ? "home" : "chats"
    api.restore("all", next)
  })

  const api = {
    dock,
    dockStatic,
    rail,
    railStatic,
    specimenController,
    icons,
    setTheme(theme) {
      const normalized = ["light", "dark", "tinted"].includes(theme) ? theme : "light"
      state.theme = normalized
      doc.documentElement.classList.add("theme-switching")
      doc.documentElement.dataset.theme = normalized === "dark" ? "dark" : "light"
      root.dataset.surface = normalized
      themeCtrl.setActive(normalized)
      requestAnimationFrame(() => doc.documentElement.classList.remove("theme-switching"))
    },
    setSize(px) {
      const size = [16, 20, 24, 48].includes(Number(px)) ? Number(px) : 20
      state.size = size
      root.style.setProperty("--nav-icon-size", `${size}px`)
      root.dataset.iconSize = String(size)
      sizeCtrl.setActive(size)
    },
    setRate(rate) {
      const r = Number(rate) > 0 ? Number(rate) : 1
      state.rate = r
      dock.setPlaybackRate(r)
      rail.setPlaybackRate(r)
      specimenController.setPlaybackRate(r)
      rateCtrl.setActive(r)
    },
    setLayout(layout) {
      const normalized = ["both", "dock", "rail"].includes(layout) ? layout : "both"
      state.layout = normalized
      root.dataset.layout = normalized
      layoutCtrl.setActive(normalized)
    },
    setMode(mode) {
      const normalized = ["after", "before", "compare"].includes(mode) ? mode : "after"
      state.mode = normalized
      root.dataset.mode = normalized
      const staticOnly = normalized === "before"
      dock.setStaticComparison(staticOnly)
      rail.setStaticComparison(staticOnly)
      if (staticOnly) specimenController.stopAll()
      modeCtrl.setActive(normalized)
    },
    setBadge(tabId, count) {
      state.badge = Number(count)
      dock.setBadge(tabId, state.badge)
      dockStatic.setBadge(tabId, state.badge)
      rail.setBadge(tabId, state.badge)
      railStatic.setBadge(tabId, state.badge)
      state.lastEvent = `Badge updated to ${state.badge} (0 plays)`
      updateTelemetry()
    },
    select(target, tabId, opts = { animate: true, source: "programmatic" }) {
      const id = resolveTabId(tabId)
      if (!id) return null
      const results = {}
      if (target === "dock" || target === "all") results.dock = dock.select(id, opts)
      if (target === "rail" || target === "all") results.rail = rail.select(id, opts)
      if (target === "specimen") results.specimen = mountSpecimen(id, { play: Boolean(opts.animate) })
      updateTelemetry()
      return results
    },
    restore(target, tabId) {
      const id = resolveTabId(tabId)
      if (!id) return
      syncing = true
      try {
        if (target === "dock" || target === "all") {
          dock.restore(id)
          dockStatic.restore(id)
        }
        if (target === "rail" || target === "all") {
          rail.restore(id)
          railStatic.restore(id)
        }
        if (target === "specimen" || target === "all") {
          mountSpecimen(id, { play: false })
        }
        state.lastEvent = `Restored route -> ${id} (0 plays)`
      } finally {
        syncing = false
      }
      updateTelemetry()
    },
    seek(target, tabId, ms) {
      const id = resolveTabId(tabId)
      if (!id) return
      const atMs = ms === null || ms === "rest" ? "rest" : Math.max(0, Math.min(NAV_DURATION, Number(ms)))
      syncing = true
      try {
        if (target === "dock" || target === "all") {
          dockStatic.restore(id)
          dock.seek(id, atMs)
        }
        if (target === "rail" || target === "all") {
          railStatic.restore(id)
          rail.seek(id, atMs)
        }
        if (target === "specimen" || target === "all") {
          if (specimenTab !== id) mountSpecimen(id, { play: false })
          specimenController.seek(specimenSlot, atMs)
        }
      } finally {
        syncing = false
      }
      state.scrubMs = atMs === "rest" ? 0 : atMs
      if (scrubInput) scrubInput.value = String(state.scrubMs)
      if (scrubReadout) scrubReadout.textContent = atMs === "rest" ? "rest" : `${atMs} ms`
      state.lastEvent = `Seek ${target}:${id} @ ${atMs === "rest" ? "rest" : `${atMs} ms`}`
      updateTelemetry()
    },
    getState() {
      return {
        ...state,
        specimenTab,
        reducedMotion: prefersReducedMotion(),
        dock: {
          activeTab: dock.getActiveTab(),
          playCount: dock.getPlayCount(),
          stats: dock.getStats(),
          errors: dock.getErrors(),
        },
        rail: {
          activeTab: rail.getActiveTab(),
          playCount: rail.getPlayCount(),
          stats: rail.getStats(),
          errors: rail.getErrors(),
        },
        specimen: {
          activeTab: specimenTab,
          stats: specimenController.getStats(),
          errors: specimenErrors.slice(),
        },
      }
    },
    dispose() {
      dock.dispose()
      dockStatic.dispose()
      rail.dispose()
      railStatic.dispose()
      specimenUnbind()
      specimenController.dispose()
    },
  }

  // Apply initial URL / default configuration cleanly (zero playback on load).
  api.setTheme(state.theme)
  api.setSize(state.size)
  api.setRate(state.rate)
  api.setLayout(state.layout)
  api.setMode(state.mode)
  updateTelemetry()

  return api
}

if (typeof document !== "undefined" && document.getElementById("nav-demo-root")) {
  const ready = mountNavDemoPage(document).then((api) => {
    if (api && typeof window !== "undefined") {
      window.__navDemo = { ...api, ready }
    }
    return api
  })
  if (typeof window !== "undefined") {
    window.__navDemo = { ready }
  }
}
