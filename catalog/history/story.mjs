export default {
  // 65. history (the arrow steps back counter-clockwise while the minute hand rewinds a full turn)
  history: {
    rung: 1,
    motionClass: "rotational",
    means: "a history clock: time rewinds counter-clockwise",
    says: "The circular arrow steps back counter-clockwise with a calm breath while the minute hand rewinds one full turn and the hour hand eases back an hour.",
    whyRung: "Rewinding the clock hands is the meaning; the arrow's short counter-clockwise step names the direction without spinning the whole glyph.",
    holds: false,
    duration: 900,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [arc, head, handsPath] = [...c.children].filter((el) => el.tagName.toLowerCase() === "path");
      if (!arc || !head || !handsPath) return;
      const outer = wrapPart([arc, head], [12, 12]);
      // Split the hands at the clock centre, reading both tips from the glyph's own path.
      const L = handsPath.getTotalLength();
      const a = handsPath.getPointAtLength(0);
      const b = handsPath.getPointAtLength(L);
      const [minTip, hourTip] = Math.hypot(a.x - 12, a.y - 12) >= Math.hypot(b.x - 12, b.y - 12) ? [a, b] : [b, a];
      handsPath.style.opacity = "0";
      const minuteEl = addExtra(c, "path", { d: `M12 12L${f2(minTip.x)} ${f2(minTip.y)}`, fill: "none", stroke: "currentColor" });
      const hourEl = addExtra(c, "path", { d: `M12 12L${f2(hourTip.x)} ${f2(hourTip.y)}`, fill: "none", stroke: "currentColor" });
      const minute = wrapPart(minuteEl, [12, 12]);
      const hour = wrapPart(hourEl, [12, 12]);
      ctx.track(minute, { rotate: calmTurn(-360, 820, 0) }, 900);
      ctx.track(hour, { rotate: breathe(-30, { out: 300, hold: 120, back: 380, outEase: "out", backEase: "inOut" }) }, 900);
      // -24° keeps the arrowhead's corner cap inside the viewBox (it sits 11.7u from the centre).
      ctx.track(outer, { rotate: lunge(-24, { anticipate: 0, out: 200, hold: 160, ease: "out", spring: SPRINGS.soft, backWithin: 420 }) }, 900);
    },
  },
}
