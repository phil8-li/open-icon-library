export default {
  "arrow-up-right": {
    rung: 1,
    motionClass: "directional",
    means: "a diagonal arrow: it points up and right",
    says: "The diagonal arrowhead leads up-right with its shaft trailing gently, holds a calm breath at peak, and springs home.",
    whyRung: "Arrowhead drives immediately along its 45-degree diagonal with shaft follow-through and apex breath (L-41, L-43, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const orig = svg.querySelector("path");
      if (!orig) return;
      const [shaft, head] = explodePath(orig);
      const { tip, tail } = followPair(2.1, { out: 165, hold: 155, lag: 28 });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shaft.setAttribute(
            "d",
            `M${f2(4.5 + dTail)} ${f2(19.5 - dTail)} L${f2(19.5 + dTip)} ${f2(4.5 - dTip)}`
          );
          head.setAttribute(
            "d",
            `M${f2(9 + dTip)} ${f2(4.5 - dTip)} h10.5 V${f2(15 - dTip)}`
          );
        },
      });
    },
  },
}
