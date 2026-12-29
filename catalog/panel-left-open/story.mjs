export default {
  // 95. panel-left-open (filled left pane and divider tuck smoothly inward toward collapse — holds)
  "panel-left-open": {
    rung: 1,
    motionClass: "containers",
    means: "an open left panel: it tucks inward toward collapse",
    says: "The filled left pane and its divider glide smoothly inward toward the edge on hover and restore on leave.",
    whyRung: "Exact opposite action of panel-left (L-47, L-60).",
    holds: true,
    duration: 320,
    animate(svg, ctx) {
      const divider = svg.querySelector("path");
      const rects = [...svg.querySelectorAll("rect")];
      const fillRect = rects[1];
      if (!divider || !fillRect) return;
      const easeClose = settle(1, { from: 0, spring: SPRINGS.firm, within: 320 });
      ctx.morph({
        duration: 320,
        onUpdate(_, ms) {
          const k = Math.max(0, easeClose(ms));
          const x = lerp(9, 5.6, k);
          divider.setAttribute("d", `M${x.toFixed(2)} 3v18`);
          fillRect.setAttribute("width", (x - 3).toFixed(2));
        },
      });
    },
  },
}
