import { playStory, withStoryDOM } from "../scripts/lib/story-node.mjs"
import { createIconSearch } from "../search.mjs"
import { createHash } from "node:crypto"
import { parseStory, readRecords } from "../scripts/build-from-records.mjs"
import contract from "./fixtures/contract-0.1.0.json" with { type: "json" }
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
const SOURCES = ["catalog", "scripts", "sprite.mjs", "create-icon.mjs", "stroke.mjs", "package.json", "coverage.json", "excluded.json", "history.json", "LICENSE-lucide.txt", "site/engine/stories.mjs", "site/engine/story-builders.mjs", "site/engine/physics.mjs", "site/engine/player.mjs", "site/engine/svg-parts.mjs", "site/catalog-meta.mjs"]
const GENERATED = ["svg", "icons", "icons.json", "semantics.json", "sprite.svg", "react.mjs", "react.d.mts", "inventory.json", "site/engine/stories"]
const WATCHED = [...GENERATED, "history.json", "coverage.json", "site/catalog-meta.mjs"]
const STEPS = ["scripts/sync-assets.mjs", "scripts/build-inventory.mjs", "scripts/build-history.mjs"]

function sandbox(t, { generated = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "oil-records-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const file of generated ? [...SOURCES, ...GENERATED] : SOURCES) cpSync(join(ROOT, file), join(dir, file), { recursive: true })
  symlinkSync(join(ROOT, "node_modules"), join(dir, "node_modules"))
  const run = (script, ...args) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(dir, script), ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, NODE_TEST_CONTEXT: undefined } })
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
function exampleRecord(icons = JSON.parse(readFileSync(join(ROOT, "icons.json"), "utf8"))) {
  let suffix = ""
  for (let n = 2; icons.some(icon => icon.name === "align-left" + suffix || icon.aliases.includes("AlignLeft" + suffix)); n++) suffix = String(n)
  const guide = readFileSync(join(ROOT, "CONTRIBUTING.md"), "utf8")
  const example = guide.replaceAll("align-left", "align-left" + suffix).replaceAll("AlignLeft", "AlignLeft" + suffix).split("### Example: a new icon\n")[1].split("\n### ")[0]
  const files = Object.fromEntries([...example.matchAll(/^`(catalog\/[^`]+)`\n\n```\w+\n([\s\S]*?\n)```$/gm)].map(([, file, text]) => [file, text]))
  if (suffix) {
    const path = `catalog/align-left${suffix}/icon.json`
    const record = JSON.parse(files[path])
    const term = "Alignment" + suffix
    record.meaning = { ...record.meaning, title: term, label: term, actions: [term], objects: [term], intents: [term] }
    files[path] = JSON.stringify(record)
  }
  return files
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
  const id = Object.keys(record)[0].split("/")[1]
  const [alias] = JSON.parse(record[`catalog/${id}/icon.json`]).aliases
  assert.deepEqual(Object.keys(record), [`catalog/${id}/icon.json`, `catalog/${id}/icon.svg`, `catalog/${id}/story.mjs`])
  for (const [file, text] of Object.entries(record)) write(file, text)
  // The guide calls the 16 px drawing optional, so add it here.
  write(`catalog/${id}/icon-16.svg`, record[`catalog/${id}/icon.svg`].replace("M3 12h10", "M3 12h9"))
  build()
  for (const step of STEPS) assert.equal(run(step, "--check").status, 0, step)

  const size = JSON.parse(before["icons.json"]).length + 1
  const icons = JSON.parse(read("icons.json"))
  const icon = icons.find((row) => row.name === id)
  assert.deepEqual([icons.length, icon.rtl, icon.aliases, icon.svg], [size, true, [alias], record[`catalog/${id}/icon.svg`].trim()])
  assert.match(icon.compactSvg, /M3 12h9/)
  assert.deepEqual(icons.map((row) => row.name), icons.map((row) => row.name).sort())
  const { icons: meanings } = JSON.parse(read("semantics.json"))
  assert.deepEqual([Object.keys(meanings).length, meanings[id].direction], [size, "mirror"])
  assert.match(read("sprite.svg"), new RegExp(`<symbol id="icon-${id}"`))
  assert.match(read("react.d.mts"), new RegExp(`export declare const ${alias}: LucideIcon`))
  const inventory = JSON.parse(read("inventory.json"))
  assert.equal(inventory.summary.totalIcons, size)
  assert.ok(inventory.rtlMirrored.includes(id))
  const prevAdded = Object.keys(JSON.parse(before["history.json"]).releases.at(-1).added)
  const nextAdded = Object.keys(JSON.parse(read("history.json")).releases.at(-1).added)
  assert.deepEqual(nextAdded.filter((k) => !prevAdded.includes(k)), [id, `${id}@16`])

  const load = (file) => import(pathToFileURL(join(dir, file)).href)
  assert.equal((await load("react.mjs"))[alias].displayName, id)
  assert.equal((await load("site/catalog-meta.mjs")).CATEGORY_BY_NAME[id], "actions")
  const { ICON_STORIES } = await load("site/engine/stories.mjs")
  assert.equal(Object.keys(ICON_STORIES).length, size)
  assert.equal(ICON_STORIES[id].motionClass, "drawing")

  // Only generated files changed, and no old drawing, module or story did.
  const own = new RegExp(`^(?:svg/(?:compact/)?|icons/)${id}[.]`)
  assert.deepEqual(changed(before, filesOf(dir)).filter((file) => !own.test(file)), [
    "history.json", "icons.json", "inventory.json", "react.d.mts", "react.mjs", "semantics.json", "site/catalog-meta.mjs",
    "site/engine/stories/drawing.mjs", "site/engine/stories/gestures.mjs", "sprite.svg",
  ])

  rmSync(join(dir, `catalog/${id}`), { recursive: true })
  build()
  assert.deepEqual(changed(before, filesOf(dir)), [])
})

test("a story may bring a helper that its group does not import yet", async (t) => {
  const { run, read, write } = sandbox(t)
  const record = exampleRecord()
  const id = Object.keys(record)[0].split("/")[1]
  const head = read("catalog/_stories/directional.head.mjs")
  assert.doesNotMatch(head, /^  settle,$/m)
  record[`catalog/${id}/icon.json`] = record[`catalog/${id}/icon.json`].replace('"group": "drawing"', '"group": "directional"')
  for (const [file, text] of Object.entries(record)) write(file, text)
  assert.equal(run("scripts/sync-assets.mjs").status, 0)
  assert.match(read("site/engine/stories/directional.mjs"), /\n  lunge,\n  settle,\n  shapeContainer,\n  wrapPart,\n\} from "\.\.\/story-builders\.mjs";/)
  // Without the import, the story would throw only when somebody plays it.
  write(`catalog/${id}/story.mjs`, record[`catalog/${id}/story.mjs`].replace("settle, ", ""))
  const { status, out } = run("scripts/sync-assets.mjs")
  assert.equal(status, 1)
  assert.match(out, new RegExp(`catalog/${id}/story[.]mjs:.*settle`))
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
  icons.push({ ...icons[0], name: "same-drawing" }, { ...icons[7], name: "also-broken" })
  const one = await inspectAll(icons, 1)
  assert.equal(one.at(-2).metrics.name, "same-drawing")
  assert.match(one.at(-1).measureError, /also-broken/)
  assert.deepEqual(await inspectAll(icons, 4), one)
  assert.ok(one[7].measureError && one[7].pictureError && one[8].compactError && one[8].picture.ink)
})

test("migration ignores release dates and versions but detects drawing changes", () => {
  const history = JSON.parse(readFileSync(join(ROOT, "history.json"), "utf8"))
  const digest = () => migrationDigest({ "icons.json": "[]", "history.json": JSON.stringify(history, null, 2) }, {})
  const baseline = digest()
  for (let i = 0; i < 12; i++) {
    const release = history.releases.at(-1)
    release.date = new Date(Date.UTC(2026, 11, 29 + i)).toISOString().slice(0, 10)
    assert.equal(digest(), baseline)
    release.version = `0.4.${i}`
    assert.equal(digest(), baseline)
    release.added.example = String(i)
    assert.notEqual(digest(), baseline)
    delete release.added.example
  }
})

test("migration preserves public bytes and recorded hover frames", async t => {
  const { dir, build, run, read } = sandbox(t, { generated: false })
  // Formatting changes must not alter the recorded result.
  for (const file of readdirSync(join(dir, "catalog/_stories"))) {
    const path = join(dir, "catalog/_stories", file)
    writeFileSync(path, "// Formatting only\n" + readFileSync(path, "utf8"))
  }
  for (const { id } of readRecords(dir).records) {
    if (!contract.ids.includes(id)) rmSync(join(dir, "catalog", id), { recursive: true })
  }
  build()
  if (JSON.parse(read("history.json")).releases.at(-1).date === null) {
    const result = run("scripts/build-history.mjs", "--release", "2026-12-29")
    assert.equal(result.status, 0, result.out)
  }
  const files = filesOf(dir)
  const { ICON_STORIES } = await import(pathToFileURL(join(dir, "site/engine/stories.mjs")))
  assert.equal(migrationDigest(files, ICON_STORIES), readFileSync(join(ROOT, "test/fixtures/migration.sha256"), "utf8").trim())
})

// Snapshot from 4ffce20. Keep exact file bytes outside story modules, and compare
// the effects and morph poses of each exported story independently of its source form.
function migrationDigest(files, stories) {
  const hash = createHash("sha256")
  for (const path of Object.keys(files).sort()) {
    if (path.startsWith("site/engine/stories/")) continue
    const text = path === "history.json" ? files[path].replace(/^      "(?:version|date)": .*\n/gm, "") : files[path]
    hash.update(JSON.stringify([path, text]))
  }
  withStoryDOM(() => {
    for (const { name, svg } of JSON.parse(files["icons.json"])) {
      hash.update(JSON.stringify([name, playStory(stories[name], svg, true)]))
    }
  })
  return hash.digest("hex")
}

test("category rejects an array containing a valid id", t => {
  const { dir, read, write } = sandbox(t)
  const path = "catalog/bell/icon.json"
  const bell = JSON.parse(read(path))
  bell.meaning.category = [bell.meaning.category]
  write(path, JSON.stringify(bell))
  assert.throws(() => readRecords(dir), /meaning.category/)
})

test("empty compact masters stop generation before deletion", t => {
  const { run, read, write } = sandbox(t)
  const old = read("svg/compact/gauge.svg")
  for (const text of ["", " \n"]) {
    write("catalog/gauge/icon-16.svg", text)
    const result = run("scripts/sync-assets.mjs")
    assert.equal(result.status, 1)
    assert.match(result.out, /gauge\/icon-16.svg/)
    assert.equal(read("svg/compact/gauge.svg"), old)
  }
})

test("one story excludes adjacent keys, spreads and duplicate keys", () => {
  for (const extra of ["search: {}", "...more", "bell: {}", '["other"]: {}']) {
    assert.ok(parseStory(`export default {\n  bell: {}, ${extra},\n}`, "bell").problem, extra)
  }
})

test("the three-file example needs no search or site edits", t => {
  const { dir, write, build, run, read } = sandbox(t)
  const count = JSON.parse(read("icons.json")).length + 1
  for (const file of ["tools", "docs", "site/landing", "semantics.d.mts", "index.html", "README.md", "DESIGN.md", "test", "bin", "search.mjs", "packs", "search-packs.mjs"]) {
    cpSync(join(ROOT, file), join(dir, file), { recursive: true })
  }
  // A larger catalog changes inverse document frequencies, even for unrelated queries.
  const earlier = ["pin", "menu", "search", "bell", "gauge", "users", "route", "palette", "x", "home", "sun", "archive"]
    .map(id => `search("${id}")\n// [{ id: "${id}", score: 1, matched: ["${id}"] }]`).join("\n")
  write("docs/SEARCH.md", earlier + "\n" + read("docs/SEARCH.md").replace(/score: [\d.]+, matched:/, "score: 0, matched:"))
  const record = exampleRecord()
  const id = Object.keys(record)[0].split("/")[1]
  for (const [file, text] of Object.entries(record)) write(file, text)
  build()
  assert.equal(run("tools/aeo-gen.mjs").status, 0)
  const search = spawnSync(process.execPath, ["--test", "test/search.test.mjs"], { cwd: dir, encoding: "utf8", env: { ...process.env, NODE_TEST_CONTEXT: undefined } })
  assert.equal(search.status, 0, search.stdout + search.stderr)
  assert.equal(JSON.parse(read("tools/entity.json")).counts.masterSvgs, count)
  assert.ok(read("index.html").replace(/<!--\/?fact\b.*?-->/g, "").includes(`<b>${count}</b> icons`))
  assert.ok(read("README.md").replace(/<!--\/?fact\b.*?-->/g, "").includes(`${count} monochrome interface icons`))
  const entity = JSON.parse(read("tools/entity.json"))
  assert.ok(entity.featureList.some(line => line.startsWith(entity.counts.reactExports + " tree-shakable")))
  assert.ok(read("tools/entity.json").includes(`matching all ${count} names in svg/`))
  assert.ok(read("tools/entity.json").includes("#icon-<name>-16 symbols"))
  assert.ok(read("tools/entity.json").includes("CC BY 4.0 icons"))
  write(`catalog/${id}/icon-16.svg`, read(`catalog/${id}/icon.svg`).replaceAll('"24"', '"16"'))
  build()
  assert.equal(run("tools/aeo-gen.mjs").status, 0)
  assert.ok(JSON.parse(read("tools/entity.json")).compactMasterNames.includes(id))
})

