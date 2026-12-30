export default {
  // 23. chevrons-up-down (two opposing vertical sort arrows)
  "chevrons-up-down": {
    rung: 1,
    motionClass: "directional",
    means: "an up-down selector: the chevrons point both ways",
    says: "The up chevron leads upward while the down chevron leads downward, both hold a calm opposing breath, then spring home.",
    whyRung: "Opposing chevrons lead simultaneously in their own directions with zero wind-up and a short apex breath.",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [up, down] = [...c.children].filter((el) => el.tagName.toLowerCase() === "path");
      if (!up || !down) return;
      // Apexes at y4.5 / y19.5 (ink 3.5 / 20.5): 1.6u keeps 1.9u of margin.
      const drive = lunge(1.6, { anticipate: 0, out: 165, hold: 150, ease: "out", spring: SPRINGS.home });
      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          const d = drive(ms);
          up.style.transform = Math.abs(d) < 1e-3 ? "" : `translate(0px, ${f2(-d)}px)`;
          down.style.transform = Math.abs(d) < 1e-3 ? "" : `translate(0px, ${f2(d)}px)`;
        },
      });
    },
  },
}
