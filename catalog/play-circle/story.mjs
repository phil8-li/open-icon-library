export default {
  // 108. play-circle (matched sibling of play: outer ring holds steady while inner triangle launches with flat ink sweep)
  "play-circle": {
    rung: 1,
    motionClass: "tools",
    means: "a framed play button: playback engages inside the ring",
    says: "The outer ring holds steady while the inner play triangle nudges right, fills with flat ink from its back edge, and springs home as the fill runs out ahead.",
    whyRung: "Matches play sibling exactly (L-47) with zero wrong-way wind-up (L-43) while holding the frame steady (L-30).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      animatePlayFill(svg, ctx, { select: (c) => c.children[0], travel: 1.6, duration: 720 });
    },
  },
}
