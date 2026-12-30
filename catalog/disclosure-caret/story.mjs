export default {
  // 42. disclosure-caret (8x8 viewBox triangle turns 90° clockwise around optical centroid and holds open)
  "disclosure-caret": {
    rung: 1,
    motionClass: "containers",
    means: "a disclosure caret: it pivots open to point down",
    says: "The triangle rotates 90 degrees clockwise on its optical center into a firm open detent and stays open while hovered.",
    whyRung: "A disclosure caret pivots into its held open state (L-39).",
    holds: true,
    duration: 280,
    animate(svg, ctx) {
      const whole = wrapWhole(svg, [3.6, 4]);
      ctx.track(whole, { rotate: go(90, { dur: 260, ease: "spring", spring: SPRINGS.firm }) }, 280);
    },
  },
}
