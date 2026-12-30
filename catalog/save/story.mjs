export default {
  // 118. save (top metal shutter slides cleanly LEFT inside the disk casing—never poking the chamfer—and clicks shut)
  save: {
    rung: 1,
    motionClass: "mechanical",
    means: "a save disk: its top metal shutter slides open and snaps shut",
    says: "The disk casing holds steady while the top metal shutter slides cleanly left inside the recess, breathes open, and clicks firmly shut.",
    whyRung: "Sliding left keeps the shutter flush inside the top contour without crossing the top-right chamfer (L-59, L-61).",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const [shutter] = explodePath(paths[1]);
      const g = wrapPart(shutter, [12, 5.5]);
      ctx.track(g, { x: lunge(-2.0, { anticipate: 0, out: 170, hold: 160, ease: "out", spring: SPRINGS.firm }) }, 760);
    },
  },
}
