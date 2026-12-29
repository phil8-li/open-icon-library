export default {
  // 140. theme-contrast (CROWN JEWEL — eclipse-inspired geometric half-disc sweep through midpoint threshold, holds: true)
  "theme-contrast": {
    rung: 1,
    motionClass: "rotational",
    means: "a theme switch: an eclipse terminator sweeps dark and light halves across the disc",
    says: "The outer ring holds steady while the dark hemisphere sweeps geometrically right-to-left through an eclipse midpoint threshold and holds inverted on hover.",
    whyRung: "Two-state switch morphs through shared circular geometry and a symmetric eclipse threshold instead of spinning or crossfading (L-60, L-61).",
    holds: true,
    duration: 500,
    animate(svg, ctx) {
      const halfDisc = svg.querySelector("path");
      if (!halfDisc) return;

      const update = (u) => {
        // Mirror-symmetric eclipse terminator sweep: right semicircle (u=0) -> eclipse midpoint (u=0.5) -> left semicircle (u=1)
        const leftP = EASES.inOut(clamp01(u / 0.58));
        const rightP = EASES.inOut(clamp01((u - 0.42) / 0.58));
        const rxL = 9 * leftP;
        const rxR = 9 * (1 - rightP);

        const segLeft =
          rxL < 0.02 ? "L12 21" : `A${rxL.toFixed(2)} 9 0 0 0 12 21`;
        const segRight =
          rxR < 0.02 ? "L12 3" : `A${rxR.toFixed(2)} 9 0 0 0 12 3`;
        halfDisc.setAttribute("d", `M12 3${segLeft}${segRight}Z`);
      };

      update(0);
      ctx.morph({ duration: 500, onUpdate: update });
    },
  },
}
