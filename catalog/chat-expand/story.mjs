export default {
  // 159. chat-expand (opposing diagonal arrows push outward away from center — opposite of chat-collapse)
  "chat-expand": {
    rung: 1,
    motionClass: "directional",
    means: "an expand-chat toggle: opposing arrows push outward",
    says: "Both diagonal arrows push cleanly outward from center with trailing shafts, breathe calmly at full span, and spring back.",
    whyRung: "Arrowheads push outward along their diagonal with shaft follow-through and zero wind-up — exact opposite of chat-collapse.",
    holds: false,
    duration: 740,
    animate(svg, ctx) {
      const [shafts, headBL, headTR] = [...svg.querySelectorAll("path")];
      if (!shafts || !headBL || !headTR) return;
      // Head corners sit at (4,20)/(20,4); 1.5u per axis keeps the corner ink 1.5u inside the viewBox.
      const { tip, tail } = followPair(1.5, { out: 165, hold: 155, lag: 26 });
      ctx.morph({
        duration: 740,
        onUpdate(_u, ms) {
          const dTip = tip(ms);
          const dTail = tail(ms);
          shafts.setAttribute(
            "d",
            `M${f2(10 - dTail)} ${f2(14 + dTail)} L${f2(4 - dTip)} ${f2(20 + dTip)} M${f2(14 + dTail)} ${f2(10 - dTail)} L${f2(20 + dTip)} ${f2(4 - dTip)}`
          );
          headBL.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(${f2(-dTip)}px, ${f2(dTip)}px)`;
          headTR.style.transform = Math.abs(dTip) < 1e-3 ? "" : `translate(${f2(dTip)}px, ${f2(-dTip)}px)`;
        },
      });
    },
  },
}
