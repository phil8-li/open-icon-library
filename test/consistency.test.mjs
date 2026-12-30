import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"
import { measure, parseXml } from "../scripts/audit-icons.mjs"
import {
  buildInventory,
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

  for (const { name, opticalCenter, boxCenter, inkCoverage, readableFrom } of inv.icons) {
    for (const centre of [opticalCenter, boxCenter]) assert.ok([centre.dx, centre.dy].every((v) => Number.isFinite(v) && Math.abs(v) < 12), `${name}: centre ${JSON.stringify(centre)}`)
    assert.ok(inkCoverage > 0 && inkCoverage < 1, `${name}: inkCoverage ${inkCoverage}`)
    assert.ok([12, 16, 20, 24].includes(readableFrom), `${name}: readableFrom ${readableFrom}`)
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

test("boxCenter keeps the value that 0.1.0 published as opticalCenter, and opticalCenter follows the ink", () => {
  // "dx,dy" in u: every icon whose ink box was not centred in 0.1.0. All others were 0,0.
  const published = {
    "assistant-monogram-g": "0,-0.01", "bell": "0,0.42", "bot": "0,-0.5", "brain-circuit": "-0.75,-0.01",
    "briefcase": "0,-0.5", "check": "0,-0.56", "clipboard-check": "0,-0.25", "content-quote": "0.5,0", "copy": "-0.5,-0.5",
    "corner-radius": "0.25,0.25", "disclosure-caret": "0.75,0", "download-chevron": "0.75,0", "file-pen": "0.36,0",
    "flag": "0,0.5", "folder": "0,0.5", "folder-plus": "0,0.5", "gauge": "-0.02,0.02", "git-pull-request": "-0.25,0",
    "hammer": "0.05,-0.05", "hand": "0,0.39", "heart": "0,0.27", "history": "0,0.02", "home": "0,-0.06",
    "invite-person": "0,0.5", "lightbulb": "0,0.5", "list-checks": "-0.25,-0.75", "lock": "0,-0.25",
    "mac-app-download": "0,-0.25", "map": "0,0.5", "map-pin": "0,-0.25", "message-circle": "-0.24,-0.24", "moon": "0.08,-0.08",
    "music-2": "0,-0.25", "paper-plane": "0.16,-0.16", "paperclip": "-0.02,0", "pencil": "-0.2,0.2", "phone": "-0.46,-0.54",
    "play": "2.1,0.2", "power": "0,-0.44", "presentation": "0,0.5", "refresh-cw": "0,0.02", "rotate-ccw": "0,0.02",
    "search": "-0.25,-0.25", "shared-space": "0.02,0.01", "smile-plus": "0,-0.05", "source-experiment": "0,0.25",
    "source-wiki": "0,0.25", "sparkles": "0,-0.5", "square-pen": "0.18,-0.18", "star": "0,-0.33", "star-filled": "0,-0.33",
    "system-appearance": "0,0.6", "task-selection-check": "0,-0.5", "thumbs-down": "-0.01,0", "thumbs-up": "0.01,0",
    "trash-2": "0,-0.5", "triangle-alert": "0,-0.07", "type-scale": "-0.25,0", "users": "-0.25,0.5", "wand-2": "0.25,0",
    "workspace-folder": "0,0.5",
  }
  const { releases } = JSON.parse(read("history.json"))
  const redrawn = releases.slice(1).flatMap((release) => Object.keys(release.redrawn))
  const inv = JSON.parse(read("inventory.json"))
  for (const { name, boxCenter } of inv.icons) {
    if (name in releases[0].added && !redrawn.includes(name)) assert.equal(`${boxCenter.dx},${boxCenter.dy}`, published[name] ?? "0,0", name)
  }
  // The door is a frame with an arrow: its box is centred, its ink is not.
  const door = inv.icons.find((i) => i.name === "sign-in-door")
  assert.deepEqual(door.boxCenter, { dx: 0, dy: 0 })
  assert.ok(door.opticalCenter.dx > 3 && door.opticalCenter.dx < 4, `sign-in-door ink centre ${door.opticalCenter.dx}`)
})

test("a broken drawing is an inventory error that names its own file", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "inventory-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const entry of ["package.json", "icons.json", "coverage.json", "excluded.json", "sprite.svg", "react.mjs", "react.d.mts", "create-icon.mjs", "stroke.mjs", "LICENSE-lucide.txt", "svg", "icons"]) {
    cpSync(join(ROOT, entry), join(dir, entry), { recursive: true })
  }
  symlinkSync(join(ROOT, "node_modules"), join(dir, "node_modules"))
  const errorsOf = async () => {
    const { ok, errors, inventory } = await buildInventory(dir)
    assert.equal(ok, false)
    assert.equal(inventory, null)
    return errors
  }
  writeFileSync(join(dir, "svg/compact/gauge.svg"), "not a drawing")
  writeFileSync(join(dir, "svg/compact/route.svg"), read("svg/compact/route.svg").replace("</svg>", '<mask id="m"></mask></svg>'))
  assert.deepEqual(await errorsOf(), [
    "svg/compact/gauge.svg: missing numeric width/height",
    "svg/compact/gauge.svg: cannot measure the drawing (gauge: no <svg>)",
    "svg/compact/route.svg: cannot measure the drawing (raster: <mask> is not supported; draw the shape itself)",
  ])
  cpSync(join(ROOT, "svg"), join(dir, "svg"), { recursive: true })
  writeFileSync(join(dir, "svg/gauge.svg"), "not a drawing")
  assert.deepEqual(await errorsOf(), ["svg/: cannot measure a drawing (gauge: no <svg>)"])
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

test("RTL set follows the records and keeps the 27 directional icons of 0.1.0", () => {
  const inv = JSON.parse(read("inventory.json"))
  assert.deepEqual(inv.rtlMirrored, JSON.parse(read("icons.json")).filter((icon) => icon.rtl).map((icon) => icon.name))
  const { ids, rtlMirrored: first } = JSON.parse(read("test/fixtures/contract-0.1.0.json"))
  assert.equal(first.length, 27)
  assert.deepEqual(inv.rtlMirrored.filter(id => ids.includes(id)), first)
  assert.deepEqual(first.filter((name) => !inv.rtlMirrored.includes(name)), [])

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
