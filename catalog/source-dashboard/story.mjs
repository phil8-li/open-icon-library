export default {
  // ---- Release 2 additions (155–175) ----

  // 166. source-dashboard (bar chart sibling, direct local helper — no circular import)
  "source-dashboard": {
    rung: 1,
    motionClass: "drawing",
    means: "a dashboard source: its tiles re-lay out",
    says: "The rounded panel holds while the tile dividers slide: the column divider moves right with its cross rule, the cross rule drops, they pause, and glide back to the original layout.",
    whyRung: "The panel's own dividers are the dashboard's layout, so resizing the tiles by moving those strokes (constant weight, frame fixed) is the act itself; no added marks are needed.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const path = c.querySelector("path");
      if (!path) return;
      const parts = explodePath(path);
      const vert = parts.find((p) => p.getBBox().width < 0.01);
      const horiz = parts.find((p) => p.getBBox().height < 0.01);
      if (!vert || !horiz) return;
      const vb = vert.getBBox();
      const hb = horiz.getBBox();
      const restV = vert.getAttribute("d");
      const restH = horiz.getAttribute("d");
      const right = hb.x + hb.width; // the cross rule stays welded to the panel's right wall
      const dx = timeline([[0, 0], [180, 2, "out"], [370, 2], [620, 0, "inOut"]]);
      const dy = timeline([[0, 0], [70, 0], [250, 1.5, "out"], [370, 1.5], [620, 0, "inOut"]]);
      ctx.morph({
        duration: 680,
        onUpdate(_u, ms) {
          const x = dx(ms);
          const y = dy(ms);
          if (Math.abs(x) < 1e-3 && Math.abs(y) < 1e-3) {
            vert.setAttribute("d", restV);
            horiz.setAttribute("d", restH);
            return;
          }
          vert.setAttribute("d", `M${(vb.x + x).toFixed(3)} ${vb.y}V${vb.y + vb.height}`);
          horiz.setAttribute("d", `M${(vb.x + x).toFixed(3)} ${(hb.y + y).toFixed(3)}H${right}`);
        },
      });
    },
  },
}
