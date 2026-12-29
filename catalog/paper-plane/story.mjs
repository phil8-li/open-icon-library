export default {
  // 99. paper-plane (banks smoothly out through clip while a fresh copy glides in from lower-left — L-50)
  "paper-plane": departingPlaneStory({
    // Crease (6.9,13) -> (15.8,8) points -29.3°, and so does the round nose; (24.5, -13.9) = -29.6° clears the 24x24 clip
    dx: 24.5,
    dy: -13.9,
    bankDeg: -9,
    enterDeg: 6,
    means: "a paper plane: it banks out along its nose as a fresh plane glides in",
    says: "The plane banks smoothly out top-right through the frame while a fresh copy slides in from the left edge and levels to rest.",
    whyRung: "Departing objects never bounce home: it banks out cleanly through a clip as a fresh copy glides in with no blank gap (L-43, L-46, L-50).",
  }),
}
