export default {
  // 34. columns-2 (column divider slides cleanly to resize panes, welded to horizontal split)
  "columns-2": {
    rung: 1,
    motionClass: "containers",
    means: "two columns: the pane divider adjusts width",
    says: "The outer frame holds while the vertical divider slides right with its attached split, pauses at the wider layout, and springs home.",
    whyRung: "Morphing the split path directly keeps both dividers welded at constant stroke weight (L-33, L-61).",
    holds: false,
    duration: 800,
    animate(svg, ctx) {
      const orig = svg.querySelector("path");
      if (!orig) return;
      const track = lunge(4.2, { anticipate: 0, out: 200, hold: 180, ease: "out", spring: SPRINGS.home });
      ctx.morph({
        duration: 800,
        onUpdate(_, ms) {
          const x = (10 + track(ms)).toFixed(2);
          orig.setAttribute("d", `M${x} 2v20M${x} 12H22`);
        },
      });
    },
  },
}
