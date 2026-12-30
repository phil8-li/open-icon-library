export default {
  // 113. qr-code — four viewfinder brackets lock inward around the code while an optical scan line sweeps top to bottom
  "qr-code": {
    rung: 2,
    motionClass: "signals",
    means: "a QR code: viewfinder brackets lock as an optical beam scans",
    says: "The four corner brackets tighten onto the code while a full-weight scan line opens from its middle, sweeps from top to bottom with a clear band around it, and closes.",
    whyRung: "The brackets are the camera frame and lock onto the target; the beam is added in the glyph's own 2u ink and arrives by length.",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const firstPath = svg.querySelector("path");
      if (firstPath) {
        // The 16 px master has no brackets. Its corners are the three squares and the group of dots.
        const parts = explodePath(firstPath);
        const corners = parts.length === 4 ? parts : [...svg.querySelectorAll("rect"), parts];
        const dirs = [[0.75, 0.75], [-0.75, 0.75], [0.75, -0.75], [-0.75, -0.75]]; // TL, TR, BL, BR
        corners.forEach((corner, i) => {
          const [dx, dy] = dirs[i] || [0, 0];
          const lock = timeline([[0, 0], [160, 1], [500, 1], [700, 0]]);
          ctx.track(wrapPart(corner, [12, 12]), { x: (ms) => dx * lock(ms), y: (ms) => dy * lock(ms) }, 760);
        });
      }
      // The beam is ink on ink, so it carries a flat cut with it: 1.2u of white above and below, on any surface.
      const code = wrapWhole(svg, [12, 12]);
      const { id: maskId, mask } = addMask(svg);
      code.setAttribute("mask", `url(#${maskId})`);
      const cut = addExtra(mask, "path", { d: "", fill: "none", stroke: "black", "stroke-width": "4.4", "stroke-linecap": "butt" });
      const beam = addExtra(svg, "path", { d: "", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round" });
      const half = timeline([[0, 0], [50, 0], [170, 6.5], [540, 6.5], [650, 0]]);
      const y = timeline([[0, 5.5], [130, 5.5], [580, 18.5]]);
      ctx.morph({
        duration: 760,
        onUpdate(_u, ms) {
          const h = half(ms);
          const line = (reach) => `M${(12 - reach).toFixed(3)} ${y(ms).toFixed(3)}H${(12 + reach).toFixed(3)}`;
          beam.setAttribute("d", h > 0.01 ? line(h) : "");
          cut.setAttribute("d", h > 0.01 ? line(h + 1) : "");
        },
      });
    },
  },
}
