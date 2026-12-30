export default {
  // 148. upload-cloud (cloud holds steady; upward arrow rises smoothly into the cloud canopy)
  "upload-cloud": {
    rung: 1,
    motionClass: "directional",
    means: "cloud upload: the arrow rises into the cloud",
    says: "The cloud holds steady while the upward arrow rises smoothly into its canopy, breathes calmly, and springs home.",
    whyRung: "Cloud holds steady while the arrow rises cleanly into the canopy with shaft follow-through and zero wind-up.",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const orig = svg.querySelector("path");
      if (!orig) return;
      const [, shaft, head] = explodePath(orig);
      if (!shaft || !head) return;
      // Read the shaft from the glyph itself: bottom end and arrow tip (top end).
      const L = shaft.getTotalLength();
      const a = shaft.getPointAtLength(0);
      const b = shaft.getPointAtLength(L);
      const [bottom, top] = a.y > b.y ? [a, b] : [b, a];
      // Tip rises 3u into the canopy (crown ink at y=2), shaft tail follows 28 ms behind.
      const { tip, tail } = followPair(-3.0, { out: 165, hold: 155, lag: 28 });
      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shaft.setAttribute("d", `M${f2(bottom.x)} ${f2(bottom.y + dTail)} V${f2(top.y + dTip)}`);
          head.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(0px, ${f2(dTip)}px)`;
        },
      });
    },
  },
}
