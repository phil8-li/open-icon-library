export default {
  // 135. square-plus (frame holds; inner '+' grows arm by arm)
  "square-plus": {
    rung: 1,
    motionClass: "rotational",
    means: "a framed add button: the inner plus grows inside its square",
    says: "The outer square holds steady while the inner plus reaches outward arm by arm and settles onto exact rest.",
    whyRung: "Frame holds whole while the plus shares the class's grow-to-add move at constant stroke weight.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      if (!paths[0] || !paths[1]) return;
      // paths[0]: M8 12h8 (horizontal), paths[1]: M12 8v8 (vertical)
      animatePlusArms(ctx, { hBar: paths[0], vBar: paths[1], cx: 12, cy: 12, baseHalf: 4, peakDelta: 1.4, duration: 680 });
    },
  },
}
