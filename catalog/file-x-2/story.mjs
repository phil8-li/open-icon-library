export default {
  // 51. file-x-2 (document holds whole; corner X strokes cross sequentially without rotating)
  "file-x-2": {
    rung: 3,
    motionClass: "drawing",
    means: "a rejected file: an X crossed in the bottom corner",
    says: "The document page holds whole while the corner X pulls in to a small centred X, then each stroke strikes back out to its ends in turn.",
    whyRung: "Matches circle-x: each diagonal grows outward from a retained 4u centre, so the corner always reads as an X, never a pen or a detached slash.",
    holds: false,
    duration: 600,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const kids = [...c.children];
      crossFromCentre(kids[2], kids[3], ctx, { keepU: 4, duration: 600 });
    },
  },
}
