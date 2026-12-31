import ts from "typescript"
import { isLegible, legibility, rasterize } from "../scripts/raster.mjs"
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
      "package.json",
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

const PACKAGE = "@phil8-li/open-icon-library"

function installPin(t, readme, entity) {
  const sha = checkInstall(readme, entity)
  try {
    execFileSync("git", ["cat-file", "-e", `${sha}^{commit}`], { cwd: ROOT, stdio: "pipe" })
  } catch (error) {
    if (process.env.CI || error.code) throw error
    t.skip(`pinned commit ${sha.slice(0, 7)} is not present in this clone`)
    return
  }
  const dir = mkdtempSync(join(tmpdir(), "oil-pinned-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const archive = join(dir, "pin.tgz")
  execFileSync("git", ["archive", "--format=tar.gz", "--prefix=package/", "-o", archive, sha], { cwd: ROOT })
  const app = join(dir, "app")
  mkdirSync(app)
  execFileSync("npm", ["install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", archive], { cwd: app, stdio: "pipe" })
  const root = join(app, "node_modules", PACKAGE)
  const read = file => JSON.parse(readFileSync(join(root, file), "utf8"))
  return { app, root, pkg: read("package.json"), icons: read("icons.json") }
}

// Include the import printed by `find` in a text fence, not just JavaScript examples.
function readmeImports(readme) {
  const imports = new Map()
  for (const [, code] of readme.matchAll(/^```[^\n]*\n([\s\S]*?)^```/gm)) {
    const tree = ts.createSourceFile("example.tsx", code, ts.ScriptTarget.Latest)
    for (const node of tree.statements.filter(ts.isImportDeclaration)) {
      const spec = node.moduleSpecifier.text
      if (!spec?.startsWith(PACKAGE)) continue
      const bindings = imports.get(spec) ?? new Set()
      const clause = node.importClause
      if (clause?.name) bindings.add("default")
      for (const item of clause?.namedBindings?.elements ?? []) bindings.add((item.propertyName ?? item.name).text)
      imports.set(spec, bindings)
    }
  }
  assert.ok(imports.size >= 3)
  return imports
}

function checkPinPromises(readme, entity, { app, root, pkg, icons }) {
  const plain = readme.replace(/<!--.*?-->/g, "")
  assert.equal(pkg.name, PACKAGE)
  assert.equal(pkg.license, "MIT")
  assert.equal(entity.pinnedVersion, pkg.version, "pinned version")
  assert.equal(plain.match(/^This pin installs (\d+\.\d+\.\d+)\.$/m)?.[1], pkg.version, "install version")
  assert.equal(plain.match(/MIT licensed, v(\d+\.\d+\.\d+)\b/)?.[1], pkg.version, "README version")
  const checkout = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"))
  for (const key of Object.keys(checkout.exports)) assert.ok(pkg.exports?.[key], `missing export ${key}`)
  for (const name of Object.keys(checkout.bin)) {
    assert.ok(pkg.bin?.[name] && existsSync(join(root, pkg.bin[name])), `missing bin ${name}`)
  }
  const compact = icons.filter(icon => icon.compactSvg)
  const facts = {
    softwareVersion: `v${pkg.version}`,
    masterSvgs: icons.length,
    compactMasters: compact.length,
    unreadable: compact.filter(icon => !isLegible(legibility(rasterize(icon.svg), 16), 16)).length,
    rtlMirrored: icons.filter(icon => icon.rtl).length,
    lucideOnMain: icons.filter(icon => icon.source === "lucide").length,
  }
  const seen = new Set()
  for (const [, key, value] of readme.matchAll(/<!--fact:(\w+)-->([\s\S]*?)<!--\/fact-->/g)) {
    assert.ok(Object.hasOwn(facts, key), `unverified fact: ${key}`)
    assert.equal(value.trim(), String(facts[key]), `pinned ${key}`)
    seen.add(key)
  }
  assert.deepEqual(seen, new Set(Object.keys(facts)))

  const imports = readmeImports(readme)
  for (const spec of imports.keys()) {
    const key = spec.replace(PACKAGE, ".").replace(/^\.\/icons\/.+$/, "./icons/*")
    assert.ok(pkg.exports[key], `missing export ${key}`)
  }
  const { output, expected } = firstFindCommand(readme, app)
  assert.equal(output, expected, "pinned find output")
  assert.match(output, /^import /m)
  const ids = new Set([...expected.matchAll(/^([\w-]+)\s+[\d.]+\s/gm)].map(m => m[1]))
  for (const [, id] of readme.matchAll(/(?:\bicons\/|#icon-|<Icon name=")([a-z][\w-]*)/g)) ids.add(id)
  for (const [, file, prose] of readme.matchAll(/\bsvg\/(?:compact\/)?([\w-]+)\.svg|`([\w-]+)` is `/g)) ids.add(file ?? prose)
  for (const [, names] of readme.matchAll(/--names ([\w,-]+)/g)) for (const id of names.split(",")) ids.add(id)
  for (const [, id] of readme.matchAll(/for example `([a-z][\w-]+)`/g)) ids.add(id)
  for (const id of ids) {
    const icon = icons.find(icon => icon.name === id.replace(/-16$/, ""))
    assert.ok(icon && (!id.endsWith("-16") || icon.compactSvg), `missing pinned icon ${id}`)
  }
  return imports
}

function runPinExamples(readme, { app, root, pkg, icons }, imports) {
  const run = code => execFileSync(process.execPath, ["--input-type=module", "-e", code], { cwd: app, stdio: "pipe" })
  const cli = args => execFileSync(process.execPath, [join(root, pkg.bin["open-icons"]), ...args], { cwd: app, encoding: "utf8", stdio: "pipe" })
  const verifyImports = react => {
    for (const [spec, names] of imports) {
      if ((spec.endsWith("/react") || spec.includes("/icons/")) !== react) continue
      run(`import assert from "node:assert/strict"
        const mod = await import(${JSON.stringify(spec)}${spec.endsWith(".json") ? ', { with: { type: "json" } }' : ""})
        for (const name of ${JSON.stringify([...names])}) assert.notEqual(mod[name], undefined, name)`)
    }
  }
  assert.ok(!existsSync(join(app, "node_modules/react")))
  verifyImports(false)
  const motion = readme.match(/### Optional on-demand motion[\s\S]*?```js\n([\s\S]*?)```/)?.[1]
  assert.ok(motion)
  run(`const buttonEl = { addEventListener() {}, removeEventListener() {} }
    const slotEl = { isConnected: true, querySelector() { return null } }
    ${motion}`)
  if (/Chinese|zh-CN/.test(readme)) {
    assert.match(cli(["find", "搜索", "--lang", "zh-CN", "--limit", "1"]), /^search\s/)
  }
  mkdirSync(join(app, "src"))
  mkdirSync(join(app, "public"))
  writeFileSync(join(app, "src/index.html"), readme.match(/```html\n([\s\S]*?)```/)[1])
  const commands = [...readme.matchAll(/^npx --no open-icons (sprite .+)$/gm)]
  assert.ok(commands.length)
  for (const [, command] of commands) {
    const args = command.split(/\s+/)
    const sprite = join(app, args[args.indexOf("--out") + 1])
    cli(args)
    const svg = readFileSync(sprite, "utf8")
    for (const id of args[args.indexOf("--names") + 1].split(",")) assert.ok(svg.includes(`id="icon-${id}"`))
    cli([...args, "--compact"])
    assert.match(readFileSync(sprite, "utf8"), /id="icon-gauge-16"/)
  }
  if (readme.includes("`spriteHref`")) run(`import { spriteHref } from "${PACKAGE}/sprite"
    import assert from "node:assert/strict"
    assert.equal(spriteHref("gauge", 16, () => true, true), "#icon-gauge-16")`)

  symlinkSync(join(ROOT, "node_modules/react"), join(app, "node_modules/react"))
  const barrel = imports.get(`${PACKAGE}/react`)
  for (const name of ["Trash2", "ArrowRight", "Search"]) assert.ok(barrel.has(name), name)
  for (const [, id, name] of readme.matchAll(/`([\w-]+)` is `(\w+)`/g)) {
    assert.ok(icons.find(icon => icon.name === id)?.aliases.includes(name), `${id} must export ${name}`)
    barrel.add(name)
  }
  verifyImports(true)
  run(`import assert from "node:assert/strict"
    import Trash from "${PACKAGE}/icons/trash-2"
    import { Trash2 } from "${PACKAGE}/react"
    assert.equal(Trash, Trash2)`)
}

test("the exact README pin delivers the promised version, facts, imports and commands offline", t => {
  const readme = readFileSync(join(ROOT, "README.md"), "utf8")
  const entity = JSON.parse(readFileSync(join(ROOT, "tools/entity.json"), "utf8"))
  const pin = installPin(t, readme, entity)
  if (!pin) return
  const imports = checkPinPromises(readme, entity, pin)
  runPinExamples(readme, pin, imports)
})

test("the front door rejects a newer version, inflated count, missing export or stale find example", t => {
  const readme = readFileSync(join(ROOT, "README.md"), "utf8")
  const entity = JSON.parse(readFileSync(join(ROOT, "tools/entity.json"), "utf8"))
  const pin = installPin(t, readme, entity)
  if (!pin) return
  const verify = text => checkPinPromises(text, entity, pin)
  verify(readme)
  assert.throws(() => verify(readme.replace(`v${pin.pkg.version}`, "v99.0.0")), /README version/)
  assert.throws(() => verify(readme.replace(/^This pin installs .*$/m, "This pin installs 99.0.0.")), /install version/)
  assert.throws(() => verify(readme.replace(/(<!--fact:masterSvgs-->\s*)\d+/, (_, start) => start + (pin.icons.length + 1))), /pinned masterSvgs/)
  assert.throws(() => verify(readme.replace(`${PACKAGE}/motion`, `${PACKAGE}/missing`)), /missing export .\/missing/)
  assert.throws(() => verify(readme.replace("import { Trash2 }", "import { Other }")), /pinned find output/)
})

test("the documents name every entry, public name and error code, and every link between them works", () => {
  const read = (file) => readFileSync(join(ROOT, file), "utf8")
  const files = ["README.md", "AGENTS.md", "CHANGELOG.md", "CONTRIBUTING.md", "DESIGN.md", ...readdirSync(join(ROOT, "docs")).filter((f) => f.endsWith(".md")).map((f) => `docs/${f}`)]

  // GitHub makes a heading's anchor from its text: lower case, no punctuation, hyphens for spaces.
  const prose = (file) => read(file).replace(/^ *```[\s\S]*?^ *```$/gm, "")
  const anchors = (file) => [...prose(file).matchAll(/^#+ (.+)$/gm)].map(([, text]) => text.replace(/<!--.*?-->/g, "").toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-"))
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
