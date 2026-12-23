import { randomBytes } from "node:crypto"
import {
  existsSync,
  lstatSync,
  readFileSync,
  readdirSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import { basename, dirname, extname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { constants, gzipSync } from "node:zlib"
import { createSprite } from "../sprite.mjs"

const PKG_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const MAX_SCAN_BYTES = 2 * 1024 * 1024
const SCAN_EXTS = new Set([
  ".html", ".htm", ".vue", ".svelte", ".astro",
  ".js", ".mjs", ".jsx", ".ts", ".tsx",
  ".php", ".erb", ".twig",
])
const ICON_PREFIX_RE = /#icon-/g
const LITERAL_ID_RE = /^([a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*)/
const DYNAMIC_AFTER_RE = /^(?:-|\$\{|\{|<\?|<%|\$|["'`]\s*(?:\+|\.\s*\$))/
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

const USAGE = `Usage:
  open-icons sprite (--names a,b | --scan <path>...) [--out file] [--compact] [--css-stroke] [--check]

Options:
  --names <a,b,...>  Comma-separated icon names to include (repeatable)
  --scan <path>...   Files or directories to scan for #icon-<name> references
  --out <file>       Write the sprite to a file atomically (default: stdout)
  --compact          Include #icon-<name>-16 symbols for icons with 16 px masters
  --css-stroke       Use var(--icon-stroke, N) on symbol stroke widths
  --check            Exit 1 if --out is missing or differs from the generated sprite
  -h, --help         Show this help message
`

function gzBytes(text) {
  return gzipSync(Buffer.from(text), { level: constants.Z_BEST_COMPRESSION }).length
}

function fmtBytes(n) {
  return `${n.toLocaleString("en-US")} B`
}

function parseArgs(argv) {
  const names = []
  const scanPaths = []
  let out = null
  let compact = false
  let cssStroke = false
  let check = false
  let help = false

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") {
      help = true
    } else if (arg === "--compact") {
      compact = true
    } else if (arg === "--css-stroke") {
      cssStroke = true
    } else if (arg === "--check") {
      check = true
    } else if (arg === "--out") {
      const next = argv[i + 1]
      if (!next || next.startsWith("--")) {
        return { error: "--out requires a file path." }
      }
      out = next
      i += 1
    } else if (arg.startsWith("--out=")) {
      const val = arg.slice("--out=".length)
      if (!val) return { error: "--out requires a file path." }
      out = val
    } else if (arg === "--names") {
      const next = argv[i + 1]
      if (!next || next.startsWith("--")) {
        return { error: "--names requires a comma-separated list of icon names." }
      }
      for (const part of next.split(",")) {
        const trimmed = part.trim()
        if (trimmed) names.push(trimmed)
      }
      i += 1
    } else if (arg.startsWith("--names=")) {
      const val = arg.slice("--names=".length)
      for (const part of val.split(",")) {
        const trimmed = part.trim()
        if (trimmed) names.push(trimmed)
      }
    } else if (arg === "--scan") {
      let count = 0
      while (i + 1 < argv.length && !argv[i + 1].startsWith("--")) {
        i += 1
        scanPaths.push(argv[i])
        count += 1
      }
      if (count === 0) return { error: "--scan requires at least one file or directory path." }
    } else if (arg.startsWith("--scan=")) {
      const val = arg.slice("--scan=".length)
      if (!val) return { error: "--scan requires a file or directory path." }
      scanPaths.push(val)
    } else {
      return { error: `unknown argument "${arg}".` }
    }
  }

  return { names, scanPaths, out, compact, cssStroke, check, help }
}

function addLocation(map, key, loc) {
  let list = map.get(key)
  if (!list) {
    list = []
    map.set(key, list)
  }
  list.push(loc)
}

function collectFiles(targetPath, cwd, outFiles) {
  const rel = relative(cwd, targetPath) || targetPath
  let stat
  try {
    stat = lstatSync(targetPath)
  } catch (err) {
    return { error: `failed to read ${rel}: ${err.message}` }
  }
  if (stat.isSymbolicLink()) return null
  if (stat.isFile()) {
    if (SCAN_EXTS.has(extname(targetPath).toLowerCase()) && stat.size <= MAX_SCAN_BYTES) {
      outFiles.push(targetPath)
    }
    return null
  }
  if (!stat.isDirectory()) return null

  let entries
  try {
    entries = readdirSync(targetPath).sort(cmp)
  } catch (err) {
    return { error: `failed to read ${rel}: ${err.message}` }
  }
  for (const name of entries) {
    if (name === "node_modules" || name.startsWith(".")) continue
    const full = join(targetPath, name)
    let childStat
    try {
      childStat = lstatSync(full)
    } catch (err) {
      return { error: `failed to read ${relative(cwd, full) || full}: ${err.message}` }
    }
    if (childStat.isSymbolicLink()) continue
    if (childStat.isDirectory()) {
      const err = collectFiles(full, cwd, outFiles)
      if (err) return err
    } else if (childStat.isFile()) {
      if (SCAN_EXTS.has(extname(name).toLowerCase()) && childStat.size <= MAX_SCAN_BYTES) {
        outFiles.push(full)
      }
    }
  }
  return null
}

function scanSources(scanPaths, cwd, stderr) {
  const files = []
  for (const p of scanPaths) {
    const abs = resolve(cwd, p)
    if (!existsSync(abs)) {
      return { error: `scan path does not exist: ${p}` }
    }
    const err = collectFiles(abs, cwd, files)
    if (err) return err
  }

  const found = []
  const locations = new Map()
  const compactRefs = new Map()
  for (const file of files) {
    const rel = relative(cwd, file) || basename(file)
    let content
    try {
      content = readFileSync(file, "utf8")
    } catch (err) {
      return { error: `failed to read ${rel}: ${err.message}` }
    }

    let lineNo = 1
    let lastIdx = 0
    ICON_PREFIX_RE.lastIndex = 0
    for (const m of content.matchAll(ICON_PREFIX_RE)) {
      for (let k = lastIdx; k < m.index; k += 1) {
        if (content.charCodeAt(k) === 10) lineNo += 1
      }
      lastIdx = m.index

      const after = content.slice(m.index + 6)
      const idMatch = LITERAL_ID_RE.exec(after)
      if (!idMatch) {
        stderr.write(
          `open-icons sprite: warning: ${rel}:${lineNo}: icon name built at run time; add static names with --names\n`,
        )
        continue
      }
      const raw = idMatch[1]
      const rest = after.slice(raw.length)
      if (DYNAMIC_AFTER_RE.test(rest)) {
        stderr.write(
          `open-icons sprite: warning: ${rel}:${lineNo}: icon name built at run time; add static names with --names\n`,
        )
        continue
      }

      const loc = `${rel}:${lineNo}`
      if (/^[a-zA-Z0-9_]/.test(rest)) {
        const badToken = after.match(/^([a-zA-Z0-9_-]+)/)[1]
        found.push(badToken)
        addLocation(locations, badToken, loc)
        continue
      }

      if (raw.endsWith("-16") && raw.length > 3) {
        const base = raw.slice(0, -3)
        found.push(base)
        addLocation(locations, base, loc)
        addLocation(compactRefs, base, loc)
      } else {
        found.push(raw)
        addLocation(locations, raw, loc)
      }
    }
  }

  return { found, locations, compactRefs }
}

function writeAtomic(filePath, content) {
  const dir = dirname(filePath)
  const tmp = join(dir, `.${basename(filePath)}.tmp-${process.pid}-${randomBytes(4).toString("hex")}`)
  try {
    writeFileSync(tmp, content, "utf8")
    renameSync(tmp, filePath)
  } catch (err) {
    try {
      unlinkSync(tmp)
    } catch {
      // Ignore cleanup failure when the temporary file was never created or cannot be unlinked.
    }
    throw err
  }
}

export async function run(argv, { cwd = process.cwd(), stdout = process.stdout, stderr = process.stderr } = {}) {
  const parsed = parseArgs(argv)
  if (parsed.error) {
    stderr.write(`open-icons sprite: ${parsed.error}\n\n${USAGE}`)
    return 2
  }
  if (parsed.help) {
    stdout.write(USAGE)
    return 0
  }
  if (parsed.names.length === 0 && parsed.scanPaths.length === 0) {
    stderr.write(`open-icons sprite: pass --names or --scan (or both).\n\n${USAGE}`)
    return 2
  }
  if (parsed.check && !parsed.out) {
    stderr.write(`open-icons sprite: --check requires --out <file>.\n\n${USAGE}`)
    return 2
  }

  const allNames = [...parsed.names]
  let locations = new Map()
  let compactRefs = new Map()
  if (parsed.scanPaths.length > 0) {
    const scan = scanSources(parsed.scanPaths, cwd, stderr)
    if (scan.error) {
      stderr.write(`open-icons sprite: ${scan.error}\n`)
      return 1
    }
    allNames.push(...scan.found)
    locations = scan.locations
    compactRefs = scan.compactRefs
  }

  const icons = JSON.parse(readFileSync(join(PKG_ROOT, "icons.json"), "utf8"))
  const fullSprite = readFileSync(join(PKG_ROOT, "sprite.svg"), "utf8")

  let sprite
  try {
    sprite = createSprite(icons, allNames, {
      compact: parsed.compact,
      cssStroke: parsed.cssStroke,
    })
  } catch (err) {
    if (err && err.code === "SPRITE_UNKNOWN_ICON" && Array.isArray(err.names)) {
      const refs = err.names
        .filter((n) => locations.has(n))
        .map((n) => `  "${n}" at ${locations.get(n).join(", ")}`)
      const suffix = refs.length ? `\n${refs.join("\n")}` : ""
      stderr.write(`${err.message}${suffix}\n`)
      return 1
    }
    stderr.write(`${err?.message ?? String(err)}\n`)
    return 1
  }

  if (compactRefs.size > 0) {
    const byName = new Map(icons.map((icon) => [icon.name, icon]))
    const missingCompact = []
    for (const [name, locs] of compactRefs.entries()) {
      if (!sprite.includes(`id="icon-${name}-16"`)) {
        const icon = byName.get(name)
        const hint = icon?.compactSvg
          ? "pass --compact to include 16 px compact symbols"
          : `"${name}" has no 16 px compact master; use #icon-${name} instead`
        missingCompact.push(`  "#icon-${name}-16" at ${locs.join(", ")} (${hint})`)
      }
    }
    if (missingCompact.length > 0) {
      stderr.write(
        `open-icons sprite: scanned compact symbol${missingCompact.length === 1 ? "" : "s"} missing from sprite:\n${missingCompact.join("\n")}\n`,
      )
      return 1
    }
  }

  const uniqueCount = new Set(allNames).size
  const rawBytes = Buffer.byteLength(sprite)
  const gzipBytes = gzBytes(sprite)
  const fullRaw = Buffer.byteLength(fullSprite)
  const fullGzip = gzBytes(fullSprite)
  const summary =
    `${uniqueCount} icon${uniqueCount === 1 ? "" : "s"}, ` +
    `${fmtBytes(rawBytes)} (${fmtBytes(gzipBytes)} gzip) vs full sprite ` +
    `${fmtBytes(fullRaw)} (${fmtBytes(fullGzip)} gzip)`

  if (parsed.check) {
    const outPath = resolve(cwd, parsed.out)
    let current = null
    if (existsSync(outPath)) {
      try {
        current = readFileSync(outPath, "utf8")
      } catch (err) {
        stderr.write(`open-icons sprite: failed to read ${parsed.out}: ${err.message}\n`)
        return 1
      }
    }
    if (current !== sprite) {
      stderr.write(`open-icons sprite: stale ${parsed.out} (${summary}). Re-run without --check to update.\n`)
      return 1
    }
    stderr.write(`open-icons sprite: up to date ${parsed.out} (${summary})\n`)
    return 0
  }

  if (parsed.out) {
    const outPath = resolve(cwd, parsed.out)
    try {
      writeAtomic(outPath, sprite)
    } catch (err) {
      stderr.write(`open-icons sprite: failed to write ${parsed.out}: ${err.message}\n`)
      return 1
    }
    stderr.write(`open-icons sprite: wrote ${parsed.out} (${summary})\n`)
    return 0
  }

  stdout.write(sprite)
  stderr.write(`open-icons sprite: ${summary}\n`)
  return 0
}
