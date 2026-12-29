#!/usr/bin/env node
// How long does a full build take when the catalog is ten times larger?
//
//   node tools/bench-records.mjs [--copies 10] [--runs 20] [--limit 10000] [--json out.json]
//
// Copies the sources, but no generated file, to a temporary folder, and clones each record in catalog/. Each run deletes
// all generated files and starts sync-assets, build-inventory and build-history as three processes, as a person does.
// Nothing else is edited, so the run also shows that the records are the only list. Exits 1 above the limit, which counts
// for the 95th percentile. It is not a part of `npm test`: a time limit fails on a busy machine.

import { execFileSync, spawnSync } from "node:child_process"
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { cpus, loadavg, tmpdir, totalmem } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const args = process.argv.slice(2)
const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback
const [copies, runs, limit] = [["--copies", 10], ["--runs", 20], ["--limit", 10000]].map(([name, fallback]) => {
  const value = Number(option(name, fallback))
  if (!Number.isInteger(value) || value < 1) {
    console.error(`bench-records: ${name} needs a whole number from 1`)
    process.exit(2)
  }
  return value
})

const SOURCES = ["catalog", "scripts", "sprite.mjs", "create-icon.mjs", "stroke.mjs", "package.json", "coverage.json", "excluded.json", "history.json", "LICENSE-lucide.txt", "site/catalog-meta.mjs", "site/engine/story-builders.mjs", "site/engine/physics.mjs", "site/engine/svg-parts.mjs", "site/engine/stories.mjs"]
const GENERATED = ["svg", "icons", "icons.json", "semantics.json", "sprite.svg", "react.mjs", "react.d.mts", "inventory.json", "site/engine/stories"]
const STEPS = ["scripts/sync-assets.mjs", "scripts/build-inventory.mjs", "scripts/build-history.mjs"]

const dir = mkdtempSync(join(tmpdir(), "oil-bench-"))
try {
  for (const file of SOURCES) cpSync(join(ROOT, file), join(dir, file), { recursive: true })
  symlinkSync(join(ROOT, "node_modules"), join(dir, "node_modules"))

  const ids = readdirSync(join(dir, "catalog")).filter((id) => !id.startsWith("_") && !id.startsWith("."))
  for (const id of ids) {
    const from = join(dir, "catalog", id)
    const record = JSON.parse(readFileSync(join(from, "icon.json"), "utf8"))
    const story = readFileSync(join(from, "story.mjs"), "utf8")
    for (let copy = 1; copy < copies; copy += 1) {
      const name = `${id}-s${copy}`
      const { sameAs, ...meaning } = record.meaning
      const to = join(dir, "catalog", name)
      cpSync(from, to, { recursive: true })
      writeFileSync(join(to, "icon.json"), JSON.stringify({ ...record, aliases: record.aliases.map((alias) => `${alias}S${copy}`), meaning, story: { group: record.story.group } }, null, 2) + "\n")
      writeFileSync(join(to, "story.mjs"), story.replace(/^  (?:"[\w-]+"|[\w$]+)(?=:)/m, `  ${JSON.stringify(name)}`))
    }
  }

  const run = (script, ...rest) => {
    const start = performance.now()
    const { status, stderr } = spawnSync(process.execPath, [join(dir, script), ...rest], { cwd: dir, encoding: "utf8" })
    if (status !== 0) throw new Error(`${script} ${rest.join(" ")} failed: ${stderr}`)
    return performance.now() - start
  }
  const history = readFileSync(join(dir, "history.json"))
  const load = loadavg()
  const samples = []
  for (let index = 0; index < runs; index += 1) {
    for (const file of GENERATED) rmSync(join(dir, file), { recursive: true, force: true })
    writeFileSync(join(dir, "history.json"), history)
    const steps = STEPS.map((step) => run(step))
    samples.push({ total: steps.reduce((sum, ms) => sum + ms, 0), steps })
  }
  for (const step of STEPS) run(step, "--check")

  // Every output has every icon.
  const expected = ids.length * copies
  const json = (file) => JSON.parse(readFileSync(join(dir, file), "utf8"))
  const files = (folder, end) => readdirSync(join(dir, folder)).filter((file) => file.endsWith(end)).length
  const { ICON_STORIES } = await import(pathToFileURL(join(dir, "site/engine/stories.mjs")).href)
  const { CATEGORY_BY_NAME } = await import(pathToFileURL(join(dir, "site/catalog-meta.mjs")).href)
  const outputs = {
    "svg/": files("svg", ".svg"),
    "icons.json": json("icons.json").length,
    "semantics.json": Object.keys(json("semantics.json").icons).length,
    "sprite.svg": readFileSync(join(dir, "sprite.svg"), "utf8").split("<symbol ").length - 1,
    "icons/": files("icons", ".mjs"),
    "inventory.json": json("inventory.json").summary.totalIcons,
    "site/engine/stories/": Object.keys(ICON_STORIES).length,
    "site/catalog-meta.mjs": Object.keys(CATEGORY_BY_NAME).length,
  }
  for (const [file, count] of Object.entries(outputs)) if (count !== expected) throw new Error(`${file} has ${count} of ${expected} icons`)

  const ms = (value) => Math.round(value * 10) / 10
  const stats = (values) => {
    const sorted = [...values].sort((a, b) => a - b)
    const middle = sorted.length / 2
    return {
      median: ms((sorted[Math.ceil(middle) - 1] + sorted[Math.floor(middle)]) / 2),
      p95: ms(sorted[Math.ceil(sorted.length * 0.95) - 1]),
      min: ms(sorted[0]),
      max: ms(sorted.at(-1)),
    }
  }
  const git = (...rest) => {
    try {
      return execFileSync("git", rest, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim()
    } catch {
      return null
    }
  }
  const total = stats(samples.map((sample) => sample.total))
  const report = {
    icons: expected,
    records: { real: ids.length, copies },
    handEditedFiles: 0,
    command: `node tools/bench-records.mjs ${args.filter((arg, index) => arg !== "--json" && args[index - 1] !== "--json").join(" ")}`.trim(),
    commit: git("rev-parse", "HEAD"),
    uncommittedChanges: Boolean(git("status", "--porcelain")),
    machine: { cpu: cpus()[0]?.model, cores: cpus().length, memoryGB: Math.round(totalmem() / 2 ** 30), platform: `${process.platform} ${process.arch}`, node: process.version, loadAverage: load.map(ms) },
    runs,
    limitMs: limit,
    totalMs: total,
    stepsMs: Object.fromEntries(STEPS.map((step, index) => [step, stats(samples.map((sample) => sample.steps[index]))])),
    outputs,
    samplesMs: samples.map((sample) => ({ total: ms(sample.total), steps: sample.steps.map(ms) })),
    passed: total.p95 <= limit,
  }
  const out = option("--json", null)
  if (out) {
    mkdirSync(dirname(resolve(out)), { recursive: true })
    writeFileSync(resolve(out), JSON.stringify(report, null, 2) + "\n")
  }
  console.log(`${report.machine.cpu}, ${report.machine.cores} cores, Node.js ${process.version}, commit ${report.commit?.slice(0, 7)}`)
  console.log(`${expected} icons, ${runs} runs: median ${total.median} ms, p95 ${total.p95} ms (limit ${limit} ms)`)
  for (const [step, { median, p95 }] of Object.entries(report.stepsMs)) console.log(`  ${step}: median ${median} ms, p95 ${p95} ms`)
  if (!report.passed) process.exitCode = 1
} finally {
  rmSync(dir, { recursive: true, force: true })
}
