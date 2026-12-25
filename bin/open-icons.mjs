#!/usr/bin/env node
import { realpathSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { resolve } from "node:path"

const USAGE = `Usage:
  open-icons find <words...> [--limit 5] [--category id] [--lang id] [--json]
  open-icons sprite (--names a,b | --scan <path>...) [--out file] [--compact] [--css-stroke] [--check]

Commands:
  find    Search icons by plain-language words
  sprite  Build a subset SVG sprite from explicit names or scanned files

Options:
  -h, --help  Show this help message
`

const COMMANDS = {
  find: "./find.mjs",
  sprite: "./sprite.mjs",
}

export async function dispatch(argv, io = {}) {
  const cwd = io.cwd ?? process.cwd()
  const stdout = io.stdout ?? process.stdout
  const stderr = io.stderr ?? process.stderr

  const [cmd, ...rest] = argv
  if (!cmd) {
    stderr.write(`open-icons: missing command.\n\n${USAGE}`)
    return 2
  }
  if (cmd === "--help" || cmd === "-h") {
    stdout.write(USAGE)
    return 0
  }
  if (!Object.hasOwn(COMMANDS, cmd)) {
    stderr.write(`open-icons: unknown command "${cmd}".\n\n${USAGE}`)
    return 2
  }

  let mod
  try {
    mod = await import(COMMANDS[cmd])
  } catch (err) {
    if (err && (err.code === "ERR_MODULE_NOT_FOUND" || err.code === "ENOENT")) {
      stderr.write(`open-icons: command "${cmd}" is not installed in this build.\n`)
      return 1
    }
    throw err
  }
  return mod.run(rest, { cwd, stdout, stderr })
}

function isMain() {
  if (!process.argv[1]) return false
  try {
    return realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return resolve(process.argv[1]) === fileURLToPath(import.meta.url)
  }
}

if (isMain()) {
  const code = await dispatch(process.argv.slice(2))
  process.exitCode = code
}
