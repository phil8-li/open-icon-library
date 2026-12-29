export default {
  // 113. qr-code — four viewfinder brackets lock inward around the code while an optical scan line sweeps top to bottom
  "qr-code": {
    rung: 2,
    motionClass: "signals",
    means: "a QR code: viewfinder brackets lock as an optical beam scans",
    says: "The four corner brackets tighten gently onto the code while a crisp scan line sweeps from top to bottom and releases.",
    whyRung: "Exploding the four corner brackets lets the camera frame physically lock onto the target while scanning (L-59).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const firstPath = svg.querySelector("path");
      if (firstPath) {
        // The 16 px master has no brackets. Its corners are the three squares and the group of dots.
        const parts = explodePath(firstPath);
        const corners = parts.length === 4 ? parts : [...svg.querySelectorAll("rect"), parts];
        const dirs = [
          [0.75, 0.75],   // TL
          [-0.75, 0.75],  // TR
          [0.75, -0.75],  // BL
          [-0.75, -0.75], // BR
        ];
        corners.forEach((corner, i) => {
          const [dx, dy] = dirs[i] || [0, 0];
          const g = wrapPart(corner, [12, 12]);
          ctx.track(
            g,
            {
              x: breathe(dx, { at: 0, out: 150, hold: 420, back: 220 }),
              y: breathe(dy, { at: 0, out: 150, hold: 420, back: 220 }),
            },
            820
          );
        });
      }

      const beam = addExtra(svg, "line", {
        x1: "5.5",
        x2: "18.5",
        y1: "5.5",
        y2: "5.5",
        stroke: "currentColor",
        "stroke-width": "1.6",
        "stroke-linecap": "round",
        opacity: "0",
      });
      ctx.waapi(
        beam,
        [
          { offset: 0, transform: "translate(0px, 0px)", opacity: 0 },
          { offset: 0.14, transform: "translate(0px, 0px)", opacity: 1 },
          { offset: 0.78, transform: "translate(0px, 13px)", opacity: 1 },
          { offset: 0.88, transform: "translate(0px, 13px)", opacity: 1 },
          { offset: 1, transform: "translate(0px, 13px)", opacity: 0 },
        ],
        { duration: 720, delay: 60, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
      );
    },
  },
}
