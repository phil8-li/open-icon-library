import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"
import { measure, parseXml } from "../scripts/audit-icons.mjs"
import {
  CANONICAL_RTL_ICONS,
  parseReactDeclarationExports,
  parseReactModuleExports,
} from "../scripts/build-inventory.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const read = (rel) => readFileSync(join(ROOT, rel), "utf8")
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

function slugifyConcept(concept) {
  return String(concept)
    .replace(/\//g, "-")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

test("inventory.json is up to date and consistent across all entries", () => {
  const script = join(ROOT, "scripts/build-inventory.mjs")
  execFileSync(process.execPath, [script, "--check"], { cwd: ROOT, stdio: "pipe" })
  const inv = JSON.parse(read("inventory.json"))
  assert.equal(inv.schemaVersion, 1)
  assert.equal(inv.summary.totalIcons, inv.icons.length)
  assert.equal(inv.summary.missingDimensions, 0)
  assert.equal(inv.summary.clippingIcons, 0)
  assert.equal(inv.summary.tightGapIcons, 0)
  assert.equal(inv.summary.lucideMissingUpstream, 0)

  const pkg = JSON.parse(read("package.json"))
  assert.ok(pkg.files.includes("inventory.json"), "package.json#files must include inventory.json")
  assert.equal(pkg.exports["./inventory.json"], "./inventory.json")
  assert.ok(!pkg.files.some((f) => f === "docs" || f.startsWith("docs/")), "docs/ must not be packed into npm tarball")
})

test("zero missing or duplicate glyph names and React aliases; react.d.mts matches react.mjs 1:1", async () => {
  const icons = JSON.parse(read("icons.json"))
  const inv = JSON.parse(read("inventory.json"))
  const reactSrc = read("react.mjs")
  const reactDts = read("react.d.mts")
  const reactMod = await import("../react.mjs")

  const names = icons.map((i) => i.name)
  assert.equal(new Set(names).size, names.length, "duplicate glyph names in icons.json")

  const catalogAliases = icons.flatMap((i) => i.aliases)
  assert.equal(new Set(catalogAliases).size, catalogAliases.length, "duplicate React aliases in icons.json")

  const staticExports = parseReactModuleExports(reactSrc)
  assert.equal(new Set(staticExports).size, staticExports.length, "duplicate exports in react.mjs")

  const dtsExports = parseReactDeclarationExports(reactDts)
  assert.equal(new Set(dtsExports).size, dtsExports.length, "duplicate declarations in react.d.mts")

  const runtimeExports = Object.keys(reactMod).sort(cmp)
  assert.deepEqual([...staticExports].sort(cmp), runtimeExports, "static react.mjs exports must match runtime exports")
  assert.deepEqual([...dtsExports].sort(cmp), runtimeExports, "react.d.mts declarations must match react.mjs exports 1:1")
  assert.deepEqual([...catalogAliases].sort(cmp), runtimeExports, "icons.json aliases must match react.mjs exports 1:1")
  assert.deepEqual(Object.keys(inv.aliases).sort(cmp), runtimeExports, "inventory.json aliases must match react.mjs exports 1:1")

  for (const icon of icons) {
    const [primary, ...legacy] = icon.aliases
    for (const alias of icon.aliases) {
      assert.equal(reactMod[alias].displayName, icon.name)
      assert.equal(reactMod[alias], reactMod[primary])
      assert.deepEqual(inv.aliases[alias], {
        icon: icon.name,
        canonical: primary,
        legacy: legacy.includes(alias),
      })
    }
  }
})

test("all SVGs declare width/height, do not clip viewBox, and fixed glyphs meet clearance and structure invariants", () => {
  const dirs = ["svg", "svg/compact"]
  for (const dir of dirs) {
    const full = join(ROOT, dir)
    if (!existsSync(full)) continue
    for (const file of readdirSync(full).filter((f) => f.endsWith(".svg")).sort(cmp)) {
      const src = readFileSync(join(full, file), "utf8")
      const root = parseXml(src)
      assert.ok(root, `${dir}/${file}: missing root <svg>`)
      const w = Number(root.attrs.width)
      const h = Number(root.attrs.height)
      assert.ok(Number.isFinite(w) && w > 0, `${dir}/${file}: missing valid width`)
      assert.ok(Number.isFinite(h) && h > 0, `${dir}/${file}: missing valid height`)
      const m = measure(src, file.slice(0, -4))
      assert.ok(m.padding >= 0, `${dir}/${file}: clips outside viewBox (padding=${m.padding})`)
    }
  }

  const inv = JSON.parse(read("inventory.json"))
  for (const icon of inv.icons) {
    assert.ok(icon.width > 0 && icon.height > 0, `${icon.name}: missing width/height in inventory`)
    assert.equal(icon.clipsViewBox, false, `${icon.name}: clipsViewBox should be false`)
  }

  const pinOffSrc = read("svg/pin-off.svg")
  const pinOff = measure(pinOffSrc, "pin-off")
  assert.ok(pinOff.minGap === null || pinOff.minGap >= 1.2, `pin-off minGap ${pinOff.minGap} < 1.2`)
  assert.equal((pinOffSrc.match(/<path\b/g) ?? []).length, 3, "pin-off must retain 3 <path> elements for animation story")

  const settingsSrc = read("svg/settings.svg")
  const settings = measure(settingsSrc, "settings")
  assert.ok(settings.minGap === null || settings.minGap >= 1.05, `settings minGap ${settings.minGap} < 1.05`)
  assert.equal((settingsSrc.match(/A7\.5 7\.5/g) ?? []).length, 8, "settings must include all 8 A7.5 7.5 valley arcs")
  assert.equal((settingsSrc.match(/<path\b/g) ?? []).length, 1, "settings must retain single outer gear <path>")
  assert.match(settingsSrc, /<circle\b[^>]*cx="12"[^>]*cy="12"[^>]*r="3"/, "settings must retain center axle circle")

  const monogramSrc = read("svg/assistant-monogram-m.svg")
  const monogram = measure(monogramSrc, "assistant-monogram-m")
  assert.ok(monogram.minGap === null || monogram.minGap >= 1.0, `assistant-monogram-m minGap ${monogram.minGap} < 1.0`)
  assert.equal((monogramSrc.match(/<path\b/g) ?? []).length, 1, "assistant-monogram-m must retain single <path>")
  assert.match(monogramSrc, /\bfill="currentColor"/, "assistant-monogram-m must use fill=currentColor")

  const caretRoot = parseXml(read("svg/disclosure-caret.svg"))
  assert.equal(caretRoot.attrs.viewBox, "0 0 8 8")
  assert.equal(caretRoot.attrs.width, "8")
  assert.equal(caretRoot.attrs.height, "8")

  const sharedSrc = read("svg/shared-space.svg")
  const sharedRoot = parseXml(sharedSrc)
  assert.equal(sharedRoot.attrs.viewBox, "174 162 910 910")
  assert.equal(sharedRoot.attrs.width, "24")
  assert.equal(sharedRoot.attrs.height, "24")
  const sharedPathD = sharedRoot.children.find((c) => c.tag === "path")?.attrs.d ?? ""
  assert.equal((sharedPathD.match(/\bM\s/g) ?? []).length, 3, "shared-space must retain 3 subpaths for containers.mjs")

  const cmdRoot = parseXml(read("svg/project-command.svg"))
  assert.equal(cmdRoot.attrs.viewBox, "0 0 24 24")
  assert.equal(cmdRoot.attrs.width, "24")
  assert.equal(cmdRoot.attrs.height, "24")
})

test("every Lucide-sourced icon has upstream icon and version metadata", () => {
  const icons = JSON.parse(read("icons.json"))
  const lucide = icons.filter((i) => i.source === "lucide")
  assert.ok(lucide.length > 0)
  for (const icon of lucide) {
    assert.ok(icon.upstream && typeof icon.upstream === "object", `${icon.name}: missing upstream object`)
    assert.equal(typeof icon.upstream.icon, "string", `${icon.name}: missing upstream.icon`)
    assert.ok(icon.upstream.icon.trim().length > 0, `${icon.name}: empty upstream.icon`)
    assert.equal(typeof icon.upstream.version, "string", `${icon.name}: missing upstream.version`)
    assert.ok(icon.upstream.version.trim().length > 0, `${icon.name}: empty upstream.version`)
  }
})

test("every excluded entry in excluded.json is absent from svg/, sprite.svg, icons.json, and inventory.json", () => {
  const excluded = JSON.parse(read("excluded.json"))
  const coverage = JSON.parse(read("coverage.json"))
  const icons = JSON.parse(read("icons.json"))
  const inv = JSON.parse(read("inventory.json"))
  const sprite = read("sprite.svg")
  const svgNames = new Set(readdirSync(join(ROOT, "svg")).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4)))
  const iconMap = new Map(icons.map((i) => [i.name, i]))
  const invMap = new Map(inv.icons.map((i) => [i.name, i]))
  const covMap = new Map(coverage.map((c) => [c.concept, c]))

  assert.equal(excluded.length, 10)
  for (const entry of excluded) {
    const cov = covMap.get(entry.concept)
    const slug = slugifyConcept(entry.concept)
    // Raw excluded concept must never be shipped as a glyph name
    assert.equal(svgNames.has(entry.concept), false, `svg/${entry.concept}.svg must not exist`)
    assert.equal(sprite.includes(`id="icon-${entry.concept}"`), false, `sprite symbol icon-${entry.concept} must not exist`)
    assert.equal(iconMap.has(entry.concept), false, `icons.json must not contain raw ${entry.concept}`)
    assert.equal(invMap.has(entry.concept), false, `inventory.json must not contain raw ${entry.concept}`)

    if (cov?.replacement) {
      // Unresolved-provenance originals may only be covered by a verified Lucide replacement
      const rep = iconMap.get(cov.replacement)
      assert.ok(rep, `${entry.concept}: expected replacement ${cov.replacement}`)
      assert.equal(rep.source, "lucide", `${entry.concept}: replacement must be lucide-sourced`)
      assert.ok(rep.upstream?.icon && rep.upstream?.version, `${entry.concept}: replacement must carry upstream metadata`)
    } else {
      // Third-party service identities must not appear under concept, lowercase, or slug
      for (const cand of new Set([entry.concept.toLowerCase(), slug])) {
        assert.equal(svgNames.has(cand), false, `excluded ${entry.concept} leaked into svg/${cand}.svg`)
        assert.equal(sprite.includes(`id="icon-${cand}"`), false, `excluded ${entry.concept} leaked into sprite #icon-${cand}`)
        assert.equal(iconMap.has(cand), false, `excluded ${entry.concept} leaked into icons.json as ${cand}`)
        assert.equal(invMap.has(cand), false, `excluded ${entry.concept} leaked into inventory.json as ${cand}`)
      }
    }
  }
})

test("RTL set contains directional symbols only and matches canonical 27-icon contract", () => {
  const inv = JSON.parse(read("inventory.json"))
  const expected = [...CANONICAL_RTL_ICONS].sort(cmp)
  assert.equal(expected.length, 27)
  assert.deepEqual(inv.rtlMirrored, expected)

  const rtlSet = new Set(inv.rtlMirrored)
  for (const icon of inv.icons) {
    assert.equal(icon.rtl, rtlSet.has(icon.name), `${icon.name}: rtl flag mismatch`)
  }

  const mustNotMirror = [
    "check",
    "clock",
    "search",
    "play",
    "circle-help",
    "music-2",
    "thumbs-up",
    "assistant-monogram-m",
  ]
  for (const name of mustNotMirror) {
    assert.equal(rtlSet.has(name), false, `${name} must NOT be in RTL-mirrored set`)
    const row = inv.icons.find((i) => i.name === name)
    assert.ok(row, `${name} should exist in inventory.json`)
    assert.equal(row.rtl, false, `${name} must have rtl=false`)
  }
})
