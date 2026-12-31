import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"
import { build } from "esbuild"
import { isLegible, legibility, rasterize } from "../scripts/raster.mjs"
import { createIconSearch } from "../search.mjs"
import { createSprite, spriteHref } from "../sprite.mjs"

// The checks in this file cross a border between two parts of the library.
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const read = (file) => readFileSync(join(ROOT, file), "utf8")
const json = (file) => JSON.parse(read(file))
const icons = json("icons.json")
const semantics = json("semantics.json")
const inventory = json("inventory.json")
const entity = json("tools/entity.json")

test("the optics exceptions and the search data name the same identical drawings", () => {
  const drawn = json("scripts/optics-exceptions.json").filter((row) => row.rule === "duplicate").map((row) => [row.glyph, row.value])
  const meant = Object.entries(semantics.icons).filter(([, record]) => record.sameAs).map(([id, record]) => [id, record.sameAs])
  assert.ok(meant.length > 0)
  assert.deepEqual(drawn.sort(), meant.sort())
})

test("the subset builder writes sprite.svg when it gets every name", () => {
  assert.equal(createSprite(icons, icons.map((icon) => icon.name)), read("sprite.svg"))
})

test("every id that search can return has all four addresses, and the same mirror rule in each file", () => {
  const search = createIconSearch(semantics)
  const sprite = read("sprite.svg")
  const rows = new Map(inventory.icons.map((row) => [row.name, row]))
  for (const icon of icons) {
    const { name } = icon
    const top = search(semantics.icons[name].title, { limit: 50 }).map((match) => match.id)
    assert.ok(top.includes(name), `the title of ${name} does not find it`)
    assert.ok(existsSync(join(ROOT, `icons/${name}.mjs`)) && existsSync(join(ROOT, `svg/${name}.svg`)), `${name} has no module or no SVG`)
    assert.ok(sprite.includes(`<symbol id="icon-${name}"`), `${name} has no symbol`)
    assert.ok(rows.get(name).reactExports.length > 0, `${name} has no React name`)
    assert.equal(semantics.icons[name].direction === "mirror", inventory.rtlMirrored.includes(name), `${name}: direction and rtlMirrored differ`)
  }
})

test("find --json gives a React name that ./react exports, for the icon that it names", async () => {
  const react = await import("../react.mjs")
  const { run } = await import("../bin/find.mjs")
  let checked = 0
  for (const { name } of icons) {
    let out = ""
    await run([...semantics.icons[name].title.split(" "), "--json", "--limit", "50"], { stdout: { write: (text) => (out += text) }, stderr: { write() {} } })
    const row = JSON.parse(out).find((match) => match.id === name)
    assert.equal(react[row.react], (await import(`../${row.module}.mjs`)).default, name)
    checked += 1
  }
  assert.equal(checked, icons.length)
})

test("a master for 16 px reaches React, the subset sprite, the inventory and the release record", () => {
  const files = readdirSync(join(ROOT, "svg/compact")).map((file) => file.slice(0, -4)).sort()
  const sprite = createSprite(icons, icons.map((icon) => icon.name), { compact: true })
  assert.deepEqual([...sprite.matchAll(/id="icon-([a-z0-9-]+)-16"/g)].map((match) => match[1]).sort(), files)
  assert.deepEqual(icons.filter((icon) => icon.compactSvg).map((icon) => icon.name).sort(), files)
  assert.deepEqual(inventory.icons.filter((row) => row.compactSvgPath).map((row) => row.name).sort(), files)
  const recorded = new Set(json("history.json").releases.flatMap((release) => [...Object.keys(release.added), ...Object.keys(release.redrawn)]))
  for (const name of files) assert.ok(recorded.has(`${name}@16`), `history.json has no ${name}@16`)
})

