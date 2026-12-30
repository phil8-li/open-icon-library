export default {
  "pin-filled": {
    rung: 2,
    motionClass: "mechanical",
    means: "a pinned thumbtack: firmly pressed into the surface",
    says: "The filled thumbtack drives left into the surface with the same sinking needle and flat pin-shadow tick, holding while hovered.",
    whyRung: "Matches outline pin sibling choreography with explicit flat ink tick (L-47, L-48).",
    holds: true,
    duration: 360,
    animate(svg, ctx) {
      animatePinPress(svg, ctx);
    },
  },
}
