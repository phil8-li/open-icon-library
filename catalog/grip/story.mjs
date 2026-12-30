export default {
  // 162. grip (6-dot drag handle pinches slightly inward to grip, lifts upward to reorder, and seats firmly back)
  grip: {
    rung: 1,
    motionClass: "mechanical",
    means: "a drag grip: six dots pinch slightly and lift to reorder",
    says: "The two dot columns pinch slightly inward to grip, lift smoothly upward as one handle, breathe lifted, and seat firmly back.",
    whyRung: "Pinching before lifting acts out grabbing and dragging a physical handle instead of a generic wave (L-59, L-61, L-62).",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const dots = [...svg.querySelectorAll("circle")];
      const leftCol = wrapPart(dots.slice(0, 3), [9, 12]);
      const rightCol = wrapPart(dots.slice(3, 6), [15, 12]);
      ctx.track(
        leftCol,
        {
          x: lunge(0.7, { at: 0, anticipate: 0, out: 130, hold: 200, ease: "out", spring: SPRINGS.home }),
          y: lunge(-2.4, { at: 30, anticipate: 0, out: 160, hold: 155, ease: "out", spring: SPRINGS.firm }),
        },
        780
      );
      ctx.track(
        rightCol,
        {
          x: lunge(-0.7, { at: 0, anticipate: 0, out: 130, hold: 200, ease: "out", spring: SPRINGS.home }),
          y: lunge(-2.4, { at: 30, anticipate: 0, out: 160, hold: 155, ease: "out", spring: SPRINGS.firm }),
        },
        780
      );
    },
  },
}
