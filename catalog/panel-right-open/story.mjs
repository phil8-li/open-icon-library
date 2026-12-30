export default {
  // 97. panel-right-open (mirror of panel-left-open)
  "panel-right-open": {
    rung: 1,
    motionClass: "containers",
    means: "an open right panel: it tucks outward toward collapse",
    says: "The filled right pane and its divider glide smoothly outward toward the edge on hover and restore on leave.",
    whyRung: "Mirror twin of panel-left-open (L-47, L-60).",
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
          const x = lerp(15, 18.4, k);
          divider.setAttribute("d", `M${x.toFixed(2)} 3v18`);
          fillRect.setAttribute("x", x.toFixed(2));
          fillRect.setAttribute("width", (21 - x).toFixed(2));
        },
      });
    },
  },
}
