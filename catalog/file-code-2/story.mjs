export default {
  // 48. file-code-2 (file holds; < and > brackets open cleanly with apex breath)
  "file-code-2": {
    rung: 1,
    motionClass: "mechanical",
    means: "a code file: brackets open beside the page",
    says: "The document holds while the left and right code brackets expand outward, breathe open, and spring back.",
    whyRung: "Matches code-2 sibling class with zero wrong-way anticipation (L-43, L-47, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      animateFileCodeBrackets(svg, ctx);
    },
  },
}
