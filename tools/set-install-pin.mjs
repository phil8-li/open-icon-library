#!/usr/bin/env node
// Sets the pinned GitHub tarball commit SHA in tools/entity.json and README.md,
// then regenerates AEO/site files via tools/aeo-gen.mjs.
//
// Usage:
//   node tools/set-install-pin.mjs <40-char-commit-sha> [YYYY-MM-DD]

import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, "..")
const ENTITY_PATH = join(HERE, "entity.json")
const README_PATH = join(ROOT, "README.md")
const AEO_GEN_PATH = join(HERE, "aeo-gen.mjs")

const shaArg = process.argv[2]
const dateArg = process.argv[3]
if (!shaArg || !/^[0-9a-f]{40}$/i.test(shaArg)) {
  console.error("Usage: node tools/set-install-pin.mjs <40-hex-commit-sha> [YYYY-MM-DD]")
  process.exit(2)
}
if (dateArg !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(dateArg)) {
  console.error(`set-install-pin: optional date must be YYYY-MM-DD (got "${dateArg}")`)
  process.exit(2)
}

const sha = shaArg.toLowerCase()
const shortSha = sha.slice(0, 7)

const entity = JSON.parse(readFileSync(ENTITY_PATH, "utf8"))
const oldShort = entity.pinnedShortSha
const downloadUrl = `https://codeload.github.com/${entity.repoSlug}/tar.gz/${sha}`
const installCommand = `npm install ${downloadUrl}`

entity.pinnedSha = sha
entity.pinnedShortSha = shortSha
entity.downloadUrl = downloadUrl
entity.installCommand = installCommand
if (dateArg) {
  entity.pinnedDate = dateArg
  entity.updatedDate = dateArg
} else {
  delete entity.pinnedDate
}

let entityText = JSON.stringify(entity, null, 2) + "\n"
entityText = entityText.replace(
  new RegExp(`https://codeload\\.github\\.com/${entity.repoSlug}/tar\\.gz/[0-9a-f]{7,40}`, "g"),
  downloadUrl,
)
if (oldShort && oldShort !== shortSha) {
  entityText = entityText.replace(new RegExp(`\\b${oldShort}\\b`, "g"), shortSha)
}
writeFileSync(ENTITY_PATH, entityText, "utf8")

const readme = readFileSync(README_PATH, "utf8")
const urlRe = new RegExp(`https://codeload\\.github\\.com/${entity.repoSlug}/tar\\.gz/[0-9a-f]{7,40}`, "g")
if (!urlRe.test(readme)) {
  console.error("set-install-pin: no pinned GitHub tarball URL found in README.md")
  process.exit(1)
}
const nextReadme = readme.replace(urlRe, downloadUrl)
writeFileSync(README_PATH, nextReadme, "utf8")

execFileSync(process.execPath, [AEO_GEN_PATH], { cwd: ROOT, stdio: "inherit" })
console.log(`set-install-pin: pinned ${shortSha} (${sha})`)