test("benchmark validates every run, site, search and consistency", () => {
  const source = readFileSync(join(ROOT, "tools/bench-records.mjs"), "utf8")
  const report = JSON.parse(readFileSync(join(ROOT, "docs/records-benchmark.json"), "utf8"))
  checkBenchmark(report)
  assert.doesNotMatch(source, /handEditedFiles: 0/)
  for (const part of ["tools/aeo-gen.mjs", "test/consistency.test.mjs", "test/search.test.mjs", "samples.every"]) assert.ok(source.includes(part), part)
})

test("an old non-directional icon cannot acquire mirroring", t => {
  const { dir, read, write, run } = sandbox(t)
  for (const file of ["test/consistency.test.mjs", "test/fixtures/contract-0.1.0.json"]) write(file, readFileSync(join(ROOT, file), "utf8"))
  const path = "catalog/bell/icon.json"
  write(path, JSON.stringify({ ...JSON.parse(read(path)), rtl: true }))
  assert.equal(run("scripts/sync-assets.mjs").status, 0)
  assert.equal(run("scripts/build-inventory.mjs").status, 0)
  const result = spawnSync(process.execPath, ["--test", "--test-name-pattern=RTL set", "test/consistency.test.mjs"], { cwd: dir, encoding: "utf8", env: { ...process.env, NODE_TEST_CONTEXT: undefined } })
  assert.equal(result.status, 1)
  assert.match(result.stdout, /bell/)
})

