export default {
  // 99. paper-plane (unfolds upper and lower wings along the crease around the fixed nose and inner crease tip)
  "paper-plane": unfoldingPlaneStory({
    kind: "outline",
    means: "a paper plane: its wings unfold along the crease around a fixed nose and fold back to rest",
    says: "The nose and inner crease tip stay locked while the upper wing opens first and the lower wing follows 28 ms later, widening the crease into a crisp V before settling back to rest in 380 ms.",
    whyRung: "Unfolding wings keep the full rounded paper plane recognizable on every frame inside the 24x24 box with constant 2u stroke and zero clipped fragments.",
  }),
}
