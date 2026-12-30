export default {
  // 77. list-collapse (four inward corner marks gather toward the centre)
  "list-collapse": {
    rung: 1,
    motionClass: "directional",
    means: "collapse corners: four corners gather inward",
    says: "All four corner marks step diagonally inward toward the centre together, breathe calmly, and spring back.",
    whyRung: "Each corner moves along its own diagonal toward the centre with zero wind-up; the inner corners keep 2u of white between them.",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const marks = [...c.children].filter((el) => el.tagName.toLowerCase() === "path");
      if (marks.length < 4) return;
      // Direction of each mark = from its corner toward the centre (read from its bounding box).
      const dirs = marks.map((m) => {
        const b = m.getBBox();
        return [Math.sign(12 - (b.x + b.width / 2)), Math.sign(12 - (b.y + b.height / 2))];
      });
      // 1.0u: the inner corners keep 2u of white (1.5u fused them into a "+" at 16 px).
      const drive = lunge(1.0, { anticipate: 0, out: 165, hold: 150, ease: "out", spring: SPRINGS.home });
      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          const d = drive(ms);
          marks.forEach((m, i) => {
            m.style.transform = Math.abs(d) < 1e-3 ? "" : `translate(${f2(dirs[i][0] * d)}px, ${f2(dirs[i][1] * d)}px)`;
          });
        },
      });
    },
  },
}
