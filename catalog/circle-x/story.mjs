export default {
  // 29. circle-x (outer ring holds; two X diagonals cross sequentially without rotating)
  "circle-x": {
    rung: 3,
    motionClass: "drawing",
    means: "a cancel circle: an X crossed inside a ring",
    says: "The outer ring holds whole while both X strokes pull in to a small centred X, then strike back out to the ring one after the other.",
    whyRung: "Crossing an X is a decisive two-stroke drawing act; growing each diagonal outward from a retained 5u centre keeps a readable X in every frame (no detached flecks, no blank).",
    holds: false,
    duration: 600,
    animate(svg, ctx) {
      const [s1, s2] = explodePath(shapeContainer(svg).querySelector("path"));
      crossFromCentre(s1, s2, ctx, { keepU: 5, duration: 600 });
    },
  },
}
