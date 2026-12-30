export default {
  // 121. share (tray holds steady; upward arrow lifts cleanly out of tray — exact opposite of mac-app-download)
  share: {
    rung: 1,
    motionClass: "directional",
    means: "a share tray: the arrow lifts out to share",
    says: "The open tray holds steady while the upward arrow lifts and its shaft draws up out of the tray, breathes at the top, and springs back.",
    whyRung: "Tray holds steady while arrow lifts out along its vector — exact opposite of mac-app-download (L-43, L-47, L-52, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [shaft, head] = [...c.children].filter((el) => el.tagName.toLowerCase() === "path");
      if (!shaft || !head) return;
      // Read the shaft from the glyph: tip (top end) and tail (bottom end, inside the tray).
      const L = shaft.getTotalLength();
      const a = shaft.getPointAtLength(0);
      const b = shaft.getPointAtLength(L);
      const [top, bottom] = a.y < b.y ? [a, b] : [b, a];
      // The tip can only rise ~1u (its cap sits 1u below the top edge), so the lift is told by the
      // shaft: its tail retracts 3u up out of the tray 28 ms behind the tip.
      const rise = -Math.max(0, Math.min(1, top.y - 2));
      const { tip } = followPair(rise, { out: 165, hold: 155, lag: 28 });
      const { tail } = followPair(-3, { out: 165, hold: 155, lag: 28 });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shaft.setAttribute("d", `M${f2(top.x)} ${f2(top.y + dTip)} V${f2(bottom.y + dTail)}`);
          head.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(0px, ${f2(dTip)}px)`;
        },
      });
    },
  },
}
