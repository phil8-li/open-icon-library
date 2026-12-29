export default {
  // 124. sign-in-door (door frame holds steady; arrow strides right into the doorway cavity)
  "sign-in-door": {
    rung: 1,
    motionClass: "directional",
    means: "a sign-in doorway: the arrow enters through the door",
    says: "The doorway frame holds steady while the arrow strides inside the doorway, pauses calmly inside, and springs back.",
    whyRung: "Frame holds steady while the arrow enters across the x=14 threshold into the doorway with zero wind-up (L-30, L-41, L-43, L-52, L-61).",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const [, head, shaft] = [...svg.querySelectorAll("path")];
      // Tip sits on doorway threshold x=14, back wall at x=22 -> +3.2 strides cleanly into cavity (x=17.2)
      const { tip, tail } = followPair(3.2, { out: 165, hold: 155, lag: 28 });

      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          head.setAttribute("d", `M${f2(9 + dTip)} 7 l5 5 l-5 5`);
          shaft.setAttribute("d", `M${f2(2 + dTail)} 12 H${f2(14 + dTip)}`);
        },
      });
    },
  },
}