const LIMIT_MS = 10_000
function checkBenchmark(report) {
  for (const check of ["all generators --check", "consistency", "search (real)", "search (scaled)"]) assert.ok(report.checks.includes(check), check)
  assert.equal(report.icons, 1750)
  assert.equal(report.runs, 20)
  assert.equal(report.limitMs, LIMIT_MS)
  assert.equal(report.samplesMs.length, report.runs)
  assert.equal(report.handEditedFiles, report.changedInputs.length)
  assert.equal(report.totalMs.max, Math.max(...report.samplesMs.map(sample => sample.total)))
  assert.equal(report.passed, report.totalMs.max <= LIMIT_MS && !report.changedInputs.length)
  assert.equal(report.passed, true)
  assert.ok(Object.values(report.outputs).every(count => count === report.icons))
}

test("benchmark requires complete validation across check orders", () => {
  const report = JSON.parse(readFileSync(join(ROOT, "docs/records-benchmark.json"), "utf8"))
  const checks = ["all generators --check", "consistency", "search (real)", "search (scaled)"]
  for (const required of [...checks]) {
    checkBenchmark({ ...report, checks })
    for (const replacement of ["", "partial " + required, "skipped " + required]) {
      assert.throws(() => checkBenchmark({ ...report, checks: checks.map(c => c === required ? replacement : c) }), assert.AssertionError)
    }
    checks.push(checks.shift())
  }
})

