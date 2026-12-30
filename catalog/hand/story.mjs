export default {
  // 63. hand (natural wrist-pivoted hello wave with organic turnaround dwells — L-42)
  hand: {
    rung: 1,
    motionClass: "gestures",
    means: "an open hand: it waves hello from the wrist",
    says: "The hand lifts slightly and performs two warm, natural side-to-side wave strokes from the wrist heel before settling upright.",
    whyRung: "A real human wave pivots from the wrist with cosine turnarounds at each apex rather than a stiff pendulum (L-42).",
    holds: false,
    duration: 880,
    animate(svg, ctx) {
      const whole = wrapWhole(svg, [13.5, 21.5]);
      ctx.track(
        whole,
        {
          rotate: keys(
            [
              [0, 0],
              [160, 12],
              [210, 12],
              [400, -11],
              [450, -11],
              [630, 8],
              [670, 8],
              [840, 0],
              [880, 0],
            ],
            "inOut"
          ),
          x: keys(
            [
              [0, 0],
              [160, -0.6],
              [210, -0.6],
              [400, 0.5],
              [450, 0.5],
              [630, -0.4],
              [670, -0.4],
              [840, 0],
              [880, 0],
            ],
            "inOut"
          ),
          y: keys(
            [
              [0, 0],
              [180, -0.7],
              [650, -0.4],
              [840, 0],
              [880, 0],
            ],
            "inOut"
          ),
        },
        880
      );
    },
  },
}
