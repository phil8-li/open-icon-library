import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"
import { createSprite, SPRITE_ROOT, spriteSymbol } from "../sprite.mjs"
import { dispatch } from "../bin/open-icons.mjs"
import { run as runSpriteCli } from "../bin/sprite.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const icons = JSON.parse(readFileSync(join(ROOT, "icons.json"), "utf8"))

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function captureIo() {
  let out = ""
  let err = ""
  return {
    stdout: { write(chunk) { out += String(chunk) } },
    stderr: { write(chunk) { err += String(chunk) } },
    get out() { return out },
    get err() { return err },
  }
}

test("sprite.mjs has zero Node built-in imports and no icon name ends in -16", () => {
  const src = readFileSync(join(ROOT, "sprite.mjs"), "utf8")
  assert.doesNotMatch(src, /from\s+["']node:/, "sprite.mjs must stay browser-safe with no node: imports")
  assert.deepEqual(
    icons.filter((i) => i.name.endsWith("-16")).map((i) => i.name),
    [],
    "no icon name may end in -16 (reserved for compact sprite ids)",
  )
})

test("createSprite with all names equals sprite.svg byte-for-byte", () => {
  const spriteSvg = readFileSync(join(ROOT, "sprite.svg"), "utf8")
  const generated = createSprite(icons, icons.map((i) => i.name))
  assert.equal(generated, spriteSvg)
  assert.equal(generated.split("\n")[0], SPRITE_ROOT)
})

test("createSprite matches full sprite across 500 fixed-seed random subsets with shuffles and repeats", () => {
  const full = createSprite(icons, icons.map((i) => i.name))
  const fullByName = new Map(
    full
      .split("\n")
      .filter((line) => line.includes('<symbol id="icon-'))
      .map((line) => [line.match(/id="icon-([^"]+)"/)[1], line]),
  )
  const indexByName = new Map(icons.map((icon, idx) => [icon.name, idx]))
  const allNames = icons.map((i) => i.name)
  const rand = mulberry32(20261223)

  for (let round = 0; round < 500; round += 1) {
    const pickCount = 1 + Math.floor(rand() * 25)
    const input = []
    for (let k = 0; k < pickCount; k += 1) {
      const name = allNames[Math.floor(rand() * allNames.length)]
      input.push(name)
      if (rand() < 0.25) input.push(name) // deliberate repeats
    }
    const subset = createSprite(icons, input)
    const lines = subset.split("\n")
    assert.equal(lines[0], SPRITE_ROOT)
    assert.equal(lines.at(-2), "</svg>")
    assert.equal(lines.at(-1), "")

    const symbolLines = lines.slice(1, -2)
    const uniqueExpected = [...new Set(input)].sort((a, b) => indexByName.get(a) - indexByName.get(b))
    assert.equal(symbolLines.length, uniqueExpected.length)
    for (let i = 0; i < uniqueExpected.length; i += 1) {
      assert.equal(symbolLines[i], fullByName.get(uniqueExpected[i]))
    }
  }
})

test("createSprite compact option emits #icon-<name>-16 only for icons with compactSvg", () => {
  const withCompact = icons.find((i) => i.compactSvg)
  const withoutCompact = icons.find((i) => !i.compactSvg)
  assert.ok(withCompact && withoutCompact)

  const out = createSprite(icons, [withCompact.name, withoutCompact.name], { compact: true })
  assert.ok(out.includes(`id="icon-${withCompact.name}"`))
  assert.ok(out.includes(`id="icon-${withCompact.name}-16"`))
  assert.ok(out.includes(`id="icon-${withoutCompact.name}"`))
  assert.ok(!out.includes(`id="icon-${withoutCompact.name}-16"`))
})

test("createSprite cssStroke rewrites root stroke-width on 24 and five non-24 grids without touching children", () => {
  const synthetic = [
    ...icons,
    {
      name: "grid-8",
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" viewBox="0 0 8 8" fill="none" stroke="currentColor" stroke-width="1"><path d="M1 4h6" stroke-width="0.5"/></svg>',
    },
    {
      name: "grid-48",
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4"><path d="M4 24h40"/></svg>',
    },
  ]
  const names = [
    "search",
    "task-inline-check", // 12
    "download-chevron", // 16
    "system-appearance", // 20
    "grid-8", // 8
    "grid-48", // 48
    "disclosure-caret", // 8 fill-only
    "shared-space", // 910 no root stroke
  ]
  const out = createSprite(synthetic, names, { cssStroke: true })
  const sym = (id) => out.split("\n").find((l) => l.includes(`id="icon-${id}"`))

  // 24-unit grid: plain var(--icon-stroke, N)
  assert.match(sym("search"), /stroke-width="var\(--icon-stroke, 2\)"/)

  // 5 non-24 grids: calc(var(--icon-stroke, M) * f) where M * f == N
  const expectedNon24 = [
    ["task-inline-check", 12, 1.8],
    ["download-chevron", 16, 1.7],
    ["system-appearance", 20, 1.75],
    ["grid-8", 8, 1],
    ["grid-48", 48, 4],
  ]
  for (const [name, w, n] of expectedNon24) {
    const line = sym(name)
    const m = line.match(/<symbol[^>]*stroke-width="calc\(var\(--icon-stroke,\s*([\d.]+)\)\s*\*\s*([\d.]+)\)"/)
    assert.ok(m, `${name}: expected calc() stroke-width on symbol, got ${line}`)
    const M = Number(m[1])
    const f = Number(m[2])
    assert.ok(Math.abs(f - w / 24) < 1e-5, `${name}: f=${f} vs ${w / 24}`)
    assert.ok(Math.abs(M * f - n) < 1e-4, `${name}: M*f=${M * f} vs ${n}`)
  }

  // Child stroke-width untouched
  assert.match(sym("grid-8"), /<path d="M1 4h6" stroke-width="0\.5"\/>/)
  // Fill-only / non-stroked roots stay without stroke-width
  assert.doesNotMatch(sym("disclosure-caret"), /--icon-stroke/)
  assert.doesNotMatch(sym("shared-space"), /--icon-stroke/)

  // Direct internal helper check
  assert.match(
    spriteSymbol("icon-search", icons.find((i) => i.name === "search").svg),
    /^<symbol id="icon-search" /,
  )
})

test("createSprite throws SPRITE_EMPTY and SPRITE_UNKNOWN_ICON with error.names and near-name hints", () => {
  assert.throws(
    () => createSprite(icons, []),
    (err) => err.code === "SPRITE_EMPTY" && Array.isArray(err.names) && err.names.length === 0 && err.message.startsWith("SPRITE_EMPTY:"),
  )
  assert.throws(
    () => createSprite(icons, ["  ", ""]),
    (err) => err.code === "SPRITE_EMPTY",
  )
  assert.throws(
    () => createSprite(icons, ["search", "serch", "arow-left"]),
    (err) => {
      assert.equal(err.code, "SPRITE_UNKNOWN_ICON")
      assert.deepEqual(err.names, ["serch", "arow-left"])
      assert.ok(err.message.startsWith("SPRITE_UNKNOWN_ICON:"))
      assert.match(err.message, /search/)
      assert.match(err.message, /arrow-left/)
      return true
    },
  )
})

test("open-icons sprite CLI handles --names, --scan, ignores, warnings, --check, unknown names, and unwritable dir", async () => {
  const dir = mkdtempSync(join(tmpdir(), "oil-sprite-cli-"))
  const roDir = join(dir, "readonly")
  try {
    // 1. --names to stdout
    const io1 = captureIo()
    const code1 = await dispatch(["sprite", "--names", "search,x,menu"], { cwd: dir, stdout: io1.stdout, stderr: io1.stderr })
    assert.equal(code1, 0)
    assert.equal(io1.out, createSprite(icons, ["search", "x", "menu"]))
    assert.match(io1.err, /3 icons/)
    assert.match(io1.err, /vs full sprite/)

    // 2. Fixture folder for --scan
    const src = join(dir, "src")
    mkdirSync(join(src, "node_modules/pkg"), { recursive: true })
    mkdirSync(join(src, ".hidden"), { recursive: true })
    writeFileSync(
      join(src, "page.html"),
      '<svg><use href="#icon-search"/></svg>\n<svg><use href="#icon-thumbs-up-16"/></svg>\n',
    )
    writeFileSync(join(src, "App.vue"), '<template><use href="#icon-menu" /></template>\n')
    writeFileSync(
      join(src, "Nav.jsx"),
      'const a = "#icon-x"\nconst b = `#icon-${name}`\nconst c = "#icon-" + id\n',
    )
    writeFileSync(join(src, "node_modules/pkg/ignored.js"), 'const x = "#icon-bell"\n')
    writeFileSync(join(src, ".hidden/ignored.html"), '<use href="#icon-star"/>\n')
    writeFileSync(join(dir, "linked.html"), '<use href="#icon-heart"/>\n')
    symlinkSync(join(dir, "linked.html"), join(src, "sym.html"))
    writeFileSync(join(src, "huge.html"), `<use href="#icon-clock"/>\n${"a".repeat(3 * 1024 * 1024)}`)

    const outPath = join(dir, "icons.svg")
    const io2 = captureIo()
    const code2 = await runSpriteCli(["--scan", "src", "--out", "icons.svg", "--compact"], {
      cwd: dir,
      stdout: io2.stdout,
      stderr: io2.stderr,
    })
    assert.equal(code2, 0)
    const written = readFileSync(outPath, "utf8")
    assert.equal(written, createSprite(icons, ["search", "thumbs-up", "menu", "x"], { compact: true }))
    assert.ok(!written.includes("icon-bell"), "node_modules must be skipped")
    assert.ok(!written.includes("icon-star"), "dot folders must be skipped")
    assert.ok(!written.includes("icon-heart"), "symlinks must be skipped")
    assert.ok(!written.includes("icon-clock"), "files over 2 MB must be skipped")
    assert.match(io2.err, /not scanned: 1 link \(src\/sym\.html\); 1 file over 2 MB \(src\/huge\.html\)/)
    assert.match(io2.err, /Nav\.jsx:2:.*run time/)
    assert.match(io2.err, /Nav\.jsx:3:.*run time/)

    // 3. --check fresh & stale
    const io3 = captureIo()
    assert.equal(
      await runSpriteCli(["--scan", "src", "--out", "icons.svg", "--compact", "--check"], {
        cwd: dir,
        stdout: io3.stdout,
        stderr: io3.stderr,
      }),
      0,
    )
    writeFileSync(outPath, "stale\n")
    const io4 = captureIo()
    assert.equal(
      await runSpriteCli(["--scan", "src", "--out", "icons.svg", "--compact", "--check"], {
        cwd: dir,
        stdout: io4.stdout,
        stderr: io4.stderr,
      }),
      1,
    )
    assert.match(io4.err, /stale/)

    // 4. Unknown name reports file and line
    writeFileSync(join(src, "bad.html"), 'line1\n<use href="#icon-not-a-real-glyph"/>\n')
    const io5 = captureIo()
    assert.equal(
      await runSpriteCli(["--scan", "src"], { cwd: dir, stdout: io5.stdout, stderr: io5.stderr }),
      1,
    )
    assert.match(io5.err, /SPRITE_UNKNOWN_ICON/)
    assert.match(io5.err, /bad\.html:2/)

    // 5. Unwritable folder leaves existing file intact
    mkdirSync(roDir)
    const protectedFile = join(roDir, "keep.svg")
    writeFileSync(protectedFile, "ORIGINAL_SPRITE_CONTENT\n")
    chmodSync(roDir, 0o555)
    const io6 = captureIo()
    const code6 = await runSpriteCli(["--names", "search", "--out", "readonly/keep.svg"], {
      cwd: dir,
      stdout: io6.stdout,
      stderr: io6.stderr,
    })
    chmodSync(roDir, 0o755)
    assert.equal(code6, 1)
    assert.equal(readFileSync(protectedFile, "utf8"), "ORIGINAL_SPRITE_CONTENT\n")

    // 6. Dispatcher usage and exit codes
    const ioHelp = captureIo()
    assert.equal(await dispatch(["--help"], { cwd: dir, stdout: ioHelp.stdout, stderr: ioHelp.stderr }), 0)
    assert.match(ioHelp.out, /open-icons sprite/)
    const ioNoCmd = captureIo()
    assert.equal(await dispatch([], { cwd: dir, stdout: ioNoCmd.stdout, stderr: ioNoCmd.stderr }), 2)
    for (const name of ["nope", "toString", "constructor", "valueOf", "hasOwnProperty", "__proto__"]) {
      const ioBadCmd = captureIo()
      assert.equal(await dispatch([name], { cwd: dir, stdout: ioBadCmd.stdout, stderr: ioBadCmd.stderr }), 2, name)
      assert.ok(ioBadCmd.err.startsWith(`open-icons: unknown command "${name}".`), name)
    }
  } finally {
    try { chmodSync(roDir, 0o755) } catch {}
    rmSync(dir, { recursive: true, force: true })
  }
})

test("open-icons sprite --scan reads every file that the user names, and says what it left out of a folder", async () => {
  const dir = mkdtempSync(join(tmpdir(), "oil-named-"))
  const scan = async (...args) => {
    const io = captureIo()
    const code = await runSpriteCli(["--scan", ...args], { cwd: dir, stdout: io.stdout, stderr: io.stderr })
    return { code, err: io.err, ids: [...io.out.matchAll(/<symbol id="icon-([^"]+)"/g)].map((m) => m[1]).sort() }
  }
  try {
    const use = (id) => `x = "#icon-${id}"\n`
    mkdirSync(join(dir, "src"))
    mkdirSync(join(dir, "real"))
    const inFolder = { "a.mts": "bell", "b.cts": "star", "c.cjs": "heart", "d.mdx": "menu", "e.hbs": "x", "f.html": "search" }
    for (const [file, id] of Object.entries(inFolder)) writeFileSync(join(dir, "src", file), use(id))

    // 1. Known types in a folder, with nothing to report
    const all = await scan("src")
    assert.deepEqual([all.code, all.ids], [0, Object.values(inFolder).sort()])
    assert.doesNotMatch(all.err, /not scanned/)

    // 2. What a folder scan leaves out is on one line, and only when an icon could be missing
    writeFileSync(join(dir, "src/theme.css"), "a { color: red }\n")
    writeFileSync(join(dir, "src/list.txt"), use("clock"))
    writeFileSync(join(dir, "src/big.js"), use("copy") + "a".repeat(3 * 1024 * 1024))
    writeFileSync(join(dir, "real/linked.html"), use("mail"))
    symlinkSync(join(dir, "real"), join(dir, "src/link"))
    symlinkSync(join(dir, "gone"), join(dir, "src/broken"))
    const left = await scan("src")
    assert.deepEqual([left.code, left.ids], [0, Object.values(inFolder).sort()])
    const [line, ...more] = left.err.split("\n").filter((text) => text.includes("not scanned"))
    assert.deepEqual(more, [])
    assert.match(line, /2 links \(src\/broken, src\/link\); 1 file over 2 MB \(src\/big\.js\); 1 file of another type that may name an icon \(src\/list\.txt\)\./)
    assert.doesNotMatch(line, /theme\.css/)

    // 3. A named path is read: any type, any size, through a link
    assert.deepEqual((await scan("src/list.txt")).ids, ["clock"])
    assert.deepEqual((await scan("src/big.js")).ids, ["copy"])
    assert.deepEqual((await scan("src/link")).ids, ["mail"])
    const both = await scan("src", "src/list.txt", "src/link", "src/big.js")
    assert.deepEqual(both.ids, [...Object.values(inFolder), "clock", "copy", "mail"].sort())
    assert.match(both.err, /not scanned: 1 link \(src\/broken\)\. /)

    // 4. A long list stays short
    for (let i = 0; i < 200; i++) symlinkSync(join(dir, "real"), join(dir, `real/link-${String(i).padStart(3, "0")}`))
    const many = await scan("real")
    assert.match(many.err, /200 links \(real\/link-000, real\/link-001, real\/link-002, \.\.\.\)/)

    // 5. A path that is not a file or a folder, and files without a name, are errors that say why
    const device = await scan("/dev/null")
    assert.equal(device.code, 1)
    assert.match(device.err, /cannot scan \/dev\/null: it is not a file or a folder/)
    const none = await scan("src/theme.css")
    assert.equal(none.code, 1)
    assert.match(none.err, /^SPRITE_EMPTY: no literal #icon-<id> in 1 scanned file\. Add the names with --names\.$/m)
    const missing = await scan("src/broken")
    assert.equal(missing.code, 1)
    assert.match(missing.err, /scan path does not exist: src\/broken/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test("createSprite rejects null, undefined, and empty names beside valid names and bounds near-name search", () => {
  for (const bad of [
    ["search", undefined],
    ["search", null],
    ["search", ""],
    ["search", "   "],
    [undefined],
  ]) {
    assert.throws(
      () => createSprite(icons, bad),
      (err) => err.code === "SPRITE_UNKNOWN_ICON" && Array.isArray(err.names) && err.names.length === 1,
      `expected SPRITE_UNKNOWN_ICON for ${JSON.stringify(bad)}`,
    )
  }

  for (const [label, input] of [
    ["256 KB unknown name", ["a".repeat(1 << 18)]],
    ["10,000 unknown names", Array.from({ length: 10000 }, (_, i) => `nope-${i}`)],
  ]) {
    const start = performance.now()
    let caught = null
    try {
      createSprite(icons, input)
    } catch (err) {
      caught = err
    }
    const elapsed = performance.now() - start
    assert.ok(caught && caught.code === "SPRITE_UNKNOWN_ICON", `${label}: expected SPRITE_UNKNOWN_ICON`)
    assert.equal(caught.names.length, input.length, `${label}: err.names must list all unknown names`)
    assert.ok(elapsed < 1000, `${label}: took ${elapsed.toFixed(0)} ms (must stay bounded)`)
    assert.ok(caught.message.length < 2000, `${label}: message too long (${caught.message.length} chars)`)
  }
})

test("open-icons sprite --scan reports all run-time name forms and missing -16 symbols", async () => {
  const cases = [
    ["c.js", 'const h = "/icons.svg#icon-" + name'],
    ["d.jsx", "const h = `#icon-arrow-${dir}`"],
    ["e.js", 'const h = "#icon-chevron-" + dir'],
    ["f.svelte", '<use href="#icon-{name}" />'],
    ["g.twig", '<use href="#icon-{{ name }}" />'],
    ["h.php", '<use href="#icon-<?= $name ?>" />'],
    ["i.php", "$h = '#icon-' . $name;"],
    ["j.erb", '<use href="#icon-<%= name %>" />'],
    ["k.js", 'const h = "#icon-"\n  + name'],
  ]
  for (const [file, text] of cases) {
    const dir = mkdtempSync(join(tmpdir(), "oil-dyn-"))
    try {
      writeFileSync(join(dir, "s.html"), '<use href="#icon-search"/>\n')
      writeFileSync(join(dir, file), text + "\n")
      const io = captureIo()
      const code = await runSpriteCli(["--scan", ".", "--out", "o.svg"], {
        cwd: dir,
        stdout: io.stdout,
        stderr: io.stderr,
      })
      assert.equal(code, 0, `${file}: ${io.err}`)
      assert.ok(io.err.includes(`${file}:1:`), `${file}: expected warning with file:line, got ${io.err}`)
      const out = readFileSync(join(dir, "o.svg"), "utf8")
      assert.ok(!out.includes('id="icon-arrow"'), `${file}: must not falsely scan partial prefix`)
      assert.ok(!out.includes('id="icon-chevron"'), `${file}: must not falsely scan partial prefix`)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }

  // Missing -16 symbols must fail with file:line and actionable hint
  for (const [id, flags, expectHint] of [
    ["thumbs-up-16", [], /--compact/],
    ["search-16", ["--compact"], /no 16 px compact master/],
    ["search-16", [], /no 16 px compact master/],
  ]) {
    const dir = mkdtempSync(join(tmpdir(), "oil-c16-"))
    try {
      writeFileSync(join(dir, "p.html"), `<svg><use href="#icon-${id}"/></svg>\n`)
      const io = captureIo()
      const code = await runSpriteCli(["--scan", ".", "--out", "o.svg", ...flags], {
        cwd: dir,
        stdout: io.stdout,
        stderr: io.stderr,
      })
      assert.equal(code, 1, `#icon-${id} [${flags}] must exit 1`)
      assert.ok(io.err.includes("p.html:1"), `expected p.html:1 in stderr: ${io.err}`)
      assert.match(io.err, expectHint)
      assert.equal(existsSync(join(dir, "o.svg")), false, "must not write broken sprite")
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }
})

test("open-icons sprite handles partial writes and filesystem faults without temp leftovers or stack traces", async () => {
  const dir = mkdtempSync(join(tmpdir(), "oil-fault-"))
  const lockedDir = join(dir, "src/locked")
  const lockedFile = join(dir, "src/secret.html")
  try {
    mkdirSync(lockedDir, { recursive: true })
    mkdirSync(join(dir, "outdir"))
    writeFileSync(join(dir, "src/a.html"), '<use href="#icon-search"/>\n')

    // 1. --check when --out is a folder
    const ioDir = captureIo()
    const cDir = await runSpriteCli(["--names", "search", "--out", "outdir", "--check"], {
      cwd: dir,
      stdout: ioDir.stdout,
      stderr: ioDir.stderr,
    })
    assert.equal(cDir, 1)
    assert.doesNotMatch(ioDir.err, /\n\s+at |Node\.js v/)
    assert.match(ioDir.err, /outdir/)

    // 2. Unreadable directory during --scan
    chmodSync(lockedDir, 0)
    const ioLockDir = captureIo()
    const cLockDir = await runSpriteCli(["--scan", "src"], {
      cwd: dir,
      stdout: ioLockDir.stdout,
      stderr: ioLockDir.stderr,
    })
    chmodSync(lockedDir, 0o755)
    assert.equal(cLockDir, 1)
    assert.doesNotMatch(ioLockDir.err, /\n\s+at |Node\.js v/)
    assert.match(ioLockDir.err, /locked/)

    // 3. Unreadable file during --scan
    writeFileSync(lockedFile, '<use href="#icon-menu"/>\n')
    chmodSync(lockedFile, 0)
    const ioLockFile = captureIo()
    const cLockFile = await runSpriteCli(["--scan", "src"], {
      cwd: dir,
      stdout: ioLockFile.stdout,
      stderr: ioLockFile.stderr,
    })
    chmodSync(lockedFile, 0o644)
    assert.equal(cLockFile, 1)
    assert.doesNotMatch(ioLockFile.err, /\n\s+at |Node\.js v/)
    assert.match(ioLockFile.err, /secret\.html/)

    // 4. Failed mid-write (ulimit -f 16) cleans up temp file and preserves old output
    const limitDir = join(dir, "limit")
    mkdirSync(limitDir)
    writeFileSync(join(limitDir, "icons.svg"), "OLD\n")
    const allNames = icons.map((i) => i.name).join(",")
    const res = spawnSync(
      "/bin/bash",
      [
        "-c",
        'trap "" XFSZ; ulimit -f 16; exec "$0" "$@"',
        process.execPath,
        join(ROOT, "bin/open-icons.mjs"),
        "sprite",
        "--names",
        allNames,
        "--out",
        "icons.svg",
      ],
      { cwd: limitDir, encoding: "utf8" },
    )
    assert.notEqual(res.status, 0)
    assert.equal(readFileSync(join(limitDir, "icons.svg"), "utf8"), "OLD\n")
    assert.deepEqual(readdirSync(limitDir), ["icons.svg"])
  } finally {
    try { chmodSync(lockedDir, 0o755) } catch {}
    try { chmodSync(lockedFile, 0o644) } catch {}
    rmSync(dir, { recursive: true, force: true })
  }
})

test("size selects the disk drawing at 12, 16, 20 and 24 for every icon", () => {
  const wrong = []
  for (const { name } of icons) for (const size of [12, 16, 20, 24]) {
    const small = size <= 16 && existsSync(join(ROOT, "svg/compact", name + ".svg"))
    const svg = readFileSync(join(ROOT, small ? "svg/compact" : "svg", name + ".svg"), "utf8")
    const expected = spriteSymbol("icon-" + name + (small ? "-16" : ""), svg)
    if (createSprite(icons, [name], { size }) !== SPRITE_ROOT + "\n  " + expected + "\n</svg>\n") wrong.push([name, size])
  }
  assert.deepEqual(wrong, [], wrong.length + " incorrect drawings")
  for (const size of [0, -1, false, "16px", "0x10", ""]) assert.equal(createSprite(icons, ["gauge"], { size }), createSprite(icons, ["gauge"]))
  assert.equal(createSprite(icons, ["gauge"], { size: "16" }), createSprite(icons, ["gauge"], { size: 16 }))
})

test("spriteHref accepts predicates and symbol lookups only", async () => {
  const { spriteHref } = await import("../sprite.mjs")
  const accepted = []
  for (const size of [12, 16, 20, 24]) {
    for (const localName of ["div", "input", "path", "g", "svg", "text", "button", "img", "rect", "use"]) {
      try { accepted.push(spriteHref("absent", size, () => ({ localName }))) }
      catch (error) { assert.equal(error.code, "SPRITE_UNKNOWN_ICON") }
    }
    for (const value of [true, { localName: "symbol", parentNode: { localName: "svg" } }]) {
      assert.equal(spriteHref("search", size, id => id === "icon-search" && value), "#icon-search")
    }
  }
  assert.deepEqual(accepted, [])
})

test("a suffix alone never identifies a compact drawing", async () => {
  const { spriteHref } = await import("../sprite.mjs")
  const errors = []
  for (const { name, svg } of icons.filter(icon => !icon.compactSvg).slice(0, 12)) {
    const custom = [{ name, svg }, { name: name + "-16", svg }]
    const ids = new Set([...createSprite(custom, custom.map(icon => icon.name)).matchAll(/id="([^"]+)"/g)].map(m => m[1]))
    const lookup = id => ids.has(id)
    for (const size of [12, 16, 20, 24]) for (const icon of custom) {
      if (spriteHref(icon.name, size, lookup) !== "#icon-" + icon.name) errors.push(icon.name)
    }
    const withSmall = { name, svg, compactSvg: svg }
    for (const size of [12, 16, 20, 24]) {
      assert.equal(spriteHref(name, size, lookup, Boolean(withSmall.compactSvg)), "#icon-" + name + (size <= 16 ? "-16" : ""))
    }
    ids.delete("icon-" + name)
    try { errors.push(spriteHref(name, 12, lookup)) }
    catch (error) { assert.equal(error.code, "SPRITE_UNKNOWN_ICON") }
  }
  assert.deepEqual(errors, [])
})
