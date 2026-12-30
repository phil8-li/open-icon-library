export default {
  // 12. bookmark (Instagram-voice save: outline → solid, ink drops in from the top edge, held while hovered)
  bookmark: solidFillStory({
    motionClass: "containers",
    means: "a bookmark: you save it",
    says: "The ribbon outline holds at constant weight while solid ink drops in from its top edge down to the notch, and stays saved while hovered.",
    whyRung: "Saving is a state change: a full-ink copy of the ribbon's own path is revealed top-down behind the untouched outline, like a ribbon pulled down into the page.",
    reveal: "drop",
    duration: 340,
    arrive: 300,
    spring: MOTION.paper,
  }),
}
