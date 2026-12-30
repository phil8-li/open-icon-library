export default {
  // 18. calendar — crisp date-picker ring glides across the grid from day 1 to day 2 and settles onto the chosen date (holds: true)
  calendar: {
    rung: 1,
    motionClass: "signals",
    means: "a calendar: a date is picked",
    says: "The page dips under the tap while its two binder posts hold; the middle date of the first week swells into a solid disc, its neighbours step back, and the date stays picked while hovered.",
    whyRung: "A date is picked by a press on the page: the page gives way on its posts, and the date's own dot becomes the selected disc.",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const dates = [...c.querySelectorAll("circle")]
        .filter((el) => (el.getAttribute("fill") || "") !== "none")
        .map((el) => ({ el, x: Number(el.getAttribute("cx")), y: Number(el.getAttribute("cy")), r: Number(el.getAttribute("r")), restR: el.getAttribute("r") }));
      const sheet = c.querySelector("rect");
      if (!dates.length || !sheet) return;
      const topY = Math.min(...dates.map((d) => d.y));
      const row = dates.filter((d) => Math.abs(d.y - topY) < 0.01).sort((a, b) => a.x - b.x);
      const pick = row[Math.floor((row.length - 1) / 2)];
      // The header rule belongs to the page; the upright strokes are the posts that hold.
      const rules = [];
      for (const p of [...c.querySelectorAll("path")]) {
        for (const sub of subpathCount(p) > 1 ? explodePath(p) : [p]) if (sub.getBBox().height < 0.01) rules.push(sub);
      }
      const headerY = Math.max(-Infinity, ...rules.map((el) => el.getBBox().y).filter((y) => y < pick.y));
      // Neighbours keep r 1, the smallest dot that holds at 16 px. The disc keeps 1u to the rule and to them.
      const step = Math.min(1, 1 / pick.r);
      let rMax = Math.min(2.4, pick.y - headerY - 2);
      for (const d of dates) if (d !== pick) rMax = Math.min(rMax, Math.hypot(d.x - pick.x, d.y - pick.y) - d.r * step - 1);
      const press = timeline([[0, 0], [130, 0.6], [170, 0.6], [350, 0]]);
      for (const part of [[sheet], ...rules.map((el) => [el]), dates.map((d) => d.el)]) ctx.track(wrapPart(part, [12, 12]), { y: press }, 380);
      const k = timeline([[0, 0], [60, 0], [240, 1]]);
      ctx.morph({
        duration: 380,
        onUpdate(_u, ms) {
          const v = k(ms);
          for (const d of dates) d.el.setAttribute("r", v <= 1e-3 ? d.restR : lerp(d.r, d === pick ? rMax : d.r * step, v).toFixed(3));
        },
      });
    },
  },
}
