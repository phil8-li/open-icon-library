export default {
  // 139. target (4 crosshair ticks cinch inward and lock a crisp flat bullseye dot at dead center; holds while hovered)
  target: {
    rung: 2,
    motionClass: "mechanical",
    means: "a reticle target: four crosshairs cinch inward to lock on center",
    says: "The outer ring holds while all four crosshair ticks drive inward and lock a flat bullseye dot at dead center while hovered.",
    whyRung: "Inward crosshairs plus a crisp flat center lock dot convey target acquisition cleanly and hold on hover (L-14, L-43, L-59).",
    holds: true,
    duration: 340,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      // [1] right, [2] left, [3] top, [4] bottom
      const ticks = [
        [c.children[1], -2.4, 0, [20, 12]],
        [c.children[2], 2.4, 0, [4, 12]],
        [c.children[3], 0, 2.4, [12, 4]],
        [c.children[4], 0, -2.4, [12, 20]],
      ];
      for (const [el, dx, dy, orig] of ticks) {
        const g = wrapPart(el, orig);
        const tracks = {};
        if (dx) tracks.x = go(dx, { dur: 250, ease: "spring", spring: SPRINGS.firm });
        if (dy) tracks.y = go(dy, { dur: 250, ease: "spring", spring: SPRINGS.firm });
        ctx.track(g, tracks, 340);
      }

      const bullseye = addExtra(c, "circle", {
        cx: "12",
        cy: "12",
        r: "0",
        fill: "currentColor",
        stroke: "none",
        opacity: "0",
      });
      ctx.morph({
        duration: 340,
        onUpdate(_, ms) {
          const k = EASES.out(clamp01((ms - 75) / 165));
          if (k <= 0.01) {
            bullseye.style.opacity = "0";
            bullseye.setAttribute("r", "0");
          } else {
            bullseye.style.opacity = "1";
            bullseye.setAttribute("r", (1.25 * k).toFixed(2));
          }
        },
      });
    },
  },
}
