// Reference icon program: ellipsis (optical class: sparse).
// Matches catalog/ellipsis/icon.svg at 16, 24, and 96 px via declarative centeredOn and clearOf relations.

export default {
  id: "ellipsis",
  class: "sparse",
  parts: {
    dotLeft: {
      type: "circle",
      r: 1.8,
      fill: "currentColor",
      stroke: "none",
      centeredOn: { target: "dotCenter", axis: "y" },
      clearOf: { target: "dotCenter", side: "left", gap: 4.4 },
    },
    dotCenter: {
      type: "circle",
      r: 1.8,
      fill: "currentColor",
      stroke: "none",
      centeredOn: "canvas",
    },
    dotRight: {
      type: "circle",
      r: 1.8,
      fill: "currentColor",
      stroke: "none",
      centeredOn: { target: "dotCenter", axis: "y" },
      clearOf: { target: "dotCenter", side: "right", gap: 4.4 },
    },
  },
  motion: {
    anchor: "dotCenter",
    actors: ["dotLeft", "dotCenter", "dotRight"],
    pivot: "dotCenter.center",
    group: "signals",
  },
}
