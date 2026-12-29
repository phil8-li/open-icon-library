export default {
  // 174. task-inline-check (12x12 checkmark ticked cleanly left-to-right with calligraphic cadence)
  "task-inline-check": {
    rung: 3,
    motionClass: "drawing",
    means: "an inline task check: a crisp confirmation tick",
    says: "The inline checkmark's long stroke draws back toward the corner while the downstroke and part of the rise stay, pauses, and strikes up again to the tip.",
    whyRung: "Matches check sibling class; on the native 12-unit grid the tick keeps 78% of the path (the rise stays clearly taller than the downstroke) so it reads as a tick, not a chevron, in every frame.",
    holds: false,
    duration: 600,
    animate(svg, ctx) {
      tickCheckStroke(svg.querySelector("path"), ctx, { duration: 580, cornerRatio: 0.78 });
    },
  },
}
