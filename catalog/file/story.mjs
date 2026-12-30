export default {
  // 47. file (coupled dog-ear crease morph welded to top & right sheet edges)
  file: {
    rung: 1,
    motionClass: "containers",
    means: "a document page: its corner dog-ear folds deeper",
    says: "The top-right paper corner creases smoothly deeper while staying welded to the page edges, breathes folded, and unfolds to rest.",
    whyRung: "Coupled path morphing keeps the fold attached to both edges with zero stroke distortion (L-33, L-59).",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const sheet = paths[0];
      const fold = paths[1];
      if (!sheet || !fold) return;
      const crease = breathe(2.4, { out: 220, hold: 180, back: 300, outEase: "out", backEase: "inOut" });
      ctx.morph({
        duration: 760,
        onUpdate(_, ms) {
          const d = crease(ms);
          sheet.setAttribute(
            "d",
            `M8 2.5h${(5.3 - d).toFixed(2)}c1 0 1.7.3 2.4 1L20 ${(7.8 + d).toFixed(2)}c.7.7 1 1.4 1 2.4V17c0 3-1.5 4.5-4.5 4.5h-9C4.5 21.5 3 20 3 17V7c0-3 1.5-4.5 5-4.5Z`
          );
          fold.setAttribute(
            "d",
            `M${(14 - d).toFixed(2)} 3v${(4 + d).toFixed(2)}c0 2 1 3 3 3h${(3 + d).toFixed(2)}`
          );
        },
      });
    },
  },
}
