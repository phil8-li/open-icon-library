#!/usr/bin/env node
// Generates every file that comes from the icon records in catalog/, so that a new or changed icon is an edit of one
// folder, followed by `node scripts/sync-assets.mjs`.
//
//   catalog/<id>/  -> svg/, svg/compact/, icons.json, semantics.json, site/engine/stories/, the categories of
//                     site/catalog-meta.mjs (see build-from-records.mjs)
//                  -> sprite.svg, icons/*.mjs, icons/*.d.mts, react.mjs, react.d.mts, `source` in coverage.json
//
// The order of the ids controls both sprite and React export order.
//
// Options
//   --check                 exit 1 (writing nothing) when any derived file is stale
//   --authored a,b,...      re-attribute redrawn Lucide glyphs as original work:
//                           source "authored", set "lucide" -> "core", drop the
//                           `upstream` block and flip the coverage.json source.
//   --modified a,b,...      keep Lucide attribution on adjusted drawings and
//                           record `upstream.changes` ("primary" and/or "compact").
//   Both options change catalog/<id>/icon.json.
//
// Guard: a glyph whose record still says "lucide" may not change shape
// relative to the last closed release in history.json unless it is listed in
// --authored or --modified (or already declares the changed part in upstream.changes).

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs"
import { writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { SPRITE_ROOT, spriteSymbol } from "../sprite.mjs"
import { iconRow, readRecords, renderSources, writeRecordJson } from "./build-from-records.mjs"
import { deprecatedIcons, drawingDigest, lastClosedRelease } from "./build-history.mjs"

const root = fileURLToPath(new URL("../", import.meta.url))
const path = (...parts) => join(root, ...parts)
const read = (file) => readFileSync(path(file), "utf8")

const args = process.argv.slice(2)
const check = args.includes("--check")
const flagList = (flag) => {
  const out = new Set()
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === flag) {
      for (const part of (args[i + 1] ?? "").split(",")) {
        const trimmed = part.trim()
        if (trimmed) out.add(trimmed)
      }
      i += 1
    }
  }
  return out
}
const authored = flagList("--authored")
const modified = flagList("--modified")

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

// ---------------------------------------------------------------- sources

let catalog
try {
  catalog = readRecords(root)
} catch (error) {
  fail(error.message.replaceAll("\n", "\nsync-assets: "))
}
const { records } = catalog
const names = new Set(records.map((record) => record.id))
const coverage = JSON.parse(read("coverage.json"))

for (const name of authored) {
  if (modified.has(name)) fail(`${name}: cannot pass in both --authored and --modified`)
  if (!names.has(name)) fail(`--authored ${name}: unknown glyph`)
}
for (const name of modified) {
  const icon = records.find(entry => entry.id === name)
  if (!icon) fail(`--modified ${name}: unknown glyph`)
  if (icon.source !== "lucide") fail(`--modified ${name}: only Lucide glyphs can record upstream.changes`)
}

if (!existsSync(path("history.json"))) {
  fail("history.json is missing; cannot verify Lucide drawing provenance")
}
const history = JSON.parse(read("history.json"))
const closed = lastClosedRelease(history)
let deprecated
try {
  deprecated = deprecatedIcons(history.releases, names)
} catch (error) {
  fail(error.message)
}

// ---------------------------------------------------------------- credit

const credit = (record) => JSON.stringify([record.set, record.source, record.upstream])
const edited = []
for (const icon of records) {
  const before = credit(icon)
  if (authored.has(icon.id) && icon.source === "lucide") {
    icon.source = "authored"
    if (icon.set === "lucide") icon.set = "core"
    delete icon.upstream
  }

  // A 16 px master that is gone cannot be a changed part.
  if (!icon.compactSvg && icon.upstream?.changes?.includes("compact")) {
    icon.upstream.changes = icon.upstream.changes.filter((part) => part !== "compact")
    if (!icon.upstream.changes.length) delete icon.upstream.changes
  }

  if (icon.source === "lucide" && closed) {
    const closedPrimary = closed.state.get(icon.id)
    if (closedPrimary !== undefined) {
      const closedCompact = closed.state.get(`${icon.id}@16`)
      const currentPrimary = drawingDigest(icon.svg)
      const currentCompact = icon.compactSvg ? drawingDigest(icon.compactSvg) : undefined
      const changedParts = []
      if (currentPrimary !== closedPrimary) changedParts.push("primary")
      if (currentCompact !== undefined && currentCompact !== closedCompact) changedParts.push("compact")

      if (changedParts.length > 0) {
        if (modified.has(icon.id) && !check) {
          if (!icon.upstream || typeof icon.upstream !== "object") {
            fail(`${icon.id}: missing upstream metadata for --modified`)
          }
          const prev = Array.isArray(icon.upstream.changes) ? icon.upstream.changes : []
          icon.upstream.changes = ["primary", "compact"].filter(
            (part) => prev.includes(part) || changedParts.includes(part),
          )
        } else {
          const declared = Array.isArray(icon.upstream?.changes) ? icon.upstream.changes : []
          const missing = changedParts.filter((part) => !declared.includes(part))
          if (missing.length > 0) {
            fail(
              `${icon.id} is a Lucide drawing whose ${missing.join(" and ")} changed since ${closed.release.version}; ` +
              `pass --authored ${icon.id} to re-attribute or --modified ${icon.id} to record upstream.changes`,
            )
          }
        }
      }
    }
  }

  if (credit(icon) !== before) edited.push(icon)
}
if (check && edited.length) fail(`${edited.map((icon) => `catalog/${icon.id}/icon.json`).join(", ")}: the credit does not fit the drawings (run node scripts/sync-assets.mjs)`)
const sources = renderSources(catalog, { catalogMeta: read("site/catalog-meta.mjs") })
const icons = records.map(iconRow)
const sourceByName = new Map(icons.map(icon => [icon.name, icon.source]))
for (const row of coverage) {
  if (row.asset) {
    if (!sourceByName.has(row.asset)) fail(`coverage.json: unknown asset ${row.asset}`)
    row.source = sourceByName.get(row.asset)
  }
}

