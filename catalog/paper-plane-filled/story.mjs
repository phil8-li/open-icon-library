export default {
  // 163. paper-plane-filled (unfolds upper and lower wings along the open transparent crease around the fixed nose)
  "paper-plane-filled": unfoldingPlaneStory({
    kind: "filled",
    means: "a filled paper plane: its wings unfold along the open crease around a fixed nose and fold back to rest",
    says: "The nose and inner crease tip stay locked while the upper wing opens first and the lower wing follows 28 ms later, widening the transparent crease before settling back to rest in 380 ms.",
    whyRung: "Exact sibling of paper-plane: unfolding wings preserve the rounded corners and open transparent crease on every frame inside the 24x24 box.",
  }),
}
