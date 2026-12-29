export default {
  // 150. viewport-resize (coupled 2-body: stretching double-arrow drives viewport frame wider!)
  "viewport-resize": {
    rung: 1,
    motionClass: "containers",
    means: "a viewport resize control: arrows push the frame wider",
    says: "The double-headed arrow stretches outward first, physically pushing the viewport walls wider before pausing and springing back.",
    whyRung: "Driver-then-driven coupling shows the arrows genuinely resizing the viewport at constant stroke weight (L-33, L-52, L-61).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const frame = svg.querySelector("rect");
      const paths = [...svg.querySelectorAll("path")];
      const shaft = paths[0];
      const leftHead = paths[1];
      const rightHead = paths[2];
      if (!frame || !shaft || !leftHead || !rightHead) return;

      const arrowTrack = lunge(2.0, { anticipate: 0, out: 190, hold: 180, ease: "out", spring: SPRINGS.home });
      const frameTrack = lunge(1.8, { at: 35, anticipate: 0, out: 190, hold: 160, ease: "out", spring: SPRINGS.home });

      ctx.morph({
        duration: 820,
        onUpdate(_, ms) {
          const da = arrowTrack(ms);
          const df = frameTrack(ms);
          shaft.setAttribute("d", `M${(7 - da).toFixed(2)} 12H${(17 + da).toFixed(2)}`);
          leftHead.setAttribute("d", `M${(9.1 - da).toFixed(2)} 9.9 ${(7 - da).toFixed(2)} 12 ${(9.1 - da).toFixed(2)} 14.1`);
          rightHead.setAttribute("d", `M${(14.9 + da).toFixed(2)} 9.9 ${(17 + da).toFixed(2)} 12 ${(14.9 + da).toFixed(2)} 14.1`);
          frame.setAttribute("x", (3 - df).toFixed(2));
          frame.setAttribute("width", (18 + 2 * df).toFixed(2));
        },
      });
    },
  },
}
