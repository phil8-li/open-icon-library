// One icon, one record. A folder catalog/<id>/ holds everything that a person writes about an icon:
//
//   icon.json     names, credit, meaning and the place of the story
//   icon.svg      the primary drawing
//   icon-16.svg   the drawing for 16 px and below, only where there is one
//   story.mjs     the animation story
//   program.mjs   optional icon program source that compiles to icon.svg / icon-16.svg
//
// readRecords() checks the folders. renderSources() turns them into svg/, svg/compact/, icons.json, semantics.json,
// site/engine/stories/ and the category list of site/catalog-meta.mjs. It is pure: no file, no clock, no git.
// scripts/sync-assets.mjs calls both, and derives the sprite and the React files from the same records.
// catalog/ is not in the package archive. docs/ARCHITECTURE.md shows the data flow.

import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import ts from "typescript"
import * as builders from "../site/engine/story-builders.mjs"
import { playStory, withStoryDOM } from "./lib/story-node.mjs"
import { join } from "node:path"

export const CATALOG_DIR = "catalog"
const STORIES_OPEN = "export const STORIES = {\n"
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/
const REACT_NAME = /^[A-Z][A-Za-z0-9]*$/
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value)

// The published key order. A new key belongs in the right place here and in docs/API.md.
const RECORD_KEYS = ["set", "aliases", "source", "upstream", "rtl", "meaning", "story"]
const UPSTREAM_KEYS = ["icon", "version", "sha256", "changes"]
const MEANING_KEYS = ["title", "category", "actions", "objects", "states", "intents", "label", "avoid", "variants", "sameAs"]
const STORY_KEYS = ["group", "order"]
const SEMANTIC_KEYS = ["title", "category", "actions", "objects", "states", "intents", "label", "direction", "avoid", "variants", "sameAs"]

export class RecordError extends Error {
  constructor(problems) {
    super(problems.join("\n"))
    this.name = "RecordError"
    this.code = "RECORD_INVALID"
    this.problems = problems
  }
}

// ---------------------------------------------------------------- read and check

/** Splits story.mjs into the names that it imports and the source block of its one story. */
export function parseStory(text, id) {
  const importLine = /^import \{([^}]*)\} from "[^"]*\/story-builders\.mjs";?\n/
  const imports = []
  let rest = text.replaceAll("\r\n", "\n")
  for (let match = rest.match(importLine); match; match = rest.match(importLine)) {
    imports.push(...match[1].split(",").map((name) => name.trim()).filter(Boolean))
    rest = rest.slice(match[0].length)
  }
  const body = rest.match(/^\n*export default \{\n([\s\S]*?)\n\};?\n*$/)
  if (!body) return { problem: `must be "export default {", one story and "}". Only an import from story-builders.mjs may stand above it` }
  // Parse without evaluating helpers. Object.keys would also hide duplicate keys.
  const file = ts.createSourceFile("story.mjs", rest, ts.ScriptTarget.Latest, true)
  const statement = file.statements[0]
  const object = ts.isExportAssignment(statement) && statement.expression
  const properties = object && ts.isObjectLiteralExpression(object) && object.properties
  const entry = properties?.[0]
  if (file.parseDiagnostics.length || file.statements.length !== 1 || properties?.length !== 1 ||
      !ts.isPropertyAssignment(entry) || entry.name.text !== id || file.getLineAndCharacterOfPosition(entry.getStart()).character !== 2) {
    return { problem: `must hold one story with the key "${id}", indented by 2 spaces` }
  }
  return { imports, block: body[1] }
}

