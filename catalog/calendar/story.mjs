export default {
  // 18. calendar — crisp date-picker ring glides across the grid from day 1 to day 2 and settles onto the chosen date (holds: true)
  calendar: {
    rung: 1,
    motionClass: "signals",
    means: "a calendar: a date is picked",
    says: "The calendar holds still while the middle date of the first week swells into a solid selected disc and the other dates step back slightly; it stays picked while hovered.",
    whyRung: "The date dots are the calendar's own marks: growing the picked one into a solid disc (and easing its neighbours smaller) is the selection itself, with nothing sliding across other dates.",
    holds: true,
    duration: 300,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const dates = [...c.querySelectorAll("circle")]
        .filter((el) => (el.getAttribute("fill") || "") !== "none")
        .map((el) => ({ el, x: Number(el.getAttribute("cx")), y: Number(el.getAttribute("cy")), r: Number(el.getAttribute("r")), restR: el.getAttribute("r") }));
      if (!dates.length) return;
      const topY = Math.min(...dates.map((d) => d.y));
      const row = dates.filter((d) => Math.abs(d.y - topY) < 0.01).sort((a, b) => a.x - b.x);
      const pick = row[Math.floor((row.length - 1) / 2)];
      // Clearance: the header rule above the dates and the (shrunken) neighbours, each with a 1u gap.
      let headerY = -Infinity;
      for (const p of [...c.querySelectorAll("path")]) {
        for (const sub of subpathCount(p) > 1 ? explodePath(p) : [p]) {
          const b = sub.getBBox();
          if (b.height < 0.01 && b.y < pick.y) headerY = Math.max(headerY, b.y);
        }
      }
      const shrink = 0.72;
      let rMax = 2.4;
      if (Number.isFinite(headerY)) rMax = Math.min(rMax, pick.y - headerY - 1 - 1);
      for (const d of dates) {
        if (d !== pick) rMax = Math.min(rMax, Math.hypot(d.x - pick.x, d.y - pick.y) - d.r * shrink - 1);
      }
      const k = timeline([[0, 0], [40, 0], [230, 1, "out"]]);
      ctx.morph({
        duration: 300,
        onUpdate(_u, ms) {
          const v = k(ms);
          for (const d of dates) {
            if (v <= 1e-3) d.el.setAttribute("r", d.restR);
            else d.el.setAttribute("r", (d === pick ? lerp(d.r, rMax, v) : lerp(d.r, d.r * shrink, v)).toFixed(3));
          }
        },
      });
    },
  },
}
