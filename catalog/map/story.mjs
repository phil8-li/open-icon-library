export default {
  // 82. map (exact-coordinate 3-panel paper accordion fold & unfold with Ma beat)
  map: {
    rung: 1,
    motionClass: "containers",
    means: "a folded map: its three panels accordion along both creases",
    says: "All three map panels fold inward in proportion along their vertical creases, pause folded, and unfold flat to exact rest.",
    whyRung: "Exact absolute-coordinate folding keeps every corner arc tangent and both creases welded (L-33, L-59, L-61).",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const outline = c.children[0];
      const creaseR = c.children[1];
      const creaseL = c.children[2];
      if (!outline || !creaseR || !creaseL) return;

      const foldTrack = breathe(1, { out: 250, hold: 180, back: 310, outEase: "out", backEase: "inOut" });
      ctx.morph({
        duration: 800,
        onUpdate(_, ms) {
          const f = foldTrack(ms);
          // Panels fold toward the middle: creases step inward, outer edges tuck in, and the
          // creases shear in alternating directions (mountain / valley), welded to the outline.
          const cL = 9 + 0.7 * f;
          const cR = 15 - 0.7 * f;
          const xL = 3 + 2.1 * f;
          const xR = 21 - 2.1 * f;
          const dy = 0.55 * f;
          const n = (v) => v.toFixed(2);
          outline.setAttribute(
            "d",
            `M${n(cL)} ${n(4 - dy)}L${n(xL + 0.6)} ${n(6.2 + dy)}c-.4.2-.6.5-.6.9V${n(19.4 + dy)}c0 .7.7 1.2 1.4.9L${n(cL)} ${n(18.5 - dy)}L${n(cR)} ${n(21 + dy)}L${n(xR - 0.6)} ${n(18.8 - dy)}c.4-.2.6-.5.6-.9V${n(5.6 - dy)}c0-.7-.7-1.2-1.4-.9L${n(cR)} ${n(6.5 + dy)}Z`
          );
          creaseR.setAttribute("d", `M${n(cR)} ${n(6.5 + dy)}V${n(21 + dy)}`);
          creaseL.setAttribute("d", `M${n(cL)} ${n(4 - dy)}V${n(18.5 - dy)}`);
        },
      });
    },
  },
}
