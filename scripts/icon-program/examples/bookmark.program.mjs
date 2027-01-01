// Reference icon program: bookmark (optical class: tall).
// Matches catalog/bookmark/icon.svg at 16, 24, and 96 px without touching released catalog files.

export default {
  id: "bookmark",
  class: "tall",
  grid: "relaxed",
  parts: {
    ribbon: {
      type: "polygon",
      points: [
        [5, 2.5],
        [19, 2.5],
        [19, 21.5],
        [12, 15.2],
        [5, 21.5],
      ],
      anchors: {
        notch: [12, 15.2],
      },
    },
  },
  motion: {
    anchor: "ribbon",
    actors: ["ribbon"],
    pivot: "ribbon.top",
    group: "containers",
  },
}
