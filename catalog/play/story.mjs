export default {
  // 107. play (triangle launches forward as pure-flat ink sweeps left-to-right across its interior)
  play: {
    rung: 1,
    motionClass: "tools",
    means: "a play button: playback engages and advances forward",
    says: "The play triangle nudges forward as flat ink fills it from the back edge, pauses full at the peak, and springs home as the fill runs out ahead.",
    whyRung: "An immediate forward nudge (L-43) paired with a flat interior fill sweep tells playback engagement at a glance (L-59).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      animatePlayFill(svg, ctx, { select: (c) => c.querySelector("path"), travel: 1.6, duration: 720 });
    },
  },
}
