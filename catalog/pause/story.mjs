export default {
  pause: {
    rung: 1,
    motionClass: "tools",
    means: "a pause button: two brakes grip and hold",
    says: "The left bar closes in, the right answers a moment later. Both lock, then ease apart and settle.",
    whyRung: "The two existing bars can close the gap without touching. At full grip 2.5u of white remain.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const [left, right] = shapeContainer(svg).querySelectorAll("rect");
      if (!left || !right) throw new Error("Expected two pause bars");
      const grip = (dx, delay) => keys([
        [delay, 0], [180 + delay, dx], [360, dx], [550, -0.25 * dx], [680, 0],
      ], "inOut");
      ctx.track(wrapPart(left), { x: grip(0.75, 0) }, 680);
      ctx.track(wrapPart(right), { x: grip(-0.75, 40) }, 680);
    },
  },
}
