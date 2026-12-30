export default {
  // 111. presentation (board & tripod hold whole; trend line plots left-to-right led by a flat plotting dot that breathes at the summit)
  presentation: {
    rung: 2,
    motionClass: "drawing",
    means: "a presentation chart: a rising trend plots across the screen",
    says: "The board and stand hold whole while the trend line plots left to right with a live plotting point pausing at the peak.",
    whyRung: "Synchronizes the exact path draw and leading flat ink point in one tween so the trend plots crisply and holds its summit beat (L-12, L-59, L-61).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const [, , chart] = explodePath(svg.querySelector("path"));
      if (!chart || typeof chart.getTotalLength !== "function") return;
      const L = chart.getTotalLength();
      if (!L || !Number.isFinite(L)) return;

      chart.style.strokeDasharray = `${L} ${L + 6}`;
      const penDot = addExtra(svg, "circle", {
        cx: "7",
        cy: "12",
        r: "0",
        fill: "currentColor",
        stroke: "none",
      });

      ctx.morph({
        duration: 820,
        onUpdate(u) {
          const retractEnd = 0.11;
          const drawStart = 0.13;
          const drawEnd = 0.68;
          const holdEnd = 0.86;

          if (u <= retractEnd) {
            chart.style.strokeDashoffset = `${(-L * EASES.out(u / retractEnd)).toFixed(2)}`;
            penDot.setAttribute("r", "0");
          } else if (u < drawStart) {
            chart.style.strokeDashoffset = `${L.toFixed(2)}`;
            penDot.setAttribute("r", "0");
          } else if (u <= drawEnd) {
            const p = EASES.soft((u - drawStart) / (drawEnd - drawStart));
            chart.style.strokeDashoffset = `${(L * (1 - p)).toFixed(2)}`;
            const pt = chart.getPointAtLength(p * L);
            const r = p < 0.14 ? 1.45 * (p / 0.14) : 1.45;
            penDot.setAttribute("cx", pt.x.toFixed(2));
            penDot.setAttribute("cy", pt.y.toFixed(2));
            penDot.setAttribute("r", r.toFixed(2));
          } else if (u <= holdEnd) {
            chart.style.strokeDashoffset = "0";
            const pt = chart.getPointAtLength(L);
            penDot.setAttribute("cx", pt.x.toFixed(2));
            penDot.setAttribute("cy", pt.y.toFixed(2));
            penDot.setAttribute("r", "1.45");
          } else {
            chart.style.strokeDashoffset = "0";
            const k = (u - holdEnd) / (1 - holdEnd);
            const pt = chart.getPointAtLength(L);
            penDot.setAttribute("cx", pt.x.toFixed(2));
            penDot.setAttribute("cy", pt.y.toFixed(2));
            penDot.setAttribute("r", (1.45 * (1 - EASES.out(k))).toFixed(2));
          }
        },
      });
    },
  },
}
