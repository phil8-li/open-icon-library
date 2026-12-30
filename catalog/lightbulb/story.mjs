export default {
  // 74. lightbulb — flat tungsten filament warms up inside the bulb first, then 5 crisp flat rays bloom radially from the crown (holds: true)
  lightbulb: {
    rung: 2,
    motionClass: "signals",
    means: "a lightbulb: its filament ignites and shines",
    says: "A filament loop draws up inside the glass, then four full-weight rays leave the crown, top pair first, and stay lit while hovered.",
    whyRung: "Light starts at its source: the filament comes first and the rays answer. Every mark is the glyph's own 2u stroke, with 1.5u of white to the glass.",
    holds: true,
    duration: 440,
    animate(svg, ctx) {
      const ink = { fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round" };
      const filament = addExtra(svg, "path", { d: "M10 13V11.5a2 2 0 0 1 4 0V13", ...ink });
      ctx.draw(filament, { duration: 220, delay: 0, mode: "appear" });
      // The glass is a circle of r 7 about (12, 10): ink ends at 8u, so a ray may start at 10.5u.
      for (const { deg, from, to, delay } of [
        { deg: -135, from: 10.5, to: 12, delay: 110 },
        { deg: -45, from: 10.5, to: 12, delay: 110 },
        { deg: 160, from: 10.6, to: 11.6, delay: 180 },
        { deg: 20, from: 10.6, to: 11.6, delay: 180 },
      ]) {
        const a = (deg * Math.PI) / 180;
        const at = (rad) => `${(12 + rad * Math.cos(a)).toFixed(2)} ${(10 + rad * Math.sin(a)).toFixed(2)}`;
        ctx.draw(addExtra(svg, "path", { d: `M${at(from)}L${at(to)}`, ...ink }), { duration: 220, delay, mode: "appear" });
      }
    },
  },
}
