export default {
  // 93. palette (palette tilts in hand while the four paint swatches bloom sequentially as sampled)
  palette: {
    rung: 1,
    motionClass: "tools",
    means: "an artist's palette: tilted in hand as each paint well is sampled",
    says: "The palette tilts calmly around its thumb grip while its four paint wells bloom in sequence around the arc.",
    whyRung: "Acts with the palette's actual four swatch circles via pure geometry (zero stroke scaling) coupled to the hand tilt.",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      // Order swatches clockwise along the palette arc: left -> top-left -> top-right -> right
      const swatches = [kids[3], kids[4], kids[1], kids[2]].filter(Boolean);
      const whole = wrapPart(kids, [14.5, 18]);

      ctx.track(whole, { rotate: swing({ peak: -11, period: 370, decay: 0.45, cycles: 2 }) }, 820);

      ctx.morph({
        duration: 820,
        onUpdate(u) {
          const t = u * 820;
          swatches.forEach((dot, idx) => {
            const start = 50 + idx * 95;
            const win = 300;
            const local = (t - start) / win;
            const pulse = local > 0 && local < 1 ? Math.sin(Math.PI * local) : 0;
            dot.setAttribute("r", (0.5 + 0.65 * pulse).toFixed(2));
          });
        },
      });
    },
  },
}
