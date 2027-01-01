#!/usr/bin/env node
// Render SVG icons to a PNG review sheet with headless Chrome.
//
// Standard sheet mode:
//   node scripts/render-sheet.mjs --out /tmp/sheet.png [--sizes 16,20,24,32] [--zoom 160]
//     [--dpr 1] [--grid] [--rtl] [--title "Batch A"] [--cols 1] <file.svg | dir>...
//
// Toolbar sheet mode:
//   node scripts/render-sheet.mjs --toolbar --out /tmp/toolbars.png [--sizes 16,20,24]
//     [--dpr 1] [--boxes both|only|none] [--no-boxes] [--theme both|light|dark]
//     [--preset all|text-editing,...] [--row "Label:id1,id2,..."] [--rows-file rows.json]
//     [--use-compact | --no-compact] [--blind] [--svg-dir svg] [--title "Before"] [id|file.svg...]
//
// Standard mode shows one glyph per row at every size on light and dark surfaces,
// plus optional RTL mirror (--rtl) and zoom over a 24-unit keyline grid (--grid).
// Toolbar mode places real toolbars of icons in equal boxes at 16, 20, and 24 px on
// light (#ffffff / #0a0a0a) and dark (#0a0a0a / #ffffff) surfaces, with and without
// thin box outlines, automatically substituting 16 px compact masters at <= 16 px.
import { execFileSync } from "node:child_process"
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync, existsSync } from "node:fs"
import { tmpdir } from "node:os"
import { basename, dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")

export const TOOLBAR_PRESETS = Object.freeze({
  "text-editing": Object.freeze({
    label: "Text editing",
    icons: Object.freeze(["type-scale", "microphone", "bold", "italic", "link-2", "rotate-ccw", "ellipsis", "keyboard-hide"]),
  }),
  "chat-composer": Object.freeze({
    label: "Chat composer",
    icons: Object.freeze(["plus", "image", "paperclip", "smile", "microphone", "paper-plane"]),
  }),
  "navigation": Object.freeze({
    label: "Navigation",
    icons: Object.freeze(["home", "search", "message-circle", "calendar", "bell", "settings"]),
  }),
  "media-player": Object.freeze({
    label: "Media player",
    icons: Object.freeze(["play", "pause", "stop", "waveform", "music-2", "sliders-horizontal"]),
  }),
  "file-actions": Object.freeze({
    label: "File actions",
    icons: Object.freeze(["folder-open", "file-text", "copy", "share", "archive", "trash-2"]),
  }),
})

function runCli(argv = process.argv.slice(2)) {
const opt = {
  toolbar: false,
  sizes: null,
  zoom: 160,
  dpr: 1,
  grid: false,
  rtl: false,
  title: "",
  out: "",
  cols: 1,
  boxes: null,
  theme: "both",
  presets: [],
  rows: [],
  rowOrder: [],
  rowsFile: "",
  useCompact: null,
  blind: false,
  svgDir: join(ROOT, "svg"),
}
const inputs = []
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a === "--out") opt.out = argv[++i]
  else if (a === "--sizes") opt.sizes = argv[++i].split(",").map(Number)
  else if (a === "--zoom") opt.zoom = Number(argv[++i])
  else if (a === "--dpr") opt.dpr = Number(argv[++i])
  else if (a === "--cols") opt.cols = Math.max(1, Number(argv[++i]))
  else if (a === "--grid") opt.grid = true
  else if (a === "--rtl") opt.rtl = true
  else if (a === "--title") opt.title = argv[++i]
  else if (a === "--toolbar") opt.toolbar = true
  else if (a === "--boxes") {
    const next = argv[i + 1]
    if (next && ["only", "none", "both"].includes(next)) {
      opt.boxes = argv[++i]
    } else {
      opt.boxes = "only"
    }
  } else if (a === "--no-boxes") opt.boxes = "none"
  else if (a === "--theme") opt.theme = argv[++i]
  else if (a === "--preset") {
    const names = argv[++i].split(",").map((s) => s.trim()).filter(Boolean)
    opt.presets.push(...names)
    for (const name of names) opt.rowOrder.push({ type: "preset", value: name })
  } else if (a === "--row") {
    const spec = argv[++i]
    opt.rows.push(spec)
    opt.rowOrder.push({ type: "row", value: spec })
  } else if (a === "--rows-file") {
    opt.rowsFile = argv[++i]
    opt.rowOrder.push({ type: "file", value: opt.rowsFile })
  }
  else if (a === "--use-compact") opt.useCompact = true
  else if (a === "--no-compact") opt.useCompact = false
  else if (a === "--blind") opt.blind = true
  else if (a === "--svg-dir") opt.svgDir = resolve(argv[++i])
  else inputs.push(a)
}