test("README sprite compiles under Node16 and ES2022 bundler resolution", t => {
  const dir = mkdtempSync(join(tmpdir(), "oil-tsx-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(join(dir, "node_modules/@phil8-li"), { recursive: true })
  symlinkSync(ROOT, join(dir, "node_modules", json("package.json").name))
  symlinkSync(join(ROOT, "node_modules/@types"), join(dir, "node_modules/@types"))
  writeFileSync(join(dir, "package.json"), '{"type":"module"}')
  const [, sample] = read("README.md").match(/```tsx\n(import \{ createElement as h \}[\s\S]*?)```/u)
  const calls = ["search", "gauge", "gauge-16", "custom"].flatMap(name =>
    [12, 16, 24, "1em"].map(size => 'Icon(' + JSON.stringify({ name, size }) + ')'))
  writeFileSync(join(dir, "Icon.tsx"), sample + calls.join("\n"))
  const errors = []
  for (const [mod, resolution] of [["node16", "node16"], ["es2022", "bundler"]]) {
    const result = spawnSync(process.execPath, [join(ROOT, "node_modules/typescript/bin/tsc"),
      "--noEmit", "--strict", "--target", "es2022", "--module", mod, "--moduleResolution", resolution, "Icon.tsx"],
      { cwd: dir, encoding: "utf8" })
    if (result.status !== 0) errors.push([mod, result.stdout, result.stderr])
  }
  assert.deepEqual(errors, [])
})

// Opt-in selection happens before passing a literal name to the README component.
function checkedIcon(Icon, lookup) {
  const compact = new Set(icons.filter(icon => icon.compactSvg).map(icon => icon.name))
  const known = new Set([...icons.map(icon => icon.name), ...[...compact].map(name => name + "-16")])
  return ({ name, size }) => {
    const href = spriteHref(name, size, id => known.has(id.slice(5)) || lookup?.(id), compact.has(name))
    return Icon({ name: href.slice(6), size })
  }
}

test("the README <Icon> component draws the 16 px master when the sprite and the name ask for it", async () => {
  const readme = read("README.md").replace(/<!--\/?fact\b.*?-->/g, "")
  const [, sample] = readme.match(/```tsx\n(import \{ createElement as h \}[\s\S]*?)```/)
  const [, name, size] = readme.match(/<Icon name="([a-z0-9-]+-16)" size=\{(\d+)\} \/>/)
  const { outputFiles } = await build({ stdin: { contents: sample, resolveDir: ROOT, loader: "tsx" }, bundle: true, format: "esm", write: false })
  const { Icon: LiteralIcon } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`)
  const Icon = checkedIcon(LiteralIcon)
  for (const name of [...icons.map(icon => icon.name), "custom", "custom-16"]) {
    for (const size of [12, 16, 20, 24]) {
      assert.equal(LiteralIcon({ name, size }).props.children.props.href, "#icon-" + name)
    }
  }
  for (const icon of icons) {
    for (const px of [12, 16, 20, 24]) {
      const suffix = px <= 16 && icon.compactSvg ? "-16" : ""
      assert.equal(Icon({ name: icon.name, size: px }).props.children.props.href, "#icon-" + icon.name + suffix)
    }
    const explicit = icon.name + "-16"
    if (icon.compactSvg) assert.equal(Icon({ name: explicit }).props.children.props.href, "#icon-" + explicit)
    else if (!icons.some(i => i.name === explicit)) assert.throws(() => Icon({ name: explicit }), { code: "SPRITE_UNKNOWN_ICON" })
  }
  assert.equal(Icon({ name, size: Number(size) }).props.children.props.href, "#icon-" + name)
  assert.throws(() => Icon({ name: "missing" }), { code: "SPRITE_UNKNOWN_ICON" })
})

test("spriteHref with a catalog checks only custom symbols and rejects DOM collisions", async () => {
  const readme = read("README.md").replace(/<!--\/?fact\b.*?-->/g, "")
  const [, sample] = readme.match(/```tsx\n(import \{ createElement as h \}[\s\S]*?)```/)
  const [, name, size] = readme.match(/<Icon name="([a-z0-9-]+-16)" size=\{(\d+)\} \/>/)
  const { outputFiles } = await build({ stdin: { contents: sample, resolveDir: ROOT, loader: "tsx" }, bundle: true, format: "esm", write: false })
  const { Icon: LiteralIcon } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`)
  const symbolIds = new Set(), collisions = new Map(), lookups = []
  const Icon = checkedIcon(LiteralIcon, id => {
    lookups.push(id)
    return collisions.get(id) ?? (symbolIds.has(id) ? { localName: "symbol" } : null)
  })
  const sprite = createSprite(icons, icons.map(icon => icon.name), { compact: true })
  for (const [, id] of sprite.matchAll(/<symbol id="([^"]+)"/g)) symbolIds.add(id)
  for (const icon of icons) for (const px of [12, 16, 20, 24]) {
    const compact = px <= 16 && existsSync(join(ROOT, "svg/compact", icon.name + ".svg"))
    assert.equal(Icon({ name: icon.name, size: px }).props.children.props.href, "#icon-" + icon.name + (compact ? "-16" : ""))
  }
  for (const id of symbolIds) assert.equal(Icon({ name: id.slice(5) }).props.children.props.href, "#" + id)
  assert.deepEqual(lookups, [])
  const accepted = []
  for (const localName of ["div", "input", "button", "svg", "path", "g", "use", "span", "a", "rect", "symbol"]) {
    for (const px of [12, 24]) {
      const id = "icon-missing" + (px === 12 ? "-16" : "")
      collisions.set(id, { localName, parentNode: { localName: "svg" } })
      if (localName === "symbol" && px === 24) {
        assert.equal(Icon({ name: "missing", size: px }).props.children.props.href, "#" + id)
        collisions.clear()
        continue
      }
      try { Icon({ name: "missing", size: px }); accepted.push([localName, px]) }
      catch (error) { assert.equal(error.code, "SPRITE_UNKNOWN_ICON") }
      collisions.clear()
    }
  }
  assert.deepEqual(accepted, [])
  const svg = Icon({ name, size: Number(size) })
  assert.throws(() => Icon({ name: "missing", size: 16 }), { code: "SPRITE_UNKNOWN_ICON" })
  assert.equal(Icon({ name: "gauge", size: 12 }).props.children.props.href, "#icon-gauge-16")
  symbolIds.delete("icon-search")
  assert.equal(Icon({ name: "search", size: 24 }).props.children.props.href, "#icon-search")
  for (const icon of icons.slice(0, 12)) {
    const name = "custom-" + icon.name
    collisions.set("icon-" + name, { localName: "symbol", parentNode: { localName: "defs" } })
    assert.equal(Icon({ name, size: 12 }).props.children.props.href, "#icon-" + name)
    collisions.delete("icon-" + name)
    assert.throws(() => Icon({ name }), { code: "SPRITE_UNKNOWN_ICON" })
  }
  assert.equal(svg.props.width, 16)
  const { href } = svg.props.children.props
  assert.ok(createSprite(icons, [name.slice(0, -3)], { compact: true }).includes(`<symbol id="${href.slice(1)}"`))

  // The numbers in the text: how many have a master, and how many need it by the rule of the project.
  const small = icons.filter((icon) => icon.compactSvg)
  const unreadable = small.filter((icon) => !isLegible(legibility(rasterize(icon.svg), 16), 16))
  assert.ok(readme.includes(`${small.length} dense icons have such a`) && readme.includes(`${unreadable.length} of them are not readable at 16 px`))
})

test("the counts in tools/entity.json are the counts of the checkout", () => {
  const count = (dir, end) => readdirSync(join(ROOT, dir)).filter((file) => file.endsWith(end)).length
  const compact = readdirSync(join(ROOT, "svg/compact")).map((file) => file.slice(0, -4)).sort()
  const { counts } = entity
  for (const file of ["tools/entity.json", "README.md", "index.html", "index.md", "setup.md", "llms.txt", "llms-full.txt", "compare/index.html", "compare/index.md", "DESIGN.md"]) {
    assert.doesNotMatch(read(file), /\b[0-9,]+ (?:unit )?tests\b/i, file)
  }
  assert.ok(!("testCount" in entity) && !("testFileCount" in entity))
  assert.deepEqual([...entity.compactMasterNames].sort(), compact)
  assert.deepEqual(
    [counts.masterSvgs, counts.compactMasters, counts.totalSvgFiles, counts.scripts, counts.packageFilesEntries, entity.softwareVersion],
    [icons.length, compact.length, icons.length + compact.length, count("scripts", ".mjs"), json("package.json").files.length, json("package.json").version],
  )
  assert.deepEqual(entity.exports.map((row) => row.subpath).sort(), Object.keys(json("package.json").exports).sort())
})

test("the landing page shows the current numbers and drawings", () => {
  const home = read("index.html").replace(/<script[\s\S]*?<\/script>/g, "")
  const { counts, softwareVersion } = entity
  const factsBlock = home.match(/<ul class="facts" id="facts">([\s\S]*?)<\/ul>/)[1]
  assert.equal((factsBlock.match(/<li\b/g) || []).length, 4)
  const facts = factsBlock.replace(/<[^>]*>/g, "")
  for (const text of [`${counts.masterSvgs} icons`, `${counts.compactMasters} with a separate 16px drawing`,
    "693 B for one React icon after gzip", "0 runtime dependencies"]) assert.ok(facts.includes(text), text)
  const contrib = home.match(/<div class="contrib" id="contribute">([\s\S]*?)<\/div>/)[1]
  assert.ok(contrib.includes(`v${softwareVersion}`), `v${softwareVersion}`)
  assert.ok(home.includes(read("svg/compass.svg").trim()))
  const catalog = home.split("<!-- AEO:CATALOG:START -->")[1].split("<!-- AEO:CATALOG:END -->")[0]
  const ids = icons.map(icon => icon.name)
  const spriteNames = html => [...html.matchAll(/sprite.svg#icon-([^"]+)"/g)].map(match => match[1])
  assert.deepEqual([...catalog.matchAll(/data-value="([^"]+)"/g)].map(match => match[1]), ids)
  assert.deepEqual(spriteNames(catalog), ids)
})

test("the gates run, and do not pass in silence, when the checkout is reached through a link", () => {
  const dir = mkdtempSync(join(tmpdir(), "oil-link-"))
  try {
    symlinkSync(ROOT, join(dir, "checkout"))
    for (const args of [["check-optics.mjs", "--glyph", "search"], ["build-inventory.mjs", "--check"], ["build-history.mjs", "--check"], ["sync-assets.mjs", "--check"], ["audit-icons.mjs"]]) {
      const { status, stdout } = spawnSync(process.execPath, [join(dir, "checkout/scripts", args[0]), ...args.slice(1)], { encoding: "utf8" })
      assert.equal(status, 0, args[0])
      assert.ok(stdout.trim(), `${args[0]} printed nothing`)
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("find and sprite work together from an installed archive, on a path with a space", () => {
  const dir = mkdtempSync(join(tmpdir(), "oil integration "))
  try {
    execFileSync("npm", ["pack", "--ignore-scripts", "--pack-destination", dir], { cwd: ROOT, stdio: "pipe" })
    const home = join(dir, "node_modules/@phil8-li/open-icon-library")
    mkdirSync(home, { recursive: true })
    execFileSync("tar", ["-xzf", join(dir, readdirSync(dir).find((file) => file.endsWith(".tgz"))), "--strip-components=1", "-C", home])
    mkdirSync(join(dir, "node_modules/.bin"))
    symlinkSync("../@phil8-li/open-icon-library/bin/open-icons.mjs", join(dir, "node_modules/.bin/open-icons"))
    const run = (...args) => spawnSync(process.execPath, [join(dir, "node_modules/.bin/open-icons"), ...args], { cwd: dir, encoding: "utf8" })

    const found = run("find", "remove this file for good", "--limit", "3", "--json")
    assert.equal(found.status, 0, found.stderr)
    const matches = JSON.parse(found.stdout)
    assert.ok(matches.length > 0 && matches.length <= 3)
    mkdirSync(join(dir, "src"))
    writeFileSync(join(dir, "src/page.html"), matches.map((match) => `<svg><use href="${match.sprite}"></use></svg>`).join("\n"))
    const built = run("sprite", "--scan", "src", "--out", "icons.svg")
    assert.equal(built.status, 0, built.stderr)
    const ids = [...readFileSync(join(dir, "icons.svg"), "utf8").matchAll(/<symbol id="([^"]+)"/g)].map((match) => `#${match[1]}`)
    assert.deepEqual(ids.sort(), matches.map((match) => match.sprite).sort())
    assert.equal(run("sprite", "--scan", "src", "--out", "icons.svg", "--check").status, 0)

    // The engine and the pack come from the archive too, and only with --lang.
    const undo = run("find", "撤销编辑", "--lang", "zh-CN", "--limit", "1")
    assert.deepEqual([undo.status, undo.stdout, undo.stderr], [0, "rotate-ccw  0.77  Undo  撤销\nimport { RotateCcw } from \"@phil8-li/open-icon-library/react\"\n", ""])
    const json = run("find", "取消", "--lang=zh-CN", "--json", "--limit", "2")
    const answer = JSON.parse(json.stdout)
    assert.deepEqual([json.status, answer.status, answer.ambiguous, answer.matches.length], [0, "ambiguous", ["circle-stop", "rotate-ccw", "x"], 2])
    assert.deepEqual([answer.matches[0].react, answer.matches[0].direction, answer.matches[0].reasons], ["CircleStop", "keep", [{ kind: "choice", term: "取消" }]])
    const pause = run("find", "暂停播放", "--lang", "zh-CN", "--json")
    assert.equal(pause.status, 0, pause.stderr)
    const pauseData = JSON.parse(pause.stdout)
    assert.deepEqual([pauseData.status, pauseData.matches[0]?.id, pauseData.missing], ["match", "pause", []])
    assert.ok(pauseData.matches.every((m) => m.id !== "stop" && m.id !== "circle-stop"))
    const redo = run("find", "重做", "--lang", "zh-CN", "--json", "--limit", "1")
    assert.equal(redo.status, 0, redo.stderr)
    const redoData = JSON.parse(redo.stdout)
    assert.deepEqual([redoData.status, redoData.matches[0]?.id, redoData.missing], ["match", "redo", []])
    const cut = run("find", "剪切", "--lang", "zh-CN", "--json")
    assert.equal(cut.status, 1)
    assert.match(cut.stderr, /No icon shows "剪切"\. Related, but not the same: copy\./)
    assert.deepEqual(JSON.parse(cut.stdout), { status: "no-match", matches: [], ambiguous: [], missing: [{ term: "剪切", nearest: ["copy"] }] })
    assert.match(run("find", "停止打印", "--lang", "zh-CN").stderr, /No icon shows "打印"\.\nNo icon fits all of "停止打印"/)
    assert.deepEqual([run("find", "打印").status, run("find", "打印", "--json").stdout], [1, "[]\n"])
    for (const args of [["--lang"], ["--lang", "fr"], ["--lang=__proto__"], ["--lang", "--json"]]) {
      const refused = run("find", "bell", ...args)
      assert.equal(refused.status, 2, args.join(" "))
      assert.match(refused.stderr, /Unknown --lang value ".*"\. Use one of: zh-CN\./)
    }
    for (const file of ["search-packs.mjs", "packs"]) rmSync(join(home, file), { recursive: true })
    assert.equal(run("find", "bell").status, 0, "a plain search does not need them")
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
