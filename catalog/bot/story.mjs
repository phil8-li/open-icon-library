export default {
  // 13. bot (antenna catches a ping -> eyes glance toward it with calm Ma hold + subtle smile response)
  bot: {
    rung: 1,
    motionClass: "gestures",
    means: "a robot: its antenna catches a ping and it perks up attentively",
    says: "The chassis holds steady while the antenna sways from its base, the eyes glance toward the ping with a brief attentive hold, and the mouth curves warmly before settling.",
    whyRung: "Coupled sub-parts (antenna, eyes, mouth) act out one unified waking response on a held head frame.",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      const subpaths = explodePath(path);
      const antenna = wrapPart(subpaths[0], [12, 6]);
      const mouth = subpaths[3];
      const eyes = wrapPart([...svg.querySelectorAll("circle")], [12, 11.5]);

      // Antenna catches the ping first on a damped spring from its mount at (12, 6)
      ctx.track(antenna, { rotate: swing({ peak: 22, period: 250, decay: 0.44, cycles: 2.5 }) }, 780);

      // Eyes follow 50ms later, glancing toward the ping and breathing at the attentive beat (L-52, L-61)
      ctx.track(
        eyes,
        {
          x: breathe(1.8, { at: 50, out: 170, hold: 200, back: 280, outEase: "out", backEase: "inOut" }),
          y: breathe(-0.5, { at: 50, out: 170, hold: 200, back: 280, outEase: "out", backEase: "inOut" }),
        },
        780
      );

      // Mouth subtly curves into a friendly response in sync with the attentive glance
      if (mouth) {
        const smileCurve = breathe(1, { at: 70, out: 160, hold: 200, back: 260, outEase: "out", backEase: "inOut" });
        ctx.morph({
          duration: 780,
          onUpdate(_u, ms) {
            const s = smileCurve(ms);
            const endY = 17 - 0.25 * s;
            const ctrlY = 17 + 1.35 * s;
            mouth.setAttribute("d", `M9 ${endY.toFixed(2)} Q12 ${ctrlY.toFixed(2)} 15 ${endY.toFixed(2)}`);
          },
        });
      }
    },
  },
}
