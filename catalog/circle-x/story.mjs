export default {
  // 29. circle-x (outer ring holds; two X diagonals cross sequentially without rotating)
  "circle-x": {
    rung: 3,
    motionClass: "drawing",
    means: "a cancel circle: an X crossed inside a ring",
    says: "Both X strokes pull in to a small centred X, then strike back out one after the other, and each blow pushes the ring down its own diagonal.",
    whyRung: "Crossing something out takes two strokes. The ring is what is struck: it gives way along each stroke and comes back, and a readable 5u X stays in every frame.",
    holds: false,
    duration: 620,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const ringEl = c.querySelector("circle");
      const [s1, s2] = explodePath(c.querySelector("path"));
      crossFromCentre(s1, s2, ctx, { keepU: 5, duration: 620 });
      if (!ringEl) return;
      const ring = wrapPart(ringEl, [12, 12]);
      ctx.track(
        ring,
        {
          x: timeline([[0, 0], [130, 0], [240, 0.5], [350, -0.5], [530, 0]]),
          y: timeline([[0, 0], [130, 0], [240, 0.5], [350, 0.5], [530, 0]]),
        },
        620
      );
    },
  },
}
