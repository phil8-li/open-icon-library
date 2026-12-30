export default {
  // 32. clock (independent minute & hour hands turning clockwise at coupled 2:1 horological ratio)
  clock: {
    rung: 1,
    motionClass: "rotational",
    means: "a clock: its minute and hour hands sweep forward in time",
    says: "The dial holds while the minute hand runs one full hour and lands on twelve; on that beat the hour hand steps one hour forward, 30 degrees, and drops back into place.",
    whyRung: "The two hands of a clock are geared: the minute hand drives a whole turn onto its own rest, and the hour hand answers with one hour's step.",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const handsPath = svg.querySelector("path");
      if (!handsPath) return;
      handsPath.style.opacity = "0";
      const hourEl = addExtra(svg, "path", { d: "M12 12l4 2.5", fill: "none", stroke: "currentColor" });
      const minuteEl = addExtra(svg, "path", { d: "M12 12V6", fill: "none", stroke: "currentColor" });
      const hour = wrapPart(hourEl, [12, 12]);
      const minute = wrapPart(minuteEl, [12, 12]);
      ctx.track(minute, { rotate: keys([[0, 0], [600, 360]], "soft") }, 780);
      ctx.track(hour, { rotate: keys([[0, 0], [470, 0], [570, 30], [610, 30], [750, 0]], "inOut") }, 780);
    },
  },
}
