import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import test from "node:test"
import { inspectAll } from "../scripts/build-inventory.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
// What a person edits, and what the scripts write from it. history.json is both: it keeps the closed releases.
const SOURCES = ["catalog", "scripts", "sprite.mjs", "create-icon.mjs", "stroke.mjs", "package.json", "coverage.json", "excluded.json", "history.json", "LICENSE-lucide.txt", "site/engine/stories.mjs", "site/engine/story-builders.mjs", "site/engine/physics.mjs", "site/engine/svg-parts.mjs", "site/catalog-meta.mjs"]
const GENERATED = ["svg", "icons", "icons.json", "semantics.json", "sprite.svg", "react.mjs", "react.d.mts", "inventory.json", "site/engine/stories"]
const WATCHED = [...GENERATED, "history.json", "coverage.json", "site/catalog-meta.mjs"]
const STEPS = ["scripts/sync-assets.mjs", "scripts/build-inventory.mjs", "scripts/build-history.mjs"]

function sandbox(t, { generated = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "oil-records-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const file of generated ? [...SOURCES, ...GENERATED] : SOURCES) cpSync(join(ROOT, file), join(dir, file), { recursive: true })
  symlinkSync(join(ROOT, "node_modules"), join(dir, "node_modules"))
  const run = (script, ...args) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(dir, script), ...args], { cwd: dir, encoding: "utf8" })
    return { status, out: `${stdout}${stderr}` }
  }
  return {
    dir,
    run,
    build: () => { for (const step of STEPS) assert.equal(run(step).status, 0, step) },
    read: (file) => readFileSync(join(dir, file), "utf8"),
    write: (file, text) => { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), text) },
  }
}

