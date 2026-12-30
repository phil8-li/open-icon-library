export default {
  // 175. task-selection-check (24x24 checkmark normalized left-to-right with calligraphic cadence)
  "task-selection-check": {
    rung: 3,
    motionClass: "drawing",
    means: "a selection checkmark: a crisp left-to-right confirmation tick",
    says: "The checkmark's long stroke draws back toward the corner while the short downstroke and part of the rise stay, pauses, and strikes up again to the tip.",
    whyRung: "Matches check and task-inline-check; the stroke is redrawn in writing order (left to right) and keeps 78% of its length (rise taller than the downstroke), so it is a tick, never a chevron, in every frame.",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const p = svg.querySelector("path");
      if (!p) return;
      // Original path draws right-to-left (m20 6-11 11-5-5); draw left-to-right on stage, rest restores exact original SVG
      const rest = p.getAttribute("d");
      p.setAttribute("d", "M4 12l5 5L20 6");
      ctx.cleanups.push(() => p.setAttribute("d", rest));
      tickCheckStroke(p, ctx, { duration: 620, cornerRatio: 0.78 });
      // Frame 0 and the settled tail show the original path itself (same length, so the dash still fits).
      ctx.morph({
        duration: 640,
        onUpdate(_u, ms) {
          p.setAttribute("d", ms <= 0 || ms >= 600 ? rest : "M4 12l5 5L20 6");
        },
      });
    },
  },
}
