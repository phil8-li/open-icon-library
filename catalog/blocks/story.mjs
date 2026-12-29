export default {
  // 10. blocks (odd '+' piece flicks 90° and knocks its three neighbor squares on damped springs, L-15)
  blocks: {
    rung: 1,
    motionClass: "mechanical",
    means: "building blocks: the odd cross snaps in and knocks its neighbors",
    says: "The top-right cross flicks a quarter turn and bumps the adjacent and far squares on coupled damped springs.",
    whyRung: "Physical parts interact via coupled impulse springs without freezing mid-rebound (L-15).",
    holds: false,
    duration: 880,
    animate(svg, ctx) {
      const rects = [...svg.querySelectorAll("rect")];
      const plus = svg.querySelector("path");
      const topLeft = wrapPart(rects[0], [6, 6]);
      const botLeft = wrapPart(rects[1], [6, 18]);
      const botRight = wrapPart(rects[2], [18, 18]);
      const cross = wrapPart(plus, [18, 6]);

      ctx.track(cross, { rotate: settle(90, { from: 0, v0: 360, spring: SPRINGS.brisk }) }, 880);
      ctx.track(
        topLeft,
        {
          x: lunge(-1.15, { at: 55, anticipate: 0, out: 85, hold: 25, spring: SPRINGS.brisk }),
          rotate: swing({ peak: -6.5, period: 260, decay: 0.42, cycles: 1.5, at: 55 }),
        },
        880
      );
      ctx.track(
        botRight,
        {
          y: lunge(1.15, { at: 65, anticipate: 0, out: 85, hold: 25, spring: SPRINGS.brisk }),
          rotate: swing({ peak: -6.5, period: 260, decay: 0.42, cycles: 1.5, at: 65 }),
        },
        880
      );
      ctx.track(
        botLeft,
        {
          x: lunge(-0.65, { at: 130, anticipate: 0, out: 90, hold: 20, spring: SPRINGS.soft }),
          y: lunge(0.65, { at: 130, anticipate: 0, out: 90, hold: 20, spring: SPRINGS.soft }),
          rotate: swing({ peak: 4, period: 280, decay: 0.42, cycles: 1.5, at: 130 }),
        },
        880
      );
    },
  },
}
