export default {
  // 131. spacing-gap (bars, arrowheads, AND center shaft expand seamlessly together!)
  "spacing-gap": {
    rung: 1,
    motionClass: "containers",
    means: "a spacing token: two surfaces separate as the gap stretches",
    says: "Both rails and arrowheads push outward while the centre shaft stretches between them, pause open, and spring back.",
    whyRung: "Stretching the shaft in sync with the arrowheads and rails keeps the gauge intact at constant stroke weight.",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const [shaft, topHead, botHead, rails] = [...svg.querySelectorAll("path")];
      if (!shaft || !topHead || !botHead || !rails) return;
      // Rails at y4/y20 (ink 3..21): 1.6u keeps them 1.4u inside the viewBox.
      const gap = lunge(1.6, { anticipate: 0, out: 190, hold: 180, ease: "out", spring: SPRINGS.home });
      ctx.morph({
        duration: 800,
        onUpdate(_, ms) {
          const d = gap(ms);
          shaft.setAttribute("d", `M12 ${f2(8 - d)}v${f2(8 + 2 * d)}`);
          const up = Math.abs(d) < 1e-3 ? "" : `translate(0px, ${f2(-d)}px)`;
          const down = Math.abs(d) < 1e-3 ? "" : `translate(0px, ${f2(d)}px)`;
          topHead.style.transform = up;
          botHead.style.transform = down;
          rails.setAttribute("d", `M3 ${f2(4 - d)}h18M3 ${f2(20 + d)}h18`);
        },
      });
    },
  },
}
