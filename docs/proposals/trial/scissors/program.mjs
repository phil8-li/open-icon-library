export default {
  id: "scissors",
  class: "diagonal",
  parts: {
    topRing: {
      type: "circle",
      cx: 6.5,
      cy: 6,
      r: 3,
    },
    bottomRing: {
      type: "circle",
      r: 3,
      offsetFrom: { target: "topRing", anchor: "center", selfAnchor: "center", dx: 0, dy: 12 },
    },
    lowerBlade: {
      type: "line",
      from: [8.5, 8],
      to: [21, 18],
    },
    upperBlade: {
      type: "line",
      from: [8.5, 16],
      to: [21, 6],
    },
  },
  motion: {
    anchor: ["topRing", "lowerBlade"],
    actors: ["bottomRing", "upperBlade"],
    pivot: [13.5, 12],
    group: "tools",
  },
}
