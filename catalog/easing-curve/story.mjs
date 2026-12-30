export default {
  // 43. easing-curve (flat ink bead launches from start anchor, rides exact cubic Bezier velocity, docks cleanly into end anchor)
  "easing-curve": {
    rung: 2,
    motionClass: "drawing",
    means: "an easing curve: motion follows the cubic Bezier velocity profile",
    says: "A flat ink point launches out of the start anchor, accelerates through the steep curve, and docks cleanly into the end anchor.",
    whyRung: "Riding the exact cubic Bezier from anchor to anchor with docking response and a calm Ma hold shows what an easing curve feels like without awkward midair fading (L-59, L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const circles = [...svg.querySelectorAll("circle")];
      const startDot = circles[0];
      const endDot = circles[1];
      const traveler = addExtra(svg, "circle", {
        cx: "4",
        cy: "19.5",
        r: "2.2",
        fill: "currentColor",
        stroke: "none",
      });

      // Exact cubic Bezier control points from M4 19.5 C10.4 19.5 7.2 4.5 20 4.5
      const bez = (t, p0, p1, p2, p3) =>
        (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3;

      ctx.morph({
        duration: 840,
        onUpdate(u) {
          const travelEnd = 0.72;
          if (u <= travelEnd) {
            const p = u / travelEnd;
            const t = EASES.inOut(p);
            const x = bez(t, 4, 10.4, 7.2, 20);
            const y = bez(t, 19.5, 19.5, 4.5, 4.5);
            const tr = 2.2 + 0.45 * Math.sin(Math.PI * p);
            traveler.setAttribute("cx", x.toFixed(2));
            traveler.setAttribute("cy", y.toFixed(2));
            traveler.setAttribute("r", tr.toFixed(2));

            if (startDot) {
              const sr = p < 0.36 ? 2.2 - 0.65 * Math.sin((Math.PI * p) / 0.36) : 2.2;
              startDot.setAttribute("r", sr.toFixed(2));
            }
            if (endDot) {
              endDot.setAttribute("r", "2.2");
            }
          } else {
            // Docked cleanly onto end anchor (20, 4.5) with gentle reception pulse and calm Ma settle
            traveler.setAttribute("cx", "20");
            traveler.setAttribute("cy", "4.5");
            traveler.setAttribute("r", "2.2");
            if (startDot) startDot.setAttribute("r", "2.2");
            if (endDot) {
              const d = (u - travelEnd) / (1 - travelEnd);
              const er = d < 0.55 ? 2.2 + 0.65 * Math.sin((Math.PI * d) / 0.55) : 2.2;
              endDot.setAttribute("r", er.toFixed(2));
            }
          }
        },
      });
    },
  },
}
