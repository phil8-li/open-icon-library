import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"
import { buildHistory, drawingDigest, drawingOf } from "../scripts/build-history.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")

function copyRepo(label, { includeGit = false, includeAeo = false, includeInventory = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), `oil-hist-${label}-`))
  const items = [
    "package.json",
    "icons.json",
    "coverage.json",
    "excluded.json",
    "history.json",
    "sprite.svg",
    "sprite.mjs",
    "svg",
    "scripts",
    "catalog",
    "semantics.json",
    "site/catalog-meta.mjs",
    "site/engine",
  ]
  if (includeInventory) {
    items.push("create-icon.mjs", "stroke.mjs")
  }
  if (includeAeo) {
    items.push(
      "tools",
      "site",
      "index.html",
      "index.md",
      "setup.md",
      "llms.txt",
      "compare",
      "robots.txt",
      "sitemap.xml",
      "inventory.json",
    )
  }
  for (const rel of items) {
    cpSync(join(ROOT, rel), join(dir, rel), { recursive: true })
  }
  // These tests edit drawings after 0.1.0, so the copy always has 0.2.0 as its open release, whatever the
  // version of the checkout is. Later deprecations move into 0.1.0, so that a later removal stays legal.
  const history = JSON.parse(readFileSync(join(dir, "history.json"), "utf8"))
  const [first, second, ...later] = history.releases
  second.date = null
  for (const release of later) Object.assign(first.deprecated, release.deprecated)
  history.releases = [first, second]
  writeFileSync(join(dir, "history.json"), JSON.stringify(history, null, 2) + "\n")
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"))
  writeFileSync(join(dir, "package.json"), JSON.stringify({ ...pkg, version: second.version }, null, 2) + "\n")
  if (includeInventory && existsSync(join(ROOT, "node_modules"))) {
    symlinkSync(join(ROOT, "node_modules"), join(dir, "node_modules"))
  }
  if (includeGit) {
    execFileSync("git", ["init", "-q"], { cwd: dir })
    execFileSync("git", ["add", "-A"], { cwd: dir })
    execFileSync(
      "git",
      ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-q", "-m", "init"],
      { cwd: dir },
    )
  }
  return dir
}

function runNode(args, cwd) {
  try {
    const out = execFileSync(process.execPath, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })
    return { ok: true, code: 0, out }
  } catch (err) {
    return { ok: false, code: err.status ?? 1, out: `${err.stdout ?? ""}${err.stderr ?? ""}` }
  }
}

test("history.json is up to date on the checkout and drawingOf ignores identity wrappers", () => {
  const res = runNode(["scripts/build-history.mjs", "--check"], ROOT)
  assert.equal(res.ok, true, res.out)

  const base = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12h16"/></svg>'
  const wrapped = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><g transform="translate(0 0) scale(1)"><path d="M4 12h16"/></g></svg>'
  assert.equal(drawingOf(wrapped), base)
  assert.equal(drawingDigest(wrapped), drawingDigest(base))
})

