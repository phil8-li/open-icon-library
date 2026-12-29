export default {
  // 33. code-2 (angle brackets open outward immediately; slash straightens subtly in the opened space)
  "code-2": {
    rung: 1,
    motionClass: "mechanical",
    means: "code brackets: opening tags frame the slash",
    says: "The left and right brackets open outward immediately and breathe open while the center slash straightens cleanly.",
    whyRung: "Angle brackets move in the direction they point with coupled slash response and calm apex breath (L-41, L-43, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const rightBracket = wrapPart(c.children[0], [19, 12]);
      const leftBracket = wrapPart(c.children[1], [5, 12]);
      const slash = wrapPart(c.children[2], [12, 12]);
      // Brackets span x2..22 (ink 1..23): 0.9u outward keeps them inside the viewBox
      ctx.track(rightBracket, { x: lunge(0.9, { anticipate: 0, out: 180, hold: 150, ease: "inOut", spring: SPRINGS.home }) }, 740);
      ctx.track(leftBracket, { x: lunge(-0.9, { anticipate: 0, out: 180, hold: 150, ease: "inOut", spring: SPRINGS.home }) }, 740);
      ctx.track(slash, { rotate: breathe(-8, { at: 35, out: 170, hold: 130, back: 250 }) }, 740);
    },
  },
}
