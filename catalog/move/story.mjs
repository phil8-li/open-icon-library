export default {
  // 90. move (all 4 cardinal arrowheads expand outward while crossed axes stay 100% connected)
  move: {
    rung: 1,
    motionClass: "directional",
    means: "a four-way move tool: arrows reach outward along both axes",
    says: "All four arrowheads expand outward along their connected axes, breathe calmly at full reach, and spring back.",
    whyRung: "Axes extend cleanly with the four arrowheads at constant stroke weight so nothing detaches or scales (L-33, L-41, L-43, L-59, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const [vAxis, botHead, rightHead, hAxis, leftHead, topHead] = [...svg.querySelectorAll("path")];
      // Painted stroke radius = 1.0u -> 0.9u displacement keeps ink strictly inside 0.1..23.9 (P1.4)
      const drive = lunge(0.9, { anticipate: 0, out: 170, hold: 150, ease: "out", spring: SPRINGS.home });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const d = drive(ms);
          vAxis.setAttribute("d", `M12 ${f2(2 - d)} V${f2(22 + d)}`);
          botHead.setAttribute("d", `M15 ${f2(19 + d)} l-3 3 l-3 -3`);
          rightHead.setAttribute("d", `M${f2(19 + d)} 9 l3 3 l-3 3`);
          hAxis.setAttribute("d", `M${f2(2 - d)} 12 H${f2(22 + d)}`);
          leftHead.setAttribute("d", `M${f2(5 - d)} 9 l-3 3 l3 3`);
          topHead.setAttribute("d", `M9 ${f2(5 - d)} l3 -3 l3 3`);
        },
      });
    },
  },
}
