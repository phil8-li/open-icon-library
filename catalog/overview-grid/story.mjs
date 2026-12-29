export default {
  // 92. overview-grid (4 tiles fan outward in reading order, share a unison open breath, and settle cleanly)
  "overview-grid": {
    rung: 1,
    motionClass: "mechanical",
    means: "an overview grid: four workspace tiles fan out to reveal the whole board",
    says: "The four tiles fan outward in reading order, hold the expanded overview together briefly, and glide cleanly back.",
    whyRung: "Choreographed stagger with a shared unison hold makes all four tiles read as one live overview grid (L-61).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const rects = [...svg.querySelectorAll("rect")];
      // Staggered arrival (0, 40, 80, 120ms) with matched hold durations so all 4 share a 100ms unison apex beat
      const specs = [
        // tiles sit 1u from the edges (ink at 1..23): fan out 0.9u so ink stays inside the viewBox
        [-0.9, -0.9, [6, 6], 0, 220],
        [0.9, -0.9, [18, 6], 40, 180],
        [-0.9, 0.9, [6, 18], 80, 140],
        [0.9, 0.9, [18, 18], 120, 100],
      ];
      rects.forEach((r, idx) => {
        const [dx, dy, orig, at, hold] = specs[idx];
        const g = wrapPart(r, orig);
        ctx.track(
          g,
          {
            x: lunge(dx, { at, anticipate: 0, out: 150, hold, ease: "out", spring: SPRINGS.home }),
            y: lunge(dy, { at, anticipate: 0, out: 150, hold, ease: "out", spring: SPRINGS.home }),
          },
          820
        );
      });
    },
  },
}
