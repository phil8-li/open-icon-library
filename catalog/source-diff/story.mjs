export default {
  // 167. source-diff (sibling of file-code-2 — direct local helper, zero circular import)
  "source-diff": {
    rung: 1,
    motionClass: "mechanical",
    means: "a code diff source: brackets open beside the page",
    says: "The document holds while the left and right code brackets expand outward, breathe open, and spring back.",
    whyRung: "Matches file-code-2 and code-2 sibling class with zero wrong-way anticipation (L-43, L-47, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      animateFileCodeBrackets(svg, ctx);
    },
  },
}
