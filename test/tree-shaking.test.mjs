import assert from "node:assert/strict"
import { fileURLToPath } from "node:url"
import test from "node:test"
import { build } from "esbuild"

const root = fileURLToPath(new URL("../", import.meta.url))
async function bundle(exports) {
  const { outputFiles } = await build({
    stdin: { contents: exports, resolveDir: root },
    bundle: true,
    format: "esm",
    external: ["react"],
    minify: true,
    write: false,
  })
  return outputFiles[0].text
}

test("a named icon import drops unrelated drawings and component initializers", async () => {
  const entry = '"@phil8-li/open-icon-library/react"'
  const single = await bundle(`export { SearchIcon } from ${entry}`)
  const all = await bundle(`export * from ${entry}`)
  assert.match(single, /"search"/)
  assert.match(all, /"aperture"/)
  assert.doesNotMatch(single, /"aperture"/)
  assert.ok(single.length < all.length / 10, `single icon: ${single.length}, all icons: ${all.length}`)
})
