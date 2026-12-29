export default {
  // 49. file-pen (pen glides onto the page and writes a held ink line directly beneath its nib — L-34, L-45)
  "file-pen": {
    rung: 2,
    motionClass: "tools",
    means: "a document with a pen: the pen writes a line on the page",
    says: "The page holds steady while the pen steps onto it, writes a short ink line from its nib, and glides home; the line stays while hovered.",
    whyRung: "The nib travels as ink draws directly under it (L-34), and the written line stays on hover while the pen returns (L-45).",
    holds: true,
    duration: 660,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      if (paths.length < 2) return;
      const penPath = paths[1];
      const penGroup = wrapPart(penPath, [0, 0]);

      const ink = addExtra(svg, "path", {
        d: "",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: "0",
      });
      // Mount ink beneath the pen so the nib always reads clearly on top
      svg.insertBefore(ink, penGroup);

      // Nib = the pen outline's furthest point toward bottom-left (read from the glyph). The pen
      // steps up-left onto the page body, writes a short line there (inside the page, clear of its
      // bottom edge), leaning back (+5..7 deg about the nib) so its cap stays off the fold, and
      // glides home; the line stays while hovered.
      const tipRest = extremePoint(penPath, (x, y) => y - x) || [13, 21.5];
      const linePoint = (s) => [lerp(6.4, 9.9, s), 17.9 - 0.15 * Math.sin(2 * Math.PI * s)];

      ctx.morph({
        duration: 660,
        onUpdate(_, ms) {
          let tx = tipRest[0];
          let ty = tipRest[1];
          let rot = 0;
          let drawS = 0;

          if (ms < 160) {
            const k = EASES.inOut(ms / 160);
            const [sx, sy] = linePoint(0);
            tx = lerp(tipRest[0], sx, k);
            ty = lerp(tipRest[1], sy, k) - 0.8 * Math.sin(Math.PI * k);
            rot = lerp(0, 5, k);
          } else if (ms < 430) {
            const s = EASES.inOut((ms - 160) / 270);
            [tx, ty] = linePoint(s);
            rot = lerp(5, 7, s);
            drawS = s;
          } else {
            const k = EASES.inOut(Math.min(1, (ms - 430) / 220));
            const [ex, ey] = linePoint(1);
            tx = lerp(ex, tipRest[0], k);
            ty = lerp(ey, tipRest[1], k) - 0.8 * Math.sin(Math.PI * k);
            rot = lerp(7, 0, k);
            drawS = 1;
          }

          const dx = tx - tipRest[0];
          const dy = ty - tipRest[1];
          penGroup.setAttribute(
            "transform",
            `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${rot.toFixed(2)} ${tipRest[0]} ${tipRest[1]})`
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
