#!/usr/bin/env node
// Sets the pinned GitHub tarball commit SHA and its version in tools/entity.json and README.md,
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

// Edit the text, so the layout of the file stays and the diff shows only the new address.
const entity = JSON.parse(readFileSync(ENTITY_PATH, "utf8"))
const downloadUrl = `https://codeload.github.com/${entity.repoSlug}/tar.gz/${sha}`
const urlRe = new RegExp(`https://codeload\\.github\\.com/${entity.repoSlug}/tar\\.gz/[0-9a-f]{7,40}`, "g")
let entityText = readFileSync(ENTITY_PATH, "utf8")
  .replace(urlRe, downloadUrl)
  .replaceAll(entity.pinnedSha, sha)
  .replace(new RegExp(`\\b${entity.pinnedShortSha}\\b`, "g"), shortSha)
  .replace(/^ {2}"pinnedDate": .*\n/m, "")
if (dateArg) {
  entityText = entityText
    .replace(/^ {2}"pinnedShortSha": .*\n/m, (line) => `${line}  "pinnedDate": "${dateArg}",\n`)
    .replace(/^( {2}"updatedDate": ")[^"]*/m, `$1${dateArg}`)
}
// The version of that commit. Without git, or for a commit that this clone lacks, the version of the checkout.
let version = entity.softwareVersion
try {
  version = JSON.parse(execFileSync("git", ["show", `${sha}:package.json`], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })).version
} catch {}
entityText = entityText.replace(/^( {2}"pinnedVersion": ")[^"]*/m, (_, head) => head + version)
const next = JSON.parse(entityText)
if (next.pinnedSha !== sha || next.pinnedShortSha !== shortSha || next.installCommand !== `npm install ${downloadUrl}` || next.pinnedDate !== dateArg || next.pinnedVersion !== version) {
  console.error("set-install-pin: tools/entity.json has another layout than expected; nothing was written")
  process.exit(1)
}
writeFileSync(ENTITY_PATH, entityText, "utf8")

const readme = readFileSync(README_PATH, "utf8")
if (!readme.match(urlRe)) {
  console.error("set-install-pin: no pinned GitHub tarball URL found in README.md")
  process.exit(1)
}
const nextReadme = readme.replace(urlRe, downloadUrl)
  .replace(/^This pin installs .*$/m, `This pin installs ${version}.`)
writeFileSync(README_PATH, nextReadme, "utf8")

execFileSync(process.execPath, [AEO_GEN_PATH], { cwd: ROOT, stdio: "inherit" })
console.log(`set-install-pin: pinned ${shortSha} (${sha})`)
