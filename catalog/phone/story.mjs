export default {
  // 103. phone — incoming ring-wave arcs radiate in the open upper-right quadrant on their own rhythm while the handset lifts slightly and rings (L-52)
  phone: {
    rung: 2,
    motionClass: "signals",
    means: "a telephone handset: it rings with incoming sound waves",
    says: "The handset gathers speed into a short damped ring while two full-weight sound arcs open from the receiver, near one first, and close again as it comes to rest.",
    whyRung: "Handset and sound keep separate, coupled rhythms. The arcs grow and retire by length at full ink, never by a flash.",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const handset = wrapWhole(svg, [11, 13]);
      const lift = timeline([[0, 0], [150, -0.8], [440, -0.8], [660, 0]]);
      ctx.track(handset, { x: lift, y: lift, rotate: timeline([[0, 0], [120, -9], [240, 8], [350, -5.5], [460, 3.5], [560, -1.5], [660, 0]]) }, 760);
      for (const { d, at, end } of [
        { d: "M14 6a4 4 0 0 1 4 4", at: 60, end: 470 },
        { d: "M14 2a8 8 0 0 1 8 8", at: 140, end: 540 },
      ]) {
        const arc = addExtra(svg, "path", { d, fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round" });
        const half = timeline([[0, 0], [at, 0], [at + 140, 0.5], [end, 0.5], [end + 130, 0]]);
        emitStroke(arc, ctx, (ms) => [0.5 - half(ms), 0.5 + half(ms)], 760);
      }
    },
  },
}
