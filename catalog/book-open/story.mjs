export default {
  // 11. book-open (pure-flat mask-occluded page flip across the spine, L-56, L-59, L-61)
  "book-open": {
    rung: 1,
    motionClass: "containers",
    means: "an open book: a page flips across the spine",
    says: "A page lifts off the right stack, pauses briefly upright over the spine with flat mask occlusion, and lands flush on the left.",
    whyRung: "Real foreshortened page-flip using flat SVG mask occlusion instead of a tilt or opaque patch (L-56, L-59).",
    holds: false,
    duration: 820,
    animate: animateBookPageFlip,
  },
}
