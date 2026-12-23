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
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")

function packInto(appDir) {
  const packDir = join(appDir, ".pack")
  mkdirSync(packDir, { recursive: true })
  execFileSync("npm", ["pack", "--ignore-scripts", "--pack-destination", packDir], {
    cwd: ROOT,
    stdio: "pipe",
  })
  const tgz = readdirSync(packDir).find((f) => f.endsWith(".tgz"))
  assert.ok(tgz, "npm pack must produce a .tgz archive")

  const pkgDir = join(appDir, "node_modules/@phil8-li/open-icon-library")
  mkdirSync(pkgDir, { recursive: true })
  execFileSync("tar", ["-xzf", join(packDir, tgz), "--strip-components=1", "-C", pkgDir])
  symlinkSync(join(ROOT, "node_modules/react"), join(appDir, "node_modules/react"))
  writeFileSync(join(appDir, "package.json"), JSON.stringify({ type: "module" }) + "\n")
  return pkgDir
}

test("packed archive satisfies every import, motion snippet, and CLI command in README.md", () => {
  const readme = readFileSync(join(ROOT, "README.md"), "utf8")
  const blocks = [...readme.matchAll(/```(?:tsx|ts|jsx|js|mjs)\n([\s\S]*?)```/g)].map((m) => m[1])
  const specifiers = [
    ...new Set(
      blocks.flatMap((code) =>
        [...code.matchAll(/from\s+["'](@phil8-li\/open-icon-library[^"']*)["']/g)].map((m) => m[1]),
      ),
    ),
  ]
  assert.ok(specifiers.length >= 3, `expected at least 3 README package imports, found ${specifiers.length}`)

  const appDir = mkdtempSync(join(tmpdir(), "oil-readme-"))
  try {
    const pkgDir = packInto(appDir)

    for (const spec of specifiers) {
      execFileSync(process.execPath, ["--input-type=module", "-e", `await import(${JSON.stringify(spec)})`], {
        cwd: appDir,
        stdio: "pipe",
      })
    }

    // Run the README motion snippet against the packed package
    const motionMatch = readme.match(/### Optional on-demand motion[\s\S]*?```js\n([\s\S]*?)```/)
    assert.ok(motionMatch, "README.md must include a fenced js snippet under Optional on-demand motion")
    const motionBody = motionMatch[1].replace(/^\s*import\s+[^\n]+\n/m, "")
    const runner = `
import { createMotionController } from "@phil8-li/open-icon-library/motion"
const buttonEl = { addEventListener() {}, removeEventListener() {} }
const slotEl = { isConnected: true, querySelector() { return null } }
${motionBody}
`
    execFileSync(process.execPath, ["--input-type=module", "-e", runner], { cwd: appDir, stdio: "pipe" })

    // Run the open-icons bin shipped inside the packed archive
    const binPath = join(pkgDir, "bin/open-icons.mjs")
    assert.ok(existsSync(binPath), "packed archive must ship bin/open-icons.mjs")
    const spriteOut = execFileSync(process.execPath, [binPath, "sprite", "--names", "search,x,menu"], {
      cwd: appDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    })
    assert.match(spriteOut, /id="icon-search"/)
    assert.match(spriteOut, /id="icon-menu"/)
    assert.match(spriteOut, /id="icon-x"/)
  } finally {
    rmSync(appDir, { recursive: true, force: true })
  }
})

test("README.md install pin matches tools/entity.json and is checked against git when available", (t) => {
  const readme = readFileSync(join(ROOT, "README.md"), "utf8")
  const entity = JSON.parse(readFileSync(join(ROOT, "tools/entity.json"), "utf8"))
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"))

  const match = readme.match(/npm install https:\/\/codeload\.github\.com\/phil8-li\/open-icon-library\/tar\.gz\/([0-9a-f]{40})/)
  assert.ok(match, "README.md must pin a full 40-character commit SHA tarball URL")
  const sha = match[1]
  assert.equal(sha, entity.pinnedSha, "README.md pinned SHA must match tools/entity.json#pinnedSha")

  // Verify pinned commit in git if present in this clone
  let pinnedPkgRaw
  try {
    pinnedPkgRaw = execFileSync("git", ["show", `${sha}:package.json`], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    })
  } catch {
    t.diagnostic(`pinned commit ${sha.slice(0, 7)} is not present in this clone; skipping commit content check`)
    return
  }

  const pinnedPkg = JSON.parse(pinnedPkgRaw)
  if (pinnedPkg.version !== pkg.version) {
    t.diagnostic(
      `pinned commit ${sha.slice(0, 7)} is behind (${pinnedPkg.version} vs ${pkg.version}); release lead moves the pin last`,
    )
    return
  }

  // When pinned commit is on the current version, every documented entry and bin must exist in it
  for (const key of Object.keys(pkg.exports)) {
    assert.ok(pinnedPkg.exports?.[key], `pinned commit ${sha.slice(0, 7)} is missing export ${key}`)
  }
  for (const binName of Object.keys(pkg.bin ?? {})) {
    assert.ok(pinnedPkg.bin?.[binName], `pinned commit ${sha.slice(0, 7)} is missing bin ${binName}`)
  }
})
