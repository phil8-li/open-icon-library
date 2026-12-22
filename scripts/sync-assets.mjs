#!/usr/bin/env node
// Regenerates the derived glyph assets from the SVG sources so a redraw is a
// one-file edit followed by `node scripts/sync-assets.mjs`.
//
//   svg/<name>.svg          -> icons.json `svg`, sprite.svg symbol, drawings.mjs master
//   svg/compact/<name>.svg  -> icons.json `compactSvg`, drawings.mjs compact master
//
//   icons.json aliases/rtl -> icons/*.mjs, icons/*.d.mts, react.mjs, react.d.mts
//
// The catalog controls React export order. Keep the existing sprite order.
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
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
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
const defaults = {
  viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round",
}
function reactNode({ tag, attrs, children }) {
  const node = [tag, reactAttrs(attrs)]
  if (children.length) node.push(children.map(reactNode))
  return node
}
function reactMaster(svg) {
  const attrs = reactAttrs(svg.attrs.filter(([key]) => !ROOT_ONLY.has(key)))
  // A missing stroke is not a default stroke. Only elide the entire exact set.
  const standard = Object.keys(attrs).length === Object.keys(defaults).length &&
    Object.entries(defaults).every(([key, value]) => attrs[key] === value)
  return [standard ? null : attrs, svg.children.map(reactNode)]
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
if (names.size !== icons.length) fail("duplicate glyph name")
const exports = new Set()
for (const { name, aliases, rtl } of icons) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) fail(`invalid glyph name: ${name}`)
  if (!aliases.length) fail(`${name}: expected at least one React alias`)
  if (rtl !== undefined && rtl !== true) fail(`${name}: rtl must be true or omitted`)
  for (const alias of aliases) {
    if (!/^[A-Z][A-Za-z0-9]*$/.test(alias) || exports.has(alias)) fail(`${name}: invalid or duplicate export ${alias}`)
    exports.add(alias)
  }
}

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
  if (row.asset) {
    if (!sourceByName.has(row.asset)) fail(`coverage.json: unknown asset ${row.asset}`)
    row.source = sourceByName.get(row.asset)
  }
}

// ---------------------------------------------------------------- sprite.svg

const spriteLines = existsSync(path("sprite.svg")) ? read("sprite.svg").split("\n") : []
const spriteOrder = spriteLines.map(line => line.match(/^\s*<symbol id="icon-([^"]+)"/)?.[1]).filter(Boolean)
if (new Set(spriteOrder).size !== spriteOrder.length) fail("sprite.svg has duplicate symbols")
for (const name of spriteOrder) if (!names.has(name)) fail(`sprite.svg has a symbol for unknown glyph ${name}`)
const spriteNames = [...spriteOrder, ...icons.map(icon => icon.name).filter(name => !spriteOrder.includes(name))]
const byName = new Map(icons.map(icon => [icon.name, icon]))
const sprite = [
  `<svg xmlns="http://www.w3.org/2000/svg">`,
  ...spriteNames.map(name => `  ${spriteSymbol(name, byName.get(name).svg)}`),
  `</svg>`,
  ``,
].join("\n")

// ---------------------------------------------------------------- React

const generated = "// Generated by scripts/sync-assets.mjs.\n"
const modules = {}
const drawings = []
const barrel = []
for (const { name, svg, compactSvg, aliases, rtl } of icons) {
  const master = reactMaster(parseSvg(svg, `svg/${name}.svg`))
  const drawing = [master]
  if (compactSvg) drawing.push(reactMaster(parseSvg(compactSvg, `svg/compact/${name}.svg`)))
  const data = JSON.stringify(drawing)
  drawings.push(`export const ${drawingName(name)} = ${data}\n`)

  // Select at generation time so a flat icon doesn't pull in the general renderer.
  const [root, nodes] = master
  const simple = !root && !compactSvg && !rtl && nodes.every(([, attrs, children]) => !children && attrs.strokeWidth === undefined)
  const factory = simple ? "createSimpleIcon" : "createIcon"
  const [primary, ...other] = aliases
  const named = aliases.join(", ")
  modules[`icons/${name}.mjs`] = generated +
    `import { ${factory} } from "../create-icon.mjs"\n\n` +
    `export const ${primary} = /* @__PURE__ */ ${factory}("${name}", ${data}${rtl ? ", true" : ""})\n` +
    other.map(alias => `export { ${primary} as ${alias} }\n`).join("") +
    `export default ${primary}\n`
  modules[`icons/${name}.d.mts`] = generated +
    `export { ${primary} as default, ${named} } from "../react.mjs"\n`
  barrel.push(`export { ${named} } from "./icons/${name}.mjs"\n`)
}
const declarations = generated + `import type { ForwardRefExoticComponent, RefAttributes, SVGProps } from "react"

export type IconProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  size?: number | string
  absoluteStrokeWidth?: boolean
  rtl?: boolean
}
export type LucideIcon = ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>

` + [...exports].map(alias => `export declare const ${alias}: LucideIcon\n`).join("")

// ---------------------------------------------------------------- write

const outputs = {
  "icons.json": JSON.stringify(icons, null, 2) + "\n",
  "coverage.json": JSON.stringify(coverage, null, 2) + "\n",
  "sprite.svg": sprite,
  "drawings.mjs": generated + drawings.join(""),
  "react.mjs": generated + barrel.join(""),
  "react.d.mts": declarations,
  ...modules,
}
if (existsSync(path("icons"))) {
  for (const file of readdirSync(path("icons"))) {
    if (!modules[`icons/${file}`]) fail(`unexpected file icons/${file}; remove stale modules before publishing`)
  }
}
const stale = Object.entries(outputs).filter(([file, text]) => !existsSync(path(file)) || read(file) !== text).map(([file]) => file)
if (check) {
  if (stale.length) fail(`stale: ${stale.join(", ")} (run node scripts/sync-assets.mjs)`)
  console.log("sync-assets: all derived assets are up to date")
} else {
  mkdirSync(path("icons"), { recursive: true })
  for (const file of stale) writeFileSync(path(file), outputs[file])
  console.log(stale.length ? `sync-assets: updated ${stale.join(", ")}` : "sync-assets: no changes")
}
