import assert from "node:assert/strict"
import { fileURLToPath } from "node:url"
import test from "node:test"
import { gzipSync } from "node:zlib"
import { build } from "esbuild"
import icons from "@phil8-li/open-icon-library/icons.json" with { type: "json" }

const root = fileURLToPath(new URL("../", import.meta.url))
async function bundle(exports) {
  const { outputFiles, metafile } = await build({
    metafile: true,
    stdin: { contents: exports, resolveDir: root },
    bundle: true,
    format: "esm",
    external: ["react"],
    minify: true,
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
  // Bytes after gzip, measured for 0.2.0. A larger value needs a reason, not only a new number.
  for (const [name, measured] of [["motion", 7587], ["search", 3061], ["sprite", 1673], ["stroke", 175]]) {
    const { bytes, gzip, inputs } = await bundle(`export * from "@phil8-li/open-icon-library/${name}"`)
    t.diagnostic(`./${name}: ${bytes} B minified / ${gzip} B gzip`)
    assert.deepEqual(inputs.sort(), ["<stdin>", `${name}.mjs`].sort())
    assert.ok(gzip <= Math.floor(measured * 1.03), `./${name} grew from ${measured} B to ${gzip} B gzip`)
  }
})
