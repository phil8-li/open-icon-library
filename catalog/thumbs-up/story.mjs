export default {
  "thumbs-up": {
    rung: 1,
    motionClass: "gestures",
    means: "a thumbs-up gesture: hand pivots decisively upward",
    says: "The intact hand pivots smoothly upward from its wrist with no downward wind-up, holds the upward beat, and resets cleanly in half the time.",
    whyRung: "Starts immediately upward from the wrist (L-43), holds the approval beat (L-61), and resets twice as fast (L-53) with the cuff seam intact (L-33).",
    holds: false,
    duration: 700,
    animate(svg, ctx) {
      const whole = wrapWhole(svg, [6, 17]);
      ctx.track(
        whole,
        {
          rotate: breathe(-14, { out: 340, hold: 160, back: 170, outEase: "soft", backEase: "inOut" }),
        },
        700
      );
    },
  },
}
