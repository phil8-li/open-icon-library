// Design-direction comparison page (site/directions.html).
//
// Loads site/directions/<family>/<concept>.svg for every family and concept,
// plus the matching glyph from the current library (svg/<name>.svg), and lays
// them out at 16/24/32 px on light and dark. Missing specimens render as empty
// cells. Family-specific extras are discovered from a directory listing when
// the static server provides one (python3 -m http.server does), or from an
// optional site/directions/<family>/index.json array of concept ids.

import { initTheme } from "./catalog-meta.mjs"

export const FAMILIES = [
  { id: "instagram", title: "Instagram-inspired", role: "primary" },
  { id: "threads", title: "Threads-inspired", role: "secondary" },
  { id: "edits", title: "Edits-inspired", role: "secondary" },
  { id: "chatgpt", title: "ChatGPT-inspired", role: "additional" },
]

export const SHARED_CONCEPTS = ["home", "search", "heart", "message", "send", "plus", "bell", "user", "settings", "bookmark", "camera", "play", "image", "pencil", "more", "close"]

export const INSTAGRAM_CONCEPTS = ["reels", "explore", "share", "comment", "grid", "tag", "location", "lock", "trash", "download", "refresh", "link"]

// Closest current library glyph per concept. `approx: true` marks a related
// but not identical metaphor, so the comparison is read with care.
export const LIBRARY_MAP = {
  home: { name: "home" },
  search: { name: "search" },
  heart: { name: "heart" },
  message: { name: "message-circle" },
  send: { name: "paper-plane" },
  "send-filled": { name: "paper-plane-filled" },
  plus: { name: "plus" },
  bell: { name: "bell" },
  user: { name: "contact-round", approx: true },
  settings: { name: "settings" },
  bookmark: { name: "bookmark" },
  camera: { name: "aperture" },
  play: { name: "play" },
  image: { name: "image" },
  pencil: { name: "pencil" },
  more: { name: "ellipsis" },
  close: { name: "x" },
  reels: { name: "clapperboard", approx: true },
  explore: { name: "compass" },
  share: { name: "share" },
  comment: { name: "message-circle", approx: true },
  grid: { name: "overview-grid" },
  location: { name: "map-pin" },
  lock: { name: "lock" },
  trash: { name: "trash-2" },
  download: { name: "mac-app-download", approx: true },
  refresh: { name: "refresh-cw" },
  link: { name: "link-2" },
  // common family extras
  menu: { name: "menu" },
  inbox: { name: "mail", approx: true },
  layers: { name: "layers", approx: true },
  insights: { name: "bar-chart-3", approx: true },
  quote: { name: "content-quote", approx: true },
  repost: { name: "refresh-cw", approx: true },
  sparkle: { name: "sparkles" },
  effects: { name: "sparkles", approx: true },
  export: { name: "external-link", approx: true },
  audio: { name: "microphone", approx: true },
  star: { name: "star" },
  "star-filled": { name: "star-filled" },
  pin: { name: "pin" },
  "pin-filled": { name: "pin-filled" },
  copy: { name: "copy" },
  globe: { name: "globe" },
  code: { name: "code-2" },
  attach: { name: "paperclip" },
  mic: { name: "microphone" },
}

export const SIZES = [16, 24, 32]

/** Resize an SVG string to px × px and drop anything that is not drawing. */
export function sizedSvg(text, px) {
  return text
    .replace(/<\?xml[^>]*>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+="[^"]*"/gi, "")
    .replace(/<svg\b([^>]*)>/, (m, attrs) => `<svg${attrs.replace(/\s(width|height|style|class)="[^"]*"/g, "")} width="${px}" height="${px}" aria-hidden="true" focusable="false">`)
}

