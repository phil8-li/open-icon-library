export default {
  // 154. x (two diagonals cross sequentially without rotating)
  x: {
    rung: 3,
    motionClass: "drawing",
    means: "a close cross: two strokes cross cleanly",
    says: "Both strokes pull in to a small centred X, then strike back out to their ends, the second just after the first, without rotating.",
    whyRung: "Crossing an X is a two-stroke drawing act; growing each diagonal outward from a retained 11u centre (half size) keeps an X in every frame (no blank, no lone slash).",
    holds: false,
    duration: 600,
    animate(svg, ctx) {
      const [s1, s2] = explodePath(shapeContainer(svg).querySelector("path"));
      crossFromCentre(s1, s2, ctx, { keepU: 11, duration: 600 });
    },
  },
}
