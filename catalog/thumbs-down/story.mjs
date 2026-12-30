export default {
  // 141-142. thumbs-down & thumbs-up (crisp wrist pivots, mirror opposites, zero wind-up L-43, fast reset L-53)
  "thumbs-down": {
    rung: 1,
    motionClass: "gestures",
    means: "a thumbs-down gesture: hand pivots decisively downward",
    says: "The intact hand pivots smoothly downward from its wrist with no upward wind-up, holds the downward beat, and resets cleanly in half the time.",
    whyRung: "Mirror opposite of thumbs-up: starts immediately downward (L-43), holds the beat (L-61), and resets twice as fast (L-53) while keeping the cuff seam intact (L-33).",
    holds: false,
    duration: 700,
    animate(svg, ctx) {
      const whole = wrapWhole(svg, [18, 7]);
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
