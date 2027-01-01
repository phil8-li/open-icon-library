import { keys, wrapPart } from "../../../../site/engine/story-builders.mjs"

export default {
  // key: seats into the lock cylinder along its 45-degree blade axis, turns clockwise into the
  // unlock detent around the key neck, pauses briefly on the latch, and returns to exact rest.
  key: {
    rung: 1,
    motionClass: "mechanical",
    verb: "turn",
    means: "a physical key: it seats into a lock cylinder and turns clockwise to unlock",
    says: "The bow acts as the grip while the whole key slides slightly forward along its blade axis to seat, turns clockwise into the unlock detent around its neck, holds briefly on the catch, and settles cleanly back to rest.",
    whyRung: "A key is a single rigid piece of metal whose own silhouette performs the unlocking turn; moving the existing parts as one body around the neck communicates unlocking directly without adding marks or redrawing strokes.",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const bowNode = svg.querySelectorAll("circle")[0]
      const paths = [...svg.querySelectorAll("path")]
      const shaftNode = paths[0]
      const toothFarNode = paths[1]
      const toothNearNode = paths[2]
      if (!bowNode || !shaftNode || !toothFarNode || !toothNearNode) {
        throw new Error("key story: expected bow circle and three blade/teeth paths")
      }

      // Compute the neck pivot where the shaft meets the bow, keeping the whole swept turn inside 0..24.
      const neck = [10, 14]
      const keyBody = wrapPart([bowNode, shaftNode, toothFarNode, toothNearNode], neck)

      ctx.track(
        keyBody,
        {
          // Seat gently forward along the 45-degree blade axis, then relax back to center during the turn.
          x: keys(
            [
              [0, 0],
              [140, 0.55],
              [280, 0],
              [740, 0],
            ],
            "inOut",
          ),
          y: keys(
            [
              [0, 0],
              [140, -0.55],
              [280, 0],
              [740, 0],
            ],
            "inOut",
          ),
          // Turn clockwise into the unlock detent, hold briefly on the catch, then ease home with a subtle settle.
          rotate: keys(
            [
              [0, 0],
              [120, 0],
              [340, 11],
              [440, 11],
              [620, -1.2],
              [740, 0],
            ],
            "inOut",
          ),
        },
        740,
      )
    },
  },
}
