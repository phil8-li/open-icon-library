#!/usr/bin/env node
// Icon Program CLI: brief -> draw -> fit -> story.
//
//   node scripts/icon-program/cli.mjs brief <id> [--concept "..."] [--class square] [--peers a,b,c] [--out-dir <dir>]
//   node scripts/icon-program/cli.mjs draw <program.mjs> [--out <file|dir>] [--compact-out <file>] [--check] [--json]
//   node scripts/icon-program/cli.mjs fit <program.mjs> [--class <class>] [--json]
//   node scripts/icon-program/cli.mjs story <program.mjs> [--out <file>] [--group <group>]

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { createBrief } from "./brief.mjs"
import { compileProgram } from "./compiler.mjs"
import { IconProgramError, formatIssues } from "./errors.mjs"
import { fitProgram, formatFitReport } from "./fit.mjs"
import { checkCompiledProgram } from "./rules.mjs"
import { scaffoldStory } from "./story-scaffold.mjs"

function usage(message = "") {
  const text = `${message ? `icon-program: ${message}\n` : ""}usage:
  icon-program brief <id> [--concept "..."] [--class round|square|tall|wide|diagonal|letter|sparse] [--peers a,b,c] [--out-dir <dir>]
  icon-program draw  <program.mjs> [--out <file|dir>] [--compact-out <file>] [--check] [--json]
  icon-program fit   <program.mjs> [--class <class>] [--json]
  icon-program story <program.mjs> [--out <file>] [--group <group>]`
  console.error(text)
  process.exitCode = message ? 2 : 0
}

function parseFlags(argv) {
  const positionals = []
  const flags = {}
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]
    if (token === "-h" || token === "--help") {
      flags.help = true
    } else if (token.startsWith("--")) {
      const [key, inline] = token.slice(2).split("=", 2)
      if (inline !== undefined) {
        flags[key] = inline
      } else if (["check", "json", "help"].includes(key)) {
        flags[key] = true
      } else {
        const next = argv[++i]
        if (next === undefined) throw new Error(`flag --${key} requires a value`)
        flags[key] = next
      }
    } else {
      positionals.push(token)
    }
  }
  return { positionals, flags }
}

export async function loadProgramFile(filePath) {
  const abs = resolve(filePath)
  if (!existsSync(abs)) {
    throw new IconProgramError("ICON_INVALID_PROGRAM", `Program file not found: ${filePath}`)
  }
  const mod = await import(`${pathToFileURL(abs).href}?t=${Date.now()}`)
  const exported = mod.default ?? mod.program
  if (!exported) {
    throw new IconProgramError("ICON_INVALID_PROGRAM", `${filePath} must export default (an icon program object or function).`)
  }
  return exported
}

function writeIfChanged(target, text) {
  const abs = resolve(target)
  mkdirSync(dirname(abs), { recursive: true })
  const content = text.endsWith("\n") ? text : `${text}\n`
  if (existsSync(abs) && readFileSync(abs, "utf8") === content) return false
  writeFileSync(abs, content, "utf8")
  return true
}

