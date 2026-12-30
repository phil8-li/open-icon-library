export default {
  // 99. paper-plane (departs through the clip along its nose and uncovers the next plane — L-50)
  "paper-plane": departingPlaneStory({
    // Crease (6.9,13) -> (15.8,8) points -29.3°, and so does the round nose; (27.8, -15.8) = -29.6° clears the 24x24 clip at 290 ms
    dx: 27.8,
    dy: -15.8,
    means: "a paper plane: it departs along its nose and the next one takes its place",
    says: "The plane gathers speed along its nose and leaves through the top right corner, and the next plane, waiting under it, glides forward into its place.",
    whyRung: "Departing objects never bounce home: a sent plane leaves the frame while a halo mask uncovers the incoming plane from tail to nose without colliding strokes or a >35% pop jump (L-43, L-46, L-50).",
  }),
}
