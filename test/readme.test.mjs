import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import {
  cpSync,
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

function firstFindCommand(readme, appDir) {
  const [, command, expected] = readme.match(/```sh\n(npx --no open-icons find [^\n]+)\n```\n\n```text\n([\s\S]*?)```/)
  assert.equal(command, readme.match(/^npx .*$/m)[0])
  const [program, ...args] = command.split(" ")
  const output = execFileSync(program, args, { cwd: appDir, encoding: "utf8", env: { ...process.env, npm_config_offline: "true" } })
  return { output, expected }
}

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
  execFileSync("npm", ["install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", join(packDir, tgz)], { cwd: appDir, stdio: "pipe" })
  symlinkSync(join(ROOT, "node_modules/react"), join(appDir, "node_modules/react"))
  writeFileSync(join(appDir, "package.json"), JSON.stringify({ type: "module" }) + "\n")
  return pkgDir
}

test("locally packed checkout runs the README imports, motion snippet, find and sprite commands offline", () => {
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

    const { output, expected } = firstFindCommand(readme, appDir)
    assert.equal(output, expected)
    assert.match(output, /^import /m)

    for (const spec of specifiers) {
      execFileSync(process.execPath, ["--input-type=module", "-e", `await import(${JSON.stringify(spec)}${spec.endsWith(".json") ? ', { with: { type: "json" } }' : ""})`], {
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

    // Run every README open-icons CLI command against the packed archive on the README React Icon app
    const binPath = join(pkgDir, "bin/open-icons.mjs")
    assert.ok(existsSync(binPath), "packed archive must ship bin/open-icons.mjs")
    const iconSnippet = readme.match(/```tsx\n(import \{ createElement as h \}[\s\S]*?)```/)?.[1]
    assert.ok(iconSnippet, "README.md must include the React <use> Icon component")
    const cliCommands = [...readme.matchAll(/npx --no open-icons (sprite [^\n]+)/g)].map((m) => m[1].trim())
    assert.ok(cliCommands.length >= 1, "README.md must include an npx --no open-icons sprite command")

    mkdirSync(join(appDir, "src"), { recursive: true })
    mkdirSync(join(appDir, "public"), { recursive: true })
    writeFileSync(join(appDir, "src/Icon.jsx"), iconSnippet)
    writeFileSync(
      join(appDir, "src/App.jsx"),
      'import { Icon } from "./Icon.jsx"\nexport const App = () => <button aria-label="Search"><Icon name="search" /></button>\n',
    )

    for (const cmd of cliCommands) {
      execFileSync(process.execPath, [binPath, ...cmd.split(/\s+/)], {
        cwd: appDir,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      })
      const spriteOut = readFileSync(join(appDir, "public/icons.svg"), "utf8")
      assert.match(spriteOut, /id="icon-search"/, `README command "${cmd}" must produce #icon-search`)
    }
  } finally {
    rmSync(appDir, { recursive: true, force: true })
  }
})

test("tools/set-install-pin.mjs updates every pinned SHA surface without leaving stale dates", () => {
  const dir = mkdtempSync(join(tmpdir(), "oil-pin-"))
  try {
    for (const rel of [
      "README.md",
      "icons.json",
      "inventory.json",
      "search.mjs",
      "semantics.json",
      "index.html",
      "index.md",
      "setup.md",
      "llms.txt",
      "compare",
      "robots.txt",
      "sitemap.xml",
      "tools",
      "scripts",
      "site",
      "docs",
    ]) {
      cpSync(join(ROOT, rel), join(dir, rel), { recursive: true })
    }
    symlinkSync(join(ROOT, "node_modules"), join(dir, "node_modules"))
    const before = JSON.parse(readFileSync(join(dir, "tools/entity.json"), "utf8"))
    const nextSha = "0123456789abcdef0123456789abcdef01234567"
    execFileSync(process.execPath, ["tools/set-install-pin.mjs", nextSha], { cwd: dir, stdio: "pipe" })

    const after = JSON.parse(readFileSync(join(dir, "tools/entity.json"), "utf8"))
    assert.equal(after.pinnedSha, nextSha)
    assert.equal(after.pinnedShortSha, nextSha.slice(0, 7))
    assert.equal(after.pinnedDate, undefined)
    assert.equal(after.pinnedVersion, after.softwareVersion, "a commit that the clone lacks counts as the current version")
    const lines = (text) => text.split("\n").length
    assert.equal(lines(readFileSync(join(dir, "tools/entity.json"), "utf8")), lines(readFileSync(join(ROOT, "tools/entity.json"), "utf8")) - (before.pinnedDate ? 1 : 0), "the layout of tools/entity.json stays")

    for (const f of ["README.md", "index.html", "index.md", "setup.md", "llms.txt", "compare/index.html", "compare/index.md"]) {
      const text = readFileSync(join(dir, f), "utf8")
      assert.equal(text.includes(before.pinnedSha), false, `${f} still contains old pinned SHA`)
    }
    // Check the copy button, printed command and direct download individually.
    const home = readFileSync(join(dir, "index.html"), "utf8")
    assert.equal(home.includes(before.pinnedSha.slice(0, 7)), false, "index.html still shows the old short SHA")
    assert.ok(home.includes(`data-copy="${after.installCommand}"`))
    assert.ok(home.includes(`<code id="install-cmd">${after.installCommand}</code>`))
    assert.ok(home.includes(`href="${after.downloadUrl}"`))
    assert.ok(home.includes(`<span id="pin-version">Version ${after.pinnedVersion}.</span>`))
    for (const f of ["index.md", "setup.md"]) {
      for (const line of readFileSync(join(dir, f), "utf8").split("\n")) {
        if (line.includes(after.pinnedShortSha) && !line.includes("codeload") && before.pinnedDate) {
          assert.equal(line.includes(before.pinnedDate), false, `${f} still prints stale date: ${line}`)
        }
      }
    }
    assert.ok(
      readFileSync(join(dir, "docs/MIGRATION.md"), "utf8").includes("9165c7a2023da943fdf1c4021238a51e8acc8adf"),
      "0.1.0 downgrade command in docs/MIGRATION.md must remain intact",
    )
    execFileSync(process.execPath, ["tools/aeo-gen.mjs", "--check"], { cwd: dir, stdio: "pipe" })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("README.md install pin matches tools/entity.json and is checked against git when available", (t) => {
  const readme = readFileSync(join(ROOT, "README.md"), "utf8")
  const entity = JSON.parse(readFileSync(join(ROOT, "tools/entity.json"), "utf8"))
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"))

  const sha = checkInstall(readme, entity)

  // Verify pinned commit in git if present in this clone
  let pinnedPkgRaw
  try {
    pinnedPkgRaw = execFileSync("git", ["show", `${sha}:package.json`], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    })
  } catch {
    t.skip(`pinned commit ${sha.slice(0, 7)} is not present in this clone`)
    return
  }

  const pinnedPkg = JSON.parse(pinnedPkgRaw)
  assert.equal(entity.pinnedVersion, pinnedPkg.version, "tools/entity.json#pinnedVersion is the version of the pinned commit")
  if (pinnedPkg.version !== pkg.version) {
    // Use the exact pinned tree offline. Keep the download URL check separate from installation.
    const dir = mkdtempSync(join(tmpdir(), "oil-pinned-"))
    try {
      const app = join(dir, "app")
      mkdirSync(app)
      const archive = join(dir, "pin.tgz")
      execFileSync("git", ["archive", "--format=tar.gz", "--prefix=package/", "-o", archive, sha], { cwd: ROOT })
      execFileSync("npm", ["install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", archive], { cwd: app })
      const { output, expected } = firstFindCommand(readme, app)
      assert.equal(output, expected.replace(/^import .*\n/m, ""))
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
    t.diagnostic(
      `pinned commit ${sha.slice(0, 7)} is behind (${pinnedPkg.version} vs ${pkg.version}); move the pin with tools/set-install-pin.mjs after the last change`,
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

test("the documents name every entry, public name and error code, and every link between them works", () => {
  const read = (file) => readFileSync(join(ROOT, file), "utf8")
  const files = ["README.md", "AGENTS.md", "CHANGELOG.md", "CONTRIBUTING.md", "DESIGN.md", ...readdirSync(join(ROOT, "docs")).filter((f) => f.endsWith(".md")).map((f) => `docs/${f}`)]

  // GitHub makes a heading's anchor from its text: lower case, no punctuation, hyphens for spaces.
  const prose = (file) => read(file).replace(/^ *```[\s\S]*?^ *```$/gm, "")
  const anchors = (file) => [...prose(file).matchAll(/^#+ (.+)$/gm)].map(([, text]) => text.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-"))
  const broken = []
  for (const file of files) {
    for (const [, target] of prose(file).matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^[a-z]+:/.test(target)) continue
      const [path, anchor] = target.split("#")
      const at = path ? join(dirname(file), path) : file
      if (!existsSync(join(ROOT, at)) || (anchor && !anchors(at).includes(anchor))) broken.push(`${file}: ${target}`)
    }
  }
  assert.deepEqual(broken, [])

  const api = read("docs/API.md")
  const missing = []
  for (const entry of Object.keys(JSON.parse(read("package.json")).exports)) {
    if (!api.includes(`…${entry.slice(1).replace("*", "<id>")}`)) missing.push(`docs/API.md: ${entry}`)
  }
  for (const file of ["sprite.d.mts", "search.d.mts", "search-packs.d.mts", "packs/zh-CN.d.mts", "motion.d.mts", "stroke.d.mts"]) {
    for (const [, name] of read(file).matchAll(/^export (?:declare )?(?:interface|type|class|function|const) (\w+)/gm)) {
      if (!new RegExp(`\\b${name}\\b`).test(api)) missing.push(`docs/API.md: ${name}`)
    }
  }
  // Two excluded concepts have an icon all the same. A reader of excluded.json alone would think that they have none.
  const replaced = JSON.parse(read("inventory.json")).excluded.filter((row) => row.replacement)
  assert.equal(replaced.length, 2)
  for (const { concept, replacement } of replaced) {
    if (!api.includes(`\`${concept}\``) || !api.includes(`\`${replacement}\``)) missing.push(`docs/API.md: ${concept} -> ${replacement}`)
  }
  const limits = read("docs/LIMITS.md")
  const codes = ["sprite.mjs", "search.mjs", "search-packs.mjs"].flatMap((file) => [...read(file).matchAll(/"((?:SPRITE|ICON)_[A-Z_]+)"/g)].map((m) => m[1]))
  codes.push(...read("motion.d.mts").match(/MotionErrorCode = ([^;]+)/)[1].match(/[a-z-]+/g))
  assert.ok(new Set(codes).size >= 11)
  for (const code of new Set(codes)) if (!limits.includes(`\`${code}\``)) missing.push(`docs/LIMITS.md: ${code}`)
  assert.deepEqual(missing, [])
})

test("the install note distinguishes the pinned release", () => {
  const readme = readFileSync(join(ROOT, "README.md"), "utf8")
  const entity = JSON.parse(readFileSync(join(ROOT, "tools/entity.json"), "utf8"))
  assert.ok(readme.split("## Quick start")[0].includes(entity.pinnedVersion))
})

test("migration and motion claims describe the measured exceptions", () => {
  const read = file => readFileSync(join(ROOT, file), "utf8")
  assert.match(read("docs/ARCHITECTURE.md"), /attribution comments/)
  assert.doesNotMatch(read("docs/MOTION.md"), /Four rules held/)
  assert.match(read("docs/MOTION.md"), /940 ms/)
  assert.doesNotMatch(read("CHANGELOG.md"), /gets no byte more/)
})

test("design counts and bundle measurements agree", () => {
  const read = file => readFileSync(join(ROOT, file), "utf8")
  const entity = read("tools/entity.json")
  assert.ok(entity.includes(JSON.parse(entity).counts.scripts + " Node scripts"))
  assert.doesNotMatch(entity, /687 B gzip|43,718 B|2\.43%|13,249 B/)
  for (const file of ["DESIGN.md", "AGENTS.md"]) assert.doesNotMatch(read(file), /19 (?:separate )?compact/)
})

test("the first shell command is exactly the documented install pin", () => {
  const readme = readFileSync(join(ROOT, "README.md"), "utf8")
  const entity = JSON.parse(readFileSync(join(ROOT, "tools/entity.json"), "utf8"))
  for (const command of ["npm ci", "npm install", "npm update", "npm pack", "npm test", "npm i .", "npm run dev", "npm install ./local", "npm install --offline", "npm install " + entity.downloadUrl + "0"]) {
    assert.throws(() => checkInstall(`\x60\x60\x60sh\n${command}\n\x60\x60\x60\n` + readme, entity), assert.AssertionError)
  }
  checkInstall(readme, entity)
})

function checkInstall(readme, entity) {
  const command = readme.match(/^```sh\n([^\n]+)/m)?.[1]
  assert.equal(command, entity.installCommand)
  const match = command.match(/^npm install https:\/\/codeload\.github\.com\/phil8-li\/open-icon-library\/tar\.gz\/([0-9a-f]{40})$/)
  assert.ok(match, "README.md must pin a full 40-character commit SHA tarball URL")
  const sha = match[1]
  assert.equal(sha, entity.pinnedSha, "README.md pinned SHA must match tools/entity.json#pinnedSha")

  return sha
}