/** Every file below the given paths, as { path: text }. */
function filesOf(root, paths = WATCHED) {
  const out = {}
  for (const path of paths) {
    const full = join(root, path)
    if (!existsSync(full)) continue
    const names = readdirSync(dirname(full), { withFileTypes: true }).find((entry) => join(dirname(full), entry.name) === full).isDirectory()
      ? readdirSync(full, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile() && !entry.name.startsWith(".")).map((entry) => join(entry.parentPath, entry.name))
      : [full]
    for (const name of names) out[name.slice(root.length + 1)] = readFileSync(name, "utf8")
  }
  return out
}
const changed = (before, after) => [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((file) => before[file] !== after[file]).sort()

/** The files that CONTRIBUTING.md shows under "Example: a new icon". */
function exampleRecord() {
  const guide = readFileSync(join(ROOT, "CONTRIBUTING.md"), "utf8")
  const example = guide.split("### Example: a new icon\n")[1].split("\n### ")[0]
  return Object.fromEntries([...example.matchAll(/^`(catalog\/[^`]+)`\n\n```\w+\n([\s\S]*?\n)```$/gm)].map(([, file, text]) => [file, text]))
}

test("the records alone give the same bytes as every published file", (t) => {
  const { dir, build } = sandbox(t, { generated: false })
  build()
  const want = filesOf(ROOT)
  assert.ok(Object.keys(want).length > 550)
  assert.deepEqual(changed(want, filesOf(dir)), [])
  const records = readdirSync(join(ROOT, "catalog")).filter((id) => !id.startsWith("_") && !id.startsWith("."))
  assert.deepEqual(records.sort(), JSON.parse(want["icons.json"]).map((icon) => icon.name))
})

test("--check fails when a generated file or a record changes alone, writes nothing and names the file to edit", (t) => {
  const { dir, run, read, write } = sandbox(t)
  const check = () => run("scripts/sync-assets.mjs", "--check")
  assert.equal(check().status, 0)
  for (const [file, from, to, message] of [
    ["svg/bell.svg", 'stroke-width="2"', 'stroke-width="3"', "svg/bell.svg differs from catalog/bell/icon.svg"],
    ["svg/compact/gauge.svg", 'stroke-width="2"', 'stroke-width="3"', "svg/compact/gauge.svg differs from catalog/gauge/icon-16.svg"],
    ["icons.json", '"SearchIcon"', '"SearchIkon"', "icons.json differs from"],
    ["semantics.json", '"title": "Archive"', '"title": "Attic"', "semantics.json differs from"],
    ["site/engine/stories/tools.mjs", "motionClass:", "motionClass :", "site/engine/stories/tools.mjs differs from"],
    ["site/catalog-meta.mjs", '"bell": "status"', '"bell": "tools"', "site/catalog-meta.mjs differs from"],
    ["sprite.svg", 'id="icon-bell"', 'id="icon-bel"', "sprite.svg"],
    ["react.mjs", "SearchIcon", "SearchIkon", "react.mjs"],
    ["icons/bell.mjs", 'Icon("bell"', 'Icon("bel"', "icons/bell.mjs"],
    ["catalog/bell/icon.svg", 'stroke-width="2"', 'stroke-width="3"', "svg/bell.svg differs from catalog/bell/icon.svg"],
    ["catalog/gauge/icon-16.svg", 'stroke-width="2"', 'stroke-width="3"', "svg/compact/gauge.svg differs from catalog/gauge/icon-16.svg"],
    ["catalog/bell/icon.json", '"label": "', '"label": "My ', "semantics.json differs from"],
    ["catalog/bell/story.mjs", "duration:", "duration :", "site/engine/stories/signals.mjs differs from"],
  ]) {
    const before = read(file)
    const edited = before.replace(from, to)
    assert.notEqual(edited, before, file)
    write(file, edited)
    const all = filesOf(dir)
    const { status, out } = check()
    assert.equal(status, 1, file)
    assert.ok(out.includes(message), `${file}: ${out}`)
    assert.deepEqual(changed(all, filesOf(dir)), [], `${file}: --check wrote a file`)
    write(file, before)
  }
  write("svg/new-drawing.svg", read("svg/bell.svg"))
  assert.match(check().out, /svg\/new-drawing\.svg has no record\. Move it to catalog\/new-drawing\/icon\.svg/)
  rmSync(join(dir, "svg/new-drawing.svg"))
  assert.equal(check().status, 0)
})

test("a write run keeps a drawing that somebody edited in svg/, and rebuilds the rest", (t) => {
  const { dir, run, read, write } = sandbox(t)
  const before = filesOf(dir)
  write("svg/bell.svg", read("svg/bell.svg").replace('width="24"', 'width="25"'))
  const mine = read("svg/bell.svg")
  const refused = run("scripts/sync-assets.mjs")
  assert.equal(refused.status, 1)
  assert.match(refused.out, /svg\/bell\.svg was edited by hand\. Move the edit to catalog\/bell\/icon\.svg/)
  assert.equal(read("svg/bell.svg"), mine)
  rmSync(join(dir, "svg/bell.svg"))
  write("semantics.json", "{}")
  assert.equal(run("scripts/sync-assets.mjs").status, 0)
  assert.deepEqual(changed(before, filesOf(dir)), [])
})

test("the record in CONTRIBUTING.md is all that a new icon needs, and without it every byte comes back", async (t) => {
  const { dir, run, build, read, write } = sandbox(t)
  const before = filesOf(dir)
  const record = exampleRecord()
  assert.deepEqual(Object.keys(record), ["catalog/align-left/icon.json", "catalog/align-left/icon.svg", "catalog/align-left/story.mjs"])
  for (const [file, text] of Object.entries(record)) write(file, text)
  // The guide calls the 16 px drawing optional, so add it here.
  write("catalog/align-left/icon-16.svg", record["catalog/align-left/icon.svg"].replace("M3 12h10", "M3 12h9"))
  build()
  for (const step of STEPS) assert.equal(run(step, "--check").status, 0, step)

  const size = JSON.parse(before["icons.json"]).length + 1
  const icons = JSON.parse(read("icons.json"))
  const icon = icons.find((row) => row.name === "align-left")
  assert.deepEqual([icons.length, icon.rtl, icon.aliases, icon.svg], [size, true, ["AlignLeft"], record["catalog/align-left/icon.svg"].trim()])
  assert.match(icon.compactSvg, /M3 12h9/)
  assert.deepEqual(icons.map((row) => row.name), icons.map((row) => row.name).sort())
  const { icons: meanings } = JSON.parse(read("semantics.json"))
  assert.deepEqual([Object.keys(meanings).length, meanings["align-left"].direction], [size, "mirror"])
  assert.match(read("sprite.svg"), /<symbol id="icon-align-left"/)
  assert.match(read("react.d.mts"), /export declare const AlignLeft: LucideIcon/)
  const inventory = JSON.parse(read("inventory.json"))
  assert.equal(inventory.summary.totalIcons, size)
  assert.ok(inventory.rtlMirrored.includes("align-left"))
  const prevAdded = Object.keys(JSON.parse(before["history.json"]).releases.at(-1).added)
  const nextAdded = Object.keys(JSON.parse(read("history.json")).releases.at(-1).added)
  assert.deepEqual(nextAdded.filter((k) => !prevAdded.includes(k)), ["align-left", "align-left@16"])

  const load = (file) => import(pathToFileURL(join(dir, file)).href)
  assert.equal((await load("react.mjs")).AlignLeft.displayName, "align-left")
  assert.equal((await load("site/catalog-meta.mjs")).CATEGORY_BY_NAME["align-left"], "actions")
  const { ICON_STORIES } = await load("site/engine/stories.mjs")
  assert.equal(Object.keys(ICON_STORIES).length, size)
  assert.equal(ICON_STORIES["align-left"].motionClass, "drawing")

  // Only generated files changed, and no old drawing, module or story did.
  const own = /^(?:svg\/(?:compact\/)?|icons\/)align-left\./
  assert.deepEqual(changed(before, filesOf(dir)).filter((file) => !own.test(file)), [
    "history.json", "icons.json", "inventory.json", "react.d.mts", "react.mjs", "semantics.json", "site/catalog-meta.mjs",
    "site/engine/stories/drawing.mjs", "site/engine/stories/gestures.mjs", "sprite.svg",
  ])

  rmSync(join(dir, "catalog/align-left"), { recursive: true })
  build()
  assert.deepEqual(changed(before, filesOf(dir)), [])
})

test("a story may bring a helper that its group does not import yet", async (t) => {
  const { run, read, write } = sandbox(t)
  const record = exampleRecord()
  const head = read("catalog/_stories/directional.head.mjs")
  assert.doesNotMatch(head, /^  settle,$/m)
  record["catalog/align-left/icon.json"] = record["catalog/align-left/icon.json"].replace('"group": "drawing"', '"group": "directional"')
  for (const [file, text] of Object.entries(record)) write(file, text)
  assert.equal(run("scripts/sync-assets.mjs").status, 0)
  assert.match(read("site/engine/stories/directional.mjs"), /\n  lunge,\n  settle,\n  shapeContainer,\n  wrapPart,\n\} from "\.\.\/story-builders\.mjs";/)
  // Without the import, the story would throw only when somebody plays it.
  write("catalog/align-left/story.mjs", record["catalog/align-left/story.mjs"].replace("settle, ", ""))
  const { status, out } = run("scripts/sync-assets.mjs")
  assert.equal(status, 1)
  assert.match(out, /catalog\/align-left\/story\.mjs: add settle to an import from/)
})

test("a wrong record stops the build, writes nothing and names the file and the field", (t) => {
  const { dir, run, read, write } = sandbox(t)
  const before = filesOf(dir)
  const json = JSON.parse(read("catalog/bell/icon.json"))
  const cases = [
    ["catalog/bell/icon.json", "{", /catalog\/bell\/icon\.json: /],
    ["catalog/bell/icon.json", { ...json, name: "bell" }, /icon\.json: unknown key "name"/],
    ["catalog/bell/icon.json", { ...json, meaning: { ...json.meaning, direction: "mirror" } }, /unknown key "meaning\.direction"/],
    ["catalog/bell/icon.json", { ...json, meaning: { ...json.meaning, category: "misc" } }, /meaning\.category must be one of navigation, /],
    ["catalog/bell/icon.json", { ...json, meaning: undefined }, /meaning must be an object/],
    ["catalog/bell/icon.json", { ...json, aliases: [] }, /expected at least one React alias/],
    ["catalog/bell/icon.json", { ...json, aliases: ["Search"] }, /search\/icon\.json: duplicate React alias Search, also in bell/],
    ["catalog/bell/icon.json", { ...json, rtl: false }, /rtl must be true or omitted/],
    ["catalog/bell/icon.json", { ...json, story: { group: "loud" } }, /story\.group must be one of containers, /],
    ["catalog/bell/icon.json", { ...json, story: { ...json.story, order: json.story.order + 1 } }, /story\.order \d+ is taken by/],
    ["catalog/bell/story.mjs", read("catalog/search/story.mjs"), /story\.mjs: must hold one story with the key "bell"/],
    ["catalog/bell/story.mjs", "const a = 1\n", /story\.mjs: must be "export default \{"/],
    ["catalog/bell/notes.txt", "x", /catalog\/bell: unexpected notes\.txt/],
    ["catalog/New Icon/icon.json", "{}", /catalog\/New Icon: expected a folder with an id/],
    ["catalog/half/icon.json", "{}", /catalog\/half: missing icon\.svg, story\.mjs/],
  ]
  for (const [file, value, message] of cases) {
    const was = existsSync(join(dir, file)) ? read(file) : null
    write(file, typeof value === "string" ? value : JSON.stringify(value))
    const { status, out } = run("scripts/sync-assets.mjs")
    assert.equal(status, 1, String(message))
    assert.match(out, message)
    if (was === null) rmSync(join(dir, file.endsWith("notes.txt") ? file : dirname(file)), { recursive: true })
    else write(file, was)
  }
  assert.deepEqual(changed(before, filesOf(dir)), [])
  rmSync(join(dir, "catalog"), { recursive: true })
  assert.match(run("scripts/sync-assets.mjs", "--check").out, /catalog\/ is missing\. It holds the only source of each icon/)
})

test("the records stay out of the package, and workers give the numbers of one thread", async () => {
  const { files } = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"))
  assert.ok(!files.some((file) => file.startsWith("catalog")))
  const icons = JSON.parse(readFileSync(join(ROOT, "icons.json"), "utf8")).slice(0, 30).map(({ name, svg, compactSvg }) => ({ name, primary: svg, compact: compactSvg }))
  icons.splice(7, 0, { name: "broken", primary: "not a drawing" }, { name: "half", primary: icons[0].primary, compact: "not a drawing" })
  const one = await inspectAll(icons, 1)
  assert.deepEqual(await inspectAll(icons, 4), one)
  assert.ok(one[7].measureError && one[7].pictureError && one[8].compactError && one[8].picture.ink)
})
