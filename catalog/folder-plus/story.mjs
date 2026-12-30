export default {
  // 56. folder-plus (folder holds whole; inner '+' grows arm by arm)
  "folder-plus": {
    rung: 1,
    motionClass: "rotational",
    means: "a new-folder icon: its plus grows to add a folder",
    says: "The plus spreads its arms and sinks into the folder, and the folder settles under the new weight 35 ms later before both come back up.",
    whyRung: "Adding to a container is felt by the container: the plus drives, the folder answers as one rigid part. The arms grow by their endpoints, so it is a plus in every frame.",
    holds: false,
    duration: 680,
    animate(svg, ctx) {
      const [folderEl, plusEl] = [...svg.querySelectorAll("path")];
      if (!folderEl || !plusEl) return;
      const [vBar, hBar] = explodePath(plusEl);
      if (!vBar || !hBar) return;
      const folder = wrapPart(folderEl, [12, 12]);
      const plus = wrapPart([vBar, hBar], [12, 13.5]);
      // The upright arm grows only 0.3u: the folder's top edge is 1u away.
      animatePlusArms(ctx, { hBar, vBar, cx: 12, cy: 13.5, baseHalf: 3.5, peakDelta: 1.5, peakDeltaV: 0.3, duration: 680 });
      ctx.track(plus, { y: keys([[0, 0], [140, 1.1], [230, 1.1], [430, 0]], "inOut") }, 680);
      ctx.track(folder, { y: keys([[0, 0], [35, 0], [175, 0.5], [245, 0.5], [480, 0]], "inOut") }, 680);
    },
  },
}
