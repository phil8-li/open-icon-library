export default {
  // 72. layers-3 (3 stacked isometric diamonds fan apart vertically with Ma beat and cascade back)
  "layers-3": {
    rung: 1,
    motionClass: "containers",
    means: "three stacked layers: they fan apart vertically",
    says: "The bottom layer anchors while the middle and top diamonds lift sequentially, breathe apart, and stack back down.",
    whyRung: "Staggered vertical fanning shows 3-tier hierarchy directly (L-52, L-61).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const [top, mid] = explodePath(svg.querySelector("path"));
      ctx.track(
        wrapPart(mid, [12, 16]),
        { y: lunge(-0.75, { at: 0, anticipate: 0, out: 190, hold: 170, ease: "out", spring: SPRINGS.home }) },
        820
      );
      ctx.track(
        wrapPart(top, [12, 9]),
        // -1.5 keeps the top apex ink inside the viewBox on the centred b10 glyph (apex ink at y1.7)
        { y: lunge(-1.5, { at: 50, anticipate: 0, out: 190, hold: 170, ease: "out", spring: SPRINGS.home }) },
        820
      );
    },
  },
}
