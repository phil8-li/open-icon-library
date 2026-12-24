#!/usr/bin/env node
// Maintains history.json: per-release drawing digests and deprecation/removal rules.
//
// Usage:
//   node scripts/build-history.mjs                      # update open release for package.json version
//   node scripts/build-history.mjs --check              # exit 1 if history.json is stale or invalid
//   node scripts/build-history.mjs --release YYYY-MM-DD # close the open release with a date
//
// The `deprecated` map of the open release is the one part that a person writes. See CONTRIBUTING.md, "Retire an icon".

import { createHash } from "node:crypto"
import { existsSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

// Markup-only cleanups (dropping an identity `<g transform="translate(0 0) scale(1)">`
// wrapper that repeats the root stroke width) keep the drawing, so they keep the
// same digest and Lucide attribution.
export function drawingOf(markup) {
  if (markup === undefined) return undefined
  const stroke = markup.match(/^<svg[^>]*\sstroke-width="([^"]*)"/)?.[1]
  let previous
  do {
    previous = markup
    markup = markup.replace(
      /<g transform="translate\((?:0|0\.0+) (?:0|0\.0+)\) scale\((?:1|1\.0+)\)"(?: stroke-width="([^"]*)")?>((?:(?!<\/?g[\s>])[\s\S])*)<\/g>/,
      (whole, width, body) => (width === undefined || width === stroke ? body : whole),
    )
  } while (markup !== previous)
  return markup
}

export function drawingDigest(markup) {
  const normalized = drawingOf(String(markup).trim())
  return createHash("sha256").update(normalized).digest("hex").slice(0, 16)
}

export function readCurrentDrawings(rootDir = ROOT) {
  const map = new Map()
  const primaryDir = join(rootDir, "svg")
  if (existsSync(primaryDir)) {
    for (const file of readdirSync(primaryDir).filter((f) => f.endsWith(".svg")).sort(cmp)) {
      const name = file.slice(0, -4)
      map.set(name, drawingDigest(readFileSync(join(primaryDir, file), "utf8")))
    }
  }
  const compactDir = join(rootDir, "svg", "compact")
  if (existsSync(compactDir)) {
    for (const file of readdirSync(compactDir).filter((f) => f.endsWith(".svg")).sort(cmp)) {
      const name = file.slice(0, -4)
      map.set(`${name}@16`, drawingDigest(readFileSync(join(compactDir, file), "utf8")))
    }
  }
  return map
}

export function foldReleases(releases, upToIndex = releases.length - 1) {
  const state = new Map()
  const deprecated = new Set()
  for (let i = 0; i <= upToIndex && i < releases.length; i += 1) {
    const rel = releases[i]
    for (const [k, v] of Object.entries(rel.added ?? {})) state.set(k, v)
    for (const [k, v] of Object.entries(rel.redrawn ?? {})) state.set(k, v)
    for (const k of rel.removed ?? []) state.delete(k)
    for (const k of Object.keys(rel.deprecated ?? {})) deprecated.add(k)
  }
  return { state, deprecated }
}

export function lastClosedRelease(history) {
  const releases = history?.releases ?? []
  let idx = -1
  for (let i = releases.length - 1; i >= 0; i -= 1) {
    if (releases[i].date !== null && releases[i].date !== undefined) {
      idx = i
      break
    }
  }
  if (idx < 0) return null
  const { state, deprecated } = foldReleases(releases, idx)
  return { release: releases[idx], index: idx, state, deprecated }
}

function sortedObject(entries) {
  const out = {}
  for (const [k, v] of [...entries].sort((a, b) => cmp(a[0], b[0]))) {
    out[k] = v
  }
  return out
}

function isValidIsoDate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false
  const [y, m, d] = str.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

function historyError(code, message) {
  const err = new Error(`${code}: ${message}`)
  err.code = code
  return err
}

/**
 * The deprecated icons that are still drawn, as `{ [id]: { use, reason } }`. A person writes these entries, and nobody can
 * change them after the release closes, so a wrong one in the open release stops here.
 */
