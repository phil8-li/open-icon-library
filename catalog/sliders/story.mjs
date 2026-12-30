export default {
  // 125. sliders (staggered smooth glide with shared apex breath and pop-free dynamic track trimming)
  sliders: {
    rung: 1,
    motionClass: "mechanical",
    means: "two sliders: knobs glide smoothly along their tracks to tune",
    says: "The top knob glides right and the bottom knob glides left with a slight stagger, sharing a calm apex breath before returning.",
    whyRung: "Dynamic track trimming keeps hollow knobs clean with zero pop at endpoints and calm apex Ma (L-33, L-43, L-61).",
    holds: false,
    duration: 840,
    animate(svg, ctx) {
      const paths = [...svg.querySelectorAll("path")];
      const circles = [...svg.querySelectorAll("circle")];
      const botTrack = paths[0]; // M14 17H5  (knob at 17, r=3)
      const topTrack = paths[1]; // M19 7h-9  (knob at 7, r=3)
      const botKnob = circles[0];
      const topKnob = circles[1];
      const topSlide = lunge(6.0, { at: 0, anticipate: 0, out: 210, hold: 185, ease: "out", spring: SPRINGS.home });
      const botSlide = lunge(6.0, { at: 45, anticipate: 0, out: 210, hold: 140, ease: "out", spring: SPRINGS.home });

      ctx.morph({
        duration: 840,
        onUpdate(_, ms) {
          const topCx = 7 + topSlide(ms);
          const botCx = 17 - botSlide(ms);
          topKnob.setAttribute("cx", topCx.toFixed(2));
          botKnob.setAttribute("cx", botCx.toFixed(2));
          // Thresholds 8.0 and 16.0 emerge seamlessly from inside each knob's 2px stroke wall (zero dot pop)
          topTrack.setAttribute("d", `M19 7H${(topCx + 3).toFixed(2)}${topCx >= 8.0 ? ` M5 7H${(topCx - 3).toFixed(2)}` : ""}`);
          botTrack.setAttribute("d", `M5 17H${(botCx - 3).toFixed(2)}${botCx <= 16.0 ? ` M19 17H${(botCx + 3).toFixed(2)}` : ""}`);
        },
      });
    },
  },
}
