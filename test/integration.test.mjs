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
import { createSprite } from "../sprite.mjs"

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

test("the README <Icon> component draws the 16 px master when the sprite and the name ask for it", async () => {
  const readme = read("README.md")
  const [, sample] = readme.match(/```tsx\n(import \{ createElement as h \}[\s\S]*?)```/)
  const [, name, size] = readme.match(/<Icon name="([a-z0-9-]+-16)" size=\{(\d+)\} \/>/)
  const { outputFiles } = await build({ stdin: { contents: sample, resolveDir: ROOT, loader: "tsx" }, bundle: true, format: "esm", write: false })
  const { Icon } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`)
  const svg = Icon({ name, size: Number(size) })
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
  assert.deepEqual([...entity.compactMasterNames].sort(), compact)
  assert.deepEqual(
    [counts.masterSvgs, counts.compactMasters, counts.totalSvgFiles, counts.scripts, counts.packageFilesEntries, entity.testFileCount, entity.softwareVersion],
    [icons.length, compact.length, icons.length + compact.length, count("scripts", ".mjs"), json("package.json").files.length, count("test", ".test.mjs"), json("package.json").version],
  )
  assert.deepEqual(entity.exports.map((row) => row.subpath).sort(), Object.keys(json("package.json").exports).sort())
})

test("the landing page shows the current numbers and drawings", () => {
  const home = read("index.html").replace(/<script[\s\S]*?<\/script>/g, "")
  const { counts, softwareVersion } = entity
  const facts = home.match(/<ul class="facts".*?<\/ul>/s)[0].replace(/<[^>]*>/g, "")
  for (const text of [`v${softwareVersion}`, `${counts.masterSvgs} icons`, `${counts.compactMasters} small-size drawings`,
    "693 B gzip for Search in React", "0 runtime dependencies"]) assert.ok(facts.includes(text), text)
  const specimens = [...home.matchAll(/class="key" type="button" data-icon="([a-z0-9-]+)"[^>]*><svg[^>]*><use href=".\/sprite.svg#icon-([^"]+)"/g)]
  assert.equal(specimens.length, 18)
  assert.equal(new Set(specimens.map(match => match[1])).size, 18)
  for (const [, name, symbol] of specimens) {
    assert.equal(name, symbol)
    assert.ok(icons.some(icon => icon.name === name))
  }
  assert.ok(home.includes(read("svg/compass.svg").trim()))
  const catalog = home.split("<!-- AEO:CATALOG:START -->")[1].split("<!-- AEO:CATALOG:END -->")[0]
  const field = home.split("<!-- FIELD:START -->")[1].split("<!-- FIELD:END -->")[0]
  const ids = icons.map(icon => icon.name)
  const spriteNames = html => [...html.matchAll(/sprite.svg#icon-([^"]+)"/g)].map(match => match[1])
  assert.deepEqual([...catalog.matchAll(/data-value="([^"]+)"/g)].map(match => match[1]), ids)
  assert.deepEqual(spriteNames(catalog), ids)
  assert.deepEqual(spriteNames(field).sort(), ids)
  assert.equal(spriteNames(field)[Math.floor(ids.length / 2)], "compass")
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
    assert.deepEqual([undo.status, undo.stdout, undo.stderr], [0, "rotate-ccw  0.77  Undo  撤销\n", ""])
    const json = run("find", "取消", "--lang=zh-CN", "--json", "--limit", "2")
    const answer = JSON.parse(json.stdout)
    assert.deepEqual([json.status, answer.status, answer.ambiguous, answer.matches.length], [0, "ambiguous", ["circle-stop", "rotate-ccw", "x"], 2])
    assert.deepEqual([answer.matches[0].react, answer.matches[0].direction, answer.matches[0].reasons], ["CircleStop", "keep", [{ kind: "choice", term: "取消" }]])
    const pause = run("find", "暂停", "--lang", "zh-CN", "--json")
    assert.equal(pause.status, 1)
    assert.match(pause.stderr, /No icon shows "暂停"\. Related, but not the same: circle-stop, play\./)
    assert.deepEqual(JSON.parse(pause.stdout), { status: "no-match", matches: [], ambiguous: [], missing: [{ term: "暂停", nearest: ["circle-stop", "play"] }] })
    assert.match(run("find", "停止打印", "--lang", "zh-CN").stderr, /No icon shows "打印"\.\nNo icon fits all of "停止打印"/)
    assert.deepEqual([run("find", "暂停").status, run("find", "暂停", "--json").stdout], [1, "[]\n"])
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
