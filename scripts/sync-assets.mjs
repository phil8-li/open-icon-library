#!/usr/bin/env node
// Regenerates the derived glyph assets from the SVG sources so a redraw is a
// one-file edit followed by `node scripts/sync-assets.mjs`.
//
//   svg/<name>.svg          -> icons.json `svg`, sprite.svg symbol, drawings.mjs master
//   svg/compact/<name>.svg  -> icons.json `compactSvg`, drawings.mjs compact master
//
// Output is deterministic: catalog, sprite and drawings keep their existing
// order and formatting, so running the script on an unchanged tree is a no-op.
//
// Options
//   --check                 exit 1 (writing nothing) when any derived file is stale
//   --authored a,b,...      re-attribute redrawn Lucide glyphs as original work:
//                           source "authored", set "lucide" -> "core", drop the
//                           `upstream` block and flip the coverage.json source.
//
// Guard: a glyph whose catalog source is still "lucide" may not change shape
// relative to git HEAD unless it is listed in --authored (redraws must be
// re-attributed, and Lucide drawings must otherwise stay as published).

import { execFileSync } from "node:child_process"
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { join } from "node:path"

const root = fileURLToPath(new URL("../", import.meta.url))
const path = (...parts) => join(root, ...parts)
const read = (file) => readFileSync(path(file), "utf8")

const args = process.argv.slice(2)
const check = args.includes("--check")
const authoredIndex = args.indexOf("--authored")
const authored = new Set(authoredIndex >= 0 ? (args[authoredIndex + 1] ?? "").split(",").filter(Boolean) : [])

const fail = (message) => {
  console.error(`sync-assets: ${message}`)
  process.exit(1)
}

// ---------------------------------------------------------------- SVG parsing

function parseSvg(xml, label) {
  const stack = [{ tag: "#root", attrs: [], children: [] }]
  const token = /<!--[\s\S]*?-->|<\/([\w:-]+)\s*>|<([\w:-]+)((?:\s+[\w:-]+\s*=\s*"[^"]*")*)\s*(\/?)>|([^<]+)/g
  let consumed = 0
  for (const match of xml.matchAll(token)) {
    if (match.index !== consumed) fail(`${label}: unparseable markup at offset ${consumed}`)
    consumed = match.index + match[0].length
    const [whole, closing, tag, attrText, selfClosing, text] = match
    if (whole.startsWith("<!--")) fail(`${label}: comments are not allowed in glyph sources`)
    if (text !== undefined) {
      if (text.trim()) fail(`${label}: text content is not supported ("${text.trim().slice(0, 20)}")`)
      continue
    }
    if (closing) {
      const node = stack.pop()
      if (node.tag !== closing) fail(`${label}: </${closing}> closes <${node.tag}>`)
      continue
    }
    const attrs = [...attrText.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)].map(([, key, value]) => [key, value])
    const node = { tag, attrs, children: [] }
    stack.at(-1).children.push(node)
    if (!selfClosing) stack.push(node)
  }
  if (consumed !== xml.length) fail(`${label}: unparseable markup at offset ${consumed}`)
  if (stack.length !== 1) fail(`${label}: unclosed <${stack.at(-1).tag}>`)
  const [svg, ...rest] = stack[0].children
  if (!svg || svg.tag !== "svg" || rest.length) fail(`${label}: expected a single root <svg>`)
  return svg
}

// React geometry: drop document-only root attributes, camelCase SVG attributes
// (data-* / aria-* stay hyphenated, as React expects).
const ROOT_ONLY = new Set(["xmlns", "width", "height", "style"])
const reactKey = (key) => /^(data|aria)-/.test(key) ? key : key.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
const reactAttrs = (attrs) => Object.fromEntries(attrs.map(([key, value]) => [reactKey(key), value]))
const reactNode = ({ tag, attrs, children }) => [tag, reactAttrs(attrs), children.map(reactNode)]
function reactMaster(svg) {
  return [reactAttrs(svg.attrs.filter(([key]) => !ROOT_ONLY.has(key))), svg.children.map(reactNode)]
}

// Sprite symbol: the file's root attributes minus xmlns/width/height, same body.
function spriteSymbol(name, markup) {
  const match = markup.match(/^<svg((?:\s+[\w:-]+="[^"]*")*)\s*>([\s\S]*)<\/svg>$/)
  if (!match) fail(`${name}: root <svg> must use double-quoted attributes`)
  const attrs = match[1].replace(/\s+(xmlns|width|height)="[^"]*"/g, "")
  return `<symbol id="icon-${name}"${attrs}>${match[2]}</symbol>`
}

// Markup-only cleanups (dropping an identity `<g transform="translate(0 0) scale(1)">`
// wrapper that repeats the root stroke width) keep the drawing, so they keep the
// Lucide attribution and pass the redraw guard.
function drawingOf(markup) {
  if (markup === undefined) return undefined
  const stroke = markup.match(/^<svg[^>]*\sstroke-width="([^"]*)"/)?.[1]
  let previous
  do {
    previous = markup
    markup = markup.replace(/<g transform="translate\((?:0|0\.0+) (?:0|0\.0+)\) scale\((?:1|1\.0+)\)"(?: stroke-width="([^"]*)")?>((?:(?!<\/?g[\s>])[\s\S])*)<\/g>/,
      (whole, width, body) => width === undefined || width === stroke ? body : whole)
  } while (markup !== previous)
  return markup
}

