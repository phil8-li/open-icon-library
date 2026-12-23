import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, normalize, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const contract = JSON.parse(readFileSync(join(ROOT, "test/fixtures/contract-0.1.0.json"), "utf8"))

function installPacked(appDir) {
  const packDir = join(appDir, ".pack")
  mkdirSync(packDir, { recursive: true })
  execFileSync("npm", ["pack", "--ignore-scripts", "--pack-destination", packDir], {
    cwd: ROOT,
    stdio: "pipe",
  })
  const tgz = readdirSync(packDir).find((f) => f.endsWith(".tgz"))
  const pkgDir = join(appDir, "node_modules/@phil8-li/open-icon-library")
  rmSync(pkgDir, { recursive: true, force: true })
  mkdirSync(pkgDir, { recursive: true })
  execFileSync("tar", ["-xzf", join(packDir, tgz), "--strip-components=1", "-C", pkgDir])
  return pkgDir
}

function installCommit(appDir, sha) {
  const pkgDir = join(appDir, "node_modules/@phil8-li/open-icon-library")
  rmSync(pkgDir, { recursive: true, force: true })
  mkdirSync(pkgDir, { recursive: true })
  const tarBuf = execFileSync("git", ["archive", "--format=tar", sha], {
    cwd: ROOT,
    maxBuffer: 1 << 27,
  })
  execFileSync("tar", ["-x", "-C", pkgDir], { input: tarBuf })
  return pkgDir
}

const CONSUMER_010 = `
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import * as react from "@phil8-li/open-icon-library/react"
import SearchDirect from "@phil8-li/open-icon-library/icons/search"
import { resolveIconStroke } from "@phil8-li/open-icon-library/stroke"
import { createMotionController } from "@phil8-li/open-icon-library/motion"
import icons from "@phil8-li/open-icon-library/icons.json" with { type: "json" }
import inventory from "@phil8-li/open-icon-library/inventory.json" with { type: "json" }
import coverage from "@phil8-li/open-icon-library/coverage.json" with { type: "json" }
import pkg from "@phil8-li/open-icon-library/package.json" with { type: "json" }

const contract = JSON.parse(readFileSync(process.argv[2], "utf8"))
const pkgDir = join(process.cwd(), "node_modules/@phil8-li/open-icon-library")

// All 0.1.0 subpaths exist
for (const sub of contract.subpaths) {
  assert.ok(pkg.exports[sub], "missing 0.1.0 export " + sub)
}

// All 208 React exports resolve with exact alias identity
for (const [alias, info] of Object.entries(contract.aliases)) {
  assert.ok(react[alias], "missing React export " + alias)
  assert.equal(react[alias].displayName, info.name, "wrong displayName for " + alias)
  assert.equal(react[alias], react[info.primary], "alias identity broken for " + alias)
}
assert.equal(SearchDirect, react.SearchIcon)

// All 175 ids present in catalog, sprite, svg/, and icons/
const byName = new Map(icons.map((i) => [i.name, i]))
const sprite = readFileSync(join(pkgDir, "sprite.svg"), "utf8")
for (const id of contract.ids) {
  const row = byName.get(id)
  assert.ok(row, "missing icon in icons.json: " + id)
  for (const key of contract.jsonKeys.iconsRequired) {
    assert.ok(key in row, "missing key " + key + " on " + id)
  }
  assert.ok(sprite.includes('id="icon-' + id + '"'), "missing sprite symbol for " + id)
  assert.ok(existsSync(join(pkgDir, "svg", id + ".svg")), "missing svg/" + id + ".svg")
  assert.ok(existsSync(join(pkgDir, "icons", id + ".mjs")), "missing icons/" + id + ".mjs")
}

// Inventory contract keys & RTL list
for (const key of contract.jsonKeys.inventoryTop) {
  assert.ok(key in inventory, "missing top inventory key " + key)
}
for (const row of inventory.icons) {
  for (const key of contract.jsonKeys.inventoryIconRequired) {
    assert.ok(key in row, "missing inventory icon key " + key + " on " + row.name)
  }
}
assert.deepEqual([...inventory.rtlMirrored].sort(), contract.rtlMirrored)
assert.ok(coverage.length > 100)
assert.equal(resolveIconStroke(16, 2, true, 24), 3)
const ctrl = createMotionController()
ctrl.dispose()
`

