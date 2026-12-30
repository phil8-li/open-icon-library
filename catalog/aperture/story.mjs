export default {
  // 1. aperture (true pure-flat 6-blade mechanical iris shutter via ctx.morph + addMask)
  aperture: {
    rung: 2,
    motionClass: "tools",
    means: "a camera: its iris shutter closes and opens",
    says: "The camera dips as its shutter is pressed while a flat six-sided iris turns closed inside the lens to a 2u opening, pauses, and opens back to rest.",
    whyRung: "A round lens cannot show capture by rotating; a masked flat iris inside the lens ring acts out the real shutter, and the press dips the body. Thin blade seams are left out: under 2u they blur at 16 px.",
    holds: false,
    duration: 660,
    animate(svg, ctx) {
      const lens = svg.querySelector("circle");
      if (!lens) return;
      const cx = Number(lens.getAttribute("cx"));
      const cy = Number(lens.getAttribute("cy"));
      const r = Number(lens.getAttribute("r"));

      const { id: maskId, mask } = addMask(svg, { x: cx - r - 2, y: cy - r - 2, width: 2 * r + 4, height: 2 * r + 4, baseFill: "white" });
      const hole = addExtra(mask, "polygon", { points: "", fill: "black", stroke: "none" });
      // Flat iris disc behind the lens stroke. Its rim hides under the ring's ink, so the open iris shows nothing.
      const iris = addExtra(svg, "circle", { cx, cy, r, fill: "currentColor", stroke: "none", mask: `url(#${maskId})`, visibility: "hidden" });
      svg.insertBefore(iris, lens);

      const body = wrapWhole(svg, [12, 12]);
      ctx.track(body, { y: keys([[0, 0], [140, 0.8], [200, 0.8], [360, 0]], "inOut") }, 660);

      const close = keys([[0, 0], [30, 0], [190, 1], [310, 1], [560, 0]], "inOut");
      ctx.morph({
        duration: 660,
        onUpdate(_, ms) {
          const p = close(ms);
          iris.setAttribute("visibility", p > 0.01 ? "visible" : "hidden");
          // Corner radius of the hexagon: outside the lens when open, a 2u wide opening when closed.
          const R = lerp((r + 0.2) / Math.cos(Math.PI / 6), 1.15, p);
          const turn = lerp(0, Math.PI / 3, p);
          hole.setAttribute("points", Array.from({ length: 6 }, (_v, k) => {
            const a = turn + (k * Math.PI) / 3;
            return `${(cx + R * Math.cos(a)).toFixed(3)},${(cy + R * Math.sin(a)).toFixed(3)}`;
          }).join(" "));
        },
      });
    },
  },
}
