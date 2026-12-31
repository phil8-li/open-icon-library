export default {
  redo: {
    rung: 1,
    motionClass: "rotational",
    means: "a redo arrow: advance one step again",
    says: "The open arrow ticks clockwise by one notch, holds there and springs back to its starting point.",
    whyRung: "The arc and head advance together about the arc's centre. A short step, not a full refresh turn.",
    holds: false,
    duration: 660,
    animate(svg, ctx) {
      const [arc, head] = shapeContainer(svg).querySelectorAll("path");
      if (!arc || !head) throw new Error("Expected a redo arc and arrowhead");
      const arrow = wrapPart([arc, head], [12, 12]);
      const rotate = keys([[0, 0], [220, 18], [340, 18], [540, -3], [660, 0]], "inOut");
      ctx.track(arrow, { rotate }, 660);
    },
  },
}
