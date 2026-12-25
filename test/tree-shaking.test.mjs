import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import test from "node:test"
import { gzipSync } from "node:zlib"
import { build } from "esbuild"
import icons from "@phil8-li/open-icon-library/icons.json" with { type: "json" }
import { createSprite } from "@phil8-li/open-icon-library/sprite"

const root = fileURLToPath(new URL("../", import.meta.url))
async function bundle(exports, loader = "js", charset = "ascii") {
  const { outputFiles, metafile } = await build({
    metafile: true,
    stdin: { contents: exports, resolveDir: root, loader },
    bundle: true,
    format: "esm",
    external: ["react"],
    minify: true,
    charset,
    write: false,
  })
  const { text, contents } = outputFiles[0]
  const [output] = Object.values(metafile.outputs)
  return { text, bytes: contents.length, gzip: gzipSync(contents).length, output, inputs: Object.keys(metafile.inputs) }
}

const entry = '"@phil8-li/open-icon-library/react"'
test("a single Search import stays within the 695 B gzip baseline on both paths", async t => {
  const expected = ["create-icon.mjs", "stroke.mjs", "icons/search.mjs", "<stdin>"]
  for (const [path, statement] of [
    ["barrel", `export { SearchIcon } from ${entry}`],
    ["direct", 'export { default as SearchIcon } from "@phil8-li/open-icon-library/icons/search"'],
  ]) {
    const { text, bytes, gzip, output, inputs } = await bundle(statement)
    t.diagnostic(`${path}: ${bytes} B minified / ${gzip} B gzip`)
    assert.ok(gzip <= 695, `Search regressed to ${gzip} B gzip`)
    assert.match(text, /"search"/)
    assert.doesNotMatch(text, /"aperture"|icons\.json|drawings\.mjs|data-rtl|MotionStoryRun|requestAnimationFrame/)
    assert.deepEqual(output.imports.map(item => item.path), ["react"])
    assert.deepEqual(Object.keys(output.inputs).filter(file => file !== "react.mjs").sort(), [...expected].sort())
    if (path === "direct") assert.deepEqual(inputs.sort(), [...expected].sort())
  }
})

test("bundle cost follows the number of distinct glyphs imported", async t => {
  for (const count of [20, 50, icons.length]) {
    const aliases = icons.slice(0, count).map(icon => icon.aliases[0])
    const selection = count === icons.length ? "*" : `{ ${aliases.join(", ")} }`
    const { bytes, gzip, output, inputs } = await bundle(`export ${selection} from ${entry}`)
    t.diagnostic(`${count} glyphs: ${bytes} B minified / ${gzip} B gzip`)
    assert.equal(Object.keys(output.inputs).filter(file => file.startsWith("icons/")).length, count)
    assert.ok(!inputs.some(file => /motion|site\/|icons\.json|drawings\.mjs/.test(file)))
  }
})

test("each optional entry imports no other module and stays within 3% of its measured size", async t => {
  // Bytes after gzip, measured for 0.2.0, and for 0.3.0 for search-packs. A larger value needs a reason, not only a new number.
  for (const [name, measured] of [["motion", 7587], ["search", 3061], ["search-packs", 5485], ["sprite", 1673], ["stroke", 175]]) {
    const { bytes, gzip, inputs } = await bundle(`export * from "@phil8-li/open-icon-library/${name}"`)
    t.diagnostic(`./${name}: ${bytes} B minified / ${gzip} B gzip`)
    assert.deepEqual(inputs.sort(), ["<stdin>", `${name}.mjs`].sort())
    assert.ok(gzip <= Math.floor(measured * 1.03), `./${name} grew from ${measured} B to ${gzip} B gzip`)
  }
})

test("a language pack is data without an import, within 9,216 B UTF-8 gzip, and only its own import loads it", async t => {
  const pack = 'export { default } from "@phil8-li/open-icon-library/packs/zh-CN"'
  const { bytes, gzip, inputs } = await bundle(pack, "js", "utf8")
  const ascii = await bundle(pack, "js", "ascii")
  t.diagnostic(`./packs/zh-CN: ${bytes} B min / ${gzip} B gzip (UTF-8); ${ascii.bytes} B min / ${ascii.gzip} B gzip (default ASCII)`)
  assert.deepEqual(inputs.sort(), ["<stdin>", "packs/zh-CN.mjs"])
  assert.ok(gzip <= 9216, `the zh-CN pack grew to ${gzip} B UTF-8 gzip (limit 9,216 B)`)

  const others = Object.keys(JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).exports)
    .filter(path => !/\*|\.json$|\.svg$|packs/.test(path))
  assert.deepEqual(others.sort(), ["./motion", "./react", "./search", "./sprite", "./stroke"])
  for (const path of [...others, "./icons/search"]) {
    const { inputs } = await bundle(`export * from "@phil8-li/open-icon-library${path.slice(1)}"`)
    assert.ok(!inputs.some(file => file.includes("packs")), `${path} loads a language pack`)
  }
  assert.ok(!(await bundle('export * from "@phil8-li/open-icon-library/search-packs"')).inputs.some(file => file.startsWith("packs/")))
})

test("the size table for an app with 10, 40 and 100 icons can be repeated from the list in the repository", async t => {
  const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8")
  const app = read("test/fixtures/app-icons.txt").replace(/^#.*$/gm, "").trim().split(/\s+/)
  assert.equal(new Set(app).size, 100)
  const table = read("docs/PERFORMANCE.md")
  const gzip = text => gzipSync(text, { level: 9 }).length
  const component = await bundle(read("README.md").match(/```tsx\n(import \{ createElement as h \}[\s\S]*?)```/)[1], "tsx")
  for (const count of [10, 40, 100]) {
    const names = app.slice(0, count)
    const aliases = names.map(name => icons.find(icon => icon.name === name).aliases[0])
    const modules = await bundle(`export { ${aliases.join(", ")} } from ${entry}`)
    const [plain, compact] = [false, true].map(compact => createSprite(icons, names, { compact }))
    for (const [label, raw, packed] of [
      ["React modules", modules.bytes, gzip(modules.text)],
      ["sprite", plain.length, gzip(plain)],
      ["sprite and `<Icon>`", plain.length + component.bytes, gzip(plain) + gzip(component.text)],
      ["sprite with `--compact` and `<Icon>`", compact.length + component.bytes, gzip(compact) + gzip(component.text)],
    ]) {
      t.diagnostic(`${count} icons, ${label}: ${raw} / ${packed} B`)
      const row = table.split("\n").find(line => line.startsWith(`| ${count} icons, ${label} |`))
      const [shownRaw, shown] = row.match(/\| ([\d,]+) \/ ([\d,]+) B \|$/).slice(1).map(text => Number(text.replaceAll(",", "")))
      assert.equal(raw, shownRaw, `${count} icons, ${label}: raw bytes`)
      // Another build of zlib gives a few bytes more or less.
      assert.ok(Math.abs(packed - shown) <= shown * 0.03, `${count} icons, ${label}: ${packed} B after gzip, and the table says ${shown} B`)
    }
  }
})
