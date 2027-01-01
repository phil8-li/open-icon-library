// Icon program: key (optical class: diagonal).
// Classic 45-degree key: circular bow bottom-left, straight blade to top-right,
// and two perpendicular bitting teeth stepping along the shaft.

export default {
  id: "key",
  class: "diagonal",
  parts: {
    bow: {
      type: "circle",
      cx: 7.5,
      cy: 16.5,
      r: 4.5,
    },
    shaft: {
      type: "line",
      from: [11, 13],
      to: [21, 3],
    },
    toothFar: {
      type: "line",
      length: 2.5 * Math.SQRT2,
      angleDeg: 45,
      offsetFrom: { target: "shaft", anchor: "end", selfAnchor: "start", dx: -2.5, dy: 2.5 },
    },
    toothNear: {
      type: "line",
      length: 2 * Math.SQRT2,
      angleDeg: 45,
      offsetFrom: { target: "shaft", anchor: "end", selfAnchor: "start", dx: -5.5, dy: 5.5 },
    },
  },
  motion: {
    anchor: "bow",
    actors: ["bow", "shaft", "toothFar", "toothNear"],
    pivot: "bow.center",
    group: "mechanical",
  },
}
