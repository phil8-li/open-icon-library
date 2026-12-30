export default {
  // 8. bar-chart-3 (baseline held, 3 bars rise sequentially bottom-to-top, L-19/L-24/L-36/L-61)
  "bar-chart-3": {
    rung: 1,
    motionClass: "drawing",
    means: "a bar chart: its values update",
    says: "The baseline holds steady while each bar dips toward it and climbs back to its value, left to right, settling calmly.",
    whyRung: "Each bar rises whole from behind a static clip along the baseline at constant stroke weight (L-19, L-33, L-36).",
    holds: false,
    duration: 840,
    animate: animateBarChart3,
  },
}
