import { keys, wrapPart } from "../../../../site/engine/story-builders.mjs"

export default {
  // hourglass — flips 180° around its central waist to begin a fresh countdown, landing cleanly on its symmetric rest pose.
  hourglass: {
    rung: 1,
    motionClass: "rotational",
    verb: "flip",
    means: "an hourglass timer: turning it over begins a new countdown",
    says: "The central waist holds as the pivot while the framed glass vessel winds back slightly, turns a deliberate 180 degrees clockwise, and settles onto its opposite cap.",
    whyRung: "Turning an hourglass over is its own physical act, and its two-fold symmetry lets the existing caps and bulbs land back on the exact resting silhouette without adding marks.",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      if (paths.length < 4) {
        throw new Error(`hourglass story expected 4 path parts, found ${paths.length}`);
      }
      const [topCapNode, bottomCapNode, topBulbNode, bottomBulbNode] = paths;
      const vessel = wrapPart([topCapNode, bottomCapNode, topBulbNode, bottomBulbNode], [12, 12]);
      ctx.track(
        vessel,
        {
          rotate: keys(
            [
              [0, 0],
              [120, -8],
              [540, 184],
              [680, 180],
              [740, 180],
            ],
            "inOut",
          ),
        },
        740,
      );
    },
  },
}
