#!/usr/bin/env node
// Precompute the Chapter 3 ("Now make the next one.") interactive check matrix for `message-circle`
// using the real icon-program compiler, optical class limits, and 960x960 rasterizer (Invariant I7).
//
//   node scripts/build-program-demo-data.mjs          # write site/landing/program-demo-data.json
//   node scripts/build-program-demo-data.mjs --check  # exit 1 if stale, writing nothing

import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { checkOptics } from "./check-optics.mjs"
import { compileProgram, fitProgram } from "./icon-program/index.mjs"
import { CLASS_LIMITS } from "./lib/optical-classes.mjs"
import { downsample, legibilityLimits, rasterize } from "./raster.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const OUT_PATH = join(ROOT, "site/landing/program-demo-data.json")
const CHECK_MODE = process.argv.includes("--check")

export const SLIDERS = Object.freeze({
  r: Object.freeze({
    label: "Bubble size",
    unit: "u",
    values: Object.freeze([7.5, 8, 8.5, 9, 9.5, 10, 10.5]),
    fitIndex: 3, // r = 9
  }),
  tail: Object.freeze({
    label: "Tail reach",
    unit: "u",
    values: Object.freeze([19, 20, 21, 21.5, 22]),
    fitIndex: 2, // tailTo = [21, 21]
  }),
  spread: Object.freeze({
    label: "Tail opening",
    unit: "°",
    values: Object.freeze([16, 22, 32, 40.5, 56]),
    fitIndex: 3, // spreadDeg = 40.5
  }),
})

export const VERDICTS = Object.freeze([
  { id: "ok", ok: true, rule: "ok", text: "Fits." },
  { id: "large", ok: false, rule: "class-size", text: "Looks larger than its neighbours." },
  { id: "gap16", ok: false, rule: "gap@16", text: "The gap closes at 16 px." },
  { id: "small", ok: false, rule: "class-size", text: "Looks smaller than its neighbours." },
  { id: "centre", ok: false, rule: "centre", text: "Sits off centre in the box." },
])

export const NEIGHBOR_IDS = Object.freeze(["home", "search", "calendar", "bell"])

export const ANIMATION_STEPS = Object.freeze([
  Object.freeze({
    id: "trigger",
    step: 1,
    title: "Trigger",
    label: "Hover preview",
    summary: "Hover asks what this button does. A held 460 ms preview shows a reply being typed, then reverses cleanly at 1.4x on leave.",
    detail: "holds: true · duration: 460 ms · never plays on page load",
  }),
  Object.freeze({
    id: "reuse",
    step: 2,
    title: "Reuse",
    label: "Rung 2 — add 2u marks",
    summary: "Keep the existing message-circle story. A reply is not in the static outline, so three full-ink typing dots grow inside the bubble.",
    detail: "catalog/message-circle/story.mjs · Rung 2 (signals)",
  }),
  Object.freeze({
    id: "anchor",
    step: 3,
    title: "Anchor & actor",
    label: "Tail holds, bubble rocks",
    summary: "The tail tip [21, 21] is the pivot read straight from bubble.tailTip. The bubble and typing dots rock together while the tail stays planted.",
    detail: "anchor: bubble.tailTip [21, 21] · actors: bubble + 3 typing dots",
  }),
  Object.freeze({
    id: "poses",
    step: 4,
    title: "Key poses",
    label: "Rock on tail, dots rise 1-2-3",
    summary: "0 ms rest → 150 ms bubble tilts -2.4° as three r = 1.4u dots rise at 40, 115, and 190 ms → 460 ms settled level while held.",
    detail: "rotate: 0° -> -2.4° -> +0.6° -> 0° · dot r: 0 -> 1.4u",
  }),
  Object.freeze({
    id: "interruption",
    step: 5,
    title: "End & interruption",
    label: "Stop at any ms -> exact rest",
    summary: "Interrupting mid-flight cancels all tracks and swaps the exact static SVG back in place. No stuck dots, no leftover attributes, zero active runs.",
    detail: "Invariant I3 · stopSlot() -> activeRuns === 0",
  }),
])

