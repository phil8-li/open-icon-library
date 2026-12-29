export default {
  // 110. power (center stem presses flush into the ring's mouth, triggering a coupled detent click on the housing)
  power: {
    rung: 1,
    motionClass: "mechanical",
    means: "a power switch: the stem seats flush into the collar with a detent click",
    says: "The center stem presses downward until flush with the ring mouth, nudging the housing in a coupled detent click before springing back.",
    whyRung: "Seating the stem flush with the open collar and coupling a subtle housing detent acts out a tactile power switch (L-52, L-59, L-61).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const [stem, ring] = explodePath(svg.querySelector("path"));
      const stemG = wrapPart(stem, [12, 6.5]);
      const ringG = wrapPart(ring, [12, 12]);
      // Stem top moves from y=2 to y=4.8, seating flush with the ring's y=5 mouth
      ctx.track(stemG, { y: lunge(2.8, { anticipate: 0, out: 150, hold: 150, ease: "out", spring: SPRINGS.firm }) }, 780);
      // Coupled mechanical detent click on the housing as the stem seats
      ctx.track(ringG, { y: lunge(0.85, { at: 95, anticipate: 0, out: 100, hold: 110, ease: "out", spring: SPRINGS.brisk }) }, 780);
    },
  },
}
