export default {
  // 126. sliders-horizontal (staggered smooth glide with shared apex breath and split-track masking)
  "sliders-horizontal": {
    rung: 1,
    motionClass: "mechanical",
    means: "horizontal sliders: knobs slide to tune settings",
    says: "The top knob glides right and the bottom knob glides left with a slight stagger, sharing a calm apex breath before returning.",
    whyRung: "Matches sliders sibling class with zero wrong-way anticipation and shared apex Ma (L-43, L-47, L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const trackPath = svg.querySelector("path");
      const [topKnob, botKnob] = [...svg.querySelectorAll("circle")];
      const topSlide = lunge(4.5, { at: 0, anticipate: 0, out: 210, hold: 185, ease: "out", spring: SPRINGS.home });
      const botSlide = lunge(5.4, { at: 45, anticipate: 0, out: 210, hold: 140, ease: "out", spring: SPRINGS.home });

      ctx.morph({
        duration: 840,
        onUpdate(_, ms) {
          const topCx = 11 + topSlide(ms);
          const botCx = 16 - botSlide(ms);
          topKnob.setAttribute("cx", topCx.toFixed(2));
          botKnob.setAttribute("cx", botCx.toFixed(2));
          trackPath.setAttribute(
            "d",
            `M2 7H${(topCx - 3).toFixed(2)} M${(topCx + 3).toFixed(2)} 7H22 M2 17H${(botCx - 3).toFixed(2)} M${(botCx + 3).toFixed(2)} 17H22`
          );
        },
      });
    },
  },
}
