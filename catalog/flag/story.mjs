export default {
  // 52. flag (traveling cubic S-wave breeze rippling left-to-right on a rigid flagpole)
  flag: {
    rung: 1,
    motionClass: "gestures",
    means: "a flag: a breeze ripples across the pennant cloth",
    says: "The flagpole holds rigid while a traveling S-wave glides from the hoist out to the swallowtail tips and settles flat.",
    whyRung: "Phase-lagged cubic cloth curves on a held pole show real wind physics at constant stroke weight.",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const orig = svg.querySelector("path");
      if (!orig) return;
      orig.style.opacity = "0";
      addExtra(svg, "path", { d: "M4 22V3", fill: "none", stroke: "currentColor" });
      const cloth = addExtra(svg, "path", { d: "M4 3C9.5 3 15 3 20 3L17 8L20 13C15 13 9.5 13 4 13", fill: "none", stroke: "currentColor" });

      ctx.morph({
        duration: 840,
        onUpdate(_u, ms) {
          // Immediate gust onset, sustained breeze across the middle, calm settle to exact flat rest
          let env = 0;
          if (ms < 140) env = EASES.out(ms / 140);
          else if (ms < 540) env = 1;
          else if (ms < 800) env = 1 - EASES.inOut((ms - 540) / 260);

          const w = (ms / 800) * Math.PI * 3.6;
          const y1 = 1.3 * env * Math.sin(w);
          const y2 = 1.65 * env * Math.sin(w - 1.25);
          const yNotch = 1.6 * env * Math.sin(w - 1.75);
          const yTip = 1.85 * env * Math.sin(w - 2.25);
          const xPull = -0.5 * env * (0.5 + 0.5 * Math.cos(2 * (w - 1.5)));

          const tipX = (20 + xPull).toFixed(2);
          const notchX = (17 + xPull * 0.7).toFixed(2);

          cloth.setAttribute(
            "d",
            `M4 3 C9.5 ${(3 + y1).toFixed(2)} 15 ${(3 + y2).toFixed(2)} ${tipX} ${(3 + yTip).toFixed(2)} ` +
              `L${notchX} ${(8 + yNotch).toFixed(2)} L${tipX} ${(13 + yTip).toFixed(2)} ` +
              `C15 ${(13 + y2).toFixed(2)} 9.5 ${(13 + y1).toFixed(2)} 4 13`
          );
        },
      });
    },
  },
}
