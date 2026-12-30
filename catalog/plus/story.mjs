export default {
  // 109. plus (grow-to-add: arms reach outward in sequence; a plus in every frame)
  plus: {
    rung: 1,
    motionClass: "rotational",
    means: "a plus: something is added",
    says: "The horizontal arm reaches outward, the vertical answers 45 ms later, both breathe at the larger cross and settle onto exact rest.",
    whyRung: "Adding is growth: the cross grows by moving its own endpoints, staying a plus in every frame (a quarter turn would pass through a ×).",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      if (!paths[0] || !paths[1]) return;
      // paths[0]: M5 12h14 (horizontal), paths[1]: M12 5v14 (vertical)
      // Half-length read from the glyph (8u on the Instagram-direction plus, 7u before).
      const half = paths[0].getTotalLength() / 2;
      animatePlusArms(ctx, { hBar: paths[0], vBar: paths[1], cx: 12, cy: 12, baseHalf: half, peakDelta: half > 7.5 ? 1.2 : 1.5, duration: 680 });
    },
  },
}
