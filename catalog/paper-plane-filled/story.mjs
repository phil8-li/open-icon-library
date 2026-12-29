export default {
  // 163. paper-plane-filled (banks smoothly out along its 30° nose while fresh copy glides in — L-50)
  "paper-plane-filled": departingPlaneStory({
    // Open crease (6.813,13.334) -> (15.980,8.135) points -29.6°, and so does the round nose; same exit as the outline
    dx: 24.5,
    dy: -13.9,
    bankDeg: -9,
    enterDeg: 6,
    means: "a filled paper plane: it banks out along its nose as a fresh plane glides in",
    says: "The filled plane banks smoothly out top-right through the frame while a fresh copy slides in from the left edge and levels to rest.",
    whyRung: "Exact sibling of paper-plane: banks out cleanly through a clip while a fresh copy glides in with no blank gap (L-43, L-46, L-47, L-50).",
  }),
}
