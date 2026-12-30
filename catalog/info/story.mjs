export default {
  // 69. info — circle holds while the 'i' stem perks slightly and its dot lifts cleanly above it, breathing at peak (L-61)
  info: {
    rung: 1,
    motionClass: "signals",
    means: "an info badge: the 'i' perks up to clarify",
    says: "The 'i' pushes off: its stem rises, its dot hops higher 35 ms later, and the ring sinks a little under the push before all three settle.",
    whyRung: "Action and reaction: the 'i' can only jump by pushing on its badge, so ring and letter part in opposite directions and the small mark stays readable at 16 px.",
    holds: false,
    duration: 660,
    animate(svg, ctx) {
      const [ringEl, stemEl, dotEl] = [...shapeContainer(svg).children];
      if (!ringEl || !stemEl || !dotEl) return;
      const ring = wrapPart(ringEl, [12, 12]);
      const stem = wrapPart(stemEl, [12, 14]);
      const dot = wrapPart(dotEl, [12, 8]);
      ctx.track(stem, { y: timeline([[0, 0], [150, -1.1], [260, -1.1], [460, 0]]) }, 660);
      ctx.track(dot, { y: timeline([[0, 0], [35, 0], [185, -2.2], [275, -2.2], [450, 0.3], [560, 0]]) }, 660);
      ctx.track(ring, { y: timeline([[0, 0], [20, 0], [165, 0.5], [260, 0.5], [500, 0]]) }, 660);
    },
  },
}
