// Reference icon program: square (optical class: square).
// Matches catalog/square/icon.svg at 16, 24, and 96 px without touching released catalog files.

export default {
  id: "square",
  class: "square",
  parts: {
    frame: {
      type: "rect",
      width: 18,
      height: 18,
      rx: 4,
      centeredOn: "canvas",
    },
  },
  motion: {
    anchor: "frame",
    actors: ["frame"],
    pivot: "frame.center",
    group: "containers",
  },
}
