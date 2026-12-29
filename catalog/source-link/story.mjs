export default {
  // 169. source-link (sibling of link-2 — direct local helper, zero circular import)
  "source-link": {
    rung: 1,
    motionClass: "mechanical",
    means: "a linked source: two chain loops clasp onto the coupling bar",
    says: "The center bar holds steady while the two loops draw inward along their shared axis to latch tight, breathe briefly, and settle back.",
    whyRung: "Matches link-2 sibling class directly with inward coupling motion (L-43, L-47, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      animateLinkCoupling(svg, ctx);
    },
  },
}
