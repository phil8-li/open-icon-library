export default {
  // 75. link-2 (two chain loops clasp inward onto the held coupling bar — true opposite of unplug!)
  "link-2": {
    rung: 1,
    motionClass: "mechanical",
    means: "chain links: two loops clasp onto the coupling bar",
    says: "The center bar holds steady while the two loops draw inward along their shared axis to latch tight, breathe briefly, and settle back.",
    whyRung: "Drawing loops inward acts out linking rather than separating, opposite to unplug (L-43, L-47, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      animateLinkCoupling(svg, ctx);
    },
  },
}
