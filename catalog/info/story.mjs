export default {
  // 69. info — circle holds while the 'i' stem perks slightly and its dot lifts cleanly above it, breathing at peak (L-61)
  info: {
    rung: 1,
    motionClass: "signals",
    means: "an info badge: the 'i' perks up to clarify",
    says: "The outer ring holds steady while the 'i' stem lifts subtly and its dot rises cleanly above it, pausing briefly before settling.",
    whyRung: "Two-part coupled lift on the 'i' keeps the outer ring calm while giving the badge a crisp, readable beat (L-52, L-61).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const stem = wrapPart(c.children[1], [12, 14]);
      const dot = wrapPart(c.children[2], [12, 8]);
      ctx.track(
        stem,
        {
          y: lunge(-0.9, { at: 0, anticipate: 0, out: 140, hold: 120, ease: "out", spring: SPRINGS.home }),
        },
        720
      );
      ctx.track(
        dot,
        {
          y: lunge(-2.1, { at: 35, anticipate: 0, out: 150, hold: 130, ease: "out", spring: SPRINGS.brisk }),
        },
        720
      );
    },
  },
}
