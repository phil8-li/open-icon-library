export default {
  // 117. rows-3 (3 rows expand vertical spacing symmetrically around center with Ma beat)
  "rows-3": {
    rung: 1,
    motionClass: "containers",
    means: "three stacked rows: rows open vertical spacing",
    says: "The center row anchors while top and bottom rows fan apart vertically, breathe open, and spring back cleanly.",
    whyRung: "Symmetric vertical spacing clearly separates rows-3 from menu's horizontal drawer (L-47, L-61).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const [top, , bot] = explodePath(svg.querySelector("path"));
      ctx.track(
        wrapPart(top, [12, 5]),
        { y: lunge(-2.0, { anticipate: 0, out: 190, hold: 180, ease: "out", spring: SPRINGS.home }) },
        780
      );
      ctx.track(
        wrapPart(bot, [12, 19]),
        { y: lunge(2.0, { anticipate: 0, out: 190, hold: 180, ease: "out", spring: SPRINGS.home }) },
        780
      );
    },
  },
}
