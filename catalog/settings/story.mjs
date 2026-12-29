export default {
  // 120. settings (axle holds steady; 6-tooth gear turns 180° calmly at ~4.0°/frame — L-16!)
  settings: {
    rung: 1,
    motionClass: "rotational",
    means: "a gear: its toothed wheel turns smoothly around the axle",
    says: "The center axle holds steady while the toothed gear turns half a turn clockwise at calm speed onto exact rest.",
    whyRung: "Half a turn lands on the gear's own symmetry (6 or 8 teeth) at a calm ~4°/frame while the axle stays still.",
    holds: false,
    duration: 1040,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const gearWheel = wrapPart(c.children[0], [12, 12]);
      ctx.track(gearWheel, { rotate: calmTurn(180, 1000, 0) }, 1040);
    },
  },
}
