export default {
  // 44. ellipsis — three dots cascade left-to-right in a clean, fully settled reading wave
  ellipsis: {
    rung: 1,
    motionClass: "signals",
    means: "more options dots: a rhythmic three-dot wave",
    says: "The three dots lift sequentially left to right, breathe briefly at peak, and spring cleanly onto the center line.",
    whyRung: "Three separate filled dots carry a crisp wave with constant dot radius and full settle time.",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const dots = [...svg.querySelectorAll("circle")];
      dots.forEach((dot, idx) => {
        const g = wrapPart(dot, [Number(dot.getAttribute("cx")), 12]);
        ctx.track(
          g,
          {
            y: lunge(-3.0, {
              at: idx * 100,
              anticipate: 0,
              out: 140,
              hold: 70,
              ease: "out",
              spring: SPRINGS.brisk,
            }),
          },
          840
        );
      });
    },
  },
}
