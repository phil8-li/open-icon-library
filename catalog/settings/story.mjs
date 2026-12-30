export default {
  // 120. settings (axle holds steady; the 8-tooth gear turns 90° = two teeth)
  settings: {
    rung: 1,
    motionClass: "rotational",
    means: "a gear: its toothed wheel turns smoothly around the axle",
    says: "The center axle holds while the toothed gear turns two teeth clockwise at calm speed and seats onto exact rest.",
    whyRung: "Two of the eight teeth (90°) land on the gear's own symmetry while the axle stays still.",
    holds: false,
    duration: 780,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const gearWheel = wrapPart(c.children[0], [12, 12]);
      ctx.track(gearWheel, { rotate: calmTurn(90, 740, 0) }, 780);
    },
  },
}
