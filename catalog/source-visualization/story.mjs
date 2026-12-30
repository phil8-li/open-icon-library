export default {
  // 170. source-visualization (bar chart sibling, direct local helper — no circular import)
  "source-visualization": {
    rung: 1,
    motionClass: "drawing",
    means: "a visualization source: its values update",
    says: "The baseline holds steady while each bar dips toward it and climbs back to its value, left to right, settling calmly.",
    whyRung: "Matches bar-chart-3 and source-dashboard siblings with identical bar geometry (L-19, L-36, L-47).",
    holds: false,
    duration: 840,
    animate: animateBarChart3,
  },
}
