export default {
  // 19. check (calligraphic two-beat tick: downstroke -> nib pivot -> confident upstroke -> Ma)
  check: {
    rung: 3,
    motionClass: "drawing",
    means: "a checkmark: a hand-drawn confirmation tick",
    says: "The downstroke, the turn and most of the rise stay while the tip draws back a little, the nib pauses, and it strikes up again to the tip.",
    whyRung: "Ticking is a drawing act; re-striking only the upstroke keeps the tick legible in every frame (no blank frame) while showing the confident second beat.",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      tickCheckStroke(svg.querySelector("path"), ctx, { duration: 620, cornerRatio: 0.78 });
    },
  },
}
