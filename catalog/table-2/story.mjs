export default {
  // 138. table-2 (frame holds; header rule then column rule draw, and flat monochrome header band briefly tints & breathes)
  "table-2": {
    rung: 3,
    motionClass: "drawing",
    means: "a data table: header and column dividers structure the grid",
    says: "The frame and the header corner cell hold while the header rule redraws rightward from the column junction, then the column rule redraws downward from it.",
    whyRung: "Ruling a table is a drawing act; both rules keep their 6u stubs to the (9,9) junction, so the grid always reads, and they redraw in ruling order (rightward, then downward).",
    holds: false,
    duration: 620,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const path = c.querySelector("path");
      if (!path) return;
      const parts = explodePath(path);
      const horiz = parts.find((p) => p.getBBox().height < 0.01);
      const vert = parts.find((p) => p.getBBox().width < 0.01);
      if (!horiz || !vert) return;
      const hb = horiz.getBBox();
      const vb = vert.getBBox();
      // Junction = where the rules cross; each keeps its stub from the frame to that junction.
      const rule = (el, keep, redrawAt) => {
        const fromStart = startsNear(el, el === horiz ? [hb.x, hb.y] : [vb.x, vb.y]);
        const b = timeline([[0, 1], [100, keep, "out"], [redrawAt, keep], [redrawAt + 220, 1, "inOut"]]);
        strokeSpan(el, ctx, (ms) => (fromStart ? [0, b(ms)] : [1 - b(ms), 1]), { duration: 620 });
      };
      rule(horiz, (vb.x - hb.x) / hb.width, 110);
      rule(vert, (hb.y - vb.y) / vb.height, 235);
    },
  },
}