if (opt.toolbar) {
  if (!opt.sizes) opt.sizes = [16, 20, 24]
  if (opt.boxes === null) opt.boxes = opt.blind ? "none" : "both"
  if (opt.useCompact === null) opt.useCompact = true
} else {
  if (!opt.sizes) opt.sizes = [16, 20, 24, 32]
  if (opt.useCompact === null) opt.useCompact = false
}

if (!opt.out || (!opt.toolbar && inputs.length === 0)) {
  console.error(
    "usage: render-sheet.mjs --out sheet.png [--sizes 16,20,24,32] [--zoom 160] [--dpr 1] [--grid] [--rtl] [--cols N] [--title T] <svg|dir>...\n" +
    "       render-sheet.mjs --toolbar --out sheet.png [--sizes 16,20,24] [--dpr 1] [--boxes both|only|none] [--no-boxes] [--theme both|light|dark] [--preset all|name,...] [--row \"Label:id1,id2\"] [--rows-file file.json] [--use-compact|--no-compact] [--blind] [id|svg...]",
  )
  process.exit(2)
}

if (!["both", "light", "dark"].includes(opt.theme)) {
  console.error(`render-sheet: invalid --theme "${opt.theme}" (expected both, light, or dark)`)
  process.exit(2)
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const displayName = (filePath) => {
  const base = basename(filePath, ".svg")
  return basename(dirname(filePath)) === "compact" ? `compact/${base}` : base
}
const parseViewBox = (svg) => (svg.match(/viewBox="([^"]+)"/) || [, "0 0 24 24"])[1].trim().split(/[\s,]+/).map(Number)
const sized = (svg, px) =>
  svg
    .replace(/<\?xml[^>]*>/, "")
    .replace(/<svg\b([^>]*)>/, (m, attrs) => `<svg${attrs.replace(/\s(width|height)="[^"]*"/g, "")} width="${px}" height="${px}">`)
const mirrored = (svg) => {
  const [minX, , w] = parseViewBox(svg)
  const tx = Number((2 * minX + w).toFixed(4))
  return svg
    .replace(/<\?xml[^>]*>/, "")
    .replace(/<svg\b([^>]*)>([\s\S]*)<\/svg>/, `<svg$1><g transform="translate(${tx} 0) scale(-1 1)">$2</g></svg>`)
}

function gridOverlay(svg, px) {
  const vb = parseViewBox(svg)
  const [x, y, w, h] = vb
  const u = w / 24
  let lines = ""
  for (let k = 0; k <= 24; k++) {
    const p = x + k * u
    const q = y + k * u
    const strong = k % 2 === 0 ? 0.16 : 0.07
    lines += `<line x1="${p}" y1="${y}" x2="${p}" y2="${y + h}" stroke="#e11d48" stroke-opacity="${strong}" stroke-width="${0.04 * u}"/>`
    lines += `<line x1="${x}" y1="${q}" x2="${x + w}" y2="${q}" stroke="#e11d48" stroke-opacity="${strong}" stroke-width="${0.04 * u}"/>`
  }
  const pad = 2 * u
  lines += `<rect x="${x + pad}" y="${y + pad}" width="${w - 2 * pad}" height="${h - 2 * pad}" fill="none" stroke="#2563eb" stroke-opacity=".45" stroke-width="${0.06 * u}"/>`
  lines += `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${10 * u}" fill="none" stroke="#2563eb" stroke-opacity=".25" stroke-width="${0.05 * u}"/>`
  return `<svg width="${px}" height="${px}" viewBox="${vb.join(" ")}" style="position:absolute;inset:0">${lines}</svg>`
}

function resolveToolbarIcon(token, svgDir) {
  const clean = token.trim()
  if (!clean) return null
  let primaryPath = ""
  let id = clean
  if (clean.endsWith(".svg") || clean.includes("/")) {
    primaryPath = resolve(clean)
    id = basename(primaryPath, ".svg")
  } else {
    primaryPath = join(svgDir, `${clean}.svg`)
  }
  if (!existsSync(primaryPath)) return { id, missing: true, primary: null, compact: null }
  const primary = readFileSync(primaryPath, "utf8")
  const compactPath = join(dirname(primaryPath), "compact", `${id}.svg`)
  const compact = existsSync(compactPath) ? readFileSync(compactPath, "utf8") : null
  return { id, missing: false, primary, compact }
}

function parseRowSpec(spec) {
  const idx = spec.indexOf(":")
  if (idx >= 0) {
    const label = spec.slice(0, idx).trim()
    const icons = spec.slice(idx + 1).split(",").map((s) => s.trim()).filter(Boolean)
    return { label, icons }
  }
  const icons = spec.split(",").map((s) => s.trim()).filter(Boolean)
  return { label: "", icons }
}

function collectToolbarRows() {
  const result = []
  for (const entry of opt.rowOrder) {
    if (entry.type === "file") {
      const data = JSON.parse(readFileSync(resolve(entry.value), "utf8"))
      if (Array.isArray(data)) {
        for (const item of data) result.push({ label: item.label ?? "", icons: item.icons ?? [] })
      } else if (data && typeof data === "object") {
        for (const [label, icons] of Object.entries(data)) result.push({ label, icons })
      }
    } else if (entry.type === "preset") {
      const name = entry.value
      if (name === "all") {
        for (const preset of Object.values(TOOLBAR_PRESETS)) result.push({ label: preset.label, icons: [...preset.icons] })
      } else if (Object.hasOwn(TOOLBAR_PRESETS, name)) {
        const preset = TOOLBAR_PRESETS[name]
        result.push({ label: preset.label, icons: [...preset.icons] })
      } else {
        console.error(`render-sheet: unknown preset "${name}" (available: all, ${Object.keys(TOOLBAR_PRESETS).join(", ")})`)
        process.exit(2)
      }
    } else if (entry.type === "row") {
      result.push(parseRowSpec(entry.value))
    }
  }
  if (inputs.length > 0) {
    result.push({ label: "", icons: inputs.flatMap((x) => x.split(",").map((s) => s.trim()).filter(Boolean)) })
  }
  if (result.length === 0) {
    for (const preset of Object.values(TOOLBAR_PRESETS)) result.push({ label: preset.label, icons: [...preset.icons] })
  }
  return result
}

function renderToolbarHtml() {
  const rawRows = collectToolbarRows()
  const missingNames = new Set()
  const resolvedRows = rawRows.map((row) => {
    const items = []
    for (const token of row.icons) {
      const icon = resolveToolbarIcon(token, opt.svgDir)
      if (!icon) continue
      if (icon.missing) {
        missingNames.add(icon.id)
        continue
      }
      items.push(icon)
    }
    return { label: row.label, items }
  }).filter((row) => row.items.length > 0)

  if (missingNames.size > 0) {
    console.error(`render-sheet: skipped missing icons: ${[...missingNames].join(", ")}`)
  }
  if (resolvedRows.length === 0) {
    console.error("render-sheet: no valid icons resolved for toolbar sheet")
    process.exit(2)
  }

  const themes = opt.theme === "both" ? ["light", "dark"] : [opt.theme]
  const boxModes = opt.blind
    ? ["none"]
    : opt.boxes === "both"
      ? ["only", "none"]
      : [opt.boxes]

  const renderBar = (items, size, showBoxes) => {
    const slot = size + 12
    return `<div class="bar ${showBoxes ? "boxed" : "clean"}" style="--s:${size}px;--slot:${slot}px">${items.map((icon) => {
      const useCompactHere = opt.useCompact && size <= 16 && icon.compact
      const markup = useCompactHere ? icon.compact : icon.primary
      return `<span class="slot" title="${esc(icon.id)}"><span class="frame">${sized(markup, size)}</span></span>`
    }).join("")}</div>`
  }

  let sectionsHtml = ""
  if (opt.blind) {
    const blocks = themes.map((theme) => {
      const bars = resolvedRows.map((row) =>
        opt.sizes.map((size) => renderBar(row.items, size, false)).join("")
      ).join("")
      return `<div class="surface ${theme} blind-surface">${bars}</div>`
    }).join("")
    sectionsHtml = `<div class="blind-wrap">${blocks}</div>`
  } else {
    const sections = boxModes.map((mode) => {
      const showBoxes = mode === "only"
      const heading = showBoxes ? "With equal box outlines" : "Clean toolbar (no outlines)"
      const rowsHtml = resolvedRows.map((row) => {
        const legend = row.items.map((icon) => {
          const compactMark = opt.useCompact && opt.sizes.some((s) => s <= 16) && icon.compact ? "*" : ""
          return `${icon.id}${compactMark}`
        }).join(" · ")
        const surfaces = themes.map((theme) => {
          const sizeBlocks = opt.sizes.map((size) =>
            `<div class="size-col"><div class="size-tag">${size} px</div>${renderBar(row.items, size, showBoxes)}</div>`
          ).join("")
          return `<div class="surface ${theme}">${sizeBlocks}</div>`
        }).join("")
        return `<div class="trow"><div class="trow-head"><span class="trow-label">${esc(row.label || "Toolbar")}</span><span class="trow-legend">${esc(legend)}</span></div><div class="surfaces">${surfaces}</div></div>`
      }).join("\n")
      return `<section class="mode-section"><h2>${esc(heading)}</h2>${rowsHtml}</section>`
    }).join("\n")
    sectionsHtml = sections
  }

  const maxIcons = Math.max(...resolvedRows.map((r) => r.items.length))
  const perSizeWidth = (size) => maxIcons * (size + 12) + Math.max(0, maxIcons - 1) * 4 + 8
  const surfaceWidth = opt.sizes.reduce((sum, s) => sum + perSizeWidth(s), 0) + Math.max(0, opt.sizes.length - 1) * 20 + 40
  const maxSize = Math.max(...opt.sizes)
  const blindWidth = maxIcons * (maxSize + 12) + Math.max(0, maxIcons - 1) * 4 + 88
  const width = opt.blind
    ? Math.max(240, Math.ceil(blindWidth))
    : Math.max(640, Math.ceil(themes.length * surfaceWidth + (themes.length - 1) * 16 + 80))

  const maxSlot = maxSize + 12
  const rowHeight = maxSlot + 130
  const height = opt.blind
    ? Math.ceil(44 + themes.length * (resolvedRows.length * opt.sizes.length * (maxSlot + 12) + 36) + (themes.length - 1) * 12)
    : Math.ceil(
      96 +
      (opt.title ? 32 : 0) +
      boxModes.length * (46 + resolvedRows.length * rowHeight + 22),
    )

  const subtitle = !opt.blind && opt.useCompact && opt.sizes.some((s) => s <= 16)
    ? `<p class="note">Sizes: ${opt.sizes.join(", ")} px · DPR ${opt.dpr}x · * uses 16 px compact master at ≤16 px</p>`
    : !opt.blind
      ? `<p class="note">Sizes: ${opt.sizes.join(", ")} px · DPR ${opt.dpr}x · primary masters only</p>`
      : ""

  const html = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}
body{margin:0;padding:${opt.blind ? 16 : 24}px;background:#f7f7f7;font:13px/1.35 system-ui,-apple-system,sans-serif;color:#0a0a0a}
h1{font:600 18px/1.2 system-ui,sans-serif;margin:0 0 6px}
.note{margin:0 0 18px;font:12px/1.3 ui-monospace,Menlo,monospace;color:#525252}
.mode-section{margin:0 0 22px}
.mode-section h2{font:600 13px/1.2 system-ui,sans-serif;text-transform:uppercase;letter-spacing:.06em;color:#525252;margin:0 0 10px}
.trow{margin:0 0 12px;background:#fff;border:1px solid #e5e5e5;border-radius:12px;padding:12px 14px}
.trow-head{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:6px 16px;margin:0 0 10px}
.trow-label{font:600 13px/1.2 system-ui,sans-serif;color:#0a0a0a;white-space:nowrap}
.trow-legend{font:11px/1.3 ui-monospace,Menlo,monospace;color:#737373;word-break:break-word}
.surfaces{display:flex;gap:16px;align-items:stretch}
.surface{display:flex;align-items:center;gap:20px;padding:12px 16px;border-radius:10px;flex:1}
.surface.light{background:#ffffff;color:#0a0a0a;border:1px solid #e5e5e5}
.surface.dark{background:#0a0a0a;color:#ffffff;border:1px solid #262626}
.size-col{display:flex;flex-direction:column;gap:6px}
.size-tag{font:600 10px/1 ui-monospace,Menlo,monospace;opacity:.55;letter-spacing:.03em}
.bar{display:inline-flex;align-items:center;gap:4px}
.slot{display:inline-flex;align-items:center;justify-content:center;width:var(--slot);height:var(--slot);border-radius:6px}
.frame{display:inline-flex;align-items:center;justify-content:center;width:var(--s);height:var(--s)}
.frame svg{display:block}
.light .bar.boxed .slot{outline:1px solid rgba(10,10,10,.14);outline-offset:-1px}
.light .bar.boxed .frame{outline:1px solid rgba(37,99,235,.32)}
.dark .bar.boxed .slot{outline:1px solid rgba(255,255,255,.18);outline-offset:-1px}
.dark .bar.boxed .frame{outline:1px solid rgba(96,165,250,.38)}
.blind-wrap{display:flex;flex-direction:column;gap:12px}
.blind-surface{flex-direction:column;align-items:flex-start;gap:12px;padding:16px 20px}
</style>${!opt.blind && opt.title ? `<h1>${esc(opt.title)}</h1>` : ""}${subtitle}${sectionsHtml}`

  const glyphCount = resolvedRows.reduce((n, r) => n + r.items.length, 0)
  return { html, width, height, countLabel: `${resolvedRows.length} toolbar rows, ${glyphCount} icons` }
}

function renderStandardHtml() {
  const files = []
  for (const p of inputs) {
    const abs = resolve(p)
    if (statSync(abs).isDirectory()) {
      for (const f of readdirSync(abs).sort()) if (f.endsWith(".svg")) files.push(join(abs, f))
    } else files.push(abs)
  }

  const rows = files
    .map((f) => {
      const svg = readFileSync(f, "utf8")
      const name = displayName(f)
      const cell = (theme, markup = svg, tag = "") =>
        `<div class="cell ${theme}">${tag ? `<span class="tag">${tag}</span>` : ""}${opt.sizes.map((s) => `<span class="g" style="width:${s}px;height:${s}px">${sized(markup, s)}</span>`).join("")}</div>`
      const rtlCell = opt.rtl
        ? `<div class="cell rtl"><span class="tag">LTR</span><span class="g" style="width:20px;height:20px">${sized(svg, 20)}</span><span class="g" style="width:28px;height:28px">${sized(svg, 28)}</span><span class="sep"></span><span class="tag">RTL</span><span class="g" style="width:20px;height:20px">${sized(mirrored(svg), 20)}</span><span class="g" style="width:28px;height:28px">${sized(mirrored(svg), 28)}</span></div>`
        : ""
      const zoom = opt.zoom
        ? `<div class="zoom" style="width:${opt.zoom}px;height:${opt.zoom}px">${opt.grid ? gridOverlay(svg, opt.zoom) : ""}<span style="position:absolute;inset:0">${sized(svg, opt.zoom)}</span></div>`
        : ""
      return `<div class="row"><div class="name">${esc(name)}</div>${cell("light")}${cell("dark")}${rtlCell}${zoom}</div>`
    })
    .join("\n")

  const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:24px;background:#fff;font:13px/1.3 ui-monospace,Menlo,monospace;color:#111}
h1{font:600 18px system-ui,sans-serif;margin:0 0 16px}
.wrap{display:grid;grid-template-columns:repeat(${opt.cols},max-content);gap:0 32px}
.row{display:flex;align-items:center;gap:16px;padding:10px 0;border-bottom:1px solid #eee}
.name{width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cell{display:flex;align-items:center;gap:18px;padding:12px 16px;border-radius:10px}
.light{background:#fff;color:#0a0a0a;border:1px solid #e5e5e5}.dark{background:#0a0a0a;color:#fafafa}
.rtl{background:#f5f5f5;color:#0a0a0a;border:1px solid #e5e5e5;gap:10px}
.tag{font:600 10px/1 system-ui,sans-serif;letter-spacing:.04em;color:#525252}
.sep{width:1px;height:22px;background:#d4d4d4;margin:0 4px}
.g{display:inline-flex}.g svg{display:block}
.zoom{position:relative;background:#fff;color:#0a0a0a;border:1px solid #e5e5e5}
</style>${opt.title ? `<h1>${esc(opt.title)}</h1>` : ""}<div class="wrap">${rows}</div>`

  const perRow = Math.max(opt.zoom + 22, Math.max(...opt.sizes) + 50)
  const rowsPerCol = Math.ceil(files.length / opt.cols)
  const cellWidth = opt.sizes.reduce((a, b) => a + b + 18, 0) + 20
  const rtlWidth = opt.rtl ? 260 : 0
  const rowWidth = 190 + 2 * cellWidth + rtlWidth + (opt.zoom || 0) + 84
  const width = Math.ceil(48 + opt.cols * rowWidth + (opt.cols - 1) * 32)
  const height = Math.ceil(80 + rowsPerCol * perRow)
  return { html, width, height, countLabel: `${files.length} glyphs` }
}

const { html, width, height, countLabel } = opt.toolbar ? renderToolbarHtml() : renderStandardHtml()

const outAbs = resolve(opt.out)
mkdirSync(dirname(outAbs), { recursive: true })
const dir = mkdtempSync(join(tmpdir(), "oil-sheet-"))
const page = join(dir, "sheet.html")
writeFileSync(page, html)
const chrome = ["google-chrome", "chromium", "chromium-browser"].find((c) => {
  try { execFileSync("which", [c], { stdio: "ignore" }); return true } catch { return false }
})
if (!chrome) { rmSync(dir, { recursive: true, force: true }); console.error("headless Chrome not found"); process.exit(1) }
try {
  execFileSync(chrome, [
    "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
    `--force-device-scale-factor=${opt.dpr}`, `--window-size=${width},${height}`,
    `--screenshot=${outAbs}`, `file://${page}`,
  ], { stdio: "ignore" })
} finally {
  rmSync(dir, { recursive: true, force: true })
}
if (!existsSync(outAbs)) { console.error("render failed"); process.exit(1) }
console.log(`${outAbs} (${countLabel}, ${width}x${height} @${opt.dpr}x)`)
}

if (existsSync(process.argv[1] ?? "") && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli()
}