test("build-history enforces closed releases, new versions, deprecations/removals, and --release without git", () => {
  const dir = copyRepo("rules", { includeGit: false })
  try {
    assert.equal(existsSync(join(dir, ".git")), false)

    // 1. Closed release (0.1.0) with changed drawing fails with HISTORY_CLOSED
    const pkgPath = join(dir, "package.json")
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8"))
    writeFileSync(pkgPath, JSON.stringify({ ...pkg, version: "0.1.0" }, null, 2) + "\n")
    const searchPath = join(dir, "svg/search.svg")
    const origSearch = readFileSync(searchPath, "utf8")
    writeFileSync(searchPath, origSearch.replace('r="8"', 'r="7.5"'))
    assert.throws(
      () => buildHistory(dir, { check: true }),
      (err) => err.code === "HISTORY_CLOSED" && err.message.includes("search"),
    )

    // 2. Raising version to 0.2.0 records redrawn digest; --check fails before write and passes after
    writeFileSync(pkgPath, JSON.stringify({ ...pkg, version: "0.2.0" }, null, 2) + "\n")
    assert.throws(
      () => buildHistory(dir, { check: true }),
      (err) => err.code === "HISTORY_STALE",
    )
    const updated = buildHistory(dir)
    assert.equal(updated.changed, true)
    assert.equal(buildHistory(dir, { check: true }).changed, false)
    const histAfterRedraw = JSON.parse(readFileSync(join(dir, "history.json"), "utf8"))
    assert.equal(histAfterRedraw.releases[1].redrawn.search, drawingDigest(readFileSync(searchPath, "utf8")))

    // 3. Removing an undeprecated icon fails with HISTORY_REMOVED
    rmSync(searchPath)
    assert.throws(
      () => buildHistory(dir),
      (err) => err.code === "HISTORY_REMOVED" && err.message.includes("search"),
    )

    // 4. Closing 0.2.0 with a deprecation, then removing in 0.3.0 succeeds
    writeFileSync(searchPath, origSearch)
    buildHistory(dir)
    const hist = JSON.parse(readFileSync(join(dir, "history.json"), "utf8"))
    hist.releases[1].deprecated = { search: { use: "globe", reason: "test deprecation" } }
    writeFileSync(join(dir, "history.json"), JSON.stringify(hist, null, 2) + "\n")
    buildHistory(dir, { releaseDate: "2026-12-24" })

    // Re-closing already closed release fails with HISTORY_CLOSED
    assert.throws(
      () => buildHistory(dir, { releaseDate: "2026-12-25" }),
      (err) => err.code === "HISTORY_CLOSED",
    )

    // New version 0.3.0 removes deprecated icon cleanly
    writeFileSync(pkgPath, JSON.stringify({ ...pkg, version: "0.3.0" }, null, 2) + "\n")
    rmSync(searchPath)
    buildHistory(dir)
    const hist3 = JSON.parse(readFileSync(join(dir, "history.json"), "utf8"))
    assert.equal(hist3.releases.length, 3)
    assert.equal(hist3.releases[2].version, "0.3.0")
    assert.deepEqual(hist3.releases[2].removed, ["search"])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("a deprecation is checked before its release closes, and find and the React types show it", () => {
  const dir = copyRepo("deprecate", { includeGit: false, includeInventory: true })
  try {
    for (const file of ["bin", "search.mjs", "inventory.json"]) cpSync(join(ROOT, file), join(dir, file), { recursive: true })
    const path = join(dir, "history.json")
    const clean = readFileSync(path, "utf8")
    const deprecate = (deprecated) => {
      const history = JSON.parse(clean)
      for (const release of history.releases) release.deprecated = {}
      history.releases[1].deprecated = deprecated
      writeFileSync(path, JSON.stringify(history, null, 2) + "\n")
    }
    const good = { use: "heart", reason: "Two icons for one meaning." }
    for (const [id, entry] of [
      ["star", { ...good, use: "does-not-exist" }],
      ["star", { ...good, use: "star" }],
      ["star", { reason: good.reason }],
      ["star", { use: "heart" }],
      ["star", { ...good, reason: " " }],
      ["star", { ...good, reason: "two\nlines" }],
      ["star", { ...good, reason: "ends the comment */" }],
      ["star", { ...good, note: "x" }],
      ["star", null],
      ["no-such-icon", "junk"],
      ["no-such-icon", good],
      ["thumbs-up@16", good],
    ]) {
      deprecate({ [id]: entry })
      const label = `${id}: ${JSON.stringify(entry)}`
      const before = readFileSync(path, "utf8")
      assert.throws(
        () => buildHistory(dir, { releaseDate: "2027-01-01" }),
        (err) => err.code === "HISTORY_DEPRECATED" && err.message.startsWith(`HISTORY_DEPRECATED: "${id}"`),
        label,
      )
      assert.equal(readFileSync(path, "utf8"), before, `${label}: nothing is written`)
    }
    assert.match(runNode(["scripts/sync-assets.mjs", "--check"], dir).out, /HISTORY_DEPRECATED: /)
    deprecate({ star: good, heart: { ...good, use: "bookmark" } })
    assert.throws(() => buildHistory(dir), /"star".*points at "heart", which is deprecated too/)

    deprecate({ star: good })
    for (const args of [["scripts/sync-assets.mjs"], ["scripts/build-inventory.mjs"], ["scripts/build-history.mjs", "--release", "2027-01-01"], ["scripts/sync-assets.mjs", "--check"]]) {
      const res = runNode(args, dir)
      assert.equal(res.ok, true, res.out)
    }
    const types = readFileSync(join(dir, "react.d.mts"), "utf8")
    const names = (id) => JSON.parse(readFileSync(join(dir, "icons.json"), "utf8")).find((icon) => icon.name === id).aliases
    const aliases = names("star")
    for (const alias of aliases) {
      assert.ok(types.includes(`/** @deprecated Use ${names("heart")[0]}. ${good.reason} */\nexport declare const ${alias}: LucideIcon\n`), alias)
    }
    assert.equal(types.split("@deprecated").length - 1, aliases.length)
    assert.match(runNode(["bin/open-icons.mjs", "find", "star"], dir).out, /^star .*\(deprecated: use heart\)$/m)
    const found = JSON.parse(runNode(["bin/open-icons.mjs", "find", "star", "--json"], dir).out)
    rmSync(join(dir, "inventory.json"))
    const broken = runNode(["bin/open-icons.mjs", "find", "star", "--json"], dir)
    assert.equal(broken.ok, false)
    assert.match(broken.out.trim(), /^ENOENT: .*inventory\.json'$/, "one line, and no stack trace")
    assert.deepEqual(found.filter((row) => row.deprecated).map((row) => [row.id, row.deprecated]), [["star", good]])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("sync-assets Lucide guard catches committed redraws in a 1-commit clone and supports --modified and --authored", () => {
  const dir = copyRepo("lucide", { includeGit: true })
  try {
    const catalogPath = join(dir, "icons.json")
    const oldSvg = readFileSync(join(dir, "svg/compass.svg"), "utf8").trim()
    const nextSvg = oldSvg.replace('r="10"', 'r="9"')
    assert.notEqual(nextSvg, oldSvg)

    for (const file of ["catalog/compass/icon.svg", "svg/compass.svg"]) writeFileSync(join(dir, file), nextSvg + "\n")
    writeFileSync(catalogPath, readFileSync(catalogPath, "utf8").replace(JSON.stringify(oldSvg), JSON.stringify(nextSvg)))
    execFileSync("git", ["add", "-A"], { cwd: dir })
    execFileSync(
      "git",
      ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-q", "-m", "redraw"],
      { cwd: dir },
    )

    // Still fails in CI after commit when source is still lucide without upstream.changes
    const blocked = runNode(["scripts/sync-assets.mjs", "--check"], dir)
    assert.equal(blocked.ok, false, "unattributed Lucide change must fail even after commit")
    assert.match(blocked.out, /compass/)

    // --modified records upstream.changes and keeps Lucide credit; --check passes after commit
    const modRun = runNode(["scripts/sync-assets.mjs", "--modified", "compass"], dir)
    assert.equal(modRun.ok, true, modRun.out)
    const afterMod = JSON.parse(readFileSync(catalogPath, "utf8")).find((i) => i.name === "compass")
    assert.equal(afterMod.source, "lucide")
    assert.deepEqual(afterMod.upstream.changes, ["primary"])
    const checkMod = runNode(["scripts/sync-assets.mjs", "--check"], dir)
    assert.equal(checkMod.ok, true, checkMod.out)

    // --authored flips to authored and drops upstream
    const authRun = runNode(["scripts/sync-assets.mjs", "--authored", "compass"], dir)
    assert.equal(authRun.ok, true, authRun.out)
    const afterAuth = JSON.parse(readFileSync(catalogPath, "utf8")).find((i) => i.name === "compass")
    assert.equal(afterAuth.source, "authored")
    assert.equal(afterAuth.upstream, undefined)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("two clean rebuilds without git or prior generated outputs give identical bytes", () => {
  const dir = copyRepo("repro", { includeGit: false })
  try {
    const cleanBuild = () => {
      for (const file of ["svg", "icons", "icons.json", "semantics.json", "site/engine/stories", "sprite.svg", "react.mjs", "react.d.mts"]) {
        rmSync(join(dir, file), { recursive: true, force: true })
      }
      const s = runNode(["scripts/sync-assets.mjs"], dir)
      assert.equal(s.ok, true, s.out)
      const h = runNode(["scripts/build-history.mjs"], dir)
      assert.equal(h.ok, true, h.out)
      return {
        sprite: readFileSync(join(dir, "sprite.svg"), "utf8"),
        react: readFileSync(join(dir, "react.mjs"), "utf8"),
        dts: readFileSync(join(dir, "react.d.mts"), "utf8"),
        history: readFileSync(join(dir, "history.json"), "utf8"),
        icons: readFileSync(join(dir, "icons.json"), "utf8"),
      }
    }
    const first = cleanBuild()
    const second = cleanBuild()
    assert.deepEqual(first, second)
    assert.equal(existsSync(join(dir, "drawings.mjs")), false, "drawings.mjs must not be generated")
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("sync-assets preserves upstream.changes after a release closes and merges later --modified parts", () => {
  const dir = copyRepo("preserve-changes", { includeGit: false })
  try {
    const file = join(dir, "catalog/compass/icon.svg")
    const catalogPath = join(dir, "icons.json")
    const pkgPath = join(dir, "package.json")

    writeFileSync(file, readFileSync(file, "utf8").replace('r="10"', 'r="9"'))
    assert.equal(runNode(["scripts/sync-assets.mjs", "--modified", "compass"], dir).ok, true)
    assert.equal(runNode(["scripts/build-history.mjs"], dir).ok, true)
    assert.equal(runNode(["scripts/build-history.mjs", "--release", "2026-12-24"], dir).ok, true)

    // Plain sync-assets after release closes must keep upstream.changes intact
    assert.equal(runNode(["scripts/sync-assets.mjs", "--check"], dir).ok, true)
    assert.equal(runNode(["scripts/sync-assets.mjs"], dir).ok, true)
    const afterClose = JSON.parse(readFileSync(catalogPath, "utf8")).find((i) => i.name === "compass")
    assert.deepEqual(afterClose.upstream.changes, ["primary"])

    // Later compact modification in 0.3.0 must merge into ["primary", "compact"] rather than overwrite
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8"))
    writeFileSync(pkgPath, JSON.stringify({ ...pkg, version: "0.3.0" }, null, 2) + "\n")
    writeFileSync(join(dir, "catalog/compass/icon-16.svg"), readFileSync(file, "utf8"))
    assert.equal(runNode(["scripts/sync-assets.mjs", "--modified", "compass"], dir).ok, true)
    const afterCompact = JSON.parse(readFileSync(catalogPath, "utf8")).find((i) => i.name === "compass")
    assert.deepEqual(afterCompact.upstream.changes, ["primary", "compact"])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("rolling back a 16 px compact master succeeds and records <name>@16 in removed", () => {
  const dir = copyRepo("compact-rollback", { includeGit: false, includeInventory: true })
  try {
    rmSync(join(dir, "catalog/thumbs-up/icon-16.svg"))
    const syncRes = runNode(["scripts/sync-assets.mjs"], dir)
    assert.equal(syncRes.ok, true, syncRes.out)
    const invRes = runNode(["scripts/build-inventory.mjs"], dir)
    assert.equal(invRes.ok, true, invRes.out)
    const histRes = runNode(["scripts/build-history.mjs"], dir)
    assert.equal(histRes.ok, true, histRes.out)

    const hist = JSON.parse(readFileSync(join(dir, "history.json"), "utf8"))
    assert.ok(hist.releases[1].removed.includes("thumbs-up@16"))

    // An adjusted Lucide drawing without its 16 px master no longer records a change of that master
    const gauge = () => JSON.parse(readFileSync(join(dir, "icons.json"), "utf8")).find((i) => i.name === "gauge")
    assert.deepEqual(gauge().upstream.changes, ["primary", "compact"])
    rmSync(join(dir, "catalog/gauge/icon-16.svg"))
    assert.equal(runNode(["scripts/sync-assets.mjs"], dir).ok, true)
    assert.deepEqual(gauge().upstream.changes, ["primary"])

    // Removing the primary icon without deprecation still fails with HISTORY_REMOVED
    rmSync(join(dir, "svg/thumbs-up.svg"))
    assert.throws(
      () => buildHistory(dir),
      (err) => err.code === "HISTORY_REMOVED" && err.message.includes("thumbs-up"),
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("aeo-gen --check passes without git history (shallow clone and no .git)", () => {
  const dir = copyRepo("aeo-nogit", { includeGit: false, includeAeo: true })
  try {
    assert.equal(existsSync(join(dir, ".git")), false)
    // Generate once to ensure checkout's generated files match source-only output
    const gen = runNode(["tools/aeo-gen.mjs"], dir)
    assert.equal(gen.ok, true, gen.out)
    const chk = runNode(["tools/aeo-gen.mjs", "--check"], dir)
    assert.equal(chk.ok, true, chk.out)
    const sitemap = readFileSync(join(dir, "sitemap.xml"), "utf8")
    const entity = JSON.parse(readFileSync(join(dir, "tools/entity.json"), "utf8"))
    assert.ok(sitemap.includes(`<lastmod>${entity.updatedDate}</lastmod>`))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
