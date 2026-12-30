export default {
  // 163. paper-plane-filled (departs along its -29.6° nose and uncovers the next plane — L-50)
  "paper-plane-filled": departingPlaneStory({
    // Open crease (6.813,13.334) -> (15.980,8.135) points -29.6°, and so does the round nose; same exit as the outline
    dx: 27.8,
    dy: -15.8,
    means: "a filled paper plane: it departs along its nose and the next one takes its place",
    says: "The filled plane gathers speed along its nose and leaves through the top right corner, and the next plane, waiting under it, glides forward into its place.",
    whyRung: "Exact sibling of paper-plane: the solid plane leaves the frame and uncovers the next one behind it (L-43, L-46, L-47, L-50).",
  }),
}