export function deprecatedIcons(releases, names) {
  const bad = (id, problem) =>
    historyError("HISTORY_DEPRECATED", `"${id}" under "deprecated" in history.json ${problem}. Write { "use": "<id of the icon to use>", "reason": "<one line>" }.`)
  const all = Object.assign({}, ...releases.map((release) => release.deprecated))
  for (const release of releases) {
    if (release.date !== null) continue
    for (const [id, entry] of Object.entries(release.deprecated ?? {})) {
      if (!names.has(id)) throw bad(id, "is not the id of an icon")
      const { use, reason, ...rest } = entry ?? {}
      if (typeof use !== "string" || !names.has(use)) throw bad(id, `has no usable "use": ${JSON.stringify(use)} is not the id of an icon`)
      if (Object.hasOwn(all, use)) throw bad(id, `points at "${use}", which is deprecated too`)
      // The reason goes into a comment of react.d.mts.
      if (typeof reason !== "string" || !reason.trim() || /[\r\n]|\*\//.test(reason)) throw bad(id, 'has no usable "reason"')
      if (Object.keys(rest).length > 0) throw bad(id, `has the unknown field "${Object.keys(rest)[0]}"`)
    }
  }
  return Object.fromEntries(Object.entries(all).filter(([id]) => names.has(id)))
}

export function buildHistory(rootDir = ROOT, { check = false, releaseDate = null } = {}) {
  const pkgPath = join(rootDir, "package.json")
  const historyPath = join(rootDir, "history.json")
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"))
  const version = pkg.version
  if (!version || typeof version !== "string") {
    throw historyError("HISTORY_STALE", "package.json has no valid version string.")
  }
  if (!existsSync(historyPath)) {
    throw historyError("HISTORY_STALE", "history.json is missing. Restore history.json from source control.")
  }

  const rawHistory = readFileSync(historyPath, "utf8")
  const history = JSON.parse(rawHistory)
  if (history.schemaVersion !== 1 || !Array.isArray(history.releases)) {
    throw historyError("HISTORY_STALE", "history.json must have schemaVersion 1 and a releases array.")
  }

  const current = readCurrentDrawings(rootDir)
  const idx = history.releases.findIndex((r) => r.version === version)

  if (idx >= 0 && history.releases[idx].date !== null) {
    if (releaseDate) {
      throw historyError(
        "HISTORY_CLOSED",
        `${version} is already closed (${history.releases[idx].date}). Raise "version" in package.json.`,
      )
    }
    const { state: expected } = foldReleases(history.releases, idx)
    const changed = []
    for (const key of new Set([...expected.keys(), ...current.keys()])) {
      if (expected.get(key) !== current.get(key)) changed.push(key)
    }
    changed.sort(cmp)
    if (changed.length > 0) {
      throw historyError(
        "HISTORY_CLOSED",
        `${changed.join(", ")} changed after ${version} was released. Raise "version" in package.json.`,
      )
    }
    return { changed: false, version, closed: true, text: rawHistory }
  }

  const priorEnd = idx >= 0 ? idx - 1 : history.releases.length - 1
  for (let i = 0; i <= priorEnd; i += 1) {
    if (history.releases[i].date === null) {
      throw historyError(
        "HISTORY_STALE",
        `earlier release ${history.releases[i].version} is still open. Close it with --release YYYY-MM-DD before opening ${version}.`,
      )
    }
  }

  const { state: prior, deprecated: deprecatedBefore } = foldReleases(history.releases, priorEnd)
  const addedEntries = []
  const redrawnEntries = []
  const removed = []
  const undeprecated = []

  for (const [key, digest] of [...current.entries()].sort((a, b) => cmp(a[0], b[0]))) {
    if (!prior.has(key)) {
      addedEntries.push([key, digest])
    } else if (prior.get(key) !== digest) {
      redrawnEntries.push([key, digest])
    }
  }

  for (const key of [...prior.keys()].sort(cmp)) {
    if (!current.has(key)) {
      const isCompact = key.endsWith("@16")
      const base = isCompact ? key.slice(0, -3) : key
      const compactOnlyRollback = isCompact && current.has(base)
      if (!compactOnlyRollback && !deprecatedBefore.has(base) && !deprecatedBefore.has(key)) {
        undeprecated.push(key)
      }
      removed.push(key)
    }
  }

  if (undeprecated.length > 0) {
    throw historyError(
      "HISTORY_REMOVED",
      `${undeprecated.join(", ")} removed without a deprecation in an earlier release. Restore the SVG or deprecate in a closed release first.`,
    )
  }

  const existing = idx >= 0 ? history.releases[idx] : null
  deprecatedIcons(history.releases, new Set([...current.keys()].filter((key) => !key.endsWith("@16"))))
  const nextRelease = {
    version,
    date: releaseDate ?? null,
    commit: existing?.commit ?? null,
    added: sortedObject(addedEntries),
    redrawn: sortedObject(redrawnEntries),
    deprecated: sortedObject(Object.entries(existing?.deprecated ?? {})),
    removed,
  }

  const nextReleases = idx >= 0
    ? history.releases.map((r, i) => (i === idx ? nextRelease : r))
    : [...history.releases, nextRelease]

  const nextText = JSON.stringify({ schemaVersion: 1, releases: nextReleases }, null, 2) + "\n"
  const changed = nextText !== rawHistory

  if (check) {
    if (changed) {
      throw historyError(
        "HISTORY_STALE",
        `history.json does not match svg/ for ${version}. Run node scripts/build-history.mjs.`,
      )
    }
    return { changed: false, version, closed: false, text: nextText }
  }

  if (changed) {
    writeFileSync(historyPath, nextText, "utf8")
  }
  return { changed, version, closed: Boolean(releaseDate), text: nextText }
}

function isMain() {
  if (!process.argv[1]) return false
  try {
    return realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return resolve(process.argv[1]) === fileURLToPath(import.meta.url)
  }
}

if (isMain()) {
  const args = process.argv.slice(2)
  let check = false
  let releaseDate = null

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]
    if (arg === "--check") {
      check = true
    } else if (arg === "--release") {
      releaseDate = args[i + 1] ?? ""
      i += 1
      if (!isValidIsoDate(releaseDate)) {
        console.error(`build-history: --release requires a valid YYYY-MM-DD date (got "${releaseDate}")`)
        process.exit(2)
      }
    } else {
      console.error(`build-history: unknown argument "${arg}"`)
      process.exit(2)
    }
  }

  if (check && releaseDate) {
    console.error("build-history: cannot combine --check and --release")
    process.exit(2)
  }

  try {
    const res = buildHistory(ROOT, { check, releaseDate })
    if (check) {
      console.log(`build-history: history.json is up to date (${res.version})`)
    } else if (res.changed) {
      console.log(`build-history: updated history.json (${res.version}${releaseDate ? `, released ${releaseDate}` : ", open"})`)
    } else {
      console.log(`build-history: no changes (${res.version})`)
    }
  } catch (err) {
    console.error(err.message)
    process.exit(1)
  }
}
