import test from "node:test"
import assert from "node:assert/strict"

import { resolveIconStroke } from "@phil8-li/open-icon-library/stroke"

test("absolute strokes use the actual view box and accept numeric strings", () => {
  assert.equal(resolveIconStroke(16), 2)
  assert.equal(resolveIconStroke(16, "2"), "2")
  assert.equal(resolveIconStroke(16, undefined, true), 3)
  for (const grid of [12, 16, 20, 24]) {
    for (const size of [12, 16, 20, 24, 32]) {
      assert.equal(resolveIconStroke(size, 2, true, grid), 2 * grid / size)
      assert.equal(resolveIconStroke(String(size), "1.75", true, grid), 1.75 * grid / size)
    }
  }
})

test("invalid inputs never coerce to a scaled stroke", () => {
  const invalid = [0, -1, "0", "-2", "", "   ", true, false, null, [], {}, NaN, Infinity, -Infinity,
    "1em", "16px", "var(--weight)", "calc(100% - 2px)"]
  for (const value of invalid) {
    assert.equal(resolveIconStroke(value, 2, true), 2)
    assert.equal(resolveIconStroke(16, 2, true, value), 2)
    assert.equal(resolveIconStroke(16, value, true), value)
  }
  assert.equal(resolveIconStroke(undefined, 2, true), 2)
  assert.equal(resolveIconStroke(Number.MIN_VALUE, 2, true), 2)
  assert.equal(resolveIconStroke(Number.MAX_VALUE, 2, true, Number.MIN_VALUE), 2)
})
