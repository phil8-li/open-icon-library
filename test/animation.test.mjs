import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import { ICON_STORIES } from "../site/engine/stories.mjs"
import {
  MOTION,
  SPRINGS,
  arcLunge,
  follow,
  go,
  hinge,
  impulse,
  physicalSpring,
  settleMs,
} from "../site/engine/physics.mjs"

const icons = JSON.parse(await readFile(new URL("../icons.json", import.meta.url), "utf8"))

test("ICON_STORIES has exact 1:1 parity with icons.json and valid metadata", () => {
  const iconNames = icons.map((i) => i.name).sort()
  const storyNames = Object.keys(ICON_STORIES).sort()

  const missingStories = iconNames.filter((n) => !ICON_STORIES[n])
  const orphanStories = storyNames.filter((n) => !iconNames.includes(n))
  assert.deepEqual(missingStories, [], `Icons missing animation stories: ${missingStories.join(", ")}`)
  assert.deepEqual(orphanStories, [], `Orphan stories without icons: ${orphanStories.join(", ")}`)
  assert.equal(storyNames.length, iconNames.length)

  for (const [name, story] of Object.entries(ICON_STORIES)) {
    assert.ok([1, 2, 3].includes(story.rung), `${name}: invalid rung ${story.rung}`)
    assert.equal(typeof story.means, "string", `${name}: means must be a string`)
    assert.ok(story.means.trim().length > 0, `${name}: means must be non-empty`)
    assert.equal(typeof story.says, "string", `${name}: says must be a string`)
    assert.ok(story.says.trim().length > 0, `${name}: says must be non-empty`)
    assert.equal(typeof story.holds, "boolean", `${name}: holds must be boolean`)
    assert.equal(typeof story.animate, "function", `${name}: animate must be a function`)
    assert.ok(story.duration >= 150 && story.duration <= 2000, `${name}: duration ${story.duration} out of range`)
  }
})

test("icon physics primitives support material profiles, curved arcLunge, impulses, and spring dur fitting", () => {
  // 1. Named material profiles & physicalSpring helper
  for (const [key, s] of Object.entries(MOTION)) {
    assert.ok(s.freq > 0 && s.zeta > 0, `MOTION.${key} must have positive freq and zeta`)
  }
  const ps = physicalSpring({ mass: 1.5, stiffness: 400, damping: 38 })
  assert.ok(ps.freq > 0 && ps.zeta > 0)

  // 2. Critical-damping zero-displacement impulse does not truncate before its peak (P2.2)
  const critImp = settleMs({ freq: 1.0, zeta: 1.0 }, 0, 100)
  assert.ok(critImp > 350, `critical impulse settleMs (${critImp}) must extend past 159ms peak`)

  // 3. go() respects dur when ease: "spring" (P2.1)
  const lid = go(-22, { dur: 300, ease: "spring", spring: MOTION.lid })
  assert.equal(lid(0), 0)
  assert.equal(lid(300), -22)

  // 4. arcLunge has exact zero endpoints, smooth curved mid-flight, and returns to 0
  const peel = arcLunge([2.1, -2.1], { bend: 0.6, out: 190, hold: 150, spring: MOTION.paper })
  assert.equal(peel.x(0), 0)
  assert.equal(peel.y(0), 0)
  assert.ok(Math.abs(peel.x(190) - 2.1) < 1e-3 && Math.abs(peel.y(190) - -2.1) < 1e-3)
  assert.ok(Math.abs(peel.x(760)) < 0.05 && Math.abs(peel.y(760)) < 0.05)

  // 5. follow(), impulse(), and hinge() produce finite curves
  const lagged = follow(lid, { lag: 40, gain: 0.8 })
  assert.equal(lagged(20), 0)
  assert.ok(Math.abs(lagged(340) - -17.6) < 1e-3)
  const imp = impulse({ at: 50, v0: 30, spring: MOTION.detent })
  assert.equal(imp(0), 0)
  assert.ok(Math.abs(imp(90)) > 0.1)
  const h = hinge(-22, { dur: 320, spring: MOTION.lid })
  assert.equal(h(320), -22)
})
