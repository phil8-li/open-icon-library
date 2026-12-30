export default {
  // 146. ui-text-scale (frame holds; headline & caption bars smoothly expand in measure and leading via pure vector morph!)
  "ui-text-scale": {
    rung: 1,
    motionClass: "drawing",
    means: "UI text scale: typography steps up in size and spacing inside a frame",
    says: "The outer card holds steady while the headline and caption lines smoothly expand in length and leading, breathe at the larger scale, and return.",
    whyRung: "Acts out typography scaling directly through pure vector line endpoints and vertical leading with zero stroke scaling (L-33, L-55, L-59, L-61).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const headline = paths[0];
      const caption = paths[1];
      if (!headline || !caption) return;

      const curve = breathe(1, { at: 0, out: 220, hold: 220, back: 280 });
      ctx.morph({
        duration: 780,
        onUpdate(_u, ms) {
          const k = curve(ms);
          const hy = lerp(10.5, 9.2, k);
          const hx2 = lerp(17.0, 18.2, k);
          const cy = lerp(14.5, 15.6, k);
          const cx2 = lerp(12.5, 15.6, k);
          headline.setAttribute("d", `M7 ${hy.toFixed(2)}H${hx2.toFixed(2)}`);
          caption.setAttribute("d", `M7 ${cy.toFixed(2)}H${cx2.toFixed(2)}`);
        },
      });
    },
  },
}
