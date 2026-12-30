export default {
  // 59. git-fork (stem grows bottom-to-top, splits symmetrically into left & right arms + twin commit dot pulse)
  "git-fork": {
    rung: 2,
    motionClass: "drawing",
    means: "a repository fork: one trunk splits symmetrically upward into two branches",
    says: "All three nodes hold whole while the stem rises from the root, splits symmetrically into both arms, and lights both fork heads.",
    whyRung: "Rebuilds the reversed SVG path into true bottom-to-top stem and mirrored fork arms (L-09, L-36), finishing with synchronized flat commit pulses (L-47, L-59, L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const origPath = svg.querySelector("path");
      if (!origPath) return;
      origPath.style.opacity = "0";

      // True bottom-to-top geometry, pixel-identical to M6 7v2c0 3 2 3 6 3s6 0 6-3V7M12 12v5
      // or, for the 16 px master, to M5 8v1c0 3 1 4 4 4h6c3 0 4-1 4-4V8M12 13v3
      const small = (origPath.getAttribute("d") || "").startsWith("M5 ");
      const stem = addExtra(svg, "path", { d: small ? "M12 16V13" : "M12 17V12", fill: "none", stroke: "currentColor" });
      const leftArm = addExtra(svg, "path", {
        d: small ? "M12 13H9C6 13 5 12 5 9V8" : "M12 12C8 12 6 12 6 9V7",
        fill: "none",
        stroke: "currentColor",
      });
      const rightArm = addExtra(svg, "path", {
        d: small ? "M12 13H15C18 13 19 12 19 9V8" : "M12 12C16 12 18 12 18 9V7",
        fill: "none",
        stroke: "currentColor",
      });

      ctx.draw(stem, { duration: 280, delay: 0, mode: "retract-draw", ease: "draw" });
      ctx.draw(leftArm, { duration: 380, delay: 140, mode: "retract-draw", ease: "draw" });
      ctx.draw(rightArm, { duration: 380, delay: 140, mode: "retract-draw", ease: "draw" });
      pulseNodeDot(svg, small ? 5 : 6, 5, 1.15, ctx, { at: 430, out: 100, hold: 150, back: 150, duration: 840 });
      pulseNodeDot(svg, small ? 19 : 18, 5, 1.15, ctx, { at: 430, out: 100, hold: 150, back: 150, duration: 840 });
    },
  },
}
