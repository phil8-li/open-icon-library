export default {
  // 71. layers (coupled 2-body diagonal separation along the mirrored z-stack axis)
  layers: {
    rung: 1,
    motionClass: "containers",
    means: "overlapping layers: front and back sheets separate in depth",
    says: "The front sheet glides down-left while the back layer counter-glides up-right 40 ms later, pausing apart before closing.",
    whyRung: "Two-body coupled separation reads immediately as depth between overlapping layers (L-52, L-61).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const front = wrapPart(c.children[0], [15, 15]);
      const back = wrapPart(c.children[1], [9, 9]);
      ctx.track(
        front,
        {
          // Local axes are mirrored (translate(24 0) scale(-1 1)): +x local = left on screen.
          x: lunge(0.85, { anticipate: 0, out: 190, hold: 170, ease: "out", spring: SPRINGS.home }),
          y: lunge(0.85, { anticipate: 0, out: 190, hold: 170, ease: "out", spring: SPRINGS.home }),
        },
        780
      );
      ctx.track(
        back,
        {
          x: lunge(-0.8, { at: 40, anticipate: 0, out: 180, hold: 150, ease: "out", spring: SPRINGS.home }),
          y: lunge(-0.8, { at: 40, anticipate: 0, out: 180, hold: 150, ease: "out", spring: SPRINGS.home }),
        },
        780
      );
    },
  },
}
