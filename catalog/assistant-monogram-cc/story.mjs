export default {
  // 155. assistant-monogram-cc — paired C letters open in a conversational call-and-response beat and spring back into lockup
  "assistant-monogram-cc": {
    rung: 1,
    motionClass: "signals",
    means: "a CC assistant monogram: paired letters respond together",
    says: "The left C opens slightly with a gentle tilt and the right C echoes 65 ms later before both spring cleanly back into lockup.",
    whyRung: "Two distinct filled letter shapes converse as physical peers with zero stroke scaling (L-52, L-61).",
    holds: false,
    duration: 760,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const leftC = wrapPart(c.children[0], [7, 12]);
      const rightC = wrapPart(c.children[1], [17.6, 12]);
      ctx.track(
        leftC,
        {
          x: lunge(-1.1, { at: 0, anticipate: 0, out: 150, hold: 110, ease: "out", spring: SPRINGS.brisk }),
          rotate: lunge(-7, { at: 0, anticipate: 0, out: 150, hold: 110, ease: "out", spring: SPRINGS.brisk }),
        },
        760
      );
      ctx.track(
        rightC,
        {
          x: lunge(1.1, { at: 65, anticipate: 0, out: 150, hold: 110, ease: "out", spring: SPRINGS.brisk }),
          rotate: lunge(7, { at: 65, anticipate: 0, out: 150, hold: 110, ease: "out", spring: SPRINGS.brisk }),
        },
        760
      );
    },
  },
}
