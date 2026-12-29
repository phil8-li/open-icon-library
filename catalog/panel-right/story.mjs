export default {
  // 96. panel-right (mirror of panel-left)
  "panel-right": {
    rung: 2,
    motionClass: "containers",
    means: "a right side panel: its pane opens",
    says: "The window and divider hold while the right pane fills solid from the outer edge to the divider — the panel-right-open state — and stays open while hovered.",
    whyRung: "Mirror of panel-left: the hover previews the panel's own open state in full flat ink, instead of a grey tonal sweep.",
    holds: true,
    duration: 340,
    animate(svg, ctx) {
      const frame = svg.querySelector("rect");
      const divider = svg.querySelector("path");
      if (!frame || !divider) return;
      const fb = frame.getBBox();
      const dx = divider.getBBox().x;
      const clipId = addClipRect(svg, fb.x, fb.y, fb.width, fb.height, Number(frame.getAttribute("rx")) || 2);
      const pane = addExtra(svg, "rect", {
        x: fb.x + fb.width,
        y: fb.y,
        width: 0,
        height: fb.height,
        fill: "currentColor",
        stroke: "none",
        "clip-path": `url(#${clipId})`,
      });
      svg.insertBefore(pane, frame);
      const full = fb.x + fb.width - dx;
      const k = settle(1, { from: 0, spring: SPRINGS.firm, within: 320 });
      ctx.morph({
        duration: 340,
        onUpdate(_, ms) {
          const w = full * Math.max(0, Math.min(1, k(ms)));
          pane.setAttribute("width", w.toFixed(2));
          pane.setAttribute("x", (fb.x + fb.width - w).toFixed(2));
        },
      });
    },
  },
}