test("benchmark rejects consistent failures", () => {
  const report = JSON.parse(readFileSync(join(ROOT, "docs/records-benchmark.json"), "utf8"))
  for (const delta of [-100, -1, 0, 1, 2, 10, 50, 100, 1000, 5000, 10000, 20000]) {
    const max = LIMIT_MS + delta
    const sample = { ...report, samplesMs: report.samplesMs.map(() => ({ total: max })), totalMs: { max }, passed: delta <= 0 }
    if (delta <= 0) checkBenchmark(sample)
    else assert.throws(() => checkBenchmark(sample), assert.AssertionError)
  }
})

test("story entries survive comments and optional separators", async t => {
  const { dir, run, write } = sandbox(t)
  const endings = ["", ",", " ", ",  ", "// note", " // note", ", // note", " /* note */", ", /* note */", " /* note */, ", ",\n  // end", "\n  // end"]
  const records = readRecords(dir).records.filter(r => r.story.group === "signals").slice(0, endings.length)
  assert.equal(records.length, endings.length)
  for (const [i, { id }] of records.entries()) write(`catalog/${id}/story.mjs`, `export default {\n  "${id}": { index: ${i}, animate() {} }${endings[i]}\n}\n`)
  const result = run("scripts/sync-assets.mjs")
  assert.equal(result.status, 0, result.out)
  const { STORIES } = await import(pathToFileURL(join(dir, "site/engine/stories/signals.mjs")))
  assert.deepEqual(records.map(({ id }) => STORIES[id].index), endings.map((_, i) => i))
})

test("helper calls respect JavaScript syntax", t => {
  const { dir, write } = sandbox(t)
  const calls = ["settle(1)", "settle (1)", "settle\t(1)", "settle\n(1)", "settle /* x */ (1)", "settle// x\n(1)", "(settle)(1)", "((settle)) (1)", "settle?.(1)", "(settle)?.(1)"]
  const valid = ['"settle(1)"', "ctx.settle(1)", "ctx?.settle (1)", "/* settle(1) */ 0", "((settle) => settle(1))(Number)"]
  const records = readRecords(dir).records.filter(r => r.story.group === "directional")
  const ids = [...calls, ...valid].map((expr, i) => {
    const { id } = records[i]
    write(`catalog/${id}/story.mjs`, `export default {\n  "${id}": { animate(svg, ctx) { ctx.settle = Number; return ${expr} } },\n}\n`)
    return id
  })
  assert.throws(() => readRecords(dir), error => {
    assert.deepEqual(ids.filter(id => error.message.includes(`catalog/${id}/story.mjs: settle is not defined`)), ids.slice(0, calls.length))
    return true
  })
})

