export default {
  // 103. phone — incoming ring-wave arcs radiate in the open upper-right quadrant on their own rhythm while the handset lifts slightly and rings (L-52)
  phone: {
    rung: 2,
    motionClass: "signals",
    means: "a telephone handset: it rings with incoming sound waves",
    says: "Two sound arcs pulse out from the receiver into the upper-right space while the handset lifts slightly to ring and settles back on the hook.",
    whyRung: "Handset and sound lines move on separate coupled rhythms rather than a rigid whole-glyph wobble (L-09, L-52).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const handset = wrapWhole(svg, [11, 13]);

      // Handset lifts subtly off the hook while ringing with a tight damped oscillation
      ctx.track(
        handset,
        {
          x: breathe(-0.8, { at: 0, out: 120, hold: 340, back: 240 }),
          y: breathe(-0.8, { at: 0, out: 120, hold: 340, back: 240 }),
          rotate: swing({ peak: 11, period: 165, decay: 0.52, cycles: 3.5, at: 30 }),
        },
        840
      );

      // Two crisp flat ring arcs pulse outward from the receiver into the open upper-right quadrant
      const waves = [
        { d: "M13.4 6.4 A5.2 5.2 0 0 1 17.6 10.6", delay: 0 },
        { d: "M13.7 3.2 A8.4 8.4 0 0 1 20.8 10.3", delay: 110 },
      ];
      for (const w of waves) {
        const arc = addExtra(svg, "path", {
          d: w.d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.6",
          "stroke-linecap": "round",
          opacity: "0",
        });
        ctx.waapi(
          arc,
          [
            { offset: 0, opacity: 0 },
            { offset: 0.18, opacity: 1 },
            { offset: 0.42, opacity: 0.25 },
            { offset: 0.65, opacity: 1 },
            { offset: 1, opacity: 0 },
          ],
          { duration: 680, delay: w.delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      }
    },
  },
}