function checkRecord(id, json, { categories, groups }) {
  const problems = []
  const file = `${CATALOG_DIR}/${id}/icon.json`
  const bad = (problem) => problems.push(`${file}: ${problem}`)
  const known = (value, keys, where) => {
    if (!isObject(value)) { bad(`${where} must be an object`); return false }
    for (const key of Object.keys(value)) if (!keys.includes(key)) bad(`unknown key "${where === "the record" ? "" : `${where}.`}${key}"`)
    return true
  }
  const text = (value, where) => { if (typeof value !== "string" || !value.trim()) bad(`${where} must be a text`) }
  const words = (value, where) => {
    if (!Array.isArray(value) || value.some((word) => typeof word !== "string" || !word.trim())) bad(`${where} must be a list of texts`)
  }

  if (!known(json, RECORD_KEYS, "the record")) return problems
  text(json.set, "set")
  if (!["authored", "lucide"].includes(json.source)) bad('source must be "authored" or "lucide"')
  if (!Array.isArray(json.aliases) || !json.aliases.length) bad("expected at least one React alias in aliases")
  else for (const alias of json.aliases) if (typeof alias !== "string" || !REACT_NAME.test(alias)) bad(`invalid React alias ${JSON.stringify(alias)}`)
  if (json.rtl !== undefined && json.rtl !== true) bad("rtl must be true or omitted")
  if (json.upstream !== undefined) known(json.upstream, UPSTREAM_KEYS, "upstream")
  if (known(json.meaning, MEANING_KEYS, "meaning")) {
    const { title, category, actions, objects, states, intents, label, avoid } = json.meaning
    text(title, "meaning.title")
    text(label, "meaning.label")
    if (typeof category !== "string" || !Object.hasOwn(categories, category)) bad(`meaning.category must be one of ${Object.keys(categories).join(", ")}`)
    words(actions, "meaning.actions")
    words(objects, "meaning.objects")
    words(intents, "meaning.intents")
    if (states !== undefined) words(states, "meaning.states")
    if (avoid !== undefined && (!Array.isArray(avoid) || !avoid.length)) bad("meaning.avoid must be a list with an entry, or omitted")
  }
  if (known(json.story, STORY_KEYS, "story")) {
    if (!groups.includes(json.story.group)) bad(`story.group must be one of ${groups.join(", ")}`)
    if (json.story.order !== undefined && !(Number.isInteger(json.story.order) && json.story.order > 0)) bad("story.order must be a whole number from 1, or omitted")
  }
  return problems
}

/**
 * Reads catalog/ below rootDir. Records come back sorted by id. Throws a RecordError that names each wrong file.
 */
export function readRecords(rootDir) {
  const at = (...parts) => join(rootDir, CATALOG_DIR, ...parts)
  if (!existsSync(at("_catalog.json"))) {
    throw new RecordError([`${CATALOG_DIR}/ is missing. It holds the only source of each icon. Work in a git clone; the package archive does not contain it`])
  }
  const { schemaVersion, categories } = JSON.parse(readFileSync(at("_catalog.json"), "utf8"))
  if (schemaVersion !== 1 || !isObject(categories)) throw new RecordError([`${CATALOG_DIR}/_catalog.json: expected schemaVersion 1 and categories`])
  const groups = new Map(readdirSync(at("_stories")).filter((file) => file.endsWith(".head.mjs")).sort(cmp)
    .map((file) => [file.slice(0, -".head.mjs".length), readFileSync(at("_stories", file), "utf8")]))
  const problems = []
  const records = []
  const entries = readdirSync(at(), { withFileTypes: true }).filter(({ name }) => !name.startsWith("_") && !name.startsWith("."))
  for (const entry of entries.sort((a, b) => cmp(a.name, b.name))) {
    const id = entry.name
    const folder = `${CATALOG_DIR}/${id}`
    if (!entry.isDirectory() || !ID.test(id)) {
      problems.push(`${folder}: expected a folder with an id such as "arrow-left"`)
      continue
    }
    const files = readdirSync(at(id)).filter((file) => !file.startsWith("."))
    const missing = ["icon.json", "icon.svg", "story.mjs"].filter((file) => !files.includes(file))
    const extra = files.filter((file) => !["icon.json", "icon.svg", "icon-16.svg", "story.mjs", "program.mjs"].includes(file))
    if (missing.length) problems.push(`${folder}: missing ${missing.join(", ")}`)
    if (extra.length) problems.push(`${folder}: unexpected ${extra.join(", ")}`)
    if (missing.length) continue

    let json
    try {
      json = JSON.parse(readFileSync(at(id, "icon.json"), "utf8"))
    } catch (error) {
      problems.push(`${folder}/icon.json: ${error.message}`)
      continue
    }
    const wrong = checkRecord(id, json, { categories, groups: [...groups.keys()] })
    const story = parseStory(readFileSync(at(id, "story.mjs"), "utf8"), id)
    if (story.problem) wrong.push(`${folder}/story.mjs: ${story.problem}`)
    problems.push(...wrong)
    if (wrong.length) continue

    for (const name of story.imports) if (!Object.hasOwn(builders, name)) problems.push(`${folder}/story.mjs: story-builders.mjs has no export "${name}"`)
    const drawing = file => {
      const svg = readFileSync(at(id, file), "utf8").trim()
      if (!svg) problems.push(`${folder}/${file}: expected a non-empty drawing`)
      return svg
    }
    records.push({
      id,
      ...json,
      svg: drawing("icon.svg"),
      ...(files.includes("icon-16.svg") ? { compactSvg: drawing("icon-16.svg") } : {}),
      storyImports: story.imports,
      storyBlock: story.block,
    })
  }

  const owner = new Map()
  const place = new Map()
  for (const { id, aliases, story } of records) {
    for (const alias of aliases) {
      if (owner.has(alias)) problems.push(`${CATALOG_DIR}/${id}/icon.json: duplicate React alias ${alias}, also in ${owner.get(alias)}`)
      owner.set(alias, id)
    }
    if (story.order === undefined) continue
    const key = `${story.group} ${story.order}`
    if (place.has(key)) problems.push(`${CATALOG_DIR}/${id}/icon.json: story.order ${story.order} is taken by ${place.get(key)}. Omit it to place the story by id`)
    place.set(key, id)
  }
  if (problems.length) throw new RecordError(problems)
  withStoryDOM(() => {
    for (const [group, head] of groups) {
      const members = records.filter(record => record.story.group === group)
      // Evaluate the same group scope as the generated module before writing any files.
      const source = storyFile(head, members, records.length)
        .replace(BUILDER_IMPORT, "const {$1} = builders;")
        .replace(STORIES_OPEN, "return {\n")
      try {
        const stories = new Function("builders", '"use strict";\n' + source)(builders)
        for (const { id, svg } of members) {
          try {
            playStory(stories[id], svg)
          } catch (error) {
            problems.push(`${CATALOG_DIR}/${id}/story.mjs: ${error.message}`)
          }
        }
      } catch (error) {
        problems.push(`${CATALOG_DIR}/_stories/${group}.head.mjs: ${error.message}`)
      }
    }
  })
  if (problems.length) throw new RecordError(problems)
  return { categories, groups, records }
}

