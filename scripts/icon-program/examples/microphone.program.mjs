// Reference icon program: microphone (optical class: tall).
// Matches catalog/microphone/icon.svg at 16, 24, and 96 px via declarative touches & clearOf relations.
// Declaration order (stem -> cradle -> capsule) preserves element order for animation stories.

export default {
  id: "microphone",
  class: "tall",
  parts: {
    stem: {
      type: "line",
      length: 3,
      angleDeg: 90,
      touches: { target: "cradle", at: "bottom", selfAnchor: "top" },
    },
    cradle: {
      type: "arc",
      startDeg: 0,
      endDeg: 180,
      arms: 1,
      clearOf: { target: "capsule", side: "radial", gap: 2 },
    },
    capsule: {
      type: "rect",
      y: 3,
      width: 6,
      height: 11,
      rx: 3,
      centeredOn: { target: "canvas", axis: "x" },
    },
  },
  motion: {
    anchor: ["stem", "cradle"],
    actors: ["capsule"],
    pivot: "capsule.center",
    group: "signals",
  },
}
