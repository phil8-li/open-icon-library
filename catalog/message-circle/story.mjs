export default {
  // 85. message-circle — 3 typing dots spring sequentially into the bubble center and stay while hovered (L-14)
  "message-circle": {
    rung: 2,
    motionClass: "signals",
    means: "a chat bubble: a reply is being typed",
    says: "The bubble rocks on its tail as three full-size typing dots rise into it from left to right, then sits level with the dots while hovered.",
    whyRung: "Someone speaks from the tail of the bubble: it is the pivot, and the dots are the reply. The dots grow by radius at full ink.",
    holds: true,
    duration: 460,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const bubble = c.querySelector("path");
      const R = Number((bubble?.getAttribute("d") || "").match(/A\s*([\d.]+)/)?.[1]);
      if (!R) return;
      // Centre of the round body, and the tip of the tail, read from the outline.
      const b = bubble.getBBox();
      const [cx, cy] = [b.x + R, b.y + R];
      const dots = [-4.2, 0, 4.2].map((dx) => addExtra(c, "circle", { cx: (cx + dx).toFixed(2), cy: cy.toFixed(2), r: "0", fill: "currentColor", stroke: "none" }));
      const body = wrapPart([bubble, ...dots], [b.x + b.width, b.y + b.height]);
      ctx.track(body, { rotate: timeline([[0, 0], [150, -2.4], [190, -2.4], [360, 0.6], [450, 0]]) }, 460);
      const grow = dots.map((_, i) => timeline([[0, 0], [40 + i * 75, 0], [170 + i * 75, 1]]));
      ctx.morph({
        duration: 460,
        onUpdate(_u, ms) {
          dots.forEach((dot, i) => {
            const v = grow[i](ms);
            dot.setAttribute("r", (1.4 * v).toFixed(3));
            dot.setAttribute("cy", (cy + 1.8 * (1 - v)).toFixed(3));
          });
        },
      });
    },
  },
}
