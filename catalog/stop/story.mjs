export default {
  stop: {
    rung: 1,
    motionClass: "signals",
    means: "a stop key: playback stops on a firm press",
    says: "The four edges press toward the centre together, stay put for a beat, then release with a small rebound.",
    whyRung: "The key itself can press in place. Its centre and corner radius stay fixed.",
    holds: false,
    duration: 620,
    animate(svg, ctx) {
      const key = shapeContainer(svg).querySelector("rect");
      if (!key) throw new Error("Expected a stop key");
      const edges = ["x", "y", "width", "height"].map((name) => [name, key.getAttribute(name)]);
      const inset = keys([[0, 0], [170, 1.5], [310, 1.5], [500, -0.25], [620, 0]], "inOut");
      ctx.morph({
        duration: 620,
        onUpdate(_u, ms) {
          const d = inset(ms);
          for (const [name, rest] of edges) {
            const delta = name === "x" || name === "y" ? d : -2 * d;
            key.setAttribute(name, d === 0 ? rest : (Number(rest) + delta).toFixed(3));
          }
        },
      });
    },
  },
}
