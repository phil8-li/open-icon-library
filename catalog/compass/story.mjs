export default {
  // 35. compass (magnetic needle swings to True North, locks calmly, and settles back to NE)
  compass: {
    rung: 1,
    motionClass: "rotational",
    means: "a compass: its magnetic needle seeks and locks onto True North",
    says: "The outer bezel holds steady while the needle swings to 12 o'clock North with a damped magnetic oscillation, breathes calmly at North, and settles back.",
    whyRung: "A real compass needle seeks True North (-45° from resting NE) with underdamped magnetic lock before releasing.",
    holds: false,
    duration: 1040,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const needle = wrapPart(c.children[1], [12, 12]);
      const seekNorth = settle(-45, {
        from: 0,
        at: 0,
        spring: { freq: 3.0, zeta: 0.42 },
        within: 420,
      });
      const returnRest = settle(0, {
        from: -45,
        at: 590,
        spring: SPRINGS.soft,
        within: 410,
      });
      ctx.track(
        needle,
        {
          rotate: (ms) => {
            if (ms < 420) return seekNorth(ms);
            if (ms < 590) return -45; // Calm "Ma" breath locked on True North
            return returnRest(ms);
          },
        },
        1040
      );
    },
  },
}
