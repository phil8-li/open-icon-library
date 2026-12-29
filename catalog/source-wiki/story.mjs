export default {
  // 171. source-wiki (sibling of book-open, self-contained pure-flat mask-occluded page flip)
  "source-wiki": {
    rung: 1,
    motionClass: "containers",
    means: "a wiki book source: a page flips across the spine",
    says: "A page lifts off the right stack, pauses upright over the spine with flat mask occlusion, and lands flush on the left.",
    whyRung: "Matches book-open sibling with its own 1.8px stroke weight (L-47, L-56, L-59).",
    holds: false,
    duration: 820,
    animate: animateBookPageFlip,
  },
}
