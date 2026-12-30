export default {
  // 86. microphone — 4 crisp sound-wave arcs radiate beside the upper capsule grille (clear of cradle tips at y=10!) and hold on hover
  microphone: {
    rung: 2,
    motionClass: "signals",
    means: "a microphone: it picks up voice waves",
    says: "Two pairs of sound arcs in the glyph's own weight draw beside the upper capsule, near pair first, clear of the cradle, and stay while hovered.",
    whyRung: "Sound is not in the drawing, so it is added at the grille where a voice arrives. The arcs are 2u with at least 1.2u of white to the capsule, the cradle and each other.",
    holds: true,
    duration: 400,
    animate(svg, ctx) {
      // Capsule ink spans x 8..16; the cradle tips reach up to y 9. The arcs end above y 8.
      const arcs = [
        { d: "M5.4 3a4.2 4.2 0 0 0 0 3.8", delay: 0 },
        { d: "M18.6 3a4.2 4.2 0 0 1 0 3.8", delay: 0 },
        { d: "M2 1.9a7.5 7.5 0 0 0 0 6", delay: 95 },
        { d: "M22 1.9a7.5 7.5 0 0 1 0 6", delay: 95 },
      ];
      for (const a of arcs) {
        const el = addExtra(svg, "path", { d: a.d, fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round" });
        ctx.draw(el, { duration: 240, delay: a.delay, mode: "appear" });
      }
    },
  },
}
