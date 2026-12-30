export default {
  "pin-off": {
    rung: 1,
    motionClass: "mechanical",
    means: "an unpin tack: the pin pulls straight out",
    says: "The slash holds steady while the thumbtack pulls firmly right—opposite of pinning—breathes briefly, and returns.",
    whyRung: "Pulling right with zero wrong-way wind-up makes unpinning the unmistakable opposite of pin (L-43, L-47).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const pinBody = wrapPart([paths[0], paths[1]], [12, 12]);
      // the tack's head reaches x21.5 (ink 22.5): a 1.4u pull keeps it inside the viewBox
      ctx.track(pinBody, { x: lunge(1.4, { anticipate: 0, out: 180, hold: 150, ease: "inOut", spring: SPRINGS.home }) }, 740);
    },
  },
}
