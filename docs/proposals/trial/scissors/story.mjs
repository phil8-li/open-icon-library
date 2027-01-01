import { keys, wrapPart } from "../../../../site/engine/story-builders.mjs"

export default {
  // scissors — one-shot snip: upper blade + bottom ring pivot around blade crossing [13.5, 12] while lower blade + top ring hold steady.
  "scissors": {
    rung: 1,
    motionClass: "tools",
    verb: "snip",
    means: "scissors: the upper blade closes cleanly across the lower blade in a single snip",
    says: "The top ring and lower blade hold steady while the bottom ring and upper blade pivot 18 degrees around the blade crossing at (13.5, 12) to snip shut, pause briefly at the bite, and open smoothly back to rest.",
    whyRung: "Pivoting the moving shear directly on the blade crossing expresses cutting with the glyph's own parts and constant stroke weight, without needing extra cut marks.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      // Anchor (holds still): "topRing" -> circle[0] (child #0), "lowerBlade" -> path[0] (child #2)
      const circles = [...svg.querySelectorAll("circle")]
      const paths = [...svg.querySelectorAll("path")]
      const bottomRingNode = circles[1] // part "bottomRing" (child #1)
      const upperBladeNode = paths[1] // part "upperBlade" (child #3)
      if (!bottomRingNode || !upperBladeNode) {
        throw new Error("scissors story: missing expected bottom ring or upper blade element")
      }
      const actor = wrapPart([bottomRingNode, upperBladeNode], [13.5, 12])
      ctx.track(
        actor,
        {
          rotate: keys(
            [
              [0, 0],
              [120, -3],
              [260, 18],
              [340, 18],
              [540, -1.5],
              [660, 0],
              [680, 0],
            ],
            "inOut",
          ),
        },
        680,
      )
    },
  },
}