// ---------------------------------------------------------------- sprite.svg

const sprite = [
  SPRITE_ROOT,
  ...icons.map(icon => `  ${spriteSymbol(`icon-${icon.name}`, icon.svg)}`),
  `</svg>`,
  ``,
].join("\n")

// ---------------------------------------------------------------- React

const generated = "// Generated by scripts/sync-assets.mjs.\n"
const modules = {}
const barrel = []
for (const { name, svg, compactSvg, aliases, rtl } of icons) {
  const master = reactMaster(parseSvg(svg, `catalog/${name}/icon.svg`))
  const drawing = [master]
  if (compactSvg) drawing.push(reactMaster(parseSvg(compactSvg, `catalog/${name}/icon-16.svg`)))
  const data = JSON.stringify(drawing)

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
const primaryExport = new Map(icons.map(({ name, aliases }) => [name, aliases[0]]))
// An editor strikes out a name with this comment.
const deprecation = ({ use, reason }) => `/** @deprecated Use ${primaryExport.get(use) ?? use}. ${reason.trim()} */\n`
const declared = icons.flatMap(({ name, aliases }) =>
  aliases.map(alias => `${Object.hasOwn(deprecated, name) ? deprecation(deprecated[name]) : ""}export declare const ${alias}: LucideIcon\n`))
const declarations = generated + `import type { ForwardRefExoticComponent, RefAttributes, SVGProps } from "react"

export type IconProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  size?: number | string
  absoluteStrokeWidth?: boolean
  rtl?: boolean
}
export type LucideIcon = ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>

` + declared.join("")

// ---------------------------------------------------------------- write

const outputs = {
  ...Object.fromEntries([...sources].map(([file, { text }]) => [file, text])),
  "coverage.json": JSON.stringify(coverage, null, 2) + "\n",
  "sprite.svg": sprite,
  "react.mjs": generated + barrel.join(""),
  "react.d.mts": declarations,
  ...modules,
}

// Files of an icon that has no record any more. Delete only what this script wrote: a drawing that is not in the last
// icons.json is new work in the wrong place.
const last = new Map()
try {
  for (const { name, svg, compactSvg } of JSON.parse(read("icons.json"))) last.set(`svg/${name}.svg`, svg).set(`svg/compact/${name}.svg`, compactSvg)
} catch {
  // A missing or broken icons.json: then every such drawing counts as new work.
}
const orphans = ["svg", "svg/compact", "icons"].flatMap((dir) => existsSync(path(dir))
  ? readdirSync(path(dir), { withFileTypes: true }).filter((entry) => entry.isFile() && !entry.name.startsWith(".")).map((entry) => `${dir}/${entry.name}`)
  : []).filter((file) => !Object.hasOwn(outputs, file))
for (const file of orphans) {
  const ours = file.startsWith("icons/") ? read(file).startsWith(generated) : read(file).trim() === last.get(file)
  if (ours) continue
  if (!file.endsWith(".svg")) fail(`unexpected file ${file}; remove stale modules before publishing`)
  const id = file.split("/").at(-1).slice(0, -4)
  fail(`${file} has no record. Move it to catalog/${id}/${file.startsWith("svg/compact/") ? "icon-16.svg" : "icon.svg"}; CONTRIBUTING.md shows the other files of a record`)
}

const stale = Object.entries(outputs).filter(([file, text]) => !existsSync(path(file)) || read(file) !== text).map(([file]) => file)
if (check) {
  const reasons = [
    ...stale.map((file) => sources.has(file) ? `${file} differs from ${sources.get(file).from}` : file),
    ...orphans.map((file) => `${file} has no record`),
  ]
  if (reasons.length) fail(`stale: ${reasons.join(", ")} (edit catalog/, then run node scripts/sync-assets.mjs)`)
  console.log("sync-assets: all derived assets are up to date")
} else {
  // Do not overwrite work: a drawing that differs from its record and from the last icons.json was edited by hand.
  const byHand = stale.filter((file) => file.startsWith("svg/") && existsSync(path(file)) && read(file).trim() !== last.get(file))
  if (byHand.length) fail(byHand.map((file) => `${file} was edited by hand. Move the edit to ${sources.get(file).from}, or delete ${file} to drop it`).join("\nsync-assets: "))
  for (const icon of edited) writeRecordJson(root, icon)
  for (const dir of new Set(stale.map((file) => dirname(path(file))))) mkdirSync(dir, { recursive: true })
  // Each icon has four or more files. A virus scanner can hold every new file for a moment, so do not write one by one.
  const queue = [...stale]
  await Promise.all(Array.from({ length: 16 }, async () => {
    while (queue.length) {
      const file = queue.pop()
      await writeFile(path(file), outputs[file])
    }
  }))
  for (const file of orphans) rmSync(path(file))
  const changes = [
    ...(edited.length ? [`edited ${edited.map((icon) => `catalog/${icon.id}/icon.json`).join(", ")}`] : []),
    ...(stale.length ? [`updated ${stale.join(", ")}`] : []),
    ...(orphans.length ? [`removed ${orphans.join(", ")}`] : []),
  ]
  console.log(`sync-assets: ${changes.join("; ") || "no changes"}`)
}
