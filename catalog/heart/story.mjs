export default {
  // 64. heart (Instagram-voice like: outline → solid bloom from the heart's core, held while hovered)
  heart: solidFillStory({
    motionClass: "gestures",
    means: "a heart: you like it",
    says: "The outline holds at constant weight while solid ink blooms outward from the heart's core until the heart is full, and stays liked while hovered.",
    whyRung: "Liking is a state change: a full-ink solid copy of the heart's own path blooms behind the untouched outline (flat ink, zero scaling, no grey pulse).",
    reveal: "bloom",
    origin: [12, 12.8],
    reach: 11.6,
    duration: 340,
    arrive: 300,
    spring: MOTION.paper,
  }),
}
