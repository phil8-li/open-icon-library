#!/usr/bin/env node
// Render SVG icons to a PNG review sheet with headless Chrome.
//
//   node scripts/render-sheet.mjs --out /tmp/sheet.png [--sizes 16,20,24,32] [--zoom 160]
//     [--dpr 1] [--grid] [--rtl] [--title "Batch A"] [--cols 1] <file.svg | dir>...
//
// Each row shows one glyph at every size on a light and a dark surface, plus an
// optional RTL-mirrored comparison column (--rtl) and optional large zoom over a
// 24-unit keyline grid (live area 2..22, 1-unit padding guides) so stroke, corner
// and optical-weight decisions can be judged.
// The sheet is the evidence passed to visual reviewers; keep size, theme and
// layout identical between iterations so before/after sheets compare cleanly.
import { execFileSync } from "node:child_process"
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, existsSync } from "node:fs"
import { tmpdir } from "node:os"
import { basename, dirname, join, resolve } from "node:path"

const argv = process.argv.slice(2)
const opt = { sizes: [16, 20, 24, 32], zoom: 160, dpr: 1, grid: false, rtl: false, title: "", out: "", cols: 1 }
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
  else inputs.push(a)
}
if (!opt.out || inputs.length === 0) {
  console.error("usage: render-sheet.mjs --out sheet.png [--sizes 16,20,24,32] [--zoom 160] [--dpr 1] [--grid] [--rtl] [--cols N] [--title T] <svg|dir>...")
  process.exit(2)
}

const files = []
for (const p of inputs) {
  const abs = resolve(p)
  if (statSync(abs).isDirectory()) {
    for (const f of readdirSync(abs).sort()) if (f.endsWith(".svg")) files.push(join(abs, f))
  } else files.push(abs)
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

const outAbs = resolve(opt.out)
mkdirSync(dirname(outAbs), { recursive: true })
const dir = mkdtempSync(join(tmpdir(), "oil-sheet-"))
const page = join(dir, "sheet.html")
writeFileSync(page, html)
const perRow = Math.max(opt.zoom + 22, Math.max(...opt.sizes) + 50)
const rowsPerCol = Math.ceil(files.length / opt.cols)
const cellWidth = opt.sizes.reduce((a, b) => a + b + 18, 0) + 20
const rtlWidth = opt.rtl ? 260 : 0
const rowWidth = 190 + 2 * cellWidth + rtlWidth + (opt.zoom || 0) + 84
const width = Math.ceil(48 + opt.cols * rowWidth + (opt.cols - 1) * 32)
const height = Math.ceil(80 + rowsPerCol * perRow)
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
console.log(`${outAbs} (${files.length} glyphs, ${width}x${height} @${opt.dpr}x)`)
