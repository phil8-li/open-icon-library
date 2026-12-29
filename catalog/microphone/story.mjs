export default {
  // 86. microphone — 4 crisp sound-wave arcs radiate beside the upper capsule grille (clear of cradle tips at y=10!) and hold on hover
  microphone: {
    rung: 2,
    motionClass: "signals",
    means: "a microphone: it picks up voice waves",
    says: "Two pairs of crisp sound-wave arcs draw symmetrically beside the upper capsule grille, clear of the cradle, and stay while hovered.",
    whyRung: "Sound arcs emit directly from the upper grille without colliding with the cradle and hold on hover (L-09, L-14).",
    holds: true,
    duration: 400,
    animate(svg, ctx) {
      // Capsule sits at x=9..15, y=2..15; cradle tips sit at (5,10) and (19,10) -> keep arcs above y=9.4!
      const arcs = [
        { d: "M5.6 3.6 a3.6 3.6 0 0 0 0 4.4", delay: 0 },
        { d: "M18.4 3.6 a3.6 3.6 0 0 1 0 4.4", delay: 0 },
        { d: "M3.0 2.2 a6.2 6.2 0 0 0 0 7.2", delay: 95 },
        { d: "M21.0 2.2 a6.2 6.2 0 0 1 0 7.2", delay: 95 },
      ];
      for (const a of arcs) {
        const el = addExtra(svg, "path", {
          d: a.d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.6",
          "stroke-linecap": "round",
        });
        ctx.draw(el, { duration: 240, delay: a.delay, mode: "appear" });
      }
    },
  },
}
