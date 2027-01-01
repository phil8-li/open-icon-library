// Reference icon program: pencil (optical class: diagonal).
// Matches catalog/pencil/icon.svg at 16, 24, and 96 px via declarative barrel geometry and offsetFrom ferrule.

export default {
  id: "pencil",
  class: "diagonal",
  grid: "relaxed",
  parts: {
    body: {
      type: "barrel",
      tip: [3, 21],
      length: 15 * Math.SQRT2 + 2.6,
      width: 5.2,
      tipLength: 3.54 * Math.SQRT2,
      angleDeg: -45,
    },
    ferrule: {
      type: "line",
      length: 5.2,
      angleDeg: 45,
      offsetFrom: { target: "body", anchor: "capCenter", dx: -2.4, dy: 2.4 },
    },
  },
  motion: {
    anchor: "body",
    actors: ["body", "ferrule"],
    pivot: "body.tip",
    group: "drawing",
  },
}