function collectExportTargets(value, out) {
  if (typeof value === "string") {
    out.push(value.replace(/^\.\//, ""))
  } else if (value && typeof value === "object") {
    for (const v of Object.values(value)) collectExportTargets(v, out)
  }
}

function findUnreachableArchiveFiles(pkg, packedPaths, pkgDir) {
  const metadata = new Set(["package.json", "README.md", "LICENSE", "LICENSE-lucide.txt", "CHANGELOG.md"])
  const patterns = []
  collectExportTargets(pkg.exports ?? {}, patterns)
  if (typeof pkg.bin === "string") patterns.push(pkg.bin.replace(/^\.\//, ""))
  else if (pkg.bin && typeof pkg.bin === "object") {
    for (const v of Object.values(pkg.bin)) patterns.push(String(v).replace(/^\.\//, ""))
  }
  if (typeof pkg.main === "string") patterns.push(pkg.main.replace(/^\.\//, ""))
  if (typeof pkg.types === "string") patterns.push(pkg.types.replace(/^\.\//, ""))

  const matchPattern = (filePath, pat) => {
    if (!pat.includes("*")) return filePath === pat
    const [prefix, suffix] = pat.split("*")
    return filePath.startsWith(prefix) && filePath.endsWith(suffix) && filePath.length >= prefix.length + suffix.length
  }

  const reachable = new Set()
  const queue = []
  const mark = (rel) => {
    if (!packedPaths.has(rel) || reachable.has(rel)) return
    reachable.add(rel)
    if (/\.(?:mjs|js|d\.mts|d\.ts)$/.test(rel)) queue.push(rel)
  }

  for (const rel of packedPaths) {
    if (metadata.has(rel) || patterns.some((pat) => matchPattern(rel, pat))) {
      mark(rel)
    }
  }

  const relSpecRe = /["'](\.\.?\/[^"']+\.(?:mjs|js|d\.mts|d\.ts|json|svg))["']/g
  while (queue.length > 0) {
    const cur = queue.pop()
    const abs = join(pkgDir, cur)
    if (!existsSync(abs)) continue
    const text = readFileSync(abs, "utf8")
    for (const m of text.matchAll(relSpecRe)) {
      const resolved = normalize(join(dirname(cur), m[1])).replaceAll("\\", "/")
      mark(resolved)
    }
  }

  return [...packedPaths].filter((p) => !reachable.has(p)).sort()
}

test("packed archive fulfills 100% of the 0.1.0 contract and ships zero unreachable files", () => {
  const appDir = mkdtempSync(join(tmpdir(), "oil-compat-"))
  try {
    mkdirSync(join(appDir, "node_modules"), { recursive: true })
    symlinkSync(join(ROOT, "node_modules/react"), join(appDir, "node_modules/react"))
    writeFileSync(join(appDir, "package.json"), JSON.stringify({ type: "module" }) + "\n")
    writeFileSync(join(appDir, "check.mjs"), CONSUMER_010)

    const pkgDir = installPacked(appDir)
    execFileSync(process.execPath, [join(appDir, "check.mjs"), join(ROOT, "test/fixtures/contract-0.1.0.json")], {
      cwd: appDir,
      stdio: "pipe",
    })

    // Check archive has zero unreachable files relative to package.json#exports, bin, types, and imports
    const packed = JSON.parse(
      execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd: ROOT, encoding: "utf8" }),
    )
    const { files } = Array.isArray(packed) ? packed[0] : packed
    const paths = new Set(files.map((f) => f.path))
    const pkg = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"))

    assert.deepEqual(
      findUnreachableArchiveFiles(pkg, paths, pkgDir),
      [],
      "every file in the npm archive must be reachable from exports, bin, types, or package metadata",
    )
    // Verify the reachability check catches stray files if added to the tarball
    assert.deepEqual(
      findUnreachableArchiveFiles(pkg, new Set([...paths, "DESIGN.md", "drawings.mjs"]), pkgDir),
      ["DESIGN.md", "drawings.mjs"],
    )
  } finally {
    rmSync(appDir, { recursive: true, force: true })
  }
})

test("upgrade and downgrade rehearsal (new -> 0.1.0 -> new) keeps a 0.1.0 consumer passing each time", (t) => {
  let hasStartCommit = true
  try {
    execFileSync("git", ["cat-file", "-e", `${contract.commit}^{commit}`], { cwd: ROOT, stdio: "pipe" })
  } catch {
    hasStartCommit = false
  }

  const appDir = mkdtempSync(join(tmpdir(), "oil-rehearse-"))
  try {
    mkdirSync(join(appDir, "node_modules"), { recursive: true })
    symlinkSync(join(ROOT, "node_modules/react"), join(appDir, "node_modules/react"))
    writeFileSync(join(appDir, "package.json"), JSON.stringify({ type: "module" }) + "\n")
    writeFileSync(join(appDir, "check.mjs"), CONSUMER_010)
    const contractPath = join(ROOT, "test/fixtures/contract-0.1.0.json")

    // Step 1: new (0.2.0)
    installPacked(appDir)
    execFileSync(process.execPath, [join(appDir, "check.mjs"), contractPath], { cwd: appDir, stdio: "pipe" })

    if (!hasStartCommit) {
      t.skip(`start commit ${contract.commit.slice(0, 7)} not in clone`)
      return
    }

    // Step 2: downgrade to 0.1.0
    installCommit(appDir, contract.commit)
    execFileSync(process.execPath, [join(appDir, "check.mjs"), contractPath], { cwd: appDir, stdio: "pipe" })

    // Verify 0.2.0-only export fails cleanly with ERR_PACKAGE_PATH_NOT_EXPORTED on 0.1.0
    let failedCode = null
    try {
      execFileSync(process.execPath, ["--input-type=module", "-e", 'await import("@phil8-li/open-icon-library/sprite")'], {
        cwd: appDir,
        stdio: "pipe",
      })
    } catch (err) {
      const msg = `${err.stdout ?? ""}${err.stderr ?? ""}`
      failedCode = msg.match(/\[(ERR_[A-Z_]+)\]/)?.[1] ?? "ERR"
    }
    assert.equal(failedCode, "ERR_PACKAGE_PATH_NOT_EXPORTED")

    // Step 3: re-upgrade to new (0.2.0)
    installPacked(appDir)
    execFileSync(process.execPath, [join(appDir, "check.mjs"), contractPath], { cwd: appDir, stdio: "pipe" })
  } finally {
    rmSync(appDir, { recursive: true, force: true })
  }
})

test("TypeScript consumer compiles under bundler and nodenext when tsc is present", (t) => {
  let tscPath = null
  try {
    tscPath = execFileSync("which", ["tsc"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim()
  } catch {
    tscPath = null
  }
  if (!tscPath) {
    t.skip("tsc not installed on PATH")
    return
  }

  const appDir = mkdtempSync(join(tmpdir(), "oil-tsc-"))
  try {
    mkdirSync(join(appDir, "node_modules"), { recursive: true })
    symlinkSync(join(ROOT, "node_modules/react"), join(appDir, "node_modules/react"))
    writeFileSync(join(appDir, "package.json"), JSON.stringify({ type: "module" }) + "\n")
    installPacked(appDir)

    const consumerTs = `
import { createSprite, type SpriteIcon, type SpriteOptions } from "@phil8-li/open-icon-library/sprite"
import { resolveIconStroke } from "@phil8-li/open-icon-library/stroke"
import { createMotionController } from "@phil8-li/open-icon-library/motion"

const icons: SpriteIcon[] = [{ name: "search", svg: '<svg viewBox="0 0 24 24"></svg>' }]
const opts: SpriteOptions = { compact: true, cssStroke: true }
const sprite: string = createSprite(icons, ["search"], opts)
const stroke: number | string = resolveIconStroke(16, 2, true, 24)
const ctrl = createMotionController()
ctrl.dispose()
export { sprite, stroke }
`
    writeFileSync(join(appDir, "consumer.ts"), consumerTs)

    for (const [moduleKind, resolution] of [["esnext", "bundler"], ["nodenext", "nodenext"]]) {
      const cfg = {
        compilerOptions: {
          strict: true,
          noEmit: true,
          module: moduleKind,
          moduleResolution: resolution,
          target: "es2022",
          skipLibCheck: true,
        },
        include: ["consumer.ts"],
      }
      writeFileSync(join(appDir, "tsconfig.json"), JSON.stringify(cfg, null, 2))
      execFileSync(tscPath, ["-p", join(appDir, "tsconfig.json")], { cwd: appDir, stdio: "pipe" })
    }
  } finally {
    rmSync(appDir, { recursive: true, force: true })
  }
})
