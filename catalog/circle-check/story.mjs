export default {
  // 25. circle-check
  "circle-check": {
    rung: 3,
    motionClass: "drawing",
    means: "a checked circle: confirmation ticked inside",
    says: "The tick bears down on the ring as its tip draws back, the ring gives way 35 ms later, and both come up as the tip strikes again to its end.",
    whyRung: "Ticking is a drawing act, and a confirmation presses on what it confirms: the tick drives, the ring answers as one rigid part, and at least 70% of the tick stays in every frame.",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      tickPress(svg, ctx, { press: 0.5 });
    },
  },
}