/** Keyline overlay: live area 2..22 and the r10 circle, in the glyph's own viewBox. */
export function keylineSvg(text, px) {
  const vb = ((text.match(/viewBox="([^"]+)"/) || [])[1] || "0 0 24 24").trim().split(/[\s,]+/).map(Number)
  const [x, y, w] = vb
  const u = w / 24
  return `<svg class="kl" width="${px}" height="${px}" viewBox="${vb.join(" ")}" aria-hidden="true"><rect x="${x + 2 * u}" y="${y + 2 * u}" width="${20 * u}" height="${20 * u}" fill="none" stroke="#2563eb" stroke-opacity=".55" stroke-width="${0.5 * u}"/><circle cx="${x + 12 * u}" cy="${y + 12 * u}" r="${10 * u}" fill="none" stroke="#e11d48" stroke-opacity=".45" stroke-width="${0.5 * u}"/></svg>`
}

/** Concept ids linked from an autoindex HTML page (python http.server style). */
export function parseListing(html) {
  const ids = []
  for (const m of html.matchAll(/href="([^"?#/]+)\.svg"/g)) ids.push(decodeURIComponent(m[1]))
  return ids
}

/** Order rows: shared concepts (+ -filled), Instagram concepts (+ -filled), then extras. */
export function buildRows(available) {
  const all = new Set(Object.values(available).flatMap((s) => [...s]))
  const rows = []
  const seen = new Set()
  const push = (id, kind) => {
    if (seen.has(id)) return
    seen.add(id)
    rows.push({ id, kind })
  }
  for (const id of SHARED_CONCEPTS) {
    push(id, "shared")
    if (all.has(`${id}-filled`) || LIBRARY_MAP[`${id}-filled`]) push(`${id}-filled`, "filled")
  }
  for (const id of INSTAGRAM_CONCEPTS) {
    push(id, "instagram")
    if (all.has(`${id}-filled`)) push(`${id}-filled`, "filled")
  }
  for (const id of [...all].sort()) push(id, id.endsWith("-filled") ? "filled" : "extra")
  return rows
}

// ---------------------------------------------------------------- browser
const browser = typeof document !== "undefined"

async function fetchText(url) {
  try {
    const r = await fetch(url, { cache: "no-store" })
    if (!r.ok) return null
    const t = await r.text()
    return t
  } catch {
    return null
  }
}

async function discover(family) {
  const found = new Set()
  const manifest = await fetchText(`./directions/${family}/index.json`)
  if (manifest) {
    try {
      const parsed = JSON.parse(manifest)
      if (Array.isArray(parsed)) {
        for (const id of parsed) found.add(String(id))
        return found
      }
    } catch {}
  }
  return found
}

function el(tag, attrs = {}, html = "") {
  const n = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, v)
  if (html) n.innerHTML = html
  return n
}

function strips(svgText, sizes) {
  const cell = el("div", { class: "cell" })
  for (const theme of ["light", "dark"]) {
    const s = el("div", { class: `strip ${theme}` })
    for (const px of sizes) {
      const g = el("span", { class: "g", style: `width:${px}px;height:${px}px` })
      g.innerHTML = sizedSvg(svgText, px) + keylineSvg(svgText, px)
      s.append(g)
    }
    cell.append(s)
  }
  return cell
}

async function main() {
  initTheme(document.querySelector("#theme-toggle"))
  const table = document.querySelector("#table")
  const status = document.querySelector("#status")
  const controls = {
    theme: document.querySelector("#theme"),
    sizes: document.querySelector("#sizes"),
    rows: document.querySelector("#rows"),
    filter: document.querySelector("#filter"),
    keylines: document.querySelector("#keylines"),
    complete: document.querySelector("#complete"),
  }

  const available = {}
  await Promise.all(FAMILIES.map(async (f) => (available[f.id] = await discover(f.id))))
  const candidateRows = buildRows(available)

  // Only fetch SVGs explicitly listed in each family's index.json manifest (zero 404 probes).
  const cache = new Map()
  const load = (url) => {
    if (!cache.has(url)) cache.set(url, fetchText(url).then((t) => (t && /<svg[\s>]/.test(t) ? t : null)))
    return cache.get(url)
  }
  const cells = {}
  await Promise.all(
    candidateRows.flatMap((row) => [
      ...FAMILIES.map(async (f) => {
        if (!available[f.id]?.has(row.id)) {
          cells[`${f.id}/${row.id}`] = null
          return
        }
        cells[`${f.id}/${row.id}`] = await load(`./directions/${f.id}/${encodeURIComponent(row.id)}.svg`)
      }),
      (async () => {
        const lib = LIBRARY_MAP[row.id]
        cells[`library/${row.id}`] = lib ? await load(`../svg/${encodeURIComponent(lib.name)}.svg`) : null
      })(),
    ]),
  )
  // Drop -filled / extra rows that turned out to have nothing in them.
  const rows = candidateRows.filter((r) => r.kind === "shared" || r.kind === "instagram" || FAMILIES.some((f) => cells[`${f.id}/${r.id}`]) || cells[`library/${r.id}`])

  const counts = Object.fromEntries(FAMILIES.map((f) => [f.id, rows.filter((r) => cells[`${f.id}/${r.id}`]).length]))

  function render() {
    const sizes = controls.sizes.value.split(",").map(Number)
    const mode = controls.rows.value
    const q = controls.filter.value.trim().toLowerCase()
    table.className = "dir-table"
    document.body.classList.toggle("theme-light", controls.theme.value === "light")
    document.body.classList.toggle("theme-dark", controls.theme.value === "dark")
    document.body.classList.toggle("keylines", controls.keylines.checked)
    table.innerHTML = ""
    const cap = el("caption", { class: "visually-hidden" }, "Design direction comparison across four inspired icon families and the current library")
    table.append(cap)
    const thead = el("thead")
    const hr = el("tr")
    const sizeNote = `${sizes.join(" · ")} px${controls.theme.value === "both" ? " · light | dark" : ""}`
    hr.append(el("th", { scope: "col" }, `Concept<small>${sizeNote}</small>`))
    hr.append(el("th", { scope: "col" }, `Current library<small>svg/ · 24u · 2u stroke</small>`))
    for (const f of FAMILIES) {
      if (controls.complete.checked && counts[f.id] < rows.length / 4) continue
      const th = el("th", { scope: "col", class: f.role === "primary" ? "primary" : undefined }, `${f.title}<small>${f.role} · ${counts[f.id]}/${rows.length} drawn</small>`)
      th.title = `site/directions/${f.id}/ · skills/icon-direction-${f.id}/SKILL.md`
      hr.append(th)
    }
    thead.append(hr)
    table.append(thead)
    const tbody = el("tbody")
    let shown = 0
    for (const row of rows) {
      if (mode !== "all" && row.kind !== mode) continue
      if (q && !row.id.includes(q)) continue
      shown++
      const tr = el("tr", { class: row.kind === "filled" ? "variant" : row.kind === "extra" ? "extra" : undefined })
      const lib = LIBRARY_MAP[row.id]
      const libSvg = cells[`library/${row.id}`]
      const notes = [row.kind === "instagram" ? "Instagram set" : "", libSvg ? `library: ${lib.approx ? "≈ " : ""}${lib.name}` : ""].filter(Boolean)
      tr.append(el("th", { scope: "row" }, `${row.id}${notes.map((n) => `<small>${n}</small>`).join("")}`))
      const libTd = el("td")
      if (libSvg) libTd.append(strips(libSvg, sizes))
      else libTd.append(el("div", { class: "missing" }, "no library equivalent"))
      tr.append(libTd)
      for (const f of FAMILIES) {
        if (controls.complete.checked && counts[f.id] < rows.length / 4) continue
        const td = el("td")
        const svg = cells[`${f.id}/${row.id}`]
        if (svg) td.append(strips(svg, sizes))
        else td.append(el("div", { class: "missing", title: `site/directions/${f.id}/${row.id}.svg` }, "not drawn"))
        tr.append(td)
      }
      tbody.append(tr)
    }
    table.append(tbody)
    const total = FAMILIES.reduce((s, f) => s + counts[f.id], 0)
    status.textContent = `${shown} ${shown === 1 ? "row" : "rows"} · ${total} ${total === 1 ? "specimen" : "specimens"}`
  }
  for (const c of Object.values(controls)) c.addEventListener(c.type === "search" ? "input" : "change", render)
  render()
}

if (browser) main()
