export default {
  // 104-106. Pin family (pin & pin-filled press left into the surface with a flat pin-shadow tick; pin-off pulls right!)
  pin: {
    rung: 2,
    motionClass: "mechanical",
    means: "a thumbtack: it presses firmly into a surface to pin",
    says: "The thumbtack drives left as its needle sinks into the surface, raising a flat vertical pin-shadow tick that holds while hovered.",
    whyRung: "Shortening the needle into x=2.5 with a flat surface tick shows pinning at constant stroke weight and holds while hovered (L-14, L-33, L-59).",
    holds: true,
    duration: 360,
    animate(svg, ctx) {
      animatePinPress(svg, ctx);
    },
  },
}
