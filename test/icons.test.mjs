import assert from "node:assert/strict"
import { readFile, readdir } from "node:fs/promises"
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
