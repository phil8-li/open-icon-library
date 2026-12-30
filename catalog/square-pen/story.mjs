export default {
  // 134. square-pen (pad holds; the pen dips and writes a short held line inside the box — L-34, L-45)
  "square-pen": {
    rung: 2,
    motionClass: "tools",
    means: "a compose pad: the pencil writes a line inside the box",
    says: "The box holds steady while the pen dips, writes a short ink line from its tip inside the box, and glides home; the line stays while hovered.",
    whyRung: "Nib and ink move 1:1 in one morph inside the held frame (L-34) and the written mark holds on hover (L-45).",
    holds: true,
    duration: 640,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      if (paths.length < 2) return;
      const pencilPath = paths[1];
      const pencilGroup = wrapPart(pencilPath, [0, 0]);

      const ink = addExtra(svg, "path", {
        d: "",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: "0",
      });
      svg.insertBefore(ink, pencilGroup);

      // Exact pen nib tip at rest is (8.0, 16.0). The pad never moves; the nib dips to the start
      // of a short underline inside the box, writes it left-to-right with a light tilt (the shaft
      // stays clear of the frame), and glides home; the line stays while hovered.
      const tip0 = [8.0, 16.0];
      const linePoint = (s) => [lerp(6.6, 9.75, s), 17.2 - 0.15 * Math.sin(2 * Math.PI * s)];

      ctx.morph({
        duration: 640,
        onUpdate(_, ms) {
          let tx = tip0[0];
          let ty = tip0[1];
          let rot = 0;
          let drawS = 0;

          if (ms < 110) {
            const k = EASES.inOut(ms / 110);
            const [sx, sy] = linePoint(0);
            tx = lerp(tip0[0], sx, k);
            ty = lerp(tip0[1], sy, k) - 0.5 * Math.sin(Math.PI * k);
            rot = lerp(0, -1, k);
          } else if (ms < 400) {
            const s = EASES.inOut((ms - 110) / 290);
            [tx, ty] = linePoint(s);
            rot = lerp(-1, -7, s);
            drawS = s;
          } else {
            const k = EASES.inOut(Math.min(1, (ms - 400) / 240));
            const [ex, ey] = linePoint(1);
            tx = lerp(ex, tip0[0], k);
            ty = lerp(ey, tip0[1], k) - 0.6 * Math.sin(Math.PI * k);
            rot = lerp(-7, 0, k);
            drawS = 1;
          }

          const dx = tx - tip0[0];
          const dy = ty - tip0[1];
          pencilGroup.setAttribute(
            "transform",
            `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${rot.toFixed(2)} ${tip0[0]} ${tip0[1]})`
          );

          const d = traceCurveD(linePoint, drawS, 14);
          if (d) {
            ink.setAttribute("d", d);
            ink.setAttribute("opacity", "1");
          } else {
            ink.setAttribute("d", "");
            ink.setAttribute("opacity", "0");
          }
        },
      });
    },
  },
}