test("contribution instructions install before generating every output", () => {
  const text = JSON.parse(readFileSync(join(ROOT, "tools/entity.json"), "utf8")).faq.find(row => row.a.includes("sync-assets")).a
  const steps = ["npm ci", ...STEPS, "tools/aeo-gen.mjs", "scripts/check-optics.mjs", "npm run test:regression"]
  for (const [i, first] of steps.entries()) for (const second of steps.slice(i + 1)) {
    assert.ok(text.includes(first) && text.indexOf(first) < text.indexOf(second), first + " before " + second)
  }
})

function siteFixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "oil-facts-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const file of ["tools", "package.json", "index.html", "README.md", "AGENTS.md", "DESIGN.md", "inventory.json", "icons.json", "site/engine", "scripts"]) {
    cpSync(join(ROOT, file), join(dir, file), { recursive: true })
  }
  symlinkSync(join(ROOT, "node_modules"), join(dir, "node_modules"))
  const read = file => readFileSync(join(dir, file), "utf8")
  const write = (file, text) => writeFileSync(join(dir, file), text)
  const generate = () => {
    const result = spawnSync(process.execPath, ["tools/aeo-gen.mjs"], { cwd: dir, encoding: "utf8" })
    assert.equal(result.status, 0, result.stderr)
  }
  return { read, write, generate }
}

test("one source change updates live version, catalog facts and tables without rewriting history", t => {
  const { dir, run, read, write } = sandbox(t)
  const pages = [
    "README.md", "index.html", "DESIGN.md", "AGENTS.md", "CONTRIBUTING.md", "docs/API.md", "docs/ACCESSIBILITY.md",
    "docs/ALIASES.md", "docs/LIMITS.md", "docs/ARCHITECTURE.md", "docs/SEARCH.md", "site/animated.html", "site/sticker-sheet.html",
  ]
  for (const file of ["tools", "search.mjs", ...pages]) cpSync(join(ROOT, file), join(dir, file), { recursive: true })
  const json = file => JSON.parse(read(file))
  const before = json("tools/entity.json")
  const pkg = json("package.json")
  const version = "9.8.7"
  pkg.version = version
  pkg.files.push("example.txt")
  write("package.json", JSON.stringify(pkg, null, 2))
  write("scripts/example.mjs", "")
  const example = exampleRecord()
  const id = Object.keys(example)[0].split("/")[1]
  const path = `catalog/${id}`
  const record = JSON.parse(example[`${path}/icon.json`])
  const primary = record.aliases[0]
  const legacy = primary + "Icon"
  example[`${path}/icon.json`] = JSON.stringify({ ...record, rtl: true, aliases: [primary, legacy] })
  example[`${path}/icon-16.svg`] = example[`${path}/icon.svg`].replaceAll('"24"', '"16"')
  for (const [file, text] of Object.entries(example)) write(file, text)
  const note = `History: version ${before.softwareVersion} had ${before.counts.masterSvgs} icons and ${before.counts.reactExports} exports.`
  for (const file of pages) write(file, read(file) + `\n<!-- ${note} -->\n`)
  const generate = (script, ...args) => {
    const result = run(script, ...args)
    assert.equal(result.status, 0, result.out)
  }
  const generator = "tools/aeo-gen.mjs"
  generate("scripts/sync-assets.mjs")
  generate("scripts/build-inventory.mjs")
  generate(generator)
  generate(generator, "--check")

  const entity = json("tools/entity.json")
  const { counts } = entity
  for (const key of ["masterSvgs", "compactMasters", "reactAliases", "rtlMirrored", "animatedStories", "scripts", "packageFilesEntries"]) {
    assert.equal(counts[key], before.counts[key] + 1, key)
  }
  assert.equal(counts.reactExports, before.counts.reactExports + 2)
  assert.equal(entity.softwareVersion, version)
  assert.equal(entity.pinnedVersion, before.pinnedVersion)
  assert.equal(json("package.json").version, version)
  assert.ok(json("package.json").description.includes(`${counts.masterSvgs} glyphs, ${counts.reactExports} React exports`))
  assert.ok(entity.compactMasterNames.includes(id))
  assert.ok(entity.featureList.some(text => text.includes(`${counts.scripts} Node scripts`)))
  const allowlist = `${pkg.files.length}-entry package.json#files allowlist`
  assert.ok(entity.featureList.some(text => text.includes(allowlist)))
  assert.ok(entity.faq.find(row => row.id === "stories").a.includes(allowlist))
  assert.ok(entity.faq.find(row => row.id === "license").a.includes(`${counts.lucideOnMain} icons`))
  assert.ok(entity.whenAnotherFits.find(row => row.name === "Lucide").body.includes(`${counts.lucideOnMain} Lucide`))
  const includes = (file, text) => assert.ok(read(file).replace(/<!--.*?-->/g, "").includes(text), `${file}: ${text}`)
  for (const file of ["README.md", "index.html"]) includes(file, `MIT licensed, v${version}`)
  for (const file of ["index.md", "llms.txt", "llms-full.txt", "compare/index.html"]) includes(file, version)
  includes("README.md", `This pin installs ${before.pinnedVersion}.`)
  includes("README.md", "With 0.3.0")
  includes("docs/API.md", `${counts.reactExports} named exports`)
  includes("docs/API.md", `${counts.rtlMirrored} directional`)
  includes("docs/API.md", `${counts.masterSvgs} rows`)
  includes("docs/ACCESSIBILITY.md", `${counts.compactMasters} dense icons`)
  includes("docs/ACCESSIBILITY.md", `### Canonical ${counts.rtlMirrored} RTL-mirrorable icons`)
  includes("docs/ACCESSIBILITY.md", json("inventory.json").rtlMirrored.toSorted().map(name => `\`${name}\``).join(", "))
  includes("docs/ALIASES.md", `**${counts.reactExports}** total React exports (**${counts.reactAliases}** legacy aliases)`)
  includes("docs/ALIASES.md", `| \`${id}\` | \`${primary}\` | \`${legacy}\` |`)
  includes("docs/ALIASES.md", `| \`#icon-${id}\` | \`${primary}\` | \`${legacy}\` | yes |`)
  includes("docs/LIMITS.md", `${counts.animatedStories} spring-physics stories`)
  includes("docs/ARCHITECTURE.md", `${counts.animatedStories} stories`)
  includes("CONTRIBUTING.md", `${counts.lucideOnMain} Lucide drawings`)
  includes("site/sticker-sheet.html", `browse all ${counts.masterSvgs} icons`)
  includes("site/animated.html", `${counts.animatedStories} animated icons`)
  assert.equal(read("site/animated.html").split(`Explore all ${counts.animatedStories} spring-physics icon animations`).length - 1, 4)
  for (const file of pages) assert.ok(read(file).includes(note), file)

  // Neither prior output bytes nor git history are inputs, including on the mixed-ownership files.
  const outputs = [...pages, "package.json", "tools/entity.json", "index.md", "setup.md", "llms.txt", "llms-full.txt",
    "compare/index.html", "compare/index.md", "robots.txt", "sitemap.xml"]
  const clean = filesOf(dir, outputs)
  for (const file of pages) write(file, read(file)
    .replace(/(<!--fact:\w+-->)[\s\S]*?<!--\/fact-->/g, "$1stale<!--/fact-->")
    .replace(/(<!-- AEO:(\w+):START -->)[\s\S]*?(<!-- AEO:\2:END -->)/g, "$1stale$3"))
  write("package.json", read("package.json").replace(json("package.json").description, "stale"))
  write("tools/entity.json", read("tools/entity.json").replace(/"softwareVersion": "[^"]+"/, '"softwareVersion": "stale"')
    .replace(/"(lucidePinnedUpstream|svgOnlyIcons|packageFilesEntries|scripts)": \d+/g, '"$1": 99999'))
  assert.equal(run(generator, "--check").status, 1)
  generate(generator)
  generate(generator, "--check")
  assert.deepEqual(changed(clean, filesOf(dir, outputs)), [])
})

