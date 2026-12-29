export default {
  // 25. circle-check
  "circle-check": {
    rung: 3,
    motionClass: "drawing",
    means: "a checked circle: confirmation ticked inside",
    says: "The circle holds whole while the checkmark's tip draws back partway (the downstroke, turn and most of the rise stay, so it never reads as a chevron or clock hands), pauses, and strikes up again to the tip.",
    whyRung: "Ticking a checkmark is a drawing act; re-striking only the tip keeps a legible tick inside the ring in every frame (check family voice). The change is small because the ring, which must hold still, is most of the ink.",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const checkEl = [...c.children].filter((el) => el.tagName.toLowerCase() === "path").pop();
      if (!checkEl) return;
      tickRestrike(checkEl, ctx, { duration: 620, keepRatio: 0.7 });
    },
  },
}