/** Build the message-circle icon program for one discrete (r, tail, spread) combination. */
export function buildMessageCircleProgram(r, tail, spread) {
  const c = r === 9 ? 11.53 : Number((11.53 + (9 - r) * 0.15).toFixed(2))
  return {
    id: "message-circle",
    class: "round",
    grid: "relaxed",
    parts: {
      bubble: {
        type: "arc",
        cx: c,
        cy: c,
        r,
        opening: { toward: [tail, tail], spreadDeg: spread },
        tailTo: [tail, tail],
        closed: true,
      },
    },
    motion: {
      anchor: "bubble",
      actors: ["bubble"],
      pivot: "bubble.tailTip",
      group: "signals",
    },
  }
}

/** Measure 16 px paper visibility inside the tail notch using the real rasterizer (scripts/raster.mjs). */
function measureTailOpening16(compiled, bits, tail) {
  const part = compiled.primary.parts[0]
  const p0 = part.anchors.arcStart
  const p1 = part.anchors.arcEnd
  const chord = Math.hypot(p1[0] - p0[0], p1[1] - p0[1])
  const clearMouth = chord - 2 // 2u stroke width (craft-foundations §6)

  const c = part.spec.cx
  const tailDist = Math.hypot(tail - c, tail - c)
  const tailReach = tailDist - part.spec.r // how far tail tip extends past the circle arc

  const px16 = downsample(bits, 16)
  const mx = (p0[0] + p1[0]) / 2
  const my = (p0[1] + p1[1]) / 2
  const tx = mx + (tail - mx) * 0.32
  const ty = my + (tail - my) * 0.32
  const col = Math.max(0, Math.min(15, Math.floor((tx / 24) * 16)))
  const row = Math.max(0, Math.min(15, Math.floor((ty / 24) * 16)))
  const light16 = Number((1 - px16[row * 16 + col]).toFixed(3))

  return {
    clearMouth: Number(clearMouth.toFixed(2)),
    tailReach: Number(tailReach.toFixed(2)),
    light16,
  }
}

/** Evaluate one slider state through compileProgram + checkOptics + fitProgram + 16px rasterizer. */
export async function evaluateState(r, tail, spread) {
  const prog = buildMessageCircleProgram(r, tail, spread)
  const compiled = compileProgram(prog)
  const fit = await fitProgram(compiled)
  const optics = checkOptics({ masters: [{ name: "message-circle", compact: false, svg: compiled.svg }] })
  const bits = rasterize(compiled.svg)
  const notch = measureTailOpening16(compiled, bits, tail)
  const limit16 = legibilityLimits(16).light // 0.55
  const [minExt, maxExt] = CLASS_LIMITS.round.maxExtent

  const d = compiled.primary.parts[0].el.attrs.d
  const rules = new Set([
    ...optics.findings.map((f) => f.rule),
    ...fit.issues.map((i) => i.code),
  ])

  const tooBig =
    rules.has("ICON_TOO_BIG") ||
    rules.has("edge") ||
    rules.has("ICON_OUT_OF_LIVE_AREA") ||
    (rules.has("class-size") && fit.measured.maxDim > maxExt)
  const tooSmall =
    rules.has("ICON_TOO_SMALL") ||
    (rules.has("class-size") && fit.measured.maxDim < minExt)
  const narrowOpening = notch.clearMouth < 2.2 || notch.light16 < limit16
  const shortTail = notch.tailReach < 1.5
  const gapCloses16 =
    (narrowOpening && spread < 32) ||
    shortTail ||
    notch.clearMouth < 1.5 ||
    rules.has("closed@16") ||
    rules.has("merged@16") ||
    rules.has("ICON_TIGHT_GAP")
  const offCenter = rules.has("centre") || rules.has("ICON_OFF_CENTER")

  let verdictIdx = 0 // 0 = Fits.
  if (tooBig) verdictIdx = 1
  else if (gapCloses16) verdictIdx = 2
  else if (tooSmall) verdictIdx = 3
  else if (offCenter) verdictIdx = 4

  // Compact tuple: [d, verdictIdx, extent, coverage, light16]
  return [
    d,
    verdictIdx,
    Number(fit.measured.maxDim.toFixed(2)),
    Number(fit.measured.coverage.toFixed(3)),
    notch.light16,
  ]
}