// ---------------------------------------------------------------- render

const pick = (keys, from) => Object.fromEntries(keys.filter((key) => from[key] !== undefined).map((key) => [key, from[key]]))

/** One row of icons.json. */
export function iconRow({ id, set, aliases, source, svg, upstream, rtl, compactSvg }) {
  return {
    name: id, set, aliases, source, svg,
    ...(upstream ? { upstream: pick(UPSTREAM_KEYS, upstream) } : {}),
    ...(rtl ? { rtl } : {}),
    ...(compactSvg ? { compactSvg } : {}),
  }
}

/** One entry of semantics.json, without the comma that follows it. */
export function semanticEntry({ id, meaning, rtl }) {
  const entry = pick(SEMANTIC_KEYS, { ...meaning, ...(rtl ? { direction: "mirror" } : {}) })
  const lines = Object.entries(entry).map(([key, value]) => key === "avoid"
    ? `      "avoid": [\n${value.map((row) => `        ${JSON.stringify(row)}`).join(",\n")}\n      ]`
    : `      ${JSON.stringify(key)}: ${JSON.stringify(value)}`)
  return `    ${JSON.stringify(id)}: {\n${lines.join(",\n")}\n    }`
}

/** Stories with an order come first, by that number. The others follow, by id. */
const placed = (records) => [...records].sort((a, b) =>
  a.story.order === b.story.order ? cmp(a.id, b.id) : (a.story.order ?? Infinity) - (b.story.order ?? Infinity))

const BUILDER_IMPORT = /^import \{([^}]*)\} from "\.\.\/story-builders\.mjs";$/m

function storyFile(head, records, iconCount) {
  // Each story may bring helpers that the head does not import yet.
  const wanted = [...new Set(records.flatMap((record) => record.storyImports))]
  const text = head.replace(BUILDER_IMPORT, (whole, list) => {
    const have = list.split(",").map((name) => name.trim()).filter(Boolean)
    const more = wanted.filter((name) => !have.includes(name))
    if (!more.length) return whole
    return `import {\n${[...have, ...more].sort(cmp).map((name) => `  ${name},\n`).join("")}} from "../story-builders.mjs";`
  }).replaceAll("{{groupCount}}", String(records.length)).replaceAll("{{iconCount}}", String(iconCount))
  return `${text.trimEnd()}\n\n${STORIES_OPEN}${placed(records).map(({ storyBlock }) => `  ...{\n${storyBlock}\n  },`).join("\n\n")}\n};\n`
}

