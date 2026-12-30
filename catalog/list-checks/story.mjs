export default {
  // 76. list-checks (each check ticks calligraphically, triggering its paired task line to nudge cleanly into place)
  "list-checks": {
    rung: 3,
    motionClass: "drawing",
    means: "a checklist: tasks get ticked off in order",
    says: "The first checkmark ticks and its row confirms, followed by the second checkmark and row settling calmly.",
    whyRung: "Couples calligraphic sequential checkmarks with subtle per-row confirmation nudges so the story reads strongly beside neighboring icons (L-52, L-57, L-61).",
    holds: false,
    duration: 820,
    animate(svg, ctx) {
      const [check1, line1, check2, line2] = explodePath(svg.querySelector("path"));
      tickCheckStroke(check1, ctx, { duration: 400, delay: 0, cornerRatio: 0.315 });
      tickCheckStroke(check2, ctx, { duration: 400, delay: 200, cornerRatio: 0.315 });

      if (line1) {
        line1.style.transformBox = "view-box";
        line1.style.transformOrigin = "10px 7px";
        ctx.track(
          line1,
          { x: lunge(1.2, { at: 210, anticipate: 0, out: 120, hold: 100, spring: SPRINGS.firm }) },
          820
        );
      }
      if (line2) {
        line2.style.transformBox = "view-box";
        line2.style.transformOrigin = "10px 16px";
        ctx.track(
          line2,
          { x: lunge(1.2, { at: 410, anticipate: 0, out: 120, hold: 100, spring: SPRINGS.firm }) },
          820
        );
      }
    },
  },
}