const drawingName = (name) => "drawing" + name.split("-").map(part => part[0].toUpperCase() + part.slice(1)).join("")

// ---------------------------------------------------------------- sources

const icons = JSON.parse(read("icons.json"))
const coverage = JSON.parse(read("coverage.json"))
const names = new Set(icons.map(icon => icon.name))

const sources = readdirSync(path("svg")).filter(file => file.endsWith(".svg")).map(file => file.slice(0, -4))
for (const name of sources) if (!names.has(name)) fail(`svg/${name}.svg has no icons.json entry (add name, set, aliases, source first)`)
const compactSources = existsSync(path("svg/compact"))
  ? readdirSync(path("svg/compact")).filter(file => file.endsWith(".svg")).map(file => file.slice(0, -4))
  : []
for (const name of compactSources) if (!names.has(name)) fail(`svg/compact/${name}.svg has no icons.json entry`)
for (const name of authored) {
  const icon = icons.find(entry => entry.name === name)
  if (!icon) fail(`--authored ${name}: unknown glyph`)
}

let headIcons = null
try {
  headIcons = new Map(JSON.parse(execFileSync("git", ["show", "HEAD:icons.json"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 }))
    .map(icon => [icon.name, icon]))
} catch {
  console.warn("sync-assets: git HEAD unavailable; skipping the Lucide redraw guard")
}

// ---------------------------------------------------------------- icons.json + coverage.json

for (const icon of icons) {
  const file = `svg/${icon.name}.svg`
  if (!existsSync(path(file))) fail(`${icon.name}: missing ${file}`)
  icon.svg = read(file).trim()
  const compactFile = `svg/compact/${icon.name}.svg`
  if (existsSync(path(compactFile))) icon.compactSvg = read(compactFile).trim()
  else delete icon.compactSvg

  if (authored.has(icon.name) && icon.source === "lucide") {
    icon.source = "authored"
    if (icon.set === "lucide") icon.set = "core"
    delete icon.upstream
  }
  const before = headIcons?.get(icon.name)
  if (icon.source === "lucide" && before && (drawingOf(before.svg) !== drawingOf(icon.svg) || drawingOf(before.compactSvg) !== drawingOf(icon.compactSvg))) {
    fail(`${icon.name} is a Lucide drawing but its SVG changed; redraw it as original work and pass --authored ${icon.name}`)
  }
}
const sourceByName = new Map(icons.map(icon => [icon.name, icon.source]))
for (const row of coverage) {
  if (row.asset && authored.has(row.asset) && row.source === "lucide") row.source = sourceByName.get(row.asset)
}

// ---------------------------------------------------------------- sprite.svg

const spriteLines = read("sprite.svg").split("\n")
const spriteOrder = spriteLines.map(line => line.match(/^\s*<symbol id="icon-([^"]+)"/)?.[1]).filter(Boolean)
for (const name of spriteOrder) if (!names.has(name)) fail(`sprite.svg has a symbol for unknown glyph ${name}`)
const spriteNames = [...spriteOrder, ...icons.map(icon => icon.name).filter(name => !spriteOrder.includes(name))]
const byName = new Map(icons.map(icon => [icon.name, icon]))
const sprite = [
  `<svg xmlns="http://www.w3.org/2000/svg">`,
  ...spriteNames.map(name => `  ${spriteSymbol(name, byName.get(name).svg)}`),
  `</svg>`,
  ``,
].join("\n")

// ---------------------------------------------------------------- drawings.mjs

const drawingsSource = read("drawings.mjs")
const byDrawing = new Map(icons.map(icon => [drawingName(icon.name), icon]))
const drawingOrder = [...drawingsSource.matchAll(/^export const (\w+) = /gm)].map(match => match[1])
for (const name of drawingOrder) if (!byDrawing.has(name)) fail(`drawings.mjs exports ${name} for an unknown glyph`)
const withReact = icons.filter(icon => icon.aliases.length > 0).map(icon => drawingName(icon.name))
const drawingNames = [...drawingOrder.filter(name => byDrawing.get(name).aliases.length > 0),
  ...withReact.filter(name => !drawingOrder.includes(name))]
const drawings = drawingNames.map(name => {
  const icon = byDrawing.get(name)
  const master = reactMaster(parseSvg(icon.svg, `svg/${icon.name}.svg`))
  const compact = icon.compactSvg ? reactMaster(parseSvg(icon.compactSvg, `svg/compact/${icon.name}.svg`)) : null
  return `export const ${name} = ${JSON.stringify([master, compact], null, 2)}\n`
}).join("")

// ---------------------------------------------------------------- write

const outputs = {
  "icons.json": JSON.stringify(icons, null, 2) + "\n",
  "coverage.json": JSON.stringify(coverage, null, 2) + "\n",
  "sprite.svg": sprite,
  "drawings.mjs": drawings,
}
const stale = Object.entries(outputs).filter(([file, text]) => read(file) !== text).map(([file]) => file)
if (check) {
  if (stale.length) fail(`stale: ${stale.join(", ")} (run node scripts/sync-assets.mjs)`)
  console.log("sync-assets: all derived assets are up to date")
} else {
  for (const file of stale) writeFileSync(path(file), outputs[file])
  console.log(stale.length ? `sync-assets: updated ${stale.join(", ")}` : "sync-assets: no changes")
}
