export default {
  // 57. gauge (acceleration-driven tachometer sweep to redline, crisp brief hold, tightly damped detent return)
  gauge: {
    rung: 1,
    motionClass: "mechanical",
    means: "a gauge dial: its needle accelerates up to redline and settles",
    says: "The dial and hub hold steady while the needle revs up with real rotational torque, pauses briefly at redline, and seats cleanly home.",
    whyRung: "Pivoting the needle clockwise about the exact hub center with torque acceleration and crisp detent damping acts out a real tachometer.",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const needle = wrapPart(c.children[2], [12, 12]);
      const revEase = (u) => 0.35 * u * u + 0.65 * EASES.inOut(u);
      ctx.track(
        needle,
        {
          rotate: lunge(58, { anticipate: 0, out: 230, hold: 90, ease: revEase, spring: MOTION.detent }),
        },
        760
      );
    },
  },
}
