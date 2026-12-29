export default {
  // 80. mac-app-download (20x20 viewBox: bottom tray holds steady; arrow drops to kiss the tray)
  "mac-app-download": {
    rung: 1,
    motionClass: "directional",
    means: "a download tray: the arrow drops into the tray",
    says: "The bottom tray holds steady while the arrow drops down toward it, pauses calmly, and springs back.",
    whyRung: "Tray holds steady while the arrow drops along its vertical clearance with zero wind-up; endpoints read from the glyph.",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const path = svg.querySelector("path");
      if (!path) return;
      const parts = explodePath(path);
      if (parts.length < 3) return;
      const boxes = parts.map((p) => p.getBBox());
      // tray = widest horizontal part, shaft = tallest, head = the rest
      const tray = parts[boxes.reduce((m, b, i) => (b.width > boxes[m].width && b.height < 0.5 ? i : m), 0)];
      const shaft = parts[boxes.reduce((m, b, i) => (b.height > boxes[m].height && b.width < 0.5 ? i : m), 0)];
      const heads = parts.filter((p) => p !== tray && p !== shaft);
      const sb = shaft.getBBox();
      const tb = tray.getBBox();
      // Drop until 1.25u of white remains between the arrow tip's cap and the tray's stroke.
      const dist = Math.max(0.5, tb.y - (sb.y + sb.height) - 2 - 1.25);
      const { tip, tail } = followPair(dist, { out: 165, hold: 155, lag: 26 });
      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shaft.setAttribute("d", `M${f2(sb.x)} ${f2(sb.y + dTail)}V${f2(sb.y + sb.height + dTip)}`);
          for (const h of heads) h.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(0px, ${f2(dTip)}px)`;
        },
      });
    },
  },
}
