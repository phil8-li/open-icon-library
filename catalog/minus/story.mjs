export default {
  // 87. minus (single clean subtraction stroke left to right)
  minus: {
    rung: 3,
    motionClass: "drawing",
    means: "a minus dash: a clean subtraction stroke",
    says: "The left end holds while the right half of the dash is taken away, pauses, and is drawn back out to its full length.",
    whyRung: "A single bar has no sub-parts; subtracting half of its own stroke (left end pinned, y and weight constant) tells the minus without scaling or a blank frame.",
    holds: false,
    duration: 600,
    animate(svg, ctx) {
      const bar = shapeContainer(svg).querySelector("path");
      if (!bar) return;
      // Keep the left end: whichever end of the stroke has the smaller x.
      const box = bar.getBBox();
      const leftAtStart = startsNear(bar, [box.x, box.y + box.height / 2]);
      const b = timeline([[0, 1], [155, 0.5, "out"], [235, 0.5], [480, 1, "inOut"]]);
      strokeSpan(bar, ctx, (ms) => (leftAtStart ? [0, b(ms)] : [1 - b(ms), 1]), { duration: 600 });
    },
  },
}