export async function buildDemoData(rootDir = ROOT) {
  const icons = JSON.parse(readFileSync(join(rootDir, "icons.json"), "utf8"))
  const byName = new Map(icons.map((row) => [row.name, row]))
  const releasedSvg = readFileSync(join(rootDir, "catalog/message-circle/icon.svg"), "utf8").trim()

  const neighbors = NEIGHBOR_IDS.map((id) => {
    const row = byName.get(id)
    if (!row) throw new Error(`build-program-demo-data: missing neighbor icon "${id}" in icons.json`)
    return {
      id,
      svg: row.svg,
      ...(row.compactSvg ? { compactSvg: row.compactSvg } : {}),
    }
  })

  // Flat row-major array indexed by (ri * tailLen + ti) * spreadLen + si for compact JSON (< 20 KiB).
  const states = []
  const verdictCounts = {}
  for (let ri = 0; ri < SLIDERS.r.values.length; ri++) {
    for (let ti = 0; ti < SLIDERS.tail.values.length; ti++) {
      for (let si = 0; si < SLIDERS.spread.values.length; si++) {
        const tuple = await evaluateState(SLIDERS.r.values[ri], SLIDERS.tail.values[ti], SLIDERS.spread.values[si])
        states.push(tuple)
        const text = VERDICTS[tuple[1]].text
        verdictCounts[text] = (verdictCounts[text] || 0) + 1
      }
    }
  }

  const fitIdx = (SLIDERS.r.fitIndex * SLIDERS.tail.values.length + SLIDERS.tail.fitIndex) * SLIDERS.spread.values.length + SLIDERS.spread.fitIndex
  const fitTuple = states[fitIdx]
  const canonicalSvg = compileProgram(
    buildMessageCircleProgram(
      SLIDERS.r.values[SLIDERS.r.fitIndex],
      SLIDERS.tail.values[SLIDERS.tail.fitIndex],
      SLIDERS.spread.values[SLIDERS.spread.fitIndex],
    ),
  ).svg
  if (canonicalSvg !== releasedSvg) {
    throw new Error("build-program-demo-data: fitted state does not match catalog/message-circle/icon.svg")
  }
  if (fitTuple[1] !== 0) {
    throw new Error(`build-program-demo-data: fitted state must pass with "Fits.", got ${JSON.stringify(fitTuple)}`)
  }
  for (const required of ["Fits.", "Looks larger than its neighbours.", "The gap closes at 16 px."]) {
    if (!verdictCounts[required]) {
      throw new Error(`build-program-demo-data: expected real verdict "${required}" in slider matrix`)
    }
  }

  return {
    schemaVersion: 1,
    icon: "message-circle",
    class: "round",
    classLimits: {
      maxExtent: CLASS_LIMITS.round.maxExtent,
      coverage: CLASS_LIMITS.round.coverage,
      light16Min: legibilityLimits(16).light,
    },
    fitIndices: [SLIDERS.r.fitIndex, SLIDERS.tail.fitIndex, SLIDERS.spread.fitIndex],
    sliders: SLIDERS,
    verdicts: VERDICTS,
    stateFields: ["d", "verdictIndex", "extent", "coverage", "light16"],
    neighbors,
    animationSteps: ANIMATION_STEPS,
    states,
  }
}

if (existsSync(process.argv[1] ?? "") && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const data = await buildDemoData(ROOT)
  const json = `${JSON.stringify(data)}\n`
  if (CHECK_MODE) {
    const current = existsSync(OUT_PATH) ? readFileSync(OUT_PATH, "utf8") : null
    if (current !== json) {
      console.error("build-program-demo-data --check FAILED: site/landing/program-demo-data.json is out of date. Run: node scripts/build-program-demo-data.mjs")
      process.exit(1)
    }
    console.log(`build-program-demo-data --check OK (${data.states.length} states, ${Buffer.byteLength(json)} B)`)
  } else {
    writeFileSync(OUT_PATH, json, "utf8")
    console.log(`wrote site/landing/program-demo-data.json (${data.states.length} states, ${Buffer.byteLength(json)} B)`)
  }
}