function categoryList(categories, records) {
  return Object.entries(categories).map(([id, title]) => [title, records.filter((record) => record.meaning.category === id)])
    .filter(([, members]) => members.length)
    .map(([title, members]) => `  // ${title}\n${members.map((record) => `  ${JSON.stringify(record.id)}: ${JSON.stringify(record.meaning.category)},\n`).join("")}`)
    .join("\n")
}

/**
 * Every source file that the records own, as Map<path, { text, from }>. `from` names the file to edit.
 * catalogMeta is the current text of site/catalog-meta.mjs: only the body of CATEGORY_BY_NAME comes from the records.
 */
export function renderSources({ categories, groups, records }, { catalogMeta }) {
  const out = new Map()
  const put = (path, text, from) => out.set(path, { text, from })
  for (const { id, svg, compactSvg } of records) {
    put(`svg/${id}.svg`, `${svg}\n`, `${CATALOG_DIR}/${id}/icon.svg`)
    if (compactSvg) put(`svg/compact/${id}.svg`, `${compactSvg}\n`, `${CATALOG_DIR}/${id}/icon-16.svg`)
  }
  put("icons.json", `${JSON.stringify(records.map(iconRow), null, 2)}\n`, `${CATALOG_DIR}/<id>/`)
  put("semantics.json", `{\n  "schemaVersion": 1,\n  "categories": ${JSON.stringify(categories, null, 2).replaceAll("\n", "\n  ")},\n  "icons": {\n${records.map(semanticEntry).join(",\n")}\n  }\n}\n`, `${CATALOG_DIR}/<id>/icon.json`)
  for (const [group, head] of groups) {
    put(`site/engine/stories/${group}.mjs`, storyFile(head, records.filter((record) => record.story.group === group), records.length), `${CATALOG_DIR}/<id>/story.mjs`)
  }
  const open = "export const CATEGORY_BY_NAME = {\n"
  const from = catalogMeta.indexOf(open)
  const to = catalogMeta.indexOf("\n};\n", from)
  if (from < 0 || to < 0) throw new RecordError(["site/catalog-meta.mjs: CATEGORY_BY_NAME is missing"])
  put("site/catalog-meta.mjs", `${catalogMeta.slice(0, from + open.length)}${categoryList(categories, records)}${catalogMeta.slice(to + 1)}`, `${CATALOG_DIR}/<id>/icon.json`)
  return out
}

// ---------------------------------------------------------------- write

/** icon.json as a person would write it: a list of texts stays on one line. */
export function formatRecordJson(record) {
  const flat = (value) => Array.isArray(value) ? `[${value.map(flat).join(", ")}]`
    : isObject(value) ? `{ ${Object.entries(value).map(([key, item]) => `${JSON.stringify(key)}: ${flat(item)}`).join(", ")} }`
    : JSON.stringify(value)
  const print = (value, indent) => {
    if (isObject(value)) return `{\n${Object.entries(value).map(([key, item]) => `${indent}  ${JSON.stringify(key)}: ${print(item, `${indent}  `)}`).join(",\n")}\n${indent}}`
    if (Array.isArray(value) && value.some(isObject)) return `[\n${value.map((item) => `${indent}  ${flat(item)}`).join(",\n")}\n${indent}]`
    return flat(value)
  }
  const { meaning, upstream, story } = record
  return `${print(pick(RECORD_KEYS, {
    ...record,
    ...(upstream ? { upstream: pick(UPSTREAM_KEYS, upstream) } : {}),
    meaning: pick(MEANING_KEYS, meaning),
    story: pick(STORY_KEYS, story),
  }), "")}\n`
}

/** Writes catalog/<id>/icon.json. sync-assets.mjs needs it for --authored and --modified. */
export function writeRecordJson(rootDir, record) {
  writeFileSync(join(rootDir, CATALOG_DIR, record.id, "icon.json"), formatRecordJson(record))
}
