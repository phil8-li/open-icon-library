export default {
  // 56. folder-plus (folder holds whole; inner '+' grows arm by arm)
  "folder-plus": {
    rung: 1,
    motionClass: "rotational",
    means: "a new-folder icon: its plus grows to add a folder",
    says: "The folder holds steady while the inner plus reaches outward, horizontal arm first and vertical 45 ms later, then settles.",
    whyRung: "Container holds whole while the plus grows by moving its own endpoints (constant stroke, a plus in every frame).",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      if (!paths[1]) return;
      const [vBar, hBar] = explodePath(paths[1]);
      if (!vBar || !hBar) return;
      animatePlusArms(ctx, { hBar, vBar, cx: 12, cy: 13.5, baseHalf: 3.5, peakDelta: 1.2, duration: 680 });
    },
  },
}
