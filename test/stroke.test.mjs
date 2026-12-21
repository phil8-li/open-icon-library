import test from "node:test"
import assert from "node:assert/strict"

import { resolveIconStroke } from "@phil8-li/open-icon-library/stroke"
test("absolute strokes use the actual grid and never divide by invalid sizes", () => {
  assert.equal(resolveIconStroke(16,2,true),3)
  assert.equal(resolveIconStroke(24,2,true,12),1)
  for(const size of [0,-1,"1em",Infinity]) assert.equal(resolveIconStroke(size,2,true),2)
  assert.equal(resolveIconStroke(16,"var(--weight)",true),"var(--weight)")
})
