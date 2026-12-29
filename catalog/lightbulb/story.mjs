export default {
  // 74. lightbulb — flat tungsten filament warms up inside the bulb first, then 5 crisp flat rays bloom radially from the crown (holds: true)
  lightbulb: {
    rung: 2,
    motionClass: "signals",
    means: "a lightbulb: its filament ignites and shines",
    says: "A crisp filament draws up inside the bulb glass first, then five pure-flat rays bloom radially from the crown and stay lit on hover.",
    whyRung: "Lighting starts at the source inside the bulb (filament) before rays bloom outward and hold as a hover state (L-09, L-14, L-35).",
    holds: true,
    duration: 440,
    animate(svg, ctx) {
      // Beat 1: Pure-flat filament draws smoothly inside the bulb dome (inner glass centered at 12,10, r=6)
      const filament = addExtra(svg, "path", {
        d: "M10.5 14.8 V11.5 L12 9.9 L13.5 11.5 V14.8",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.5",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      });
      ctx.draw(filament, { duration: 210, delay: 0, mode: "appear" });

      // Beat 2: Four crisp rays framed around the actual r=7 bulb dome cleanly inside 24x24 painted ink bounds (P1.4)
      const rays = [
        { d: "M5.4 3.8 L4.0 2.4", delay: 110 },
        { d: "M18.6 3.8 L20.0 2.4", delay: 110 },
        { d: "M2.8 9.2 L1.2 9.0", delay: 175 },
        { d: "M21.2 9.2 L22.8 9.0", delay: 175 },
      ];
      for (const r of rays) {
        const ray = addExtra(svg, "path", {
          d: r.d,
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.8",
          "stroke-linecap": "round",
        });
        ctx.draw(ray, { duration: 220, delay: r.delay, mode: "appear" });
      }
    },
  },
}
