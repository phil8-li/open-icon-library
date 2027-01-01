// Reference icon program: archive (optical class: wide).
// Matches catalog/archive/icon.svg at 16, 24, and 96 px via declarative touches, alignedWith, clearOf, and soft corners.

export default {
  id: "archive",
  class: "wide",
  parts: {
    lid: {
      type: "rect",
      y: 3,
      width: 20,
      height: 5,
      rx: 1.5,
      centeredOn: { target: "canvas", axis: "x" },
    },
    body: {
      type: "polyline",
      points: [
        [4, 0],
        [4, 13],
        [20, 13],
        [20, 0],
      ],
      radius: 3,
      softCorners: true,
      touches: { target: "lid", at: "bottom", selfAnchor: "top" },
    },
    slot: {
      type: "line",
      length: 4,
      angleDeg: 0,
      centeredOn: { target: "body", axis: "x" },
      clearOf: { target: "lid", side: "bottom", gap: 2.5 },
    },
  },
  motion: {
    anchor: ["body", "slot"],
    actors: ["lid"],
    pivot: "lid.bottomLeft",
    group: "containers",
  },
}
