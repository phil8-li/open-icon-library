import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readFile, readdir } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import test from "node:test"

const read = (name) => readFile(new URL(`../${name}`, import.meta.url), "utf8")
test("catalog, sprite, SVG files and React aliases cover the released glyphs", async () => {
  const icons = JSON.parse(await read("icons.json"))
  const exclusions = JSON.parse(await read("excluded.json"))
  const sprite = await read("sprite.svg")
  const react = await import("../react.mjs")
  assert.deepEqual(Object.keys(react).sort(), icons.flatMap(icon => icon.aliases).sort())
  assert.ok(icons.length > 0)
  const names = icons.map(icon => icon.name)
  assert.equal(new Set(names).size, names.length)
  assert.equal(new Set(icons.flatMap(icon => icon.aliases)).size, icons.flatMap(icon => icon.aliases).length)
  const files = await readdir(new URL("../svg/", import.meta.url))
  assert.deepEqual(files.filter(file => file.endsWith(".svg")).sort(), names.map(name => `${name}.svg`).sort())
  assert.equal((sprite.match(/<symbol /g) ?? []).length, names.length)
  for (const { name, svg, compactSvg, aliases, source } of icons) {
    assert.ok(["authored", "lucide"].includes(source))
    assert.equal((await read(`svg/${name}.svg`)).trim(), svg)
    assert.ok(sprite.includes(`id="icon-${name}"`))
    if (compactSvg) assert.equal((await read(`svg/compact/${name}.svg`)).trim(), compactSvg)
    for (const alias of aliases) {
      assert.equal(react[alias].displayName, name)
      assert.equal(react[alias], react[aliases[0]])
    }
  }
  assert.equal(exclusions.filter(row => row.reason === "Unresolved drawing provenance").length, 2)
})

test("every registered Command Space icon has an asset, licensed alternative, or service exclusion", async () => {
  const coverage = JSON.parse(await read("coverage.json"))
  const icons = new Map(JSON.parse(await read("icons.json")).map(icon => [icon.name, icon]))
  assert.ok(coverage.length > 100)
  assert.equal(new Set(coverage.map(row => row.concept)).size, coverage.length)
  for (const row of coverage) {
    if (row.exclusion) {
      assert.equal(row.source, "service")
      continue
    }
    const icon = icons.get(row.asset ?? row.replacement)
    assert.ok(icon, row.concept)
    if (row.replacement) assert.equal(icon.source, "lucide", row.concept)
  }
})

test("sprite, catalog and React geometry are regenerated from svg/ sources", () => {
  const script = fileURLToPath(new URL("../scripts/sync-assets.mjs", import.meta.url))
  execFileSync(process.execPath, [script, "--check"], { stdio: "pipe" })
})

test("only Lucide drawings carry upstream provenance", async () => {
  for (const { name, source, set, upstream } of JSON.parse(await read("icons.json"))) {
    if (source !== "lucide") assert.equal(upstream, undefined, `${name}: authored glyph with an upstream record`)
    if (set === "lucide") assert.equal(source, "lucide", `${name}: lucide set holds only Lucide drawings`)
  }
})

test("React glyphs preserve the native stroke and scale it to the actual view box", async () => {
  const { SystemAppearanceIcon, TaskInlineCheckIcon } = await import("../react.mjs")
  const system = SystemAppearanceIcon.render({}, null)
  assert.equal(system.props.strokeWidth, 1.75)
  assert.equal(system.props.viewBox, "0 0 20 20")
  const inline = TaskInlineCheckIcon.render({ size: 24, strokeWidth: 2, absoluteStrokeWidth: true }, null)
  assert.equal(inline.props.strokeWidth, 1)
})
