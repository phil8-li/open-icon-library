export default {
  // 39. corner-down-left (return arrow: vertical drop anchors while horizontal return arm reaches left)
  "corner-down-left": {
    rung: 1,
    motionClass: "directional",
    means: "a return arrow: it drops down and enters left",
    says: "The vertical drop holds anchored while the return arm and arrowhead drive left, breathe calmly, and spring back.",
    whyRung: "Anchoring the vertical stem separates the carriage drop from the active horizontal return stroke (L-41, L-43, L-59, L-61).",
    holds: false,
    duration: 720,
    animate(svg, ctx) {
      const c = shapeContainer(svg);
      const [stem, head] = [...c.children];
      const drive = lunge(-2.8, { anticipate: 0, out: 165, hold: 150, ease: "out", spring: SPRINGS.home });

      ctx.morph({
        duration: 720,
        onUpdate(_u, ms) {
          const dx = drive(ms);
          stem.setAttribute("d", `M20 4 v7 a4 4 0 0 1 -4 4 H${f2(4 + dx)}`);
          head.setAttribute("d", `M${f2(9 + dx)} 10 l-5 5 l5 5`);
        },
      });
    },
  },
}
