// Icon program: hourglass (optical class: tall).
// Framed curved-bulb hourglass: two architectural end caps and smooth glass bulbs
// meeting at the central waist, with 2-fold rotational symmetry for a clean 180° flip.

export default {
  id: "hourglass",
  class: "tall",
  parts: {
    topCap: {
      type: "line",
      from: [5.5, 2.5],
      to: [18.5, 2.5],
    },
    bottomCap: {
      type: "line",
      length: 13,
      angleDeg: 0,
      centeredOn: { target: "canvas", axis: "x" },
      touches: { target: "bottomBulb", at: "bottom", selfAnchor: "center" },
    },
    topBulb: {
      type: "path",
      d: "M6.5 2.5v2c0 3.5 2.5 5.5 5.5 7.5 3-2 5.5-4 5.5-7.5v-2",
      touches: { target: "topCap", at: "center", selfAnchor: "top" },
    },
    bottomBulb: {
      type: "path",
      d: "M6.5 21.5v-2c0-3.5 2.5-5.5 5.5-7.5 3 2 5.5 4 5.5 7.5v2",
      touches: { target: "topBulb", at: "bottom", selfAnchor: "top" },
    },
  },
  motion: {
    anchor: ["topCap", "bottomCap"],
    actors: ["topCap", "bottomCap", "topBulb", "bottomBulb"],
    pivot: [12, 12],
    group: "rotational",
  },
}
