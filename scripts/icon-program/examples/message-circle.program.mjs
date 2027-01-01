// Reference icon program: message-circle (optical class: round).
// Matches catalog/message-circle/icon.svg at 16, 24, and 96 px without touching released catalog files.

export default {
  id: "message-circle",
  class: "round",
  grid: "relaxed",
  parts: {
    bubble: {
      type: "arc",
      cx: 11.53,
      cy: 11.53,
      r: 9,
      opening: { toward: [21, 21], spreadDeg: 40.5 },
      tailTo: [21, 21],
      closed: true,
    },
  },
  motion: {
    anchor: "bubble",
    actors: ["bubble"],
    pivot: "bubble.tailTip",
    group: "signals",
  },
}