test("catalog generation preserves unmarked quantities", t => {
  const { read, write, generate } = siteFixture(t)
  const note = ["icons per row", "glyphs", "compact samples", "stories", "exports", "records", "symbols", "entries", "animated previews", "named exports", "px", "days"].map((unit, i) => `Show ${i + 2} ${unit}`).join(". ")
  const files = ["AGENTS.md", "DESIGN.md", "README.md", "index.html"]
  const icons = JSON.parse(read("icons.json"))
  write("icons.json", JSON.stringify([...icons, { ...icons[0], name: "sample" }]))
  for (const file of files) write(file, read(file) + "\n" + note)
  const entity = JSON.parse(read("tools/entity.json"))
  write("tools/entity.json", JSON.stringify({ ...entity, note }, null, 2))
  generate()
  for (const file of [...files, "tools/entity.json"]) assert.ok(read(file).includes(note), file)
})

test("compact totals follow primary legibility at 16 px", async t => {
  const { read, write, generate } = siteFixture(t)
  const { isLegible, legibility, rasterize } = await import("../scripts/raster.mjs")
  const icons = JSON.parse(read("icons.json"))
  const small = icons.filter(icon => icon.compactSvg)
  const needs = small.filter(icon => !isLegible(legibility(rasterize(icon.svg), 16), 16))
  const examples = [...needs, ...small.filter(icon => !needs.includes(icon)).slice(0, 3)]
  assert.ok(examples.length >= 10)
  for (const [i, icon] of examples.entries()) icons.push({ ...icon, name: "sample-" + i })
  write("icons.json", JSON.stringify(icons))
  generate()
  const readme = read("README.md").replace(/<!--.*?-->/g, "")
  assert.ok(readme.includes(`${small.length + examples.length} dense icons`))
  assert.ok(readme.includes(`${needs.length * 2} of them are not readable at 16 px`))
})

