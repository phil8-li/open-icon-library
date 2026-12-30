export default {
  // 7. at-sign
  "at-sign": {
    rung: 3,
    motionClass: "drawing",
    means: "an at-sign: a continuous address loop wrapping the core",
    says: "The inner rounded core holds rock steady while the outer stroke draws back from its tail round the loop toward the stem, pauses, and writes itself out again to the tail.",
    whyRung: "A typographic loop with no joints is told by its own pen path: the stem and 70% of the loop always stay (no blank, no lone dot), and the loop is rewritten in writing order from stem to tail.",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const loop = c.querySelector("path");
      if (!loop) return;
      const b = timeline([[0, 1], [150, 0.7, "out"], [190, 0.7], [470, 1, "inOut"]]);
      strokeSpan(loop, ctx, (ms) => [0, b(ms)], { duration: 640 });
    },
  },
}
