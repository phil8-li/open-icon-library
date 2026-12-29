export default {
  // 32. clock (independent minute & hour hands turning clockwise at coupled 2:1 horological ratio)
  clock: {
    rung: 1,
    motionClass: "rotational",
    means: "a clock: its minute and hour hands sweep forward in time",
    says: "The dial holds steady while the minute hand sweeps two full turns clockwise and the hour hand turns one full turn in coupled motion.",
    whyRung: "Splitting the combined path lets minute and hour hands turn independently at distinct horological speeds onto exact rest.",
    holds: false,
    duration: 1060,
    animate(svg, ctx) {
      const handsPath = svg.querySelector("path");
      if (!handsPath) return;
      handsPath.style.opacity = "0";
      const hourEl = addExtra(svg, "path", { d: "M12 12l4 2.5", fill: "none", stroke: "currentColor" });
      const minuteEl = addExtra(svg, "path", { d: "M12 12V6", fill: "none", stroke: "currentColor" });
      const hour = wrapPart(hourEl, [12, 12]);
      const minute = wrapPart(minuteEl, [12, 12]);
      ctx.track(minute, { rotate: calmTurn(720, 1020, 0) }, 1060);
      ctx.track(hour, { rotate: calmTurn(360, 1020, 0) }, 1060);
    },
  },
}