test("a report cannot raise the benchmark ceiling", () => {
  const report = JSON.parse(readFileSync(join(ROOT, "docs/records-benchmark.json"), "utf8"))
  for (let i = 1; i <= 30; i++) {
    const max = 10000 + i
    assert.throws(() => checkBenchmark({ ...report, limitMs: max + i, samplesMs: report.samplesMs.map(() => ({ total: max })), totalMs: { max }, passed: true }), assert.AssertionError)
  }
})

test("FAQ generation preserves unrelated answers across insertions and reordering", t => {
  const { read, write, generate } = siteFixture(t)
  const entity = JSON.parse(read("tools/entity.json"))
  const faq = entity.faq.toReversed()
  for (let i = 0; i < 12; i++) faq.splice(i * 2, 0, { q: `Grid ${i}?`, a: `Use ${i + 1} columns.` })
  write("tools/entity.json", JSON.stringify({ ...entity, faq }))
  generate()
  assert.deepEqual(JSON.parse(read("tools/entity.json")).faq, faq)
})

test("indirect helper failures are reported during playback", t => {
  const { dir, write } = sandbox(t)
  const calls = ["settle.call(null,4)", "settle.apply(null,[5])", "(0,settle)(6)", "Reflect.apply(settle,null,[7])", "settle.bind(null)(8)", "[settle][0](1)", "({ settle }).settle(1)", "Number(settle)", "void settle", "settle?.call(null,1)", "settle(4)", "(settle)(5)"]
  const records = readRecords(dir).records.filter(r => r.story.group === "directional").slice(0, calls.length)
  assert.equal(records.length, calls.length)
  for (const [i, { id }] of records.entries()) write(`catalog/${id}/story.mjs`, `export default {\n  "${id}": { animate() { ${calls[i]} } },\n}`)
  assert.throws(() => readRecords(dir), error => {
    assert.equal(records.filter(({ id }) => error.message.includes(`catalog/${id}/story.mjs:`)).length, calls.length)
    return true
  })
})

test("each contribution example is searchable by its own title and intent", () => {
  const icons = []
  const data = { schemaVersion: 1, categories: { actions: "Actions" }, icons: {} }
  for (let i = 0; i < 12; i++) {
    const record = exampleRecord(icons)
    const name = Object.keys(record)[0].split("/")[1]
    const { aliases, meaning } = JSON.parse(record[`catalog/${name}/icon.json`])
    icons.push({ name, aliases })
    data.icons[name] = meaning
  }
  const search = createIconSearch(data)
  const missed = []
  for (const [id, meaning] of Object.entries(data.icons)) {
    for (const query of [meaning.title, ...meaning.intents]) {
      if (!search(query, { limit: 5 }).some(hit => hit.id === id)) missed.push([id, query])
    }
  }
  assert.deepEqual(missed, [])
})

test("the example selects a free id and alias as the catalog grows", () => {
  const icons = []
  for (let i = 0; i < 12; i++) {
    const record = exampleRecord(icons)
    const name = Object.keys(record)[0].split("/")[1]
    const { aliases } = JSON.parse(record[`catalog/${name}/icon.json`])
    assert.ok(!icons.some(icon => icon.name === name || icon.aliases.includes(aliases[0])))
    icons.push({ name, aliases })
  }
})

test("playback exercises each trigger with and without reduced motion", t => {
  const { dir, write } = sandbox(t)
  const cases = ["hover", "click", "manual"].flatMap(trigger => [false, true].map(reduced => ({ trigger, reduced })))
  const records = readRecords(dir).records.slice(0, cases.length * 2)
  for (const [i, { id }] of records.entries()) {
    const { trigger, reduced } = cases[i % cases.length]
    const condition = i < cases.length ? `ctx.trigger === "${trigger}" && ctx.reducedMotion === ${reduced}` : "false"
    write(`catalog/${id}/story.mjs`, `export default {\n  "${id}": { animate(svg, ctx) { if (${condition}) throw new Error("playback probe") } },\n}`)
  }
  assert.throws(() => readRecords(dir), error => {
    assert.deepEqual(error.problems.toSorted(), records.slice(0, cases.length).map(({ id }) => `catalog/${id}/story.mjs: playback probe`).sort())
    return true
  })
})

