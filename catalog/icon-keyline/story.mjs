export default {
  // 67. icon-keyline — 4 orthogonal crosshairs and an inner keyline construction circle draw from center and hold on hover
  "icon-keyline": {
    rung: 2,
    motionClass: "signals",
    means: "an icon keyline grid: construction guides align to the center",
    says: "Four guides grow inward from the middle of each side of the frame while the center dot tightens between them, and stay aligned while hovered.",
    whyRung: "The guides leave the frame's own edge in its own 2u ink and stop 2.4u short of the dot, so the crosshair stays open at 16 px. No hairline, no tint.",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const frame = svg.querySelector("rect");
      const dot = svg.querySelector("circle");
      if (!frame || !dot) return;
      const f = frame.getBBox();
      const [cx, cy] = [f.x + f.width / 2, f.y + f.height / 2];
      const r = Number(dot.getAttribute("r"));
      const restR = dot.getAttribute("r");
      const reach = 3;
      const guides = [
        { x: cx, y: f.y, dx: 0, dy: 1 },
        { x: f.x + f.width, y: cy, dx: -1, dy: 0 },
        { x: cx, y: f.y + f.height, dx: 0, dy: -1 },
        { x: f.x, y: cy, dx: 1, dy: 0 },
      ].map((g, i) => ({ ...g, k: timeline([[0, 0], [i * 25, 0], [i * 25 + 220, 1]]), el: addExtra(svg, "path", { d: "", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round" }) }));
      const tight = timeline([[0, 0], [60, 0], [300, 1]]);
      ctx.morph({
        duration: 380,
        onUpdate(_u, ms) {
          for (const g of guides) {
            const s = reach * g.k(ms);
            // A guide of no length lies inside the frame's own stroke, so it needs no fade.
            g.el.setAttribute("d", s > 0 ? `M${g.x} ${g.y}L${(g.x + g.dx * s).toFixed(3)} ${(g.y + g.dy * s).toFixed(3)}` : "");
          }
          const v = tight(ms);
          dot.setAttribute("r", v > 0 ? lerp(r, r - 0.8, v).toFixed(3) : restR);
        },
      });
    },
  },
}
