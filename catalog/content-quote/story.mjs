export default {
  // 37. content-quote (quote rule holds whole; two lines write left to right at matched pen speed)
  "content-quote": {
    rung: 3,
    motionClass: "drawing",
    means: "a pull quote: quoted lines write out beside the vertical rule",
    says: "The quote rule holds while both text lines draw back toward it, keep a short stub, and are written out again, top line first.",
    whyRung: "Writing lines beside the anchored rule is the act of quoting. Each line keeps its left third, so the quote never goes blank.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const lines = [...svg.querySelectorAll("path")].filter((el) => el.getBBox().height < 0.01);
      lines.forEach((line, i) => {
        const b = timeline([[0, 1], [150 + 30 * i, 0.3], [180 + 80 * i, 0.3], [460 + 90 * i, 1]]);
        const box = line.getBBox();
        const leftAtStart = startsNear(line, [box.x, box.y]);
        strokeSpan(line, ctx, (ms) => (leftAtStart ? [0, b(ms)] : [1 - b(ms), 1]), { duration: 680 });
      });
    },
  },
}
