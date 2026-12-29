export default {
  // 88. minus-circle (outer ring holds whole; inner minus dash sweeps left to right)
  "minus-circle": {
    rung: 3,
    motionClass: "drawing",
    means: "a remove circle: a minus stroke drawn inside a ring",
    says: "The outer ring holds steady while the inner minus stroke sweeps left to right and rests calmly.",
    whyRung: "Matches minus sibling class while keeping the outer ring whole (L-47, L-61).",
    holds: false,
    duration: 640,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      ctx.draw(c.children[1], { duration: 540, mode: "retract-draw", ease: "draw" });
    },
  },
}
