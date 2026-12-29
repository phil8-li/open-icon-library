export default {
  // 94. panel-left (previews its own open state: the left pane fills solid to the divider — holds on hover)
  "panel-left": {
    rung: 2,
    motionClass: "containers",
    means: "a left side panel: its pane opens",
    says: "The window and divider hold while the left pane fills solid from the outer edge to the divider — the panel-left-open state — and stays open while hovered.",
    whyRung: "The hover previews the panel's own open state (the solid pane of panel-left-open) in full flat ink, instead of a grey tonal sweep.",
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
        x: fb.x,
        y: fb.y,
        width: 0,
        height: fb.height,
        fill: "currentColor",
        stroke: "none",
        "clip-path": `url(#${clipId})`,
      });
      svg.insertBefore(pane, frame);
      const full = dx - fb.x;
      const k = settle(1, { from: 0, spring: SPRINGS.firm, within: 320 });
      ctx.morph({
        duration: 340,
        onUpdate(_, ms) {
          const w = full * Math.max(0, Math.min(1, k(ms)));
          pane.setAttribute("width", w.toFixed(2));
        },
      });
    },
  },
}
