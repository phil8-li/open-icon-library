export default {
  // 2. archive (lid + body + handle)
  archive: {
    rung: 1,
    motionClass: "containers",
    means: "an archive box: its lid hinges open",
    says: "The box body holds steady while the lid hinges open 6 degrees on its left rim, staying open while hovered.",
    whyRung: "A container opens clearly using its own lid part on a real hinge (L-37, L-39).",
    holds: true,
    duration: 380,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const box = c.children[1];
      const boxD = box ? box.getAttribute("d") || "" : "";
      const wallEnd = boxD.match(/V\s*([\d.]+)\s*$/);
      if (wallEnd) {
        // The right wall's top drops 1.9u as the lid opens, so the open lip shows a clear gap.
        const y0 = Number(wallEnd[1]);
        const open = hinge(1, { dur: 320, spring: MOTION.lid });
        ctx.morph({
          duration: 360,
          onUpdate(_u, ms) {
            const k = Math.max(0, open(ms));
            box.setAttribute("d", k > 0 ? boxD.replace(/V\s*[\d.]+\s*$/, `V${(y0 + 1.9 * k).toFixed(2)}`) : boxD);
          },
        });
      }
      const lid = wrapPart(c.children[0], [4, 8]);
      // Anchored on the left rim hinge; -6° keeps the lid's far corner inside the viewBox (-10° crossed it)
      ctx.track(
        lid,
        {
          rotate: hinge(-6, { dur: 320, spring: MOTION.lid }),
        },
        360
      );
    },
  },
}
