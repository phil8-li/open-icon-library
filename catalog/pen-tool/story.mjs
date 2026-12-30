export default {
  // 101. pen-tool (upright nib draws a curve from its own tip (12, 21.5); curve holds while nib returns — L-34, L-45)
  "pen-tool": {
    rung: 2,
    motionClass: "tools",
    means: "a vector pen nib: it drafts a smooth curve from its tip",
    says: "The nib steps left, touches down, and draws a smooth curve left-to-right straight from its tip, then lifts back home while the curve stays.",
    whyRung: "A drafting tool moves as it draws (L-34): ink leaves the nib's own tip only while it is in contact, and the drafted curve stays while hovered (L-45).",
    holds: true,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const nibParts = [...c.children];
      // Tip = the lowest point of the nib, read from the glyph: y 21.5 on the 24 px master, y 22 on the 16 px one.
      const TIP = nibParts.map((el) => extremePoint(el, (_x, y) => y)).filter(Boolean).sort((p, q) => q[1] - p[1])[0];
      if (!TIP) return;
      const nibGroup = wrapPart(nibParts, [0, 0]);

      const curve = addExtra(c, "path", {
        d: "",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: "0",
      });
      c.insertBefore(curve, nibGroup);

      // Drawn curve: a 6u bowl under the tip whose raised ends show beside the nib at rest; only
      // the tip itself touches it, and the ink stays inside the viewBox (y <= 23.9, x 8..16).
      const curvePoint = (s) => [TIP[0] - 3 + 6 * s, TIP[1] - 0.2 + 1.1 * Math.sin(Math.PI * s)];
      const START = curvePoint(0);
      const END = curvePoint(1);

      ctx.morph({
        duration: 640,
        onUpdate(_, ms) {
          let tx = TIP[0];
          let ty = TIP[1];
          let rot = 0;
          let drawS = 0;
          if (ms < 170) {
            // approach: nib lifts slightly and steps left to the start of the stroke (no ink)
            const k = EASES.inOut(ms / 170);
            tx = lerp(TIP[0], START[0], k);
            ty = lerp(TIP[1], START[1], k) - 0.6 * Math.sin(Math.PI * k);
            rot = -3 * Math.sin(Math.PI * k);
          } else if (ms < 460) {
            // contact: the tip draws the curve; ink grows exactly to the tip
            const s = EASES.inOut((ms - 170) / 290);
            [tx, ty] = curvePoint(s);
            rot = 4 * Math.sin(Math.PI * s);
            drawS = s;
          } else if (ms < 475) {
            [tx, ty] = END;
            drawS = 1;
          } else {
            // lift off and glide home; the curve stays
            const k = EASES.inOut(Math.min(1, (ms - 475) / 165));
            tx = lerp(END[0], TIP[0], k);
            ty = lerp(END[1], TIP[1], k) - 0.8 * Math.sin(Math.PI * k);
            rot = -3 * Math.sin(Math.PI * k);
            drawS = 1;
          }

          nibGroup.setAttribute(
            "transform",
            `translate(${(tx - TIP[0]).toFixed(3)} ${(ty - TIP[1]).toFixed(3)}) rotate(${rot.toFixed(3)} ${TIP[0]} ${TIP[1]})`
          );

          const d = traceCurveD(curvePoint, drawS, 16);
          if (d) {
            curve.setAttribute("d", d);
            curve.setAttribute("opacity", "1");
          } else {
            curve.setAttribute("d", "");
            curve.setAttribute("opacity", "0");
          }
        },
      });
    },
  },
}
