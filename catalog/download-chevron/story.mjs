export default {
  // 160. download-chevron (16x16 viewBox right chevron)
  "download-chevron": {
    rung: 1,
    motionClass: "directional",
    means: "a compact right chevron: it points forward",
    says: "The chevron apex leads right while its wings follow into a calm apex breath, then springs home.",
    whyRung: "Matches the chevron family at 16-unit scale with zero wind-up and a serene apex breath (L-41, L-43, L-47, L-61).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      // 1.9 / 16 = 11.9% of the 16x16 box
      const { tip: apex, tail: wing } = followPair(1.9, { out: 165, hold: 150, lag: 22 });

      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          const a = apex(ms);
          const w = wing(ms);
          path.setAttribute("d", `M${f2(6 + w)} 3 L${f2(11 + a)} 8 L${f2(6 + w)} 13`);
        },
      });
    },
  },
}
