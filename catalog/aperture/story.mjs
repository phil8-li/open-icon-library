export default {
  // 1. aperture (true pure-flat 6-blade mechanical iris shutter via ctx.morph + addMask)
  aperture: {
    rung: 2,
    motionClass: "tools",
    means: "a camera: its six-blade iris shutter closes and opens",
    says: "The camera dips as its shutter is pressed while six flat blades swirl closed inside the lens to a pinhole, pause, and open back to rest.",
    whyRung: "A round lens cannot show capture by rotating; a masked flat six-blade iris inside the lens ring acts out the real shutter, and the press dips the body.",
    holds: false,
    duration: 700,
    animate(svg, ctx) {
      const lens = svg.querySelector("circle");
      if (!lens) return;
      const cx = Number(lens.getAttribute("cx")) || 12;
      const cy = Number(lens.getAttribute("cy")) || 12;
      const r = Number(lens.getAttribute("r")) || 4;

      const { id: maskId, mask } = addMask(svg, { x: cx - r - 2, y: cy - r - 2, width: 2 * r + 4, height: 2 * r + 4, baseFill: "white" });
      const hole = addExtra(mask, "polygon", { points: "", fill: "black", stroke: "none" });
      const seams = addExtra(mask, "path", {
        d: "",
        fill: "none",
        stroke: "black",
        "stroke-width": "1",
        "stroke-linecap": "butt",
      });

      // Flat currentColor iris disc behind the lens stroke (its rim hides under the ring's ink)
      const irisDisc = addExtra(svg, "circle", {
        cx: String(cx),
        cy: String(cy),
        r: String(r),
        fill: "currentColor",
        stroke: "none",
        mask: `url(#${maskId})`,
        opacity: "0",
      });
      svg.insertBefore(irisDisc, lens);

      // Shutter press: the whole camera dips 0.6u and comes back up
      const body = wrapWhole(svg, [12, 12]);
      ctx.track(body, { y: keys([[0, 0], [130, 0.6], [300, 0]], "inOut") }, 700);

      const close = (ms) => {
        if (ms <= 0) return 0;
        if (ms < 150) return EASES.out(ms / 150);
        if (ms < 320) return 1;
        if (ms < 620) return 1 - EASES.inOut((ms - 320) / 300);
        return 0;
      };

      ctx.morph({
        duration: 700,
        onUpdate(_, ms) {
          const p = close(ms);
          if (p < 0.01) {
            irisDisc.setAttribute("opacity", "0");
            return;
          }
          irisDisc.setAttribute("opacity", "1");
          // hole starts just outside the lens radius (fully open, invisible) and closes to a pinhole
          const rHole = lerp(r + 0.3, 0.9, p);
          const theta = lerp(0, 0.74, p);
          const pts = [];
          const segs = [];
          for (let k = 0; k < 6; k++) {
            const ang = theta + (k * Math.PI) / 3;
            const vx = cx + rHole * Math.cos(ang);
            const vy = cy + rHole * Math.sin(ang);
            pts.push(`${vx.toFixed(2)},${vy.toFixed(2)}`);
            const edgeAng = ang + (2 * Math.PI) / 3;
            const ex = vx + (r + 1) * Math.cos(edgeAng);
            const ey = vy + (r + 1) * Math.sin(edgeAng);
            segs.push(`M${vx.toFixed(2)} ${vy.toFixed(2)}L${ex.toFixed(2)} ${ey.toFixed(2)}`);
          }
          hole.setAttribute("points", pts.join(" "));
          seams.setAttribute("d", segs.join(" "));
        },
      });
    },
  },
}