test("generated descriptions follow their keys across reorderings", t => {
  const { read, write, generate } = siteFixture(t)
  const entity = JSON.parse(read("tools/entity.json"))
  for (let i = 0; i < 12; i++) {
    const expected = structuredClone(entity)
    for (const rows of [expected.exports, expected.formats, expected.comparison.rows, expected.runtimes, expected.whenItFits, expected.whenAnotherFits, expected.faq, expected.featureList]) {
      rows.push(...rows.splice(0, i % rows.length))
    }
    write("tools/entity.json", JSON.stringify(expected))
    generate()
    assert.deepEqual(JSON.parse(read("tools/entity.json")), expected)
  }
})

test("benchmark rejects undersized catalogs and run counts", () => {
  const report = JSON.parse(readFileSync(join(ROOT, "docs/records-benchmark.json"), "utf8"))
  const accepted = []
  for (const icons of [175, 350, 875, 1575, 1749, 1750]) for (const runs of [1, 2, 4, 19, 20]) {
    const samplesMs = report.samplesMs.slice(0, runs)
    const outputs = Object.fromEntries(Object.keys(report.outputs).map(key => [key, icons]))
    const totalMs = { max: Math.max(...samplesMs.map(s => s.total)) }
    try { checkBenchmark({ ...report, icons, outputs, runs, samplesMs, totalMs }); accepted.push([icons, runs]) }
    catch (error) { assert.ok(error instanceof assert.AssertionError) }
  }
  assert.deepEqual(accepted, [[1750, 20]])
})

test("documented rollback refreshes site counts and distinguishes unreleased drawings", t => {
  const { dir, run, read } = sandbox(t)
  for (const file of ["tools", "index.html", "README.md", "AGENTS.md", "DESIGN.md", "docs", "search.mjs"]) {
    cpSync(join(ROOT, file), join(dir, file), { recursive: true })
  }
  const guide = read("docs/MIGRATION.md").split("## Rollback inside this repository")[1]
  const small = JSON.parse(read("icons.json")).filter(icon => icon.compactSvg)
  const added = JSON.parse(read("history.json")).releases.at(-1).added
  assert.ok(small.length >= 10)
  for (const { name } of small) rmSync(join(dir, "catalog", name, "icon-16.svg"))
  for (const [, command] of guide.split("```sh")[1].split("```")[0].matchAll(/^node (\S+)$/gm)) {
    const result = run(command)
    assert.equal(result.status, 0, result.out)
  }
  assert.equal(JSON.parse(read("tools/entity.json")).counts.compactMasters, 0)
  const release = JSON.parse(read("history.json")).releases.at(-1)
  for (const { name } of small) {
    const key = name + "@16"
    assert.equal(key in release.added, false)
    assert.equal(release.removed.includes(key), !(key in added))
  }
  assert.match(guide, /`added`/)
  assert.match(guide, /`removed`/)
})

test("search scores follow their own queries across reordered examples", t => {
  const { dir, read, write, run } = sandbox(t)
  for (const file of ["tools", "index.html", "search.mjs", "docs/SEARCH.md"]) {
    cpSync(join(ROOT, file), join(dir, file), { recursive: true })
  }
  const guide = read("docs/SEARCH.md")
  const examples = ["pin", "menu", "search", "bell", "gauge", "users", "route", "palette", "wifi-off", "pen-tool", "layers-3", "file-text"]
    .map(id => `const example = search("${id}")\n// [{ id: "${id}", score: 1 }]`).join("\n")
  const stale = examples.replaceAll("score: 1", "score: 0")
  write("docs/SEARCH.md", examples + "\n" + guide.replace(/score: [\d.]+, matched:/, "score: 0, matched:") + stale)
  const result = run("tools/aeo-gen.mjs")
  assert.equal(result.status, 0, result.out)
  assert.equal(read("docs/SEARCH.md"), examples + "\n" + guide + examples)
})

test("scaled validation runs every search group", () => {
  const source = readFileSync(join(ROOT, "tools/bench-records.mjs"), "utf8")
  const line = source.split("\n").find(line => line.includes("validate(dir,") && line.includes("test/search.test.mjs"))
  assert.ok(line)
  const pattern = new RegExp(line.match(/--test-name-pattern=([^"]+)/)?.[1] ?? "")
  const suite = readFileSync(join(ROOT, "test/search.test.mjs"), "utf8")
  const names = [...suite.matchAll(/^test\("([^"]+)"/gm)].map(match => match[1])
  assert.ok(names.length >= 10)
  assert.deepEqual(names.filter(name => !pattern.test(name)), [])
})

test("build times cite the measured maximum and machine", () => {
  const report = JSON.parse(readFileSync(join(ROOT, "docs/records-benchmark.json"), "utf8"))
  const guide = readFileSync(join(ROOT, "docs/TESTING.md"), "utf8")
  const max = Math.max(...report.samplesMs.map(sample => sample.total))
  assert.ok(guide.includes(`${max} ms`))
  assert.ok(guide.includes(report.machine.cpu))
  assert.ok(guide.includes(report.machine.node))
  assert.doesNotMatch(guide, /builds in less than 10 seconds/)
})
