export default {
  // 31. clipboard-check — checkmark ticks onto the board, then the metal top clip snaps down gently to clamp it (L-35)
  "clipboard-check": {
    rung: 3,
    motionClass: "drawing",
    means: "a checklist board: an item is checked off",
    says: "The checkmark re-strikes its rise on the board, then the top clip presses down 0.9u, holds, and lifts back to clamp the completed page.",
    whyRung: "The drawing beat comes first (re-striking the rise, never blank), then the clip's bounded press confirms completion and lands exactly on rest.",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      const clipEl = kids.find((el) => el.tagName.toLowerCase() === "rect");
      const checkEl = kids.filter((el) => el.tagName.toLowerCase() === "path").pop();
      if (checkEl) tickRestrike(checkEl, ctx, { duration: 600, keepRatio: 0.7 });
      if (clipEl) {
        const b = clipEl.getBBox();
        const clip = wrapPart(clipEl, [b.x + b.width / 2, b.y + b.height / 2]);
        ctx.track(clip, { y: timeline([[0, 0], [410, 0], [510, 0.9, "out"], [570, 0.9], [735, 0, "inOut"]]) }, 780);
      }
    },
  },
}
