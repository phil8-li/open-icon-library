export default {
  // 41. corner-up-left (undo: vertical rise anchors while the top arm and arrowhead step back left)
  "corner-up-left": {
    rung: 1,
    motionClass: "directional",
    means: "an undo arrow: it steps back to the left",
    says: "The vertical stem holds anchored while the top arm and arrowhead drive left, breathe calmly, and spring back: the mirror of corner-down-left.",
    whyRung: "Anchoring the stem and bend separates the rise from the active return stroke; the exact vertical mirror of corner-down-left.",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [head, track] = [...c.children].filter((el) => el.tagName.toLowerCase() === "path");
      if (!head || !track) return;
      // Tip at x4 (ink x3): -2.2u leaves 0.8u of margin.
      const drive = lunge(-2.2, { anticipate: 0, out: 165, hold: 150, ease: "out", spring: SPRINGS.home });
      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          const dx = drive(ms);
          track.setAttribute("d", `M20 20v-7a4 4 0 0 0-4-4H${f2(4 + dx)}`);
          head.style.transform = Math.abs(dx) < 1e-3 ? "" : `translate(${f2(dx)}px, 0px)`;
        },
      });
    },
  },
}
