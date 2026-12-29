export default {
  // 16. bug (alternating diagonal tripod gait on sealed hip joints coupled with subtle forward scurry — L-25, L-52)
  bug: {
    rung: 1,
    motionClass: "mechanical",
    means: "a bug: its legs scuttle forward and antennae feel ahead",
    says: "The shell scurries subtly forward while all four legs row on sealed hip joints in an alternating gait and antennae twitch.",
    whyRung: "Limbs pivot on hip joints nested inside the scuttling body so joints stay sealed throughout (L-25).",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const rect = svg.querySelector("rect");
      const path = svg.querySelector("path");
      const parts = explodePath(path);
      // [0] antL, [1] antR, [2] legTL, [3] legTR, [4] legBL, [5] legBR, [6] spine
      const [antL, antR, legTL, legTR, legBL, legBR] = parts;
      const body = wrapPart([rect, ...parts], [12, 13.5]);

      ctx.track(
        body,
        {
          y: lunge(-1.5, { anticipate: 0, out: 210, hold: 120, ease: "out", spring: SPRINGS.home }),
          rotate: swing({ peak: 3, period: 260, decay: 0.48, cycles: 2 }),
        },
        800
      );
      ctx.track(wrapPart(antL, [9, 6]), { rotate: swing({ peak: -16, period: 250, decay: 0.45, cycles: 2 }) }, 800);
      ctx.track(wrapPart(antR, [15, 6]), { rotate: swing({ peak: 16, period: 250, decay: 0.45, cycles: 2, at: 40 }) }, 800);
      // Alternating diagonal gait: TL + BR reach forward first, TR + BL follow 65ms later
      ctx.track(wrapPart(legTL, [7, 10]), { rotate: swing({ peak: 20, period: 240, decay: 0.48, cycles: 2.5, at: 0 }) }, 800);
      ctx.track(wrapPart(legBR, [17, 17]), { rotate: swing({ peak: -20, period: 240, decay: 0.48, cycles: 2.5, at: 0 }) }, 800);
      ctx.track(wrapPart(legTR, [17, 10]), { rotate: swing({ peak: -20, period: 240, decay: 0.48, cycles: 2.5, at: 65 }) }, 800);
      ctx.track(wrapPart(legBL, [7, 17]), { rotate: swing({ peak: 20, period: 240, decay: 0.48, cycles: 2.5, at: 65 }) }, 800);
    },
  },
}