export async function runCli(argv = process.argv.slice(2)) {
  const [command, ...rest] = argv
  if (!command || command === "-h" || command === "--help") {
    usage()
    return
  }
  let parsed
  try {
    parsed = parseFlags(rest)
  } catch (error) {
    usage(error.message)
    return
  }
  const { positionals, flags } = parsed
  if (flags.help) {
    usage()
    return
  }

  if (command === "brief") {
    const id = positionals[0] ?? flags.id
    if (!id) return usage("brief requires an <id>")
    const peers = flags.peers ? flags.peers.split(",").map((s) => s.trim()).filter(Boolean) : []
    const res = createBrief({ id, concept: flags.concept ?? "", cls: flags.class ?? "square", peers })
    if (flags["out-dir"]) {
      const dir = resolve(flags["out-dir"])
      mkdirSync(dir, { recursive: true })
      writeFileSync(join(dir, "brief.md"), res.briefMarkdown, "utf8")
      writeFileSync(join(dir, "program.mjs"), res.programCode, "utf8")
      console.log(`brief: wrote ${join(dir, "brief.md")} and ${join(dir, "program.mjs")}`)
    } else {
      process.stdout.write(res.briefMarkdown)
    }
    return
  }

  if (command === "draw") {
    const file = positionals[0]
    if (!file) return usage("draw requires a <program.mjs> path")
    const input = await loadProgramFile(file)
    const compiled = compileProgram(input)
    const check = checkCompiledProgram(compiled)
    if (!check.ok) {
      if (flags.json) {
        console.log(JSON.stringify({ ok: false, id: compiled.id, issues: check.issues, svg: compiled.svg, compactSvg: compiled.compactSvg }, null, 2))
      } else {
        console.error(formatIssues(check.issues))
      }
      process.exitCode = 1
      return
    }
    if (flags.check) {
      if (flags.out) {
        const outAbs = resolve(flags.out)
        const target = existsSync(outAbs) && statSync(outAbs).isDirectory() ? join(outAbs, "icon.svg") : outAbs
        const actual = existsSync(target) ? readFileSync(target, "utf8").trim() : null
        if (actual !== compiled.svg) {
          console.error(`draw --check: ${target} differs from compiled output of ${file}`)
          process.exitCode = 1
          return
        }
      }
      if (flags.json) console.log(JSON.stringify({ ok: true, id: compiled.id, svg: compiled.svg, compactSvg: compiled.compactSvg }, null, 2))
      else console.log(`draw: OK (${compiled.id}${compiled.compactSvg ? " + 16px compact" : ""})`)
      return
    }
    if (flags.out) {
      const outAbs = resolve(flags.out)
      const isDir = (existsSync(outAbs) && statSync(outAbs).isDirectory()) || !flags.out.endsWith(".svg")
      const primaryOut = isDir ? join(outAbs, "icon.svg") : outAbs
      writeIfChanged(primaryOut, compiled.svg)
      let compactOut = null
      if (compiled.compactSvg) {
        compactOut = flags["compact-out"] ? resolve(flags["compact-out"]) : isDir ? join(outAbs, "icon-16.svg") : null
        if (compactOut) writeIfChanged(compactOut, compiled.compactSvg)
      }
      if (flags.json) {
        console.log(JSON.stringify({ ok: true, id: compiled.id, out: primaryOut, compactOut }, null, 2))
      } else {
        console.log(`draw: wrote ${primaryOut}${compactOut ? ` and ${compactOut}` : ""}`)
      }
    } else if (flags.json) {
      console.log(JSON.stringify({ ok: true, id: compiled.id, svg: compiled.svg, compactSvg: compiled.compactSvg, metrics: check.metrics }, null, 2))
    } else {
      console.log(compiled.svg)
    }
    return
  }

  if (command === "fit") {
    const file = positionals[0]
    if (!file) return usage("fit requires a <program.mjs> path")
    const input = await loadProgramFile(file)
    const report = await fitProgram(input, { class: flags.class })
    if (flags.json) {
      const { compiled: _omit, ...serializable } = report
      console.log(JSON.stringify(serializable, null, 2))
    } else {
      console.log(formatFitReport(report))
    }
    process.exitCode = report.ok ? 0 : 1
    return
  }

  if (command === "story") {
    const file = positionals[0]
    if (!file) return usage("story requires a <program.mjs> path")
    const input = await loadProgramFile(file)
    const result = scaffoldStory(input, { group: flags.group })
    if (flags.out) {
      writeIfChanged(flags.out, result.code)
      console.log(`story: wrote starter ${resolve(flags.out)} (fill in TODOs before shipping)`)
    } else {
      process.stdout.write(result.code)
    }
    return
  }

  usage(`unknown command "${command}"`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli().catch((error) => {
    console.error(error instanceof IconProgramError ? error.message : error.stack ?? error.message)
    process.exitCode = 1
  })
}
