export default {
  // 123. shield-check
  "shield-check": {
    rung: 3,
    motionClass: "drawing",
    means: "a verified shield: protection confirmed",
    says: "The tick bears down on the shield as its tip draws back, the shield gives way 35 ms later, and both come up as the tip strikes again to its end.",
    whyRung: "Ticking is a drawing act, and a stamp of approval presses on what it approves: the tick drives, the shield answers as one rigid part, and at least 70% of the tick stays in every frame.",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      tickPress(svg, ctx);
    },
  },
}
