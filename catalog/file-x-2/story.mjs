export default {
  // 51. file-x-2 (document holds whole; corner X strokes cross sequentially without rotating)
  "file-x-2": {
    rung: 3,
    motionClass: "drawing",
    means: "a rejected file: an X crossed in the bottom corner",
    says: "The corner X pulls in to a small centred X, then strikes back out stroke by stroke, and the page is pushed away from it and slides back.",
    whyRung: "A rejection acts on the file: the X strikes and the page recoils from that corner as one rigid sheet. The X always keeps its 4u centre, so it never reads as a pen or a slash.",
    holds: false,
    duration: 620,
    animate(svg, ctx) {
      const kids = [...shapeContainer(svg).children];
      if (kids.length < 4) return;
      crossFromCentre(kids[2], kids[3], ctx, { keepU: 4, duration: 620 });
      const page = wrapPart([kids[0], kids[1]], [12, 12]);
      const shove = timeline([[0, 0], [120, 0], [260, 1], [330, 1], [540, 0]]);
      ctx.track(page, { x: (ms) => -0.6 * shove(ms), y: (ms) => -0.4 * shove(ms) }, 620);
    },
  },
}
