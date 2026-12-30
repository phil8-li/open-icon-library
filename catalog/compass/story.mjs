export default {
  // 35. compass (magnetic needle swings to True North, locks calmly, and settles back to NE)
  compass: {
    rung: 1,
    motionClass: "rotational",
    means: "a compass: its magnetic needle seeks and locks onto True North",
    says: "The bezel holds while the needle swings to twelve o'clock with one damped overshoot, locks on North for a beat, and swings back.",
    whyRung: "A real compass needle seeks True North (-45° from resting NE) with an underdamped magnetic lock before it is released.",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const needle = wrapPart(c.children[1], [12, 12]);
      const seekNorth = settle(-45, { from: 0, at: 0, spring: { freq: 3.4, zeta: 0.42 }, within: 370 });
      const returnRest = settle(0, { from: -45, at: 450, spring: { freq: 3, zeta: 0.6 }, within: 330 });
      ctx.track(needle, { rotate: (ms) => (ms < 370 ? seekNorth(ms) : ms < 450 ? -45 : returnRest(ms)) }, 800);
    },
  },
}
